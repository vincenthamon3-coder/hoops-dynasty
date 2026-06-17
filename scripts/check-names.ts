// Quick check: print some renamed players
import { db } from "../src/lib/db";

async function main() {
  const teams = await db.team.findMany({
    where: { abbr: { in: ["LAL", "OKC", "HOU", "SAS", "BOS"] } },
    include: { players: { orderBy: { overall: "desc" }, take: 3 } },
  });

  for (const t of teams) {
    console.log(`\n${t.city} ${t.name} (${t.abbr}):`);
    for (const p of t.players) {
      console.log(`  ${p.overall} ${p.name} (${p.position})`);
    }
  }
}

main().finally(() => db.$disconnect());
