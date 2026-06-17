import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getActiveGame,
  toPlayerDTO,
  type GameStateDTO,
  type StandingRowDTO,
  type ScheduleItemDTO,
} from "@/lib/game/api-helpers";

// GET /api/game/state — return the full game state for the dashboard
export async function GET() {
  const game = await getActiveGame();
  if (!game) {
    return NextResponse.json({ error: "No active game" }, { status: 404 });
  }

  // Load user team with roster
  const userTeam = await db.team.findUnique({
    where: { id: game.teamId },
    include: {
      players: { orderBy: [{ isStarter: "desc" }, { overall: "desc" }] },
    },
  });
  if (!userTeam) {
    return NextResponse.json({ error: "User team not found" }, { status: 404 });
  }

  // All standings for this season
  const standings = await db.seasonStanding.findMany({
    where: { gameId: game.id, seasonYear: game.seasonYear },
    include: { team: true },
  });

  const allTeams = await db.team.findMany();

  // Build standing rows
  const buildRows = (conference: string): StandingRowDTO[] => {
    const rows = standings
      .filter((s) => s.team.conference === conference)
      .map((s) => ({
        teamId: s.teamId,
        abbr: s.team.abbr,
        city: s.team.city,
        name: s.team.name,
        conference: s.team.conference,
        division: s.team.division,
        wins: s.wins,
        losses: s.losses,
        pointsFor: s.pointsFor,
        pointsAgainst: s.pointsAgainst,
        streak: s.streak,
        playoffsSeed: s.playoffsSeed,
        primaryColor: s.team.primaryColor,
        logo: s.team.logo,
        isUser: s.teamId === userTeam.id,
      }));

    // Sort by win% then point differential
    rows.sort((a, b) => {
      const aPct = a.wins / Math.max(1, a.wins + a.losses);
      const bPct = b.wins / Math.max(1, b.wins + b.losses);
      if (bPct !== aPct) return bPct - aPct;
      return (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst);
    });
    // Assign seeds
    rows.forEach((r, i) => { r.playoffsSeed = i + 1; });
    return rows;
  };

  // Schedule: get user team's games + recent results
  const userSchedule = await db.gameMatch.findMany({
    where: {
      gameId: game.id,
      seasonYear: game.seasonYear,
      OR: [{ homeTeamId: userTeam.id }, { awayTeamId: userTeam.id }],
    },
    include: { homeTeam: true, awayTeam: true },
    orderBy: [{ week: "asc" }, { id: "asc" }],
  });

  const schedule: ScheduleItemDTO[] = userSchedule.map((m) => ({
    id: m.id,
    week: m.week,
    homeAbbr: m.homeTeam.abbr,
    awayAbbr: m.awayTeam.abbr,
    homeCity: m.homeTeam.city,
    homeName: m.homeTeam.name,
    awayCity: m.awayTeam.city,
    awayName: m.awayTeam.name,
    homeLogo: m.homeTeam.logo,
    awayLogo: m.awayTeam.logo,
    homeColor: m.homeTeam.primaryColor,
    awayColor: m.awayTeam.primaryColor,
    homeScore: m.homeScore,
    awayScore: m.awayScore,
    played: m.played,
    isUserGame: true,
  }));

  // User team record
  const userStanding = standings.find((s) => s.teamId === userTeam.id);
  const userRecord = {
    wins: userStanding?.wins ?? 0,
    losses: userStanding?.losses ?? 0,
  };
  const userStreak = userStanding?.streak ?? 0;
  const userSeed =
    buildRows(userTeam.conference).findIndex((r) => r.teamId === userTeam.id) + 1;

  const salaryTotal = userTeam.players.reduce((a, p) => a + p.salary, 0) / 10;

  // Determine phase
  const totalWeeks = 26;
  let phase: "regular" | "playoffs" | "offseason" | "draft" = "regular";
  if (game.currentWeek > totalWeeks) {
    phase = "playoffs";
  }

  // Champions history
  const champions = await db.champion.findMany({
    where: { gameId: game.id },
    include: { team: true },
    orderBy: { seasonYear: "desc" },
  });

  const state: GameStateDTO = {
    game: {
      id: game.id,
      name: game.name,
      seasonYear: game.seasonYear,
      currentWeek: game.currentWeek,
      gamesPlayed: game.gamesPlayed,
    },
    userTeam: {
      id: userTeam.id,
      nbaId: userTeam.nbaId,
      city: userTeam.city,
      name: userTeam.name,
      abbr: userTeam.abbr,
      conference: userTeam.conference,
      division: userTeam.division,
      primaryColor: userTeam.primaryColor,
      accentColor: userTeam.accentColor,
      logo: userTeam.logo,
      roster: userTeam.players.map((p) => toPlayerDTO(p, userTeam)),
      record: userRecord,
      streak: userStreak,
      seed: userSeed,
      salaryTotal: Math.round(salaryTotal * 10) / 10,
    },
    standings: {
      east: buildRows("East"),
      west: buildRows("West"),
    },
    schedule,
    champions: champions.map((c) => ({
      seasonYear: c.seasonYear,
      teamAbbr: c.team.abbr,
      teamCity: c.team.city,
      teamName: c.team.name,
      teamLogo: c.team.logo,
      teamColor: c.team.primaryColor,
    })),
    phase,
  };

  return NextResponse.json(state);
}
