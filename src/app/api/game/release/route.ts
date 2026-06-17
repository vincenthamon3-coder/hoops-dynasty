import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, toPlayerDTO } from "@/lib/game/api-helpers";

// POST /api/game/release — release a player to free agency
// body: { playerId: string }
export async function POST(req: NextRequest) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const body = await req.json();
    const { playerId } = body as { playerId: string };

    if (!playerId) {
      return NextResponse.json({ error: "playerId required" }, { status: 400 });
    }

    const player = await db.player.findUnique({ where: { id: playerId } });
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }
    if (player.teamId !== game.teamId) {
      return NextResponse.json({ error: "Player is not on your team" }, { status: 400 });
    }

    await db.player.update({
      where: { id: playerId },
      data: {
        teamId: null,
        isFreeAgent: true,
        isStarter: false,
        yearsLeft: 0,
      },
    });

    return NextResponse.json({
      released: true,
      message: `${player.name} released to free agency.`,
    });
  } catch (e) {
    console.error("Error releasing player:", e);
    return NextResponse.json({ error: "Failed to release" }, { status: 500 });
  }
}
