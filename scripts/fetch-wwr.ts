import "dotenv/config";
import { WeWorkRemotelyAdapter } from "../src/lib/sources/weworkremotely";

async function main() {
  const adapter = new WeWorkRemotelyAdapter({
    feedUrls: ["https://weworkremotely.com/categories/remote-programming-jobs.rss"],
  });

  const vacancies = await adapter.fetch();

  console.log(`Найдено вакансий: ${vacancies.length}\n`);

  for (const v of vacancies.slice(0, 20)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log(`  Локация: ${v.location ?? "?"}`);
    console.log();
  }
}

main();
