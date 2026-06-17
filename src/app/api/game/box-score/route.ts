import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame } from "@/lib/game/api-helpers";

// GET /api/game/box-score?matchId=xxx — returns full box score for a played match
export async function GET(req: NextRequest) {
  try {
    const matchId = req.nextUrl.searchParams.get("matchId");
    if (!matchId) {
      return NextResponse.json({ error: "matchId required" }, { status: 400 });
    }

    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const match = await db.gameMatch.findUnique({
      where: { id: matchId },
      include: { homeTeam: true, awayTeam: true },
    });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    if (!match.played) {
      return NextResponse.json({ error: "Match not played yet" }, { status: 400 });
    }

    const stats = await db.playerGameStat.findMany({
      where: { matchId },
      include: { player: true },
      orderBy: [{ points: "desc" }],
    });

    const homeStats = stats
      .filter((s) => s.teamId === match.homeTeamId)
      .map((s) => ({
        playerId: s.playerId,
        name: s.player.name,
        position: s.player.position,
        overall: s.player.overall,
        isStarter: s.isStarter,
        minutes: s.minutes,
        points: s.points,
        rebounds: s.rebounds,
        assists: s.assists,
        steals: s.steals,
        blocks: s.blocks,
        turnovers: s.turnovers,
        fgMade: s.fgMade,
        fgAttempted: s.fgAttempted,
        tpMade: s.tpMade,
        tpAttempted: s.tpAttempted,
        fgPct: s.fgAttempted > 0 ? Math.round((s.fgMade / s.fgAttempted) * 1000) / 10 : 0,
        tpPct: s.tpAttempted > 0 ? Math.round((s.tpMade / s.tpAttempted) * 1000) / 10 : 0,
      }));

    const awayStats = stats
      .filter((s) => s.teamId === match.awayTeamId)
      .map((s) => ({
        playerId: s.playerId,
        name: s.player.name,
        position: s.player.position,
        overall: s.player.overall,
        isStarter: s.isStarter,
        minutes: s.minutes,
        points: s.points,
        rebounds: s.rebounds,
        assists: s.assists,
        steals: s.steals,
        blocks: s.blocks,
        turnovers: s.turnovers,
        fgMade: s.fgMade,
        fgAttempted: s.fgAttempted,
        tpMade: s.tpMade,
        tpAttempted: s.tpAttempted,
        fgPct: s.fgAttempted > 0 ? Math.round((s.fgMade / s.fgAttempted) * 1000) / 10 : 0,
        tpPct: s.tpAttempted > 0 ? Math.round((s.tpMade / s.tpAttempted) * 1000) / 10 : 0,
      }));

    // Team totals
    const totals = (arr: typeof homeStats) => arr.reduce(
      (a, p) => ({
        points: a.points + p.points,
        rebounds: a.rebounds + p.rebounds,
        assists: a.assists + p.assists,
        steals: a.steals + p.steals,
        blocks: a.blocks + p.blocks,
        fgMade: a.fgMade + p.fgMade,
        fgAttempted: a.fgAttempted + p.fgAttempted,
        tpMade: a.tpMade + p.tpMade,
        tpAttempted: a.tpAttempted + p.tpAttempted,
      }),
      { points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, fgMade: 0, fgAttempted: 0, tpMade: 0, tpAttempted: 0 }
    );

    return NextResponse.json({
      match: {
        id: match.id,
        week: match.week,
        seasonYear: match.seasonYear,
        homeTeam: {
          abbr: match.homeTeam.abbr,
          city: match.homeTeam.city,
          name: match.homeTeam.name,
          logo: match.homeTeam.logo,
          color: match.homeTeam.primaryColor,
          score: match.homeScore,
        },
        awayTeam: {
          abbr: match.awayTeam.abbr,
          city: match.awayTeam.city,
          name: match.awayTeam.name,
          logo: match.awayTeam.logo,
          color: match.awayTeam.primaryColor,
          score: match.awayScore,
        },
      },
      homeStats,
      awayStats,
      homeTotals: totals(homeStats),
      awayTotals: totals(awayStats),
    });
  } catch (e) {
    console.error("Error in box-score:", e);
    return NextResponse.json({ error: "Failed to load box score" }, { status: 500 });
  }
}
