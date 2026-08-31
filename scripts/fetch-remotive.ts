import "dotenv/config";
import { RemotiveAdapter } from "../src/lib/sources/remotive";

async function main() {
  const vacancies = await new RemotiveAdapter().fetch();
  console.log(`Найдено вакансий: ${vacancies.length}\n`);
  for (const v of vacancies.slice(0, 10)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log();
  }
}

main();
