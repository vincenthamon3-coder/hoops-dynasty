import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame } from "@/lib/game/api-helpers";

// GET /api/game/leaders — returns league leaders in PPG, RPG, APG, SPG, BPG for current season
export async function GET(req: NextRequest) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const stats = await db.playerGameStat.findMany({
      where: { gameId: game.id, seasonYear: game.seasonYear },
      include: { player: { include: { team: true } } },
    });

    // Aggregate per player
    const byPlayer = new Map<string, {
      playerId: string;
      name: string;
      position: string;
      overall: number;
      teamAbbr: string;
      teamCity: string;
      teamName: string;
      teamLogo: string;
      teamColor: string;
      games: number;
      points: number;
      rebounds: number;
      assists: number;
      steals: number;
      blocks: number;
      fgMade: number;
      fgAttempted: number;
      tpMade: number;
      tpAttempted: number;
    }>();

    for (const s of stats) {
      const pid = s.playerId;
      if (!byPlayer.has(pid)) {
        byPlayer.set(pid, {
          playerId: pid,
          name: s.player.name,
          position: s.player.position,
          overall: s.player.overall,
          teamAbbr: s.player.team?.abbr ?? "FA",
          teamCity: s.player.team?.city ?? "",
          teamName: s.player.team?.name ?? "",
          teamLogo: s.player.team?.logo ?? "🏀",
          teamColor: s.player.team?.primaryColor ?? "#666",
          games: 0,
          points: 0,
          rebounds: 0,
          assists: 0,
          steals: 0,
          blocks: 0,
          fgMade: 0,
          fgAttempted: 0,
          tpMade: 0,
          tpAttempted: 0,
        });
      }
      const p = byPlayer.get(pid)!;
      p.games += 1;
      p.points += s.points;
      p.rebounds += s.rebounds;
      p.assists += s.assists;
      p.steals += s.steals;
      p.blocks += s.blocks;
      p.fgMade += s.fgMade;
      p.fgAttempted += s.fgAttempted;
      p.tpMade += s.tpMade;
      p.tpAttempted += s.tpAttempted;
    }

    // Filter players with at least 5 games played
    const eligible = Array.from(byPlayer.values()).filter((p) => p.games >= 5);

    const avg = (val: number, games: number) => Math.round((val / Math.max(1, games)) * 10) / 10;

    const fmt = (p: typeof eligible[number]) => ({
      playerId: p.playerId,
      name: p.name,
      position: p.position,
      overall: p.overall,
      teamAbbr: p.teamAbbr,
      teamCity: p.teamCity,
      teamName: p.teamName,
      teamLogo: p.teamLogo,
      teamColor: p.teamColor,
      games: p.games,
      ppg: avg(p.points, p.games),
      rpg: avg(p.rebounds, p.games),
      apg: avg(p.assists, p.games),
      spg: avg(p.steals, p.games),
      bpg: avg(p.blocks, p.games),
      fgPct: p.fgAttempted > 0 ? Math.round((p.fgMade / p.fgAttempted) * 1000) / 10 : 0,
      tpPct: p.tpAttempted > 0 ? Math.round((p.tpMade / p.tpAttempted) * 1000) / 10 : 0,
    });

    const sortBy = (key: "ppg" | "rpg" | "apg" | "spg" | "bpg") =>
      [...eligible].map(fmt).sort((a, b) => b[key] - a[key]).slice(0, 15);

    return NextResponse.json({
      seasonYear: game.seasonYear,
      userTeamId: game.teamId,
      scoring: sortBy("ppg"),
      rebounding: sortBy("rpg"),
      assists: sortBy("apg"),
      steals: sortBy("spg"),
      blocks: sortBy("bpg"),
    });
  } catch (e) {
    console.error("Error in leaders:", e);
    return NextResponse.json({ error: "Failed to load leaders" }, { status: 500 });
  }
}
