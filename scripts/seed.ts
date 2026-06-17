// Seed script: populates the database with renamed teams and players
// (team nicknames and player names are modified to avoid NBA/2K trademark issues)
// Usage: bun run scripts/seed.ts
import { db } from "../src/lib/db";
import { TEAMS } from "../src/lib/nba/teams";
import { ROSTERS } from "../src/lib/nba/players";
import { transformPlayerName } from "../src/lib/nba/name-transformer";

async function main() {
  console.log("Seeding database with renamed teams and players...");
  console.log("(trademark-safe: NBA nicknames and player names have been modified)\n");

  // Wipe existing
  console.log("Cleaning existing data...");
  await db.freeAgentOffer.deleteMany();
  await db.trade.deleteMany();
  await db.draftPick.deleteMany();
  await db.champion.deleteMany();
  await db.playerSeason.deleteMany();
  await db.playerGameStat.deleteMany();
  await db.award.deleteMany();
  await db.powerRanking.deleteMany();
  await db.gameMatch.deleteMany();
  await db.seasonStanding.deleteMany();
  await db.game.deleteMany();
  await db.player.deleteMany();
  await db.team.deleteMany();

  // Insert teams and players
  for (const teamMeta of TEAMS) {
    const team = await db.team.create({
      data: {
        nbaId: teamMeta.nbaId,
        city: teamMeta.city,
        name: teamMeta.name, // already renamed (e.g. "Shamrocks" instead of "Celtics")
        abbr: teamMeta.abbr,
        conference: teamMeta.conference,
        division: teamMeta.division,
        primaryColor: teamMeta.primaryColor,
        accentColor: teamMeta.accentColor,
        logo: teamMeta.logo,
      },
    });

    const roster = ROSTERS.find((r) => r.abbr === teamMeta.abbr);
    if (!roster) {
      console.warn(`No roster found for ${teamMeta.abbr}`);
      continue;
    }

    for (const p of roster.players) {
      const safeName = transformPlayerName(p.name);
      await db.player.create({
        data: {
          teamId: team.id,
          name: safeName,
          position: p.pos,
          age: p.age,
          height: p.height,
          jersey: p.jersey,
          overall: p.ovr,
          insideScoring: p.inside,
          outsideScoring: p.outside,
          athleticism: p.ath,
          playmaking: p.play,
          defending: p.def,
          rebounding: p.reb,
          salary: Math.round(p.salary * 10), // store in 0.1M units to avoid floats
          yearsLeft: p.years,
          isFreeAgent: false,
          isStarter: false,
        },
      });
    }

    // Mark starters (top 5 by overall)
    const top5 = await db.player.findMany({
      where: { teamId: team.id },
      orderBy: { overall: "desc" },
      take: 5,
    });
    for (const p of top5) {
      await db.player.update({ where: { id: p.id }, data: { isStarter: true } });
    }

    console.log(`✓ ${teamMeta.abbr} - ${teamMeta.city} ${teamMeta.name} (${roster.players.length} players)`);
  }

  // Stats
  const teamCount = await db.team.count();
  const playerCount = await db.player.count();
  console.log(`\n✅ Seeding complete! ${teamCount} teams, ${playerCount} players.`);
  console.log(`   All team nicknames and player names have been modified to avoid trademark issues.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
