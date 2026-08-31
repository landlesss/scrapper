import "dotenv/config";
import { HhAdapter } from "../src/lib/sources/hh";

async function main() {
  const adapter = new HhAdapter({
    searchText: '"frontend developer" OR "frontend engineer" OR "fullstack developer" OR "full stack developer"',
    schedule: "remote",
    // perPage: 20,
    // maxPages: 1,
  });

  const vacancies = await adapter.fetch();

  console.log(`Найдено вакансий: ${vacancies.length}\n`);

  for (const v of vacancies) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log(`  Локация: ${v.location ?? "?"} | Удалёнка: ${v.remote}`);
    console.log(`  Зарплата: ${v.salaryRaw ?? "не указана"}`);
    console.log();
  }
}

main();
