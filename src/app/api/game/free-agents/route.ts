import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, toPlayerDTO } from "@/lib/game/api-helpers";

// GET /api/game/free-agents — list all free agents (created at offseason)
export async function GET() {
  const game = await getActiveGame();
  if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

  const freeAgents = await db.player.findMany({
    where: { isFreeAgent: true },
    orderBy: [{ overall: "desc" }, { age: "asc" }],
  });

  return NextResponse.json({
    players: freeAgents.map((p) => toPlayerDTO(p)),
  });
}

// POST /api/game/free-agents — sign a free agent
// body: { playerId: string, years: number, salary: number (in $M) }
export async function POST(req: NextRequest) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const body = await req.json();
    const { playerId, years, salary } = body as { playerId: string; years: number; salary: number };

    if (!playerId || !years || !salary) {
      return NextResponse.json({ error: "playerId, years, salary required" }, { status: 400 });
    }
    if (years < 1 || years > 4) {
      return NextResponse.json({ error: "years must be 1-4" }, { status: 400 });
    }
    if (salary < 1 || salary > 50) {
      return NextResponse.json({ error: "salary must be 1-50 ($M)" }, { status: 400 });
    }

    const player = await db.player.findUnique({ where: { id: playerId } });
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }
    if (!player.isFreeAgent) {
      return NextResponse.json({ error: "Player is not a free agent" }, { status: 400 });
    }

    // Sign player to user team
    await db.player.update({
      where: { id: playerId },
      data: {
        teamId: game.teamId,
        isFreeAgent: false,
        yearsLeft: years,
        salary: Math.round(salary * 10),
      },
    });

    // Refresh starters
    await db.player.updateMany({
      where: { teamId: game.teamId },
      data: { isStarter: false },
    });
    const top5 = await db.player.findMany({
      where: { teamId: game.teamId },
      orderBy: { overall: "desc" },
      take: 5,
    });
    for (const p of top5) {
      await db.player.update({ where: { id: p.id }, data: { isStarter: true } });
    }

    return NextResponse.json({
      signed: true,
      message: `${player.name} signed for ${years}yr / $${salary}M`,
    });
  } catch (e) {
    console.error("Error signing free agent:", e);
    return NextResponse.json({ error: "Failed to sign" }, { status: 500 });
  }
}
