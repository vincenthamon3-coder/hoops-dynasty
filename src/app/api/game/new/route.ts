import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createNewGame } from "@/lib/game/api-helpers";

// GET /api/game/new — list all 30 teams for team selection
export async function GET() {
  const teams = await db.team.findMany({
    orderBy: [{ conference: "asc" }, { city: "asc" }],
    include: {
      players: {
        orderBy: { overall: "desc" },
        take: 5,
      },
    },
  });

  const teamList = teams.map((t) => {
    const topOvr = t.players[0]?.overall ?? 0;
    const avgOvr =
      t.players.length > 0
        ? Math.round(t.players.reduce((a, p) => a + p.overall, 0) / t.players.length)
        : 0;
    const totalSalary = t.players.reduce((a, p) => a + p.salary, 0) / 10;
    return {
      id: t.id,
      nbaId: t.nbaId,
      city: t.city,
      name: t.name,
      abbr: t.abbr,
      conference: t.conference,
      division: t.division,
      primaryColor: t.primaryColor,
      accentColor: t.accentColor,
      logo: t.logo,
      topPlayer: t.players[0]?.name ?? "—",
      topOvr,
      avgOvr,
      totalSalary: Math.round(totalSalary * 10) / 10,
    };
  });

  return NextResponse.json({ teams: teamList });
}

// POST /api/game/new — start a new dynasty
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { teamId, name } = body as { teamId?: string; name?: string };

    if (!teamId) {
      return NextResponse.json({ error: "teamId is required" }, { status: 400 });
    }

    const team = await db.team.findUnique({ where: { id: teamId } });
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Delete any previous game (we only support one active dynasty at a time)
    await db.game.deleteMany({});

    const gameName = name?.trim() || `${team.city} ${team.name} Dynasty`;

    const game = await createNewGame(teamId, gameName);

    return NextResponse.json({
      gameId: game.id,
      teamId,
      teamAbbr: team.abbr,
      name: gameName,
      seasonYear: game.seasonYear,
    });
  } catch (e) {
    console.error("Error creating game:", e);
    return NextResponse.json({ error: "Failed to create game" }, { status: 500 });
  }
}
