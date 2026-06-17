// Game engine: match simulation, season, draft, trades
import type { Player, Team, Game, GameMatch, SeasonStanding } from "@prisma/client";

// ---------- Type helpers ----------

export interface SimPlayerInput {
  name: string;
  position: string;
  overall: number;
  inside: number;
  outside: number;
  ath: number;
  play: number;
  def: number;
  reb: number;
  isStarter: boolean;
}

export interface SimTeamInput {
  id: string;
  abbr: string;
  name: string;
  city: string;
  players: SimPlayerInput[];
}

export interface BoxScore {
  teamId: string;
  abbr: string;
  score: number;
  playerStats: Array<{
    name: string;
    position: string;
    overall: number;
    points: number;
    rebounds: number;
    assists: number;
    steals: number;
    blocks: number;
  }>;
}

export interface MatchResult {
  home: BoxScore;
  away: BoxScore;
  winner: "home" | "away";
  margin: number;
}

// ---------- Match Simulation ----------

function clamp(v: number, lo = 0, hi = 99): number {
  return Math.max(lo, Math.min(hi, v));
}

function rng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Simulate a single game
export function simulateMatch(
  home: SimTeamInput,
  away: SimTeamInput,
  seed: number
): MatchResult {
  const rand = rng(seed);

  // Use top 9 players by overall (rotation)
  const homeRoster = [...home.players]
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 9);
  const awayRoster = [...away.players]
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 9);

  // Compute team strength (weighted by starter/rotation)
  const teamStrength = (roster: SimPlayerInput[]) => {
    let total = 0;
    let weight = 0;
    roster.forEach((p, i) => {
      const w = i < 5 ? 1.0 : 0.55;
      total += (p.overall * 0.65 + p.inside * 0.1 + p.outside * 0.1 + p.def * 0.1 + p.play * 0.05) * w;
      weight += w;
    });
    return total / weight;
  };

  const homeStr = teamStrength(homeRoster);
  const awayStr = teamStrength(awayRoster);
  // Home court advantage ~3 points
  const homeAdv = 3.0;

  // Base score derived from team strength (centered around 110)
  const base = 110;
  const homeScoreFloat = base + (homeStr - awayStr) * 1.2 + homeAdv + (rand() - 0.5) * 24;
  const awayScoreFloat = base + (awayStr - homeStr) * 1.2 + (rand() - 0.5) * 24;

  const homeScore = Math.max(75, Math.round(homeScoreFloat));
  const awayScore = Math.max(75, Math.round(awayScoreFloat));

  // Allocate player stats roughly proportional to minutes/overall
  const buildBoxScore = (
    team: SimTeamInput,
    roster: SimPlayerInput[],
    teamScore: number,
    oppDefAvg: number
  ): BoxScore => {
    // Compute minutes weights
    const minWeights = roster.map((p, i) => {
      const starterBoost = i < 5 ? 1.0 : 0.55;
      return Math.max(0.2, (p.overall / 99) * starterBoost);
    });
    const totalMinW = minWeights.reduce((a, b) => a + b, 0);

    // Usage: PGs get more assists, Cs get more rebounds, scorers get more points
    const playerStats = roster.map((p, i) => {
      const minShare = minWeights[i] / totalMinW;
      const usageBoost =
        (p.overall / 99) * 1.0 +
        (p.inside / 99) * 0.25 +
        (p.outside / 99) * 0.25 +
        (p.play / 99) * 0.15;

      const points = Math.round(
        teamScore * minShare * (usageBoost / roster.reduce((a, q) => a + (q.overall / 99 + q.inside / 99 * 0.25 + q.outside / 99 * 0.25 + q.play / 99 * 0.15), 0)) * (0.85 + rand() * 0.3)
      );

      const rebBase = p.position === "C" ? 8.5 : p.position === "PF" ? 7.0 : p.position === "SF" ? 5.0 : p.position === "SG" ? 4.0 : 3.5;
      const rebounds = Math.round(rebBase * (p.reb / 75) * minShare * 9.5 * (0.85 + rand() * 0.3));

      const astBase = p.position === "PG" ? 7.0 : p.position === "SG" ? 4.0 : p.position === "SF" ? 3.0 : p.position === "PF" ? 2.5 : 2.0;
      const assists = Math.round(astBase * (p.play / 80) * minShare * 9 * (0.85 + rand() * 0.3));

      const steals = Math.max(0, Math.round((p.def / 99) * 1.6 * minShare * 9 * (0.5 + rand())));
      const blocks = Math.max(0, Math.round(
        ((p.position === "C" || p.position === "PF" ? 1.4 : 0.4) * (p.def / 99)) * minShare * 9 * (0.5 + rand())
      ));

      return {
        name: p.name,
        position: p.position,
        overall: p.overall,
        points: clamp(points, 0, 60),
        rebounds: clamp(rebounds, 0, 22),
        assists: clamp(assists, 0, 18),
        steals: clamp(steals, 0, 6),
        blocks: clamp(blocks, 0, 6),
      };
    });

    // Adjust points so team total matches teamScore
    const sumP = playerStats.reduce((a, p) => a + p.points, 0);
    const ratio = teamScore / Math.max(1, sumP);
    playerStats.forEach((p) => {
      p.points = clamp(Math.round(p.points * ratio), 0, 60);
    });

    // Renormalize to hit team score precisely
    let diff = teamScore - playerStats.reduce((a, p) => a + p.points, 0);
    let idx = 0;
    while (Math.abs(diff) > 0 && idx < playerStats.length * 4) {
      const i = idx % playerStats.length;
      if (diff > 0) {
        playerStats[i].points++;
        diff--;
      } else {
        if (playerStats[i].points > 0) {
          playerStats[i].points--;
          diff++;
        }
      }
      idx++;
    }

    return {
      teamId: team.id,
      abbr: team.abbr,
      score: playerStats.reduce((a, p) => a + p.points, 0),
      playerStats,
    };
  };

  const oppDefAvgHome = homeRoster.reduce((a, p) => a + p.def, 0) / homeRoster.length;
  const oppDefAvgAway = awayRoster.reduce((a, p) => a + p.def, 0) / awayRoster.length;

  const homeBox = buildBoxScore(home, homeRoster, homeScore, oppDefAvgAway);
  const awayBox = buildBoxScore(away, awayRoster, awayScore, oppDefAvgHome);

  return {
    home: homeBox,
    away: awayBox,
    winner: homeBox.score >= awayBox.score ? "home" : "away",
    margin: Math.abs(homeBox.score - awayBox.score),
  };
}

// ---------- Standings ----------

export interface StandingRow {
  teamId: string;
  abbr: string;
  name: string;
  city: string;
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
}

// ---------- Draft Generation ----------

const FIRST_NAMES = [
  "Jaylen", "Marcus", "Tyrese", "Anthony", "Khalil", "DeAndre", "Brandon",
  "Mason", "Caleb", "Jordan", "Ethan", "Logan", "Xavier", "Malik", "Devon",
  "Trevor", "Darius", "Andre", "Cameron", "Demetrius", "Tyrique", "Jabari",
  "Mikal", "Nicholas", "Ahmire", "Terrence", "Bryce", "Carter", "Duncan",
  "Easton", "Faheem", "Grant", "Henry", "Isaiah", "Julian", "Karter",
  "Latrell", "Marcel", "Nasir", "Omari", "Pierre", "Quinten", "Rashad",
];

const LAST_NAMES = [
  "Walker", "Bennett", "Carter", "Daniels", "Ellis", "Foster", "Graham",
  "Hayes", "Irving", "Jenkins", "Knight", "Lewis", "Mitchell", "Nash",
  "Owens", "Patterson", "Quinn", "Robinson", "Stevens", "Thomas", "Underwood",
  "Vasquez", "Washington", "Yarbrough", "Zimmerman", "Beckham", "Caldwell",
  "Drummond", "Ewing", "Fairbanks", "Gamble", "Houston", "Iverson", "Jokic",
  "Kemp", "Lamb", "Marbury", "Noble", "Oladipo", "Parker", "Randle", "Sengun",
];

const UNIVERSITIES = [
  "Duke", "Kentucky", "UNC", "Kansas", "UCLA", "Michigan State", "Villanova",
  "Gonzaga", "Arizona", "Texas", "Tennessee", "Baylor", "UConn", "Houston",
  "Auburn", "Alabama", "Arkansas", "Ohio State", "Oregon", "USC", "Overtime Elite",
  "G League Ignite", "Spain", "France", "Australia", "Serbia", "Turkey",
];

export interface DraftProspect {
  name: string;
  position: "PG" | "SG" | "SF" | "PF" | "C";
  age: number;
  height: string;
  ovr: number;
  inside: number;
  outside: number;
  ath: number;
  play: number;
  def: number;
  reb: number;
  college: string;
  // pre-draft scouting grade
  scoutGrade: number; // 0-100 (mock draft slot hint)
}

function pickHeight(pos: string, rand: () => number): string {
  const heights: Record<string, [number, number]> = {
    PG: [6, 1, 6, 4],
    SG: [6, 3, 6, 7],
    SF: [6, 6, 6, 9],
    PF: [6, 8, 6, 11],
    C: [6, 10, 7, 2],
  };
  const range = heights[pos] ?? [6, 4, 6, 8];
  const feet = range[0] + Math.floor(rand() * (range[2] - range[0] + 1));
  const inch = range[1] + Math.floor(rand() * 4);
  return `${feet}-${inch % 12}`;
}

// Generate a draft class
export function generateDraftClass(seed: number, count = 60): DraftProspect[] {
  const rand = rng(seed);
  const positions: Array<"PG" | "SG" | "SF" | "PF" | "C"> = ["PG", "SG", "SF", "PF", "C"];
  const prospects: DraftProspect[] = [];

  for (let i = 0; i < count; i++) {
    const pos = positions[Math.floor(rand() * positions.length)];
    // Top prospects get high OVRs (75-83), mid (68-76), late (60-70)
    let base: number;
    if (i < 5) base = 78 + Math.floor(rand() * 5);
    else if (i < 14) base = 73 + Math.floor(rand() * 4);
    else if (i < 30) base = 68 + Math.floor(rand() * 4);
    else base = 62 + Math.floor(rand() * 6);

    const ovr = clamp(base + Math.floor(rand() * 3) - 1, 60, 84);
    const inside = clamp(ovr + Math.floor(rand() * 8) - 4, 50, 90);
    const outside = clamp(ovr + Math.floor(rand() * 10) - 5, 50, 90);
    const ath = clamp(ovr + Math.floor(rand() * 12) - 4, 55, 95);
    const play = pos === "PG" || pos === "SG" ? clamp(ovr + 4, 50, 90) : clamp(ovr - 4, 40, 80);
    const def = clamp(ovr + Math.floor(rand() * 8) - 4, 45, 88);
    const reb = pos === "C" || pos === "PF" ? clamp(ovr + 6, 55, 90) : clamp(ovr - 8, 40, 75);

    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    // Prospects use generic fictional names already (FIRST_NAMES/LAST_NAMES are invented)
    // So no need to transform — keep them as-is for variety
    const fullName = `${first} ${last}`;
    const college = UNIVERSITIES[Math.floor(rand() * UNIVERSITIES.length)];
    const age = 19 + Math.floor(rand() * 3);

    prospects.push({
      name: fullName,
      position: pos,
      age,
      height: pickHeight(pos, rand),
      ovr,
      inside,
      outside,
      ath,
      play,
      def,
      reb,
      college,
      scoutGrade: clamp(ovr + Math.floor(rand() * 10) - 5, 60, 95),
    });
  }

  // Sort by scout grade (best first)
  prospects.sort((a, b) => b.scoutGrade - a.scoutGrade);
  return prospects;
}

// ---------- Player Development ----------

// Determine a player's rating change after a season
export function playerDevelopment(p: {
  age: number;
  overall: number;
  isStarter: boolean;
}, teamWins: number, seed: number): number {
  const rand = rng(seed);
  // Age curve: peak ~27-29
  const age = p.age;
  let delta = 0;

  if (age <= 22) {
    delta = 1 + Math.floor(rand() * 4); // +1 to +4
    if (p.overall >= 85) delta -= 1; // capped
  } else if (age <= 25) {
    delta = Math.floor(rand() * 3) - 0; // 0 to +2
  } else if (age <= 29) {
    delta = Math.floor(rand() * 3) - 1; // -1 to +1
  } else if (age <= 32) {
    delta = -1 - Math.floor(rand() * 2); // -1 to -2
  } else if (age <= 35) {
    delta = -2 - Math.floor(rand() * 2); // -2 to -3
  } else {
    delta = -3 - Math.floor(rand() * 3); // -3 to -5
  }

  // Team success minor influence
  if (teamWins >= 50) delta += 1;
  if (teamWins < 25) delta -= 1;

  return delta;
}

// ---------- Trade AI ----------

// Calculate player value (used by AI to evaluate trades)
export function playerValue(p: {
  age: number;
  overall: number;
  salary: number;
  yearsLeft: number;
}): number {
  // Youth bonus, age penalty, salary penalty
  let val = p.overall * 1.0;
  if (p.age <= 23) val += 12;
  else if (p.age <= 26) val += 6;
  else if (p.age <= 29) val += 0;
  else if (p.age <= 32) val -= 8;
  else val -= 18;

  // Overpaid penalty
  const expectedSalary = p.overall * 0.55;
  if (p.salary > expectedSalary * 1.4) val -= 8;
  if (p.yearsLeft > 3 && p.age >= 32) val -= 5;

  return val;
}

// Decide if AI accepts a trade
export function evaluateTradeForAI(
  aiGets: Array<{ value: number }>,
  aiGives: Array<{ value: number }>,
  randSeed: number
): boolean {
  const rand = rng(randSeed);
  const aiValue = aiGets.reduce((a, p) => a + p.value, 0);
  const giveValue = aiGives.reduce((a, p) => a + p.value, 0);
  // AI wants at least a small premium
  const threshold = 1.02;
  // Add randomness for personality
  const noise = (rand() - 0.5) * 6;
  return aiValue + noise >= giveValue * threshold;
}

// ---------- Schedule Generation ----------

// Generate an 82-game schedule across 26 weeks (each team plays ~3.15 games/week)
// We simplify: each team plays every other team ~2-3 times, divided into weeks
export function generateSchedule(
  teams: Array<{ id: string; conference: string }>,
  seasonYear: number,
  seed: number
): Array<{ week: number; homeId: string; awayId: string }> {
  const rand = rng(seed);
  const matchups: Array<{ week: number; homeId: string; awayId: string }> = [];

  // Build a list of all matchups
  const allMatchups: Array<{ homeId: string; awayId: string; priority: number }> = [];
  for (let i = 0; i < teams.length; i++) {
    for (let j = 0; j < teams.length; j++) {
      if (i === j) continue;
      const a = teams[i];
      const b = teams[j];
      const sameConf = a.conference === b.conference;
      // Play in-conference 4 times (2 home, 2 away), out-of-conference 2 times (1 home, 1 away)
      const games = sameConf ? 2 : 1;
      for (let k = 0; k < games; k++) {
        allMatchups.push({ homeId: a.id, awayId: b.id, priority: sameConf ? 2 : 1 });
      }
    }
  }

  // Shuffle
  for (let i = allMatchups.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [allMatchups[i], allMatchups[j]] = [allMatchups[j], allMatchups[i]];
  }

  // Distribute across 26 weeks (each team should play 82 games ~3.15/week)
  const weeks = 26;
  const gamesPerWeek = Math.ceil(allMatchups.length / weeks);
  for (let w = 0; w < weeks; w++) {
    const start = w * gamesPerWeek;
    const end = Math.min(allMatchups.length, start + gamesPerWeek);
    for (let i = start; i < end; i++) {
      matchups.push({
        week: w + 1,
        homeId: allMatchups[i].homeId,
        awayId: allMatchups[i].awayId,
      });
    }
  }

  return matchups;
}
