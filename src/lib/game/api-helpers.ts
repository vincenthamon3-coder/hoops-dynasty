// Shared API types and helpers for the dynasty game
import { db } from "@/lib/db";
import { generateSchedule, simulateMatch } from "@/lib/game/engine";
import type { Game, Team, Player } from "@prisma/client";

// ---------- Types ----------

export interface PlayerDTO {
  id: string;
  name: string;
  position: string;
  age: number;
  height: string;
  jersey: number;
  overall: number;
  inside: number;
  outside: number;
  ath: number;
  play: number;
  def: number;
  reb: number;
  salary: number; // in $M (1 decimal)
  yearsLeft: number;
  isStarter: boolean;
  isFreeAgent: boolean;
  teamId: string | null;
  teamAbbr?: string;
  teamCity?: string;
  teamName?: string;
}

export interface TeamDTO {
  id: string;
  nbaId: number;
  city: string;
  name: string;
  abbr: string;
  conference: string;
  division: string;
  primaryColor: string;
  accentColor: string;
  logo: string;
}

export interface StandingRowDTO {
  teamId: string;
  abbr: string;
  city: string;
  name: string;
  conference: string;
  division: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: number;
  playoffsSeed: number;
  primaryColor: string;
  logo: string;
  isUser: boolean;
}

export interface ScheduleItemDTO {
  id: string;
  week: number;
  homeAbbr: string;
  awayAbbr: string;
  homeCity: string;
  homeName: string;
  awayCity: string;
  awayName: string;
  homeLogo: string;
  awayLogo: string;
  homeColor: string;
  awayColor: string;
  homeScore: number;
  awayScore: number;
  played: boolean;
  isUserGame: boolean;
}

export interface GameStateDTO {
  game: {
    id: string;
    name: string;
    seasonYear: number;
    currentWeek: number;
    gamesPlayed: number;
  };
  userTeam: TeamDTO & {
    roster: PlayerDTO[];
    record: { wins: number; losses: number };
    streak: number;
    seed: number;
    salaryTotal: number;
  };
  standings: {
    east: StandingRowDTO[];
    west: StandingRowDTO[];
  };
  schedule: ScheduleItemDTO[];
  playoffs?: PlayoffsDTO | null;
  draftClass?: PlayerDTO[];
  champions: Array<{ seasonYear: number; teamAbbr: string; teamCity: string; teamName: string; teamLogo: string; teamColor: string }>;
  phase: "regular" | "playoffs" | "offseason" | "draft";
}

export interface PlayoffsDTO {
  seasonYear: number;
  rounds: Array<PlayoffRoundDTO>;
  champion?: { teamAbbr: string; teamCity: string; teamName: string; teamLogo: string; teamColor: string };
}

export interface PlayoffRoundDTO {
  name: string; // "First Round", "Conf Semis", "Conf Finals", "NBA Finals"
  matchups: Array<{
    id: string;
    highSeedAbbr: string;
    highSeedCity: string;
    highSeedName: string;
    highSeedLogo: string;
    highSeedColor: string;
    lowSeedAbbr: string;
    lowSeedCity: string;
    lowSeedName: string;
    lowSeedLogo: string;
    lowSeedColor: string;
    highWins: number;
    lowWins: number;
    winner?: "high" | "low";
    isUser: boolean;
  }>;
}

// ---------- Helpers ----------

export function toPlayerDTO(p: Player, team?: Team): PlayerDTO {
  return {
    id: p.id,
    name: p.name,
    position: p.position,
    age: p.age,
    height: p.height,
    jersey: p.jersey,
    overall: p.overall,
    inside: p.insideScoring,
    outside: p.outsideScoring,
    ath: p.athleticism,
    play: p.playmaking,
    def: p.defending,
    reb: p.rebounding,
    salary: p.salary / 10, // convert from 0.1M units back to M
    yearsLeft: p.yearsLeft,
    isStarter: p.isStarter,
    isFreeAgent: p.isFreeAgent,
    teamId: p.teamId,
    teamAbbr: team?.abbr,
    teamCity: team?.city,
    teamName: team?.name,
  };
}

export async function getActiveGame(): Promise<Game | null> {
  const active = await db.activeGame.findUnique({ where: { id: "default" } });
  if (!active?.gameId) return null;
  return await db.game.findUnique({ where: { id: active.gameId } });
}

export async function setActiveGame(gameId: string | null) {
  await db.activeGame.upsert({
    where: { id: "default" },
    update: { gameId },
    create: { id: "default", gameId },
  });
}

// Compute team strength from players for seeding playoffs
export function teamStrength(players: Player[]): number {
  const sorted = [...players].sort((a, b) => b.overall - a.overall).slice(0, 9);
  let total = 0;
  let weight = 0;
  sorted.forEach((p, i) => {
    const w = i < 5 ? 1.0 : 0.55;
    total += (p.overall * 0.65 + p.insideScoring * 0.1 + p.outsideScoring * 0.1 + p.defending * 0.1 + p.playmaking * 0.05) * w;
    weight += w;
  });
  return total / weight;
}

// Simulate one match between two teams, persisting the result.
// matchId is required since we update by ID.
export async function simulateAndPersistMatch(
  gameId: string,
  seasonYear: number,
  week: number,
  matchId: string,
  homeTeam: Team,
  awayTeam: Team,
  homePlayers: Player[],
  awayPlayers: Player[],
  seed: number
) {
  // Build a map of name -> player id so we can persist PlayerGameStat
  const homeNameToId = new Map(homePlayers.map((p) => [p.name, p.id]));
  const awayNameToId = new Map(awayPlayers.map((p) => [p.name, p.id]));
  const homeStarterSet = new Set(homePlayers.filter((p) => p.isStarter).map((p) => p.name));
  const awayStarterSet = new Set(awayPlayers.filter((p) => p.isStarter).map((p) => p.name));

  const homeInput = {
    id: homeTeam.id,
    abbr: homeTeam.abbr,
    name: homeTeam.name,
    city: homeTeam.city,
    players: homePlayers.map((p) => ({
      name: p.name,
      position: p.position,
      overall: p.overall,
      inside: p.insideScoring,
      outside: p.outsideScoring,
      ath: p.athleticism,
      play: p.playmaking,
      def: p.defending,
      reb: p.rebounding,
      isStarter: p.isStarter,
    })),
  };
  const awayInput = {
    id: awayTeam.id,
    abbr: awayTeam.abbr,
    name: awayTeam.name,
    city: awayTeam.city,
    players: awayPlayers.map((p) => ({
      name: p.name,
      position: p.position,
      overall: p.overall,
      inside: p.insideScoring,
      outside: p.outsideScoring,
      ath: p.athleticism,
      play: p.playmaking,
      def: p.defending,
      reb: p.rebounding,
      isStarter: p.isStarter,
    })),
  };

  const result = simulateMatch(homeInput, awayInput, seed);

  await db.gameMatch.update({
    where: { id: matchId },
    data: {
      homeScore: result.home.score,
      awayScore: result.away.score,
      played: true,
      playedAt: new Date(),
    },
  });

  // Persist PlayerGameStat rows (box score)
  const statRows: Array<{
    matchId: string;
    playerId: string;
    teamId: string;
    isStarter: boolean;
    points: number;
    rebounds: number;
    assists: number;
    steals: number;
    blocks: number;
    minutes: number;
    fgMade: number;
    fgAttempted: number;
    tpMade: number;
    tpAttempted: number;
    turnovers: number;
  }> = [];

  for (const ps of result.home.playerStats) {
    const pid = homeNameToId.get(ps.name);
    if (!pid) continue;
    const fga = Math.max(1, Math.round(ps.points / 2.3) + Math.floor(Math.random() * 3));
    const fgm = Math.min(fga, Math.round(ps.points / 2.3));
    const tpa = Math.max(0, Math.floor(fga * 0.4));
    const tpm = Math.min(tpa, Math.floor(fgm * 0.45));
    statRows.push({
      matchId,
      playerId: pid,
      teamId: homeTeam.id,
      isStarter: homeStarterSet.has(ps.name),
      points: ps.points,
      rebounds: ps.rebounds,
      assists: ps.assists,
      steals: ps.steals,
      blocks: ps.blocks,
      minutes: 24 + Math.floor(Math.random() * 12),
      fgMade: fgm,
      fgAttempted: fga,
      tpMade: tpm,
      tpAttempted: tpa,
      turnovers: Math.max(0, Math.floor(Math.random() * 4)),
    });
  }
  for (const ps of result.away.playerStats) {
    const pid = awayNameToId.get(ps.name);
    if (!pid) continue;
    const fga = Math.max(1, Math.round(ps.points / 2.3) + Math.floor(Math.random() * 3));
    const fgm = Math.min(fga, Math.round(ps.points / 2.3));
    const tpa = Math.max(0, Math.floor(fga * 0.4));
    const tpm = Math.min(tpa, Math.floor(fgm * 0.45));
    statRows.push({
      matchId,
      playerId: pid,
      teamId: awayTeam.id,
      isStarter: awayStarterSet.has(ps.name),
      points: ps.points,
      rebounds: ps.rebounds,
      assists: ps.assists,
      steals: ps.steals,
      blocks: ps.blocks,
      minutes: 24 + Math.floor(Math.random() * 12),
      fgMade: fgm,
      fgAttempted: fga,
      tpMade: tpm,
      tpAttempted: tpa,
      turnovers: Math.max(0, Math.floor(Math.random() * 4)),
    });
  }

  if (statRows.length > 0) {
    try {
      await db.playerGameStat.createMany({
        data: statRows.map((r) => ({
          gameId,
          matchId: r.matchId,
          playerId: r.playerId,
          teamId: r.teamId,
          seasonYear,
          week,
          isStarter: r.isStarter,
          minutes: r.minutes,
          points: r.points,
          rebounds: r.rebounds,
          assists: r.assists,
          steals: r.steals,
          blocks: r.blocks,
          turnovers: r.turnovers,
          fgMade: r.fgMade,
          fgAttempted: r.fgAttempted,
          tpMade: r.tpMade,
          tpAttempted: r.tpAttempted,
        })),
      });
    } catch (e) {
      // Ignore duplicate key errors (in case of re-simulation)
      console.warn("playerGameStat createMany failed (likely duplicates):", e instanceof Error ? e.message : e);
    }
  }

  // Update standings
  const homeWon = result.home.score > result.away.score;
  await updateStanding(gameId, homeTeam.id, seasonYear, homeWon, result.home.score, result.away.score);
  await updateStanding(gameId, awayTeam.id, seasonYear, !homeWon, result.away.score, result.home.score);

  return result;
}

async function updateStanding(
  gameId: string,
  teamId: string,
  seasonYear: number,
  won: boolean,
  pointsFor: number,
  pointsAgainst: number
) {
  const existing = await db.seasonStanding.findUnique({
    where: { gameId_teamId_seasonYear: { gameId, teamId, seasonYear } },
  });
  if (existing) {
    const newStreak = won
      ? existing.streak >= 0 ? existing.streak + 1 : 1
      : existing.streak <= 0 ? existing.streak - 1 : -1;
    await db.seasonStanding.update({
      where: { id: existing.id },
      data: {
        wins: existing.wins + (won ? 1 : 0),
        losses: existing.losses + (won ? 0 : 1),
        pointsFor: existing.pointsFor + pointsFor,
        pointsAgainst: existing.pointsAgainst + pointsAgainst,
        streak: newStreak,
      },
    });
  } else {
    await db.seasonStanding.create({
      data: {
        gameId,
        teamId,
        seasonYear,
        wins: won ? 1 : 0,
        losses: won ? 0 : 1,
        pointsFor,
        pointsAgainst,
        streak: won ? 1 : -1,
      },
    });
  }
}

// ---------- Game Creation ----------

export async function createNewGame(userTeamId: string, name: string): Promise<Game> {
  const seasonYear = 2025;
  const game = await db.game.create({
    data: {
      name,
      seasonYear,
      currentWeek: 1,
      gamesPlayed: 0,
      teamId: userTeamId,
    },
  });

  // Initialize standings for all 30 teams
  const teams = await db.team.findMany();
  for (const t of teams) {
    await db.seasonStanding.create({
      data: {
        gameId: game.id,
        teamId: t.id,
        seasonYear,
        wins: 0,
        losses: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        streak: 0,
      },
    });
  }

  // Generate schedule
  const schedule = generateSchedule(
    teams.map((t) => ({ id: t.id, conference: t.conference })),
    seasonYear,
    Date.now()
  );

  for (const m of schedule) {
    await db.gameMatch.create({
      data: {
        gameId: game.id,
        seasonYear,
        week: m.week,
        homeTeamId: m.homeId,
        awayTeamId: m.awayId,
        homeScore: 0,
        awayScore: 0,
        played: false,
      },
    });
  }

  // Set as active game
  await setActiveGame(game.id);

  return game;
}
