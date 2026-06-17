import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveGame } from "@/lib/game/api-helpers";
import { generateSchedule as genSchedule, playerDevelopment } from "@/lib/game/engine";
import { transformPlayerName } from "@/lib/nba/name-transformer";

// POST /api/game/advance-season — advance to next season
// - applies player development (rating changes based on age)
// - ages every player by 1 year
// - decreases yearsLeft on contracts (becomes FA when 0)
// - generates new free agents
// - regenerates schedule and standings for new season
export async function POST() {
  try {
    const game = await getActiveGame();
    if (!game) return NextResponse.json({ error: "No active game" }, { status: 404 });

    // Make sure playoffs were completed for current season
    const champ = await db.champion.findUnique({
      where: { gameId_seasonYear: { gameId: game.id, seasonYear: game.seasonYear } },
    });
    if (!champ) {
      return NextResponse.json({
        error: "Playoffs not completed for current season. Simulate playoffs first.",
      }, { status: 400 });
    }

    const newSeasonYear = game.seasonYear + 1;

    // Get user team wins for development
    const userStanding = await db.seasonStanding.findUnique({
      where: { gameId_teamId_seasonYear: { gameId: game.id, teamId: game.teamId, seasonYear: game.seasonYear } },
    });
    const userWins = userStanding?.wins ?? 0;

    // Process all players (age, develop, contract expiry)
    const allPlayers = await db.player.findMany();
    let seed = Date.now();
    for (const p of allPlayers) {
      const newAge = p.age + 1;
      const devSeed = seed + p.id.length * 17 + p.overall;
      // Only apply development to non-FA, non-drafted-this-year players
      const delta = p.isFreeAgent ? 0 : playerDevelopment(
        { age: p.age, overall: p.overall, isStarter: p.isStarter },
        p.teamId === game.teamId ? userWins : 41, // assume .500 for AI teams
        devSeed
      );
      const newOvr = Math.max(50, Math.min(99, p.overall + delta));
      const newYearsLeft = Math.max(0, p.yearsLeft - 1);

      if (newYearsLeft === 0 && p.teamId) {
        // Becomes a free agent
        await db.player.update({
          where: { id: p.id },
          data: {
            age: newAge,
            overall: newOvr,
            insideScoring: Math.max(40, p.insideScoring + Math.round(delta * 0.6)),
            outsideScoring: Math.max(40, p.outsideScoring + Math.round(delta * 0.6)),
            athleticism: Math.max(40, p.athleticism + Math.round(delta * 0.4)),
            playmaking: Math.max(40, p.playmaking + Math.round(delta * 0.5)),
            defending: Math.max(40, p.defending + Math.round(delta * 0.4)),
            rebounding: Math.max(40, p.rebounding + Math.round(delta * 0.4)),
            yearsLeft: 0,
            teamId: null,
            isFreeAgent: true,
            isStarter: false,
            salary: Math.max(15, Math.round((newOvr * 0.55) * 10)), // expected market salary
          },
        });
      } else {
        await db.player.update({
          where: { id: p.id },
          data: {
            age: newAge,
            overall: newOvr,
            insideScoring: Math.max(40, p.insideScoring + Math.round(delta * 0.6)),
            outsideScoring: Math.max(40, p.outsideScoring + Math.round(delta * 0.6)),
            athleticism: Math.max(40, p.athleticism + Math.round(delta * 0.4)),
            playmaking: Math.max(40, p.playmaking + Math.round(delta * 0.5)),
            defending: Math.max(40, p.defending + Math.round(delta * 0.4)),
            rebounding: Math.max(40, p.rebounding + Math.round(delta * 0.4)),
            yearsLeft: newYearsLeft,
          },
        });
      }
      seed += 1;
    }

    // Retire very old, very low-rated players (age >= 38 AND ovr < 73)
    // They become free agents and disappear from the league effectively
    const retirees = await db.player.findMany({
      where: { age: { gte: 38 }, overall: { lt: 73 } },
    });
    for (const r of retirees) {
      await db.player.delete({ where: { id: r.id } });
    }

    // Generate new free agents (veterans + young prospects) for offseason
    const newFASeed = newSeasonYear * 31337;
    const rng = (s: number) => {
      let x = s % 2147483647;
      if (x <= 0) x += 2147483646;
      return () => {
        x = (x * 16807) % 2147483647;
        return (x - 1) / 2147483646;
      };
    };
    const r = rng(newFASeed);
    const firstNames = ["Marcus", "Tariq", "Devon", "Antoine", "Will", "Imani", "Jaime", "Kwame", "Andre", "Bryson"];
    const lastNames = ["Whitmore", "Sutton", "Bright", "Felder", "Hooks", "Drummond", "Cage", "Pellew", "Fairchild", "Mosely"];
    for (let i = 0; i < 20; i++) {
      const ovr = 65 + Math.floor(r() * 14); // 65-78
      const age = 24 + Math.floor(r() * 12); // 24-35
      const positions = ["PG", "SG", "SF", "PF", "C"];
      const pos = positions[Math.floor(r() * positions.length)];
      const name = `${firstNames[Math.floor(r() * firstNames.length)]} ${lastNames[Math.floor(r() * lastNames.length)]}`;
      const safeName = transformPlayerName(name);
      await db.player.create({
        data: {
          name: safeName,
          position: pos,
          age,
          height: "6-6",
          jersey: 0,
          overall: ovr,
          insideScoring: Math.max(50, ovr - 5 + Math.floor(r() * 10)),
          outsideScoring: Math.max(50, ovr - 5 + Math.floor(r() * 10)),
          athleticism: Math.max(50, ovr - 5 + Math.floor(r() * 10)),
          playmaking: Math.max(40, ovr - 8 + Math.floor(r() * 12)),
          defending: Math.max(50, ovr - 5 + Math.floor(r() * 10)),
          rebounding: Math.max(40, ovr - 8 + Math.floor(r() * 12)),
          salary: Math.max(15, Math.round(ovr * 0.4 * 10)),
          yearsLeft: 0,
          isFreeAgent: true,
          isStarter: false,
        },
      });
    }

    // Re-evaluate starters for all teams
    const teams = await db.team.findMany();
    for (const t of teams) {
      const roster = await db.player.findMany({
        where: { teamId: t.id, isFreeAgent: false },
        orderBy: { overall: "desc" },
        take: 5,
      });
      await db.player.updateMany({
        where: { teamId: t.id },
        data: { isStarter: false },
      });
      for (const p of roster) {
        await db.player.update({ where: { id: p.id }, data: { isStarter: true } });
      }
    }

    // Clear schedule for new season (delete old GameMatch rows that were for prev season)
    await db.gameMatch.deleteMany({
      where: { gameId: game.id, seasonYear: game.seasonYear },
    });

    // Initialize new standings for all 30 teams
    for (const t of teams) {
      await db.seasonStanding.create({
        data: {
          gameId: game.id,
          teamId: t.id,
          seasonYear: newSeasonYear,
          wins: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          streak: 0,
        },
      });
    }

    // Generate new schedule
    const schedule = genSchedule(
      teams.map((t) => ({ id: t.id, conference: t.conference })),
      newSeasonYear,
      newSeasonYear * 104729
    );
    for (const m of schedule) {
      await db.gameMatch.create({
        data: {
          gameId: game.id,
          seasonYear: newSeasonYear,
          week: m.week,
          homeTeamId: m.homeId,
          awayTeamId: m.awayId,
          homeScore: 0,
          awayScore: 0,
          played: false,
        },
      });
    }

    // Update game state to new season
    await db.game.update({
      where: { id: game.id },
      data: {
        seasonYear: newSeasonYear,
        currentWeek: 1,
        gamesPlayed: 0,
      },
    });

    return NextResponse.json({
      advanced: true,
      newSeasonYear,
      retireesCount: retirees.length,
    });
  } catch (e) {
    console.error("Error advancing season:", e);
    return NextResponse.json({ error: "Failed to advance season" }, { status: 500 });
  }
}
