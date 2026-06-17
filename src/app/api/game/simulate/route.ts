import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, simulateAndPersistMatch } from "@/lib/game/api-helpers";

// POST /api/game/simulate — simulate one week, multiple weeks, or rest of regular season
// body: { weeks?: number, restOfSeason?: boolean }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { weeks, restOfSeason } = body as { weeks?: number; restOfSeason?: boolean };

    const game = await getActiveGame();
    if (!game) {
      return NextResponse.json({ error: "No active game" }, { status: 404 });
    }

    const totalWeeks = 26;
    const targetWeek = restOfSeason
      ? totalWeeks
      : Math.min(totalWeeks, game.currentWeek + (weeks ?? 1) - 1);

    if (game.currentWeek > totalWeeks) {
      return NextResponse.json({
        message: "Regular season is over. Advance to playoffs.",
        advanced: false,
      });
    }

    // Cache all teams and players to avoid N+1 queries
    const teams = await db.team.findMany();
    const teamMap = new Map(teams.map((t) => [t.id, t]));
    const players = await db.player.findMany({ where: { isFreeAgent: false } });
    const playersByTeam = new Map<string, typeof players>();
    for (const p of players) {
      if (!p.teamId) continue;
      if (!playersByTeam.has(p.teamId)) playersByTeam.set(p.teamId, []);
      playersByTeam.get(p.teamId)!.push(p);
    }

    // Find unplayed matches in the target week range
    const matchesToSim = await db.gameMatch.findMany({
      where: {
        gameId: game.id,
        seasonYear: game.seasonYear,
        week: { gte: game.currentWeek, lte: targetWeek },
        played: false,
      },
    });

    let seed = Date.now();
    let playedCount = 0;
    const userTeamId = game.teamId;
    const userResults: Array<{
      week: number;
      oppAbbr: string;
      oppCity: string;
      oppName: string;
      oppLogo: string;
      oppColor: string;
      userScore: number;
      oppScore: number;
      isHome: boolean;
      won: boolean;
    }> = [];

    for (const m of matchesToSim) {
      const home = teamMap.get(m.homeTeamId);
      const away = teamMap.get(m.awayTeamId);
      const homePlayers = playersByTeam.get(m.homeTeamId) ?? [];
      const awayPlayers = playersByTeam.get(m.awayTeamId) ?? [];
      if (!home || !away) continue;

      const result = await simulateAndPersistMatch(
        game.id,
        game.seasonYear,
        m.week,
        m.id,
        home,
        away,
        homePlayers,
        awayPlayers,
        seed + m.week * 13 + playedCount
      );
      seed += 1;
      playedCount++;

      // Track user team results
      const isUserHome = m.homeTeamId === userTeamId;
      const isUserAway = m.awayTeamId === userTeamId;
      if (isUserHome || isUserAway) {
        const userScore = isUserHome ? result.home.score : result.away.score;
        const oppScore = isUserHome ? result.away.score : result.home.score;
        const oppTeam = isUserHome ? away : home;
        const won = userScore > oppScore;
        userResults.push({
          week: m.week,
          oppAbbr: oppTeam.abbr,
          oppCity: oppTeam.city,
          oppName: oppTeam.name,
          oppLogo: oppTeam.logo,
          oppColor: oppTeam.primaryColor,
          userScore,
          oppScore,
          isHome: isUserHome,
          won,
        });
      }
    }

    // Update game week
    const newWeek = Math.min(totalWeeks + 1, targetWeek + 1);
    await db.game.update({
      where: { id: game.id },
      data: {
        currentWeek: newWeek,
        gamesPlayed: game.gamesPlayed + playedCount,
      },
    });

    return NextResponse.json({
      advanced: true,
      playedCount,
      newWeek,
      userResults,
      regularSeasonOver: newWeek > totalWeeks,
    });
  } catch (e) {
    console.error("Error simulating:", e);
    return NextResponse.json({ error: "Failed to simulate" }, { status: 500 });
  }
}
