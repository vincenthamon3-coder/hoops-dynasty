import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, simulateAndPersistMatch, teamStrength, type PlayoffsDTO, type PlayoffRoundDTO } from "@/lib/game/api-helpers";

// Get current playoffs state or simulate them
// GET: returns playoffs if they exist for this season
// POST: simulates one round at a time (or all)

function seriesName(round: number): string {
  switch (round) {
    case 1: return "First Round";
    case 2: return "Conference Semifinals";
    case 3: return "Conference Finals";
    case 4: return "Championship Finals";
    default: return `Round ${round}`;
  }
}

// Compute playoffs bracket for both conferences (top 8 each)
async function buildInitialBracket(gameId: string, seasonYear: number): Promise<{
  east: Array<{ high: string; low: string }>;
  west: Array<{ high: string; low: string }>;
}> {
  const standings = await db.seasonStanding.findMany({
    where: { gameId, seasonYear },
    include: { team: true },
  });

  const sortConf = (conf: string) => {
    const rows = standings
      .filter((s) => s.team.conference === conf)
      .sort((a, b) => {
        const aPct = a.wins / Math.max(1, a.wins + a.losses);
        const bPct = b.wins / Math.max(1, b.wins + b.losses);
        if (bPct !== aPct) return bPct - aPct;
        return (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst);
      });
    return rows.map((r) => r.teamId);
  };

  const east = sortConf("East").slice(0, 8);
  const west = sortConf("West").slice(0, 8);

  // Standard bracket: 1v8, 4v5, 3v6, 2v7 (reseed not implemented, kept simple)
  const makePairs = (seeds: string[]) => [
    { high: seeds[0], low: seeds[7] },
    { high: seeds[3], low: seeds[4] },
    { high: seeds[2], low: seeds[5] },
    { high: seeds[1], low: seeds[6] },
  ];

  return {
    east: makePairs(east),
    west: makePairs(west),
  };
}

async function simulateSeries(
  gameId: string,
  seasonYear: number,
  highTeamId: string,
  lowTeamId: string,
  roundNumber: number,
  seedBase: number
): Promise<{ highWins: number; lowWins: number; winner: "high" | "low" }> {
  const highTeam = await db.team.findUnique({ where: { id: highTeamId } });
  const lowTeam = await db.team.findUnique({ where: { id: lowTeamId } });
  if (!highTeam || !lowTeam) throw new Error("team missing");

  const highPlayers = await db.player.findMany({ where: { teamId: highTeamId, isFreeAgent: false } });
  const lowPlayers = await db.player.findMany({ where: { teamId: lowTeamId, isFreeAgent: false } });

  let highWins = 0;
  let lowWins = 0;
  // Best of 7: 2-2-1-1-1 format (high gets games 1,2,5,7)
  let game = 1;
  while (highWins < 4 && lowWins < 4 && game <= 7) {
    const isHighHome = [1, 2, 5, 7].includes(game);
    const homeTeam = isHighHome ? highTeam : lowTeam;
    const awayTeam = isHighHome ? lowTeam : highTeam;
    const homePlayers = isHighHome ? highPlayers : lowPlayers;
    const awayPlayers = isHighHome ? lowPlayers : highPlayers;

    // Create a synthetic GameMatch record so the simulation can update it
    const match = await db.gameMatch.create({
      data: {
        gameId,
        seasonYear,
        week: 100 + roundNumber * 10 + game, // synthetic "week" for playoff games
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        homeScore: 0,
        awayScore: 0,
        played: false,
      },
    });

    const result = await simulateAndPersistMatch(
      gameId,
      seasonYear,
      match.week,
      match.id,
      homeTeam,
      awayTeam,
      homePlayers,
      awayPlayers,
      seedBase + game * 7
    );

    const highScore = isHighHome ? result.home.score : result.away.score;
    const lowScore = isHighHome ? result.away.score : result.home.score;
    if (highScore > lowScore) highWins++;
    else lowWins++;
    game++;
  }

  return {
    highWins,
    lowWins,
    winner: highWins > lowWins ? "high" : "low",
  };
}

export async function GET() {
  const game = await getActiveGame();
  if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

  // We use a Champion record to determine if playoffs were completed
  const champion = await db.champion.findUnique({
    where: { gameId_seasonYear: { gameId: game.id, seasonYear: game.seasonYear } },
    include: { team: true },
  });

  if (champion) {
    return NextResponse.json({
      champion: {
        teamAbbr: champion.team.abbr,
        teamCity: champion.team.city,
        teamName: champion.team.name,
        teamLogo: champion.team.logo,
        teamColor: champion.team.primaryColor,
      },
      completed: true,
    });
  }

  // No champion yet, return null (front-end can trigger simulation)
  return NextResponse.json({
    champion: null,
    completed: false,
    canSimulate: game.currentWeek > 26,
  });
}

// POST: simulate the entire playoffs
export async function POST() {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    if (game.currentWeek <= 26) {
      return NextResponse.json({
        error: "Regular season is not over yet",
      }, { status: 400 });
    }

    // Check if champion already exists for this season
    const existing = await db.champion.findUnique({
      where: { gameId_seasonYear: { gameId: game.id, seasonYear: game.seasonYear } },
    });
    if (existing) {
      return NextResponse.json({
        message: "Playoffs already completed",
        championId: existing.teamId,
      });
    }

    // Build initial bracket
    const bracket = await buildInitialBracket(game.id, game.seasonYear);

    // Simulate round 1: 8 matchups (4 East + 4 West)
    const r1Winners: string[] = [];
    const r1Results: Array<{ high: string; low: string; winner: string; highWins: number; lowWins: number }> = [];
    let seed = 1000;
    for (const pair of [...bracket.east, ...bracket.west]) {
      const r = await simulateSeries(game.id, game.seasonYear, pair.high, pair.low, 1, seed);
      const winner = r.winner === "high" ? pair.high : pair.low;
      r1Winners.push(winner);
      r1Results.push({ high: pair.high, low: pair.low, winner, highWins: r.highWins, lowWins: r.lowWins });
      seed += 100;
    }

    // Reseed by regular season record for round 2 (conf semis)
    // East top-4 seeds from r1Winners that were in east, west similarly
    const allStandings = await db.seasonStanding.findMany({
      where: { gameId: game.id, seasonYear: game.seasonYear },
    });
    const sortByRecord = (a: string, b: string) => {
      const sa = allStandings.find((s) => s.teamId === a)!;
      const sb = allStandings.find((s) => s.teamId === b)!;
      const aPct = sa.wins / Math.max(1, sa.wins + sa.losses);
      const bPct = sb.wins / Math.max(1, sb.wins + sb.losses);
      if (bPct !== aPct) return bPct - aPct;
      return (sb.pointsFor - sb.pointsAgainst) - (sa.pointsFor - sa.pointsAgainst);
    };

    const eastR1Winners = r1Winners.slice(0, 4).sort(sortByRecord);
    const westR1Winners = r1Winners.slice(4, 8).sort(sortByRecord);

    // Round 2: highest vs lowest remaining, middle two
    const r2Pairs: Array<{ high: string; low: string }> = [
      { high: eastR1Winners[0], low: eastR1Winners[3] },
      { high: eastR1Winners[1], low: eastR1Winners[2] },
      { high: westR1Winners[0], low: westR1Winners[3] },
      { high: westR1Winners[1], low: westR1Winners[2] },
    ];

    const r2Winners: string[] = [];
    for (const pair of r2Pairs) {
      const r = await simulateSeries(game.id, game.seasonYear, pair.high, pair.low, 2, seed);
      r2Winners.push(r.winner === "high" ? pair.high : pair.low);
      seed += 100;
    }

    // Round 3: Conf Finals (East & West)
    const eastR2Winners = r2Winners.slice(0, 2).sort(sortByRecord);
    const westR2Winners = r2Winners.slice(2, 4).sort(sortByRecord);

    const r3Pairs: Array<{ high: string; low: string }> = [
      { high: eastR2Winners[0], low: eastR2Winners[1] },
      { high: westR2Winners[0], low: westR2Winners[1] },
    ];
    const r3Winners: string[] = [];
    for (const pair of r3Pairs) {
      const r = await simulateSeries(game.id, game.seasonYear, pair.high, pair.low, 3, seed);
      r3Winners.push(r.winner === "high" ? pair.high : pair.low);
      seed += 100;
    }

    // Round 4: Championship Finals (East vs West winner, higher seed by record)
    const finalsTeams = r3Winners.sort(sortByRecord);
    const finalsResult = await simulateSeries(
      game.id,
      game.seasonYear,
      finalsTeams[0],
      finalsTeams[1],
      4,
      seed
    );
    const championId = finalsResult.winner === "high" ? finalsTeams[0] : finalsTeams[1];

    // Persist champion
    const champTeam = await db.team.findUnique({ where: { id: championId } });
    if (!champTeam) throw new Error("Champion team missing");
    await db.champion.create({
      data: {
        gameId: game.id,
        seasonYear: game.seasonYear,
        teamId: championId,
        finalistId: finalsResult.winner === "high" ? finalsTeams[1] : finalsTeams[0],
      },
    });

    // Compute end-of-season awards (MVP, DPOY, ROY, etc.) if not done yet
    try {
      const { computeAwards } = await import("@/app/api/game/awards/route");
      await computeAwards(game.id, game.seasonYear);
    } catch (e) {
      console.warn("Failed to compute awards:", e);
    }

    // Compute Finals MVP: best player from the champion team across the Finals series
    try {
      const finalsWeekStart = 140;
      const finalsStats = await db.playerGameStat.findMany({
        where: {
          gameId: game.id,
          seasonYear: game.seasonYear,
          week: { gte: finalsWeekStart },
          teamId: championId,
        },
        include: { player: { include: { team: true } } },
      });
      if (finalsStats.length > 0) {
        const byPlayer = new Map<string, { player: any; points: number; rebounds: number; assists: number; games: number }>();
        for (const s of finalsStats) {
          if (!byPlayer.has(s.playerId)) {
            byPlayer.set(s.playerId, { player: s.player, points: 0, rebounds: 0, assists: 0, games: 0 });
          }
          const p = byPlayer.get(s.playerId)!;
          p.points += s.points;
          p.rebounds += s.rebounds;
          p.assists += s.assists;
          p.games += 1;
        }
        const fmvp = Array.from(byPlayer.values()).sort((a, b) => (b.points / b.games) - (a.points / a.games))[0];
        if (fmvp) {
          await db.award.create({
            data: {
              gameId: game.id,
              seasonYear: game.seasonYear,
              type: "FMVP",
              playerId: fmvp.player.id,
              teamId: championId,
              playerName: fmvp.player.name,
              teamAbbr: champTeam.abbr,
              playerOvr: fmvp.player.overall,
              ppg: Math.round((fmvp.points / fmvp.games) * 10) / 10,
              rpg: Math.round((fmvp.rebounds / fmvp.games) * 10) / 10,
              apg: Math.round((fmvp.assists / fmvp.games) * 10) / 10,
            },
          });
        }
      }
    } catch (e) {
      console.warn("Failed to compute FMVP:", e);
    }

    // Compute final power rankings of the season
    try {
      const { computePowerRankings } = await import("@/app/api/game/power-rankings/route");
      await computePowerRankings(game.id, game.seasonYear, 26);
    } catch (e) {
      console.warn("Failed to compute power rankings:", e);
    }

    // Check if user team won
    const userWon = championId === game.teamId;

    return NextResponse.json({
      champion: {
        teamId: championId,
        teamAbbr: champTeam.abbr,
        teamCity: champTeam.city,
        teamName: champTeam.name,
        teamLogo: champTeam.logo,
        teamColor: champTeam.primaryColor,
      },
      finalist: {
        teamId: finalsResult.winner === "high" ? finalsTeams[1] : finalsTeams[0],
      },
      userWon,
    });
  } catch (e) {
    console.error("Error in playoffs:", e);
    return NextResponse.json({ error: "Failed to simulate playoffs" }, { status: 500 });
  }
}
