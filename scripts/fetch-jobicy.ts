import "dotenv/config";
import { JobicyAdapter } from "../src/lib/sources/jobicy";

async function main() {
  const vacancies = await new JobicyAdapter({ tag: "frontend" }).fetch();
  console.log(`Найдено вакансий: ${vacancies.length}\n`);
  for (const v of vacancies.slice(0, 10)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log();
  }
}

main();
