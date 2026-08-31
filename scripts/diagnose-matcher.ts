import "dotenv/config";
import { HhAdapter } from "../src/lib/sources/hh";
import { loadProfile } from "../src/lib/config";
import { matchesProfile } from "../src/lib/relevance/deterministic";

// Временный диагностический скрипт: прогоняет реальные вакансии HH через
// детерминированный matcher. Никакого Anthropic. БД не трогает.
async function main() {
  const profile = loadProfile();

  // Берём searchText из профиля — тот же запрос, что использует worker/poller.
  const adapter = new HhAdapter({
    searchText: profile.sources.hh?.searchText,
    schedule: profile.sources.hh?.schedule,
  });

  const vacancies = await adapter.fetch();

  const matched = vacancies.filter((v) => matchesProfile(v, profile));
  const rejected = vacancies.length - matched.length;

  console.log("");
  console.log(`TOTAL:    ${vacancies.length}`);
  console.log(`MATCHED:  ${matched.length}`);
  console.log(`REJECTED: ${rejected}`);
  console.log("");
  console.log("Первые 10 matched:");
  console.log("");

  for (const v of matched.slice(0, 10)) {
    console.log(`title:   ${v.title}`);
    console.log(`company: ${v.company ?? "?"}`);
    console.log(`url:     ${v.url}`);
    console.log("");
  }

  // --- почему реджектим: разбивка по стадиям ---
  const stage = {
    hardExclude: 0,
    agency: 0,
    noFrontend: 0,
    noReactOrTs: 0,
    noSeniority: 0,
  };

  for (const v of vacancies) {
    const text = [v.title, v.description, v.company].join(" ").toLowerCase();
    if (/full[\s-]?stack|backend|react native/.test(text)) stage.hardExclude++;
    else if (/агентство|аутстаффинг|outstaffing|staffing agency/.test(text))
      stage.agency++;
    else if (!/\bfrontend\b|\bfront-end\b|\bfront end\b/.test(text))
      stage.noFrontend++;
    else if (!/\breact\b/.test(text) || !/\btypescript\b/.test(text))
      stage.noReactOrTs++;
    else if (!/\b(middle|mid(?:-level)?|senior)\b/.test(text))
      stage.noSeniority++;
  }

  console.log("Разбивка отказов по стадиям:");
  console.log(stage);
  console.log("");
  console.log("Примеры данных (title | description):");
  for (const v of vacancies.slice(0, 8)) {
    console.log(`- ${v.title}`);
    console.log(`  desc: ${(v.description ?? "").slice(0, 160)}`);
  }
}

main();
