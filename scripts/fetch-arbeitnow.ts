import "dotenv/config";
import { ArbeitnowAdapter } from "../src/lib/sources/arbeitnow";

async function main() {
  const vacancies = await new ArbeitnowAdapter().fetch();
  console.log(`Найдено вакансий: ${vacancies.length}\n`);
  for (const v of vacancies.slice(0, 10)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"} | remote=${v.remote}`);
    console.log(`  ${v.url}`);
    console.log();
  }
}

main();
