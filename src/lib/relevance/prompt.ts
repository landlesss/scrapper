import type { Vacancy } from "../../types/vacancy";
import type { Profile } from "../config";

export function buildSystemPrompt(profile: Profile): string {
  const { role, skills, location, exclude, notes } = profile;

  return `Ты — фильтр релевантности вакансий для одного конкретного кандидата.
Тебе присылают одну вакансию за раз. Оцени, подходит ли она кандидату, и верни ответ строго через инструмент submit_relevance.

Критерии кандидата:
- Желаемые роли: ${role.titles.join(", ")}
- Уровень: ${role.seniority.join(", ")}
- Обязательные навыки: ${skills.mustHave.join(", ")}
- Плюсом (не обязательно): ${skills.niceToHave.join(", ") || "—"}
- Формат работы: ${location.remoteOnly ? "только удалённо" : "любой"}
- Исключить, если в вакансии есть: ${exclude.keywords.join(", ") || "—"}
${notes ? `\nДополнительные пояснения от кандидата:\n${notes}` : ""}

Правила оценки:
- relevant=true только если роль и обязательные навыки реально совпадают с критериями.
- Если вакансия явно про исключённые темы (агентство, аутстаффинг и т.п.) — relevant=false, независимо от остального.
- score отражает степень совпадения от 0 (совсем не подходит) до 100 (идеально подходит).
- reason — 1-2 коротких предложения на русском, объясняющих вердикт.`;
}

export function buildVacancyPrompt(vacancy: Vacancy): string {
  const description = vacancy.description.slice(0, 3000);

  return `Вакансия:
Название: ${vacancy.title}
Компания: ${vacancy.company ?? "не указана"}
Локация: ${vacancy.location ?? "не указана"}
Удалёнка: ${vacancy.remote === true ? "да" : vacancy.remote === false ? "нет" : "не указано"}
Зарплата: ${vacancy.salaryRaw ?? "не указана"}

Описание:
${description}`;
}
