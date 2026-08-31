import "dotenv/config";
import { HhAdapter } from "../src/lib/sources/hh";
import { loadProfile } from "../src/lib/config";
import { matchesProfile } from "../src/lib/relevance/deterministic";

// Read-only диагностика: разбирает КАЖДУЮ rejected-вакансию HH.
// Matcher/poller/Telegram/БД не трогает. Логика проверок здесь ПОВТОРЯЕТ
// src/lib/relevance/deterministic.ts один-в-один, только с трассировкой.

const RE = {
  hardExclude: /full[\s-]?stack|backend|react native/,
  agency: /агентство|аутстаффинг|outstaffing|staffing agency/,
  frontend: /\bfrontend\b|\bfront-end\b|\bfront end\b/,
  react: /\breact\b/,
  typescript: /\btypescript\b/,
  seniority: /\b(middle|mid(?:-level)?|senior)\b/,
};

function firstRejectReason(text: string): string {
  if (RE.hardExclude.test(text)) return "hard exclude (fullstack/backend/react native)";
  if (RE.agency.test(text)) return "agency/outstaffing";
  if (!RE.frontend.test(text)) return "нет признака frontend";
  if (!RE.react.test(text)) return "нет react";
  if (!RE.typescript.test(text)) return "нет typescript";
  if (!RE.seniority.test(text)) return "нет seniority (middle/mid/senior)";
  return "—";
}

async function main() {
  const profile = loadProfile();

  const adapter = new HhAdapter({
    searchText: profile.sources.hh?.searchText,
    schedule: profile.sources.hh?.schedule,
  });

  const vacancies = await adapter.fetch();
  const rows = vacancies.map((v) => {
    const text = [v.title, v.description, v.company].join(" ").toLowerCase();
    const flags = {
      frontend: RE.frontend.test(text),
      react: RE.react.test(text),
      typescript: RE.typescript.test(text),
      seniority: RE.seniority.test(text),
      hardExclude: RE.hardExclude.test(text),
      agency: RE.agency.test(text),
    };
    return {
      title: v.title,
      company: v.company ?? "?",
      matched: matchesProfile(v, profile),
      reason: matchesProfile(v, profile) ? "—" : firstRejectReason(text),
      flags,
      hasDescription: Boolean((v.description ?? "").trim()),
    };
  });

  const rejected = rows.filter((r) => !r.matched);

  console.log(`TOTAL: ${rows.length}  MATCHED: ${rows.length - rejected.length}  REJECTED: ${rejected.length}`);
  console.log(`Вакансий с непустым description: ${rows.filter((r) => r.hasDescription).length} / ${rows.length}`);
  console.log("");

  // агрегаты
  const byReason = new Map<string, number>();
  for (const r of rejected) byReason.set(r.reason, (byReason.get(r.reason) ?? 0) + 1);
  console.log("Причины первого отказа (агрегат):");
  for (const [k, n] of [...byReason.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${n.toString().padStart(3)}  ${k}`);
  }
  console.log("");

  const fmt = (b: boolean) => (b ? "✓" : "·");
  const header = "  #  fe re ts sr hx  reason / title";
  console.log("=== Первые 20 rejected (полный title) ===");
  console.log(header);
  rejected.slice(0, 20).forEach((r, i) => {
    const f = r.flags;
    console.log(
      `${(i + 1).toString().padStart(3)}  ` +
        `${fmt(f.frontend)}  ${fmt(f.react)}  ${fmt(f.typescript)}  ${fmt(f.seniority)}  ${fmt(f.hardExclude)}  ` +
        `${r.reason}`,
    );
    console.log(`       title:   ${r.title}`);
    console.log(`       company: ${r.company}`);
  });

  console.log("");
  console.log("=== Остальные rejected (21+) ===");
  rejected.slice(20).forEach((r, i) => {
    const f = r.flags;
    console.log(
      `${(i + 21).toString().padStart(3)}  ` +
        `${fmt(f.frontend)}  ${fmt(f.react)}  ${fmt(f.typescript)}  ${fmt(f.seniority)}  ${fmt(f.hardExclude)}  ` +
        `${r.reason}  | ${r.title} @ ${r.company}`,
    );
  });

  console.log("");
  console.log("Легенда: fe=frontend re=react ts=typescript sr=seniority hx=hardExclude  (✓ найдено / · нет)");
}

main();
