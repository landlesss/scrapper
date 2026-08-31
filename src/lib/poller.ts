import type { Bot } from "grammy";
import { prisma } from "./db";
import { loadProfile, type Profile } from "./config";
import { buildAdapters } from "./sources";
import { notifySubscribers } from "./telegram/notify";
import type { Vacancy } from "../types/vacancy";
import { matchesProfile } from "./relevance/deterministic";
import type { RelevanceResult } from "../types/relevance";

const IDLE_CHECK_INTERVAL_MS = 30_000;

export async function pollLoop(bot: Bot): Promise<never> {
  const profile = loadProfile();
  const pollIntervalMs = Number(process.env.POLL_INTERVAL_SECONDS ?? 1800) * 1000;

  for (;;) {
    const activeSubscribers = await prisma.subscriber.count({ where: { active: true } });

    if (activeSubscribers === 0) {
      await sleep(IDLE_CHECK_INTERVAL_MS);
      continue;
    }

    try {
      await runPollCycle(bot, profile);
    } catch (err) {
      console.error("[poller] цикл упал целиком:", err);
    }

    await sleep(pollIntervalMs);
  }
}

export async function runPollCycle(bot: Bot, profile: Profile): Promise<void> {
  const adapters = buildAdapters(profile);

  const results = await Promise.allSettled(adapters.map((adapter) => adapter.fetch()));
  const allVacancies: Vacancy[] = [];

  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      allVacancies.push(...result.value);
    } else {
      console.error(`[poller] источник ${adapters[i].name} упал:`, result.reason);
    }
  });

  const uniqueVacancies = dedupe(allVacancies);
  const newVacancies = await filterUnseen(uniqueVacancies);
  console.log(
    `[poller] источников: ${adapters.length}, вакансий всего: ${allVacancies.length}, новых: ${newVacancies.length}`,
  );

  let notified = 0;
const outcomes = await Promise.all(
  newVacancies.map((v) => processVacancy(bot, profile, v)),
);

notified += outcomes.filter(Boolean).length;

  console.log(`[poller] цикл завершён, уведомлений отправлено: ${notified}`);
}

function dedupe(vacancies: Vacancy[]): Vacancy[] {
  const seen = new Map<string, Vacancy>();
  for (const v of vacancies) {
    seen.set(`${v.source}:${v.externalId}`, v);
  }
  return [...seen.values()];
}

async function filterUnseen(vacancies: Vacancy[]): Promise<Vacancy[]> {
  const unseen: Vacancy[] = [];

  for (const v of vacancies) {
    const existing = await prisma.seenVacancy.findUnique({
      where: { source_externalId: { source: v.source, externalId: v.externalId } },
    });
    if (!existing) unseen.push(v);
  }

  return unseen;
}

async function processVacancy(
  bot: Bot,
  profile: Profile,
  vacancy: Vacancy,
): Promise<boolean> {
  const relevant = matchesProfile(vacancy, profile);

  const result: RelevanceResult = relevant
    ? {
        relevant: true,
        score: 100,
        reason:
          "Подходит по фильтрам: Frontend + React + TypeScript + Middle/Senior",
      }
    : {
        relevant: false,
        score: 0,
        reason: "Не прошла детерминированный профильный фильтр",
      };

  const commonData = {
    title: vacancy.title,
    company: vacancy.company,
    url: vacancy.url,
    salaryRaw: vacancy.salaryRaw,
    publishedAt: vacancy.publishedAt,
    isRelevant: result.relevant,
    relevanceScore: result.score,
    relevanceReason: result.reason,
  };

  await prisma.seenVacancy.upsert({
    where: {
      source_externalId: {
        source: vacancy.source,
        externalId: vacancy.externalId,
      },
    },
    create: {
      source: vacancy.source,
      externalId: vacancy.externalId,
      ...commonData,
    },
    update: commonData,
  });

  if (!relevant) return false;

  await notifySubscribers(bot, vacancy, result);

  await prisma.seenVacancy.update({
    where: {
      source_externalId: {
        source: vacancy.source,
        externalId: vacancy.externalId,
      },
    },
    data: {
      notified: true,
      notifiedAt: new Date(),
    },
  });

  return true;
}
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
