import "dotenv/config";
import { RemoteOkAdapter } from "../src/lib/sources/remoteok";

async function main() {
  const adapter = new RemoteOkAdapter();
  const vacancies = await adapter.fetch();

  console.log(`Найдено вакансий: ${vacancies.length}\n`);

  for (const v of vacancies.slice(0, 20)) {
    console.log(`— ${v.title} @ ${v.company ?? "?"}`);
    console.log(`  ${v.url}`);
    console.log(`  Зарплата: ${v.salaryRaw ?? "не указана"}`);
    console.log();
  }
}

main();
