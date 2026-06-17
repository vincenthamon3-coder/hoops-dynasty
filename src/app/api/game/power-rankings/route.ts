import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, teamStrength } from "@/lib/game/api-helpers";

// GET /api/game/power-rankings?week=N — returns power rankings for given week (or current)
export async function GET(req: Request) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const url = new URL(req.url);
    const weekParam = url.searchParams.get("week");
    const week = weekParam ? parseInt(weekParam) : Math.max(1, game.currentWeek - 1);

    const rankings = await db.powerRanking.findMany({
      where: { gameId: game.id, seasonYear: game.seasonYear, week },
      include: { team: true },
      orderBy: { rank: "asc" },
    });

    // If no rankings exist for this week yet, compute them on the fly
    if (rankings.length === 0) {
      await computePowerRankings(game.id, game.seasonYear, week);
      const refreshed = await db.powerRanking.findMany({
        where: { gameId: game.id, seasonYear: game.seasonYear, week },
        include: { team: true },
        orderBy: { rank: "asc" },
      });
      return NextResponse.json({
        week,
        rankings: refreshed.map((r) => ({
          rank: r.rank,
          teamId: r.teamId,
          abbr: r.team.abbr,
          city: r.team.city,
          name: r.team.name,
          logo: r.team.logo,
          color: r.team.primaryColor,
          conference: r.team.conference,
          score: Math.round(r.score * 10) / 10,
          winPct: Math.round(r.winPct * 1000) / 10,
          teamStrength: Math.round(r.teamStrength * 10) / 10,
          recentForm: Math.round(r.recentForm * 1000) / 10,
          isUser: r.teamId === game.teamId,
        })),
      });
    }

    return NextResponse.json({
      week,
      rankings: rankings.map((r) => ({
        rank: r.rank,
        teamId: r.teamId,
        abbr: r.team.abbr,
        city: r.team.city,
        name: r.team.name,
        logo: r.team.logo,
        color: r.team.primaryColor,
        conference: r.team.conference,
        score: Math.round(r.score * 10) / 10,
        winPct: Math.round(r.winPct * 1000) / 10,
        teamStrength: Math.round(r.teamStrength * 10) / 10,
        recentForm: Math.round(r.recentForm * 1000) / 10,
        isUser: r.teamId === game.teamId,
      })),
    });
  } catch (e) {
    console.error("Error in power-rankings GET:", e);
    return NextResponse.json({ error: "Failed to load power rankings" }, { status: 500 });
  }
}

// POST /api/game/power-rankings — recompute for the latest played week
export async function POST() {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const week = Math.max(1, game.currentWeek - 1);
    await computePowerRankings(game.id, game.seasonYear, week);

    return NextResponse.json({ computed: true, week });
  } catch (e) {
    console.error("Error in power-rankings POST:", e);
    return NextResponse.json({ error: "Failed to compute power rankings" }, { status: 500 });
  }
}

// Shared function that computes power rankings for a given week
export async function computePowerRankings(gameId: string, seasonYear: number, week: number) {
  // Delete existing for this week (in case we recompute)
  await db.powerRanking.deleteMany({
    where: { gameId, seasonYear, week },
  });

  const teams = await db.team.findMany({
    include: {
      players: { where: { isFreeAgent: false } },
    },
  });

  const standings = await db.seasonStanding.findMany({
    where: { gameId, seasonYear },
  });

  // Recent form: last 5 games results (need to look at GameMatch history)
  const recentMatches = await db.gameMatch.findMany({
    where: { gameId, seasonYear, played: true, week: { lte: week } },
    orderBy: { week: "desc" },
  });

  // Build per-team recent form (last 5 games win %)
  const recentByTeam = new Map<string, { wins: number; games: number }>();
  for (const team of teams) {
    const teamMatches = recentMatches
      .filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id)
      .slice(0, 5);
    let wins = 0;
    for (const m of teamMatches) {
      const isHome = m.homeTeamId === team.id;
      const teamScore = isHome ? m.homeScore : m.awayScore;
      const oppScore = isHome ? m.awayScore : m.homeScore;
      if (teamScore > oppScore) wins++;
    }
    recentByTeam.set(team.id, { wins, games: teamMatches.length });
  }

  const rows: Array<{
    teamId: string;
    winPct: number;
    teamStrengthScore: number;
    recentForm: number;
    score: number;
  }> = [];

  for (const team of teams) {
    const standing = standings.find((s) => s.teamId === team.id);
    const total = (standing?.wins ?? 0) + (standing?.losses ?? 0);
    const winPct = total > 0 ? (standing?.wins ?? 0) / total : 0;
    const strength = teamStrength(team.players);
    const recent = recentByTeam.get(team.id);
    const recentForm = recent && recent.games > 0 ? recent.wins / recent.games : winPct;

    // Composite score: weighted mix
    const score = winPct * 60 + (strength / 99) * 30 + recentForm * 10;

    rows.push({
      teamId: team.id,
      winPct,
      teamStrengthScore: strength,
      recentForm,
      score,
    });
  }

  rows.sort((a, b) => b.score - a.score);

  await db.powerRanking.createMany({
    data: rows.map((r, i) => ({
      gameId,
      seasonYear,
      week,
      teamId: r.teamId,
      rank: i + 1,
      winPct: r.winPct,
      teamStrength: r.teamStrengthScore,
      recentForm: r.recentForm,
      score: r.score,
    })),
  });
}
