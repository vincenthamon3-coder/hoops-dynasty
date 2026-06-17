import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, toPlayerDTO } from "@/lib/game/api-helpers";
import { playerValue, evaluateTradeForAI } from "@/lib/game/engine";

// GET /api/game/trade — returns all players on other teams (trade targets)
export async function GET() {
  const game = await getActiveGame();
  if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

  const players = await db.player.findMany({
    where: { teamId: { not: game.teamId }, isFreeAgent: false },
    include: { team: true },
    orderBy: [{ overall: "desc" }, { name: "asc" }],
  });

  const list = players.map((p) => ({
    ...toPlayerDTO(p, p.team),
    value: Math.round(playerValue({ age: p.age, overall: p.overall, salary: p.salary / 10, yearsLeft: p.yearsLeft }) * 10) / 10,
  }));

  return NextResponse.json({ players: list });
}

// POST /api/game/trade — propose a trade
// body: { give: string[] (player ids from user team), receive: string[] (player ids from other team) }
export async function POST(req: NextRequest) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const body = await req.json();
    const { give, receive } = body as { give: string[]; receive: string[] };

    if (!Array.isArray(give) || !Array.isArray(receive) || give.length === 0 || receive.length === 0) {
      return NextResponse.json({ error: "give and receive must be non-empty arrays of player ids" }, { status: 400 });
    }

    // Validate: all give players must be on user team, all receive must be on same other team
    const givePlayers = await db.player.findMany({ where: { id: { in: give } }, include: { team: true } });
    const receivePlayers = await db.player.findMany({ where: { id: { in: receive } }, include: { team: true } });

    if (givePlayers.length !== give.length) {
      return NextResponse.json({ error: "Some players in `give` not found" }, { status: 400 });
    }
    if (receivePlayers.length !== receive.length) {
      return NextResponse.json({ error: "Some players in `receive` not found" }, { status: 400 });
    }

    // Verify give players are user team's
    if (givePlayers.some((p) => p.teamId !== game.teamId)) {
      return NextResponse.json({ error: "Some `give` players are not on your team" }, { status: 400 });
    }

    // Verify receive players are all on the same other team
    const receiverTeamId = receivePlayers[0].teamId;
    if (receiverTeamId === game.teamId) {
      return NextResponse.json({ error: "Cannot trade with yourself" }, { status: 400 });
    }
    if (receivePlayers.some((p) => p.teamId !== receiverTeamId)) {
      return NextResponse.json({ error: "All `receive` players must be on the same team" }, { status: 400 });
    }

    // AI evaluates trade
    const aiGivesValue = receivePlayers.map((p) => playerValue({ age: p.age, overall: p.overall, salary: p.salary / 10, yearsLeft: p.yearsLeft }));
    const aiGetsValue = givePlayers.map((p) => playerValue({ age: p.age, overall: p.overall, salary: p.salary / 10, yearsLeft: p.yearsLeft }));
    const accepted = evaluateTradeForAI(aiGetsValue, aiGivesValue, Date.now());

    if (!accepted) {
      return NextResponse.json({
        accepted: false,
        message: "Trade rejected by the other team. Try offering more value.",
      });
    }

    // Execute trade: swap teamId
    const receiverTeam = receivePlayers[0].team;
    await db.player.updateMany({
      where: { id: { in: give } },
      data: { teamId: receiverTeamId },
    });
    await db.player.updateMany({
      where: { id: { in: receive } },
      data: { teamId: game.teamId },
    });

    // Reset starter flags for affected teams (will be re-evaluated by user via roster mgmt)
    await db.player.updateMany({
      where: { teamId: game.teamId },
      data: { isStarter: false },
    });
    await db.player.updateMany({
      where: { teamId: receiverTeamId },
      data: { isStarter: false },
    });

    // Mark top 5 by overall as starters
    const userRoster = await db.player.findMany({
      where: { teamId: game.teamId },
      orderBy: { overall: "desc" },
      take: 5,
    });
    for (const p of userRoster) {
      await db.player.update({ where: { id: p.id }, data: { isStarter: true } });
    }
    const otherRoster = await db.player.findMany({
      where: { teamId: receiverTeamId },
      orderBy: { overall: "desc" },
      take: 5,
    });
    for (const p of otherRoster) {
      await db.player.update({ where: { id: p.id }, data: { isStarter: true } });
    }

    // Log the trade
    await db.trade.create({
      data: {
        gameId: game.id,
        seasonYear: game.seasonYear,
        initiatorId: game.teamId,
        receiverId: receiverTeamId,
        initiatorGets: JSON.stringify(receive),
        receiverGets: JSON.stringify(give),
        approved: true,
      },
    });

    // Return updated user roster
    const userTeam = await db.team.findUnique({
      where: { id: game.teamId },
      include: { players: { orderBy: [{ isStarter: "desc" }, { overall: "desc" }] } },
    });

    return NextResponse.json({
      accepted: true,
      message: `Trade accepted! ${receiverTeam.city} ${receiverTeam.name} accepts your offer.`,
      roster: userTeam?.players.map((p) => toPlayerDTO(p, userTeam!)) ?? [],
    });
  } catch (e) {
    console.error("Error in trade:", e);
    return NextResponse.json({ error: "Failed to process trade" }, { status: 500 });
  }
}
