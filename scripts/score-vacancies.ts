import "dotenv/config";
import { RemoteOkAdapter } from "../src/lib/sources/remoteok";
import { loadProfile } from "../src/lib/config";
import { scoreVacancy } from "../src/lib/relevance/client";

async function main() {
  const profile = loadProfile();
  const adapter = new RemoteOkAdapter();
  const vacancies = (await adapter.fetch()).slice(0, 15);

  console.log(`Оцениваю ${vacancies.length} вакансий через ${profile.llm.model}...\n`);

  for (const v of vacancies) {
    const result = await scoreVacancy(v, profile);
    const mark = result.relevant && result.score >= profile.llm.relevanceThreshold ? "✅" : "❌";

    console.log(`${mark} [${result.score}] ${v.title} @ ${v.company ?? "?"}`);
    console.log(`   ${result.reason}`);
    console.log();
  }
}

main();
