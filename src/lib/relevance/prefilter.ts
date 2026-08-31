import type { Vacancy } from "../../types/vacancy";
import type { Profile } from "../config";

const DEV_KEYWORDS = [
  "developer",
  "engineer",
  "programmer",
  "software",
  "frontend",
  "front-end",
  "front end",
  "fullstack",
  "full-stack",
  "full stack",
  "react",
  "javascript",
  "typescript",
  "web dev",
  "webdev",
  "node",
];

/**
 * Дешёвая отсечка до LLM: если в заголовке вообще нет намёка на IT/разработку,
 * вакансия почти наверняка нерелевантна — не тратим деньги на вызов LLM.
 * Намеренно с широким запасом: лучше пропустить в LLM что-то лишнее,
 * чем по ошибке отсеять подходящую вакансию до того, как её увидела модель.
 */
export function looksLikeDevRole(vacancy: Vacancy): boolean {
  const haystack = vacancy.title.toLowerCase();
  return DEV_KEYWORDS.some((keyword) => haystack.includes(keyword));
}

/**
 * Жёсткий бесплатный отсев по exclude.keywords/companies из profile.yaml.
 * Промпт (см. prompt.ts) и так учит LLM отклонять эти вакансии — но раз вердикт
 * заранее известен, нет смысла платить за вызов ради того же самого ответа.
 */
export function matchesExclusion(vacancy: Vacancy, profile: Profile): boolean {
  const haystack = `${vacancy.title} ${vacancy.company ?? ""}`.toLowerCase();

  const keywordHit = profile.exclude.keywords.some((keyword) =>
    haystack.includes(keyword.toLowerCase()),
  );
  const companyHit = profile.exclude.companies.some(
    (company) => (vacancy.company ?? "").toLowerCase() === company.toLowerCase(),
  );

  return keywordHit || companyHit;
}
