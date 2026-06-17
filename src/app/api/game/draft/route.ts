import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame, toPlayerDTO } from "@/lib/game/api-helpers";
import { generateDraftClass, playerDevelopment, type DraftProspect } from "@/lib/game/engine";

// GET /api/game/draft — returns the current draft class + user's draft position
export async function GET() {
  const game = await getActiveGame();
  if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

  // Generate a draft class based on the upcoming draft year
  // Use game.seasonYear as the season that just ended (draft happens at offseason of seasonYear)
  const seed = game.seasonYear * 7919 + game.id.length;
  const prospects = generateDraftClass(seed, 60);

  // Determine user's draft pick (based on last season standings — worst teams pick first)
  // For simplicity: if user team didn't make playoffs, they pick near the top; otherwise 15-30
  const standings = await db.seasonStanding.findMany({
    where: { gameId: game.id, seasonYear: game.seasonYear },
    include: { team: true },
  });

  const allRows = standings
    .map((s) => ({
      teamId: s.teamId,
      wins: s.wins,
      losses: s.losses,
      isUser: s.teamId === game.teamId,
      madePlayoffs: false, // will set later
    }))
    .sort((a, b) => {
      // Worst record first
      const aPct = a.wins / Math.max(1, a.wins + a.losses);
      const bPct = b.wins / Math.max(1, b.wins + b.losses);
      return aPct - bPct;
    });

  // Determine if user made playoffs (top 8 in conference)
  const userStanding = standings.find((s) => s.teamId === game.teamId);
  const userConf = userStanding?.team.conference;
  const confRows = standings
    .filter((s) => s.team.conference === userConf)
    .sort((a, b) => {
      const aPct = a.wins / Math.max(1, a.wins + a.losses);
      const bPct = b.wins / Math.max(1, b.wins + b.losses);
      return bPct - aPct;
    });
  const userSeedInConf = confRows.findIndex((s) => s.teamId === game.teamId) + 1;
  const madePlayoffs = userSeedInConf <= 8;

  // If made playoffs, pick based on how far they got (champ picks 30, etc.)
  // Simplified: if user won championship, they pick 30; if made finals, 29; conf finals, 27-28; etc.
  let userPick = 1;
  if (madePlayoffs) {
    const champion = await db.champion.findUnique({
      where: { gameId_seasonYear: { gameId: game.id, seasonYear: game.seasonYear } },
    });
    if (champion?.teamId === game.teamId) {
      userPick = 30; // champ picks last in round 1
    } else {
      userPick = 20 + Math.floor(Math.random() * 10);
    }
  } else {
    // Pick by worst record (1-14 lottery)
    userPick = allRows.findIndex((r) => r.teamId === game.teamId) + 1;
  }

  // Check if user already picked
  const existingPick = await db.draftPick.findFirst({
    where: { gameId: game.id, seasonYear: game.seasonYear, teamId: game.teamId },
  });

  return NextResponse.json({
    prospects: prospects.map((p) => ({
      ...p,
      id: undefined,
    })),
    userPick,
    madePlayoffs,
    alreadyPicked: !!existingPick,
    pickedPlayer: existingPick
      ? { name: existingPick.playerName, ovr: existingPick.playerOvr }
      : null,
  });
}

// POST /api/game/draft — make a draft pick
// body: { prospectIndex: number } — index into the draft class (0 = top prospect)
export async function POST(req: NextRequest) {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    const body = await req.json();
    const { prospectIndex } = body as { prospectIndex: number };

    if (typeof prospectIndex !== "number" || prospectIndex < 0) {
      return NextResponse.json({ error: "prospectIndex required" }, { status: 400 });
    }

    // Check if already drafted
    const existing = await db.draftPick.findFirst({
      where: { gameId: game.id, seasonYear: game.seasonYear, teamId: game.teamId },
    });
    if (existing) {
      return NextResponse.json({ error: "Already drafted this year" }, { status: 400 });
    }

    // Generate the draft class (deterministic) and pick the player
    const seed = game.seasonYear * 7919 + game.id.length;
    const prospects = generateDraftClass(seed, 60);
    if (prospectIndex >= prospects.length) {
      return NextResponse.json({ error: "Invalid prospect index" }, { status: 400 });
    }
    const prospect: DraftProspect = prospects[prospectIndex];

    // Create the player on the user's team
    const newPlayer = await db.player.create({
      data: {
        teamId: game.teamId,
        name: prospect.name,
        position: prospect.position,
        age: prospect.age,
        height: prospect.height,
        jersey: 0,
        overall: prospect.ovr,
        insideScoring: prospect.inside,
        outsideScoring: prospect.outside,
        athleticism: prospect.ath,
        playmaking: prospect.play,
        defending: prospect.def,
        rebounding: prospect.reb,
        salary: 25, // rookie scale ~2.5M
        yearsLeft: 4, // rookie contract
        isFreeAgent: false,
        isStarter: false,
      },
    });

    // Record the draft pick
    await db.draftPick.create({
      data: {
        gameId: game.id,
        seasonYear: game.seasonYear,
        round: 1,
        pickNumber: 1, // user's actual pick number not strictly tracked
        teamId: game.teamId,
        playerId: newPlayer.id,
        playerName: newPlayer.name,
        playerOvr: newPlayer.overall,
      },
    });

    // Re-evaluate starters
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
      picked: true,
      player: toPlayerDTO(newPlayer, await db.team.findUnique({ where: { id: game.teamId } }) ?? undefined),
    });
  } catch (e) {
    console.error("Error in draft:", e);
    return NextResponse.json({ error: "Failed to make draft pick" }, { status: 500 });
  }
}
