import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame } from "@/lib/game/api-helpers";

// GET /api/game/awards — returns existing awards for current season (and history)
export async function GET() {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const awards = await db.award.findMany({
      where: { gameId: game.id },
      orderBy: [{ seasonYear: "desc" }, { type: "asc" }],
    });

    return NextResponse.json({
      seasonYear: game.seasonYear,
      awards: awards.map((a) => ({
        id: a.id,
        seasonYear: a.seasonYear,
        type: a.type,
        playerId: a.playerId,
        playerName: a.playerName,
        teamAbbr: a.teamAbbr,
        playerOvr: a.playerOvr,
        ppg: a.ppg,
        rpg: a.rpg,
        apg: a.apg,
      })),
    });
  } catch (e) {
    console.error("Error in awards GET:", e);
    return NextResponse.json({ error: "Failed to load awards" }, { status: 500 });
  }
}

// POST /api/game/awards — compute and persist awards for current season
// This is called automatically at end of regular season (when playoffs are simulated)
export async function POST() {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const result = await computeAwards(game.id, game.seasonYear);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ computed: true, ...result });
  } catch (e) {
    console.error("Error in awards POST:", e);
    return NextResponse.json({ error: "Failed to compute awards" }, { status: 500 });
  }
}

// Shared function that computes awards for a given game+season
export async function computeAwards(gameId: string, seasonYear: number) {
  // Check if awards already exist for this season
  const existing = await db.award.findMany({
    where: { gameId, seasonYear },
  });
  if (existing.length > 0) {
    return { message: "Awards already computed", awards: existing };
  }

  // Aggregate player stats
  const stats = await db.playerGameStat.findMany({
    where: { gameId, seasonYear },
    include: { player: { include: { team: true } } },
  });

  const byPlayer = new Map<string, {
    playerId: string;
    name: string;
    position: string;
    overall: number;
    age: number;
    teamId: string | null;
    teamAbbr: string;
    team: { abbr: string; city: string; name: string; id: string; logo: string } | null;
    games: number;
    starts: number;
    points: number;
    rebounds: number;
    assists: number;
    steals: number;
    blocks: number;
  }>();

  for (const s of stats) {
    const pid = s.playerId;
    if (!byPlayer.has(pid)) {
      byPlayer.set(pid, {
        playerId: pid,
        name: s.player.name,
        position: s.player.position,
        overall: s.player.overall,
        age: s.player.age,
        teamId: s.player.teamId,
        teamAbbr: s.player.team?.abbr ?? "FA",
        team: s.player.team ? {
          abbr: s.player.team.abbr,
          city: s.player.team.city,
          name: s.player.team.name,
          id: s.player.team.id,
          logo: s.player.team.logo,
        } : null,
        games: 0,
        starts: 0,
        points: 0,
        rebounds: 0,
        assists: 0,
        steals: 0,
        blocks: 0,
      });
    }
    const p = byPlayer.get(pid)!;
    p.games += 1;
    p.starts += s.isStarter ? 1 : 0;
    p.points += s.points;
    p.rebounds += s.rebounds;
    p.assists += s.assists;
    p.steals += s.steals;
    p.blocks += s.blocks;
  }

  const eligible = Array.from(byPlayer.values()).filter((p) => p.games >= 20);
  if (eligible.length === 0) {
    return { error: "Not enough games played" };
  }

  // Team standings for MVP weighting
  const standings = await db.seasonStanding.findMany({
    where: { gameId, seasonYear },
  });
  const teamWins = new Map(standings.map((s) => [s.teamId, s.wins]));

  const avg = (val: number, games: number) => Math.round((val / Math.max(1, games)) * 10) / 10;

  const mvpScore = (p: typeof eligible[number]) => {
    const ppg = avg(p.points, p.games);
    const apg = avg(p.assists, p.games);
    const rpg = avg(p.rebounds, p.games);
    const spg = avg(p.steals, p.games);
    const bpg = avg(p.blocks, p.games);
    const wins = teamWins.get(p.teamId ?? "") ?? 0;
    const ovrBonus = (p.overall - 75) * 0.4;
    return ppg + apg * 0.7 + rpg * 0.5 + spg * 1.5 + bpg * 1.5 + wins * 0.25 + ovrBonus;
  };

  const dpoyScore = (p: typeof eligible[number]) => {
    const spg = avg(p.steals, p.games);
    const bpg = avg(p.blocks, p.games);
    const rpg = avg(p.rebounds, p.games);
    const ovrBonus = (p.overall - 75) * 0.5;
    return spg * 3 + bpg * 3 + rpg * 0.6 + ovrBonus;
  };

  const rookies = eligible.filter((p) => p.age <= 21);
  const royScore = (p: typeof eligible[number]) => {
    const ppg = avg(p.points, p.games);
    const apg = avg(p.assists, p.games);
    const rpg = avg(p.rebounds, p.games);
    return ppg + apg * 0.7 + rpg * 0.5;
  };

  const benchPlayers = eligible.filter((p) => p.starts / p.games < 0.5 && p.games >= 30);
  const sixthManScore = (p: typeof eligible[number]) => {
    const ppg = avg(p.points, p.games);
    const apg = avg(p.assists, p.games);
    const rpg = avg(p.rebounds, p.games);
    return ppg + apg * 0.6 + rpg * 0.5;
  };

  const scoringLeader = [...eligible].sort((a, b) => b.points - a.points)[0];
  const assistLeader = [...eligible].sort((a, b) => b.assists - a.assists)[0];
  const reboundLeader = [...eligible].sort((a, b) => b.rebounds - a.rebounds)[0];

  const candidates = {
    mvp: [...eligible].sort((a, b) => mvpScore(b) - mvpScore(a)).slice(0, 5),
    dpoy: [...eligible].sort((a, b) => dpoyScore(b) - dpoyScore(a)).slice(0, 5),
    roy: rookies.sort((a, b) => royScore(b) - royScore(a)).slice(0, 5),
    sixthMan: benchPlayers.sort((a, b) => sixthManScore(b) - sixthManScore(a)).slice(0, 5),
  };

  const winners = {
    mvp: candidates.mvp[0],
    dpoy: candidates.dpoy[0],
    roy: candidates.roy[0],
    sixthMan: candidates.sixthMan[0],
    scoring: scoringLeader,
    assists: assistLeader,
    rebounding: reboundLeader,
  };

  const awardType: Record<string, string> = {
    mvp: "MVP",
    dpoy: "DPOY",
    roy: "ROY",
    sixthMan: "SIXTH_MAN",
    scoring: "SCORING_LEADER",
    assists: "ASSIST_LEADER",
    rebounding: "REBOUND_LEADER",
  };

  const awardsToCreate: Array<{
    type: string;
    playerId: string;
    playerName: string;
    teamAbbr: string | null;
    teamId: string | null;
    playerOvr: number;
    ppg: number;
    rpg: number;
    apg: number;
  }> = [];

  for (const [key, winner] of Object.entries(winners)) {
    if (!winner) continue;
    awardsToCreate.push({
      type: awardType[key],
      playerId: winner.playerId,
      playerName: winner.name,
      teamAbbr: winner.teamAbbr,
      teamId: winner.teamId,
      playerOvr: winner.overall,
      ppg: avg(winner.points, winner.games),
      rpg: avg(winner.rebounds, winner.games),
      apg: avg(winner.assists, winner.games),
    });
  }

  await db.award.createMany({
    data: awardsToCreate.map((a) => ({
      gameId,
      seasonYear,
      type: a.type,
      playerId: a.playerId,
      teamId: a.teamId,
      playerName: a.playerName,
      teamAbbr: a.teamAbbr,
      playerOvr: a.playerOvr,
      ppg: a.ppg,
      rpg: a.rpg,
      apg: a.apg,
    })),
  });

  return {
    winners: {
      mvp: winners.mvp ? formatWinner(winners.mvp) : null,
      dpoy: winners.dpoy ? formatWinner(winners.dpoy) : null,
      roy: winners.roy ? formatWinner(winners.roy) : null,
      sixthMan: winners.sixthMan ? formatWinner(winners.sixthMan) : null,
      scoringLeader: winners.scoring ? formatWinner(winners.scoring) : null,
      assistLeader: winners.assists ? formatWinner(winners.assists) : null,
      reboundLeader: winners.rebounding ? formatWinner(winners.rebounding) : null,
    },
    candidates,
  };
}

function formatWinner(p: any) {
  const avg = (val: number, games: number) => Math.round((val / Math.max(1, games)) * 10) / 10;
  return {
    playerId: p.playerId,
    name: p.name,
    position: p.position,
    overall: p.overall,
    teamAbbr: p.teamAbbr,
    teamName: p.team?.name,
    teamLogo: p.team?.logo,
    games: p.games,
    ppg: avg(p.points, p.games),
    rpg: avg(p.rebounds, p.games),
    apg: avg(p.assists, p.games),
    spg: avg(p.steals, p.games),
    bpg: avg(p.blocks, p.games),
  };
}
