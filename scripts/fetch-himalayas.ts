import "dotenv/config";
import { HimalayasAdapter } from "../src/lib/sources/himalayas";

async function main() {
  const vacancies = await new HimalayasAdapter({ limit: 50 }).fetch();
  console.log(`Найдено вакансий: ${vacancies.length}\n`);
  for (const v of vacancies.slice(0, 10)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log();
  }
}

main();
