import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { decodeEntities, stripHtml } from "./htmlUtils";

const HIMALAYAS_API_URL = "https://himalayas.app/jobs/api";

export interface HimalayasConfig {
  limit?: number;
}

interface HimalayasItem {
  guid: string;
  title: string;
  companyName?: string;
  companySlug?: string;
  applicationLink?: string;
  description?: string;
  excerpt?: string;
  locationRestrictions?: string[];
  minSalary?: number;
  maxSalary?: number;
  currency?: string;
  pubDate?: number; // unix timestamp (секунды)
}

interface HimalayasResponse {
  jobs: HimalayasItem[];
}

export class HimalayasAdapter implements SourceAdapter {
  name = "himalayas";

  constructor(private config: HimalayasConfig = {}) {}

  async fetch(): Promise<Vacancy[]> {
    const params = new URLSearchParams({ limit: String(this.config.limit ?? 50) });

    try {
      // Ни один из query-параметров фильтрации на практике не работает (проверено
      // вживую) — отдаёт последние вакансии без учёта фильтра. Полагаемся на
      // prefilter + LLM, как и с остальными источниками без серверной фильтрации.
      const res = await fetch(`${HIMALAYAS_API_URL}?${params.toString()}`, {
        headers: { "User-Agent": "JobRadar/1.0 (job search bot)" },
      });

      if (!res.ok) {
        console.error(`[himalayas] запрос упал со статусом ${res.status}`);
        return [];
      }

      const data = (await res.json()) as HimalayasResponse;
      return data.jobs.map(mapItem);
    } catch (err) {
      console.error("[himalayas] сбой запроса:", err);
      return [];
    }
  }
}

function mapItem(item: HimalayasItem): Vacancy {
  return {
    source: "himalayas",
    externalId: item.guid,
    title: decodeEntities(item.title),
    company: companyNameFromSlug(item.companySlug),
    url: item.applicationLink ?? `https://himalayas.app/jobs/${item.guid}`,
    description: decodeEntities(stripHtml(item.description ?? item.excerpt ?? "")),
    location: item.locationRestrictions?.length ? item.locationRestrictions.join(", ") : null,
    remote: true,
    salaryRaw: formatSalary(item.minSalary, item.maxSalary, item.currency),
    publishedAt: item.pubDate ? new Date(item.pubDate * 1000) : null,
    raw: item,
  };
}

// Бесплатный тариф Himalayas API отдаёт companyName/companyLogo как заглушки
// ("name"/"thumbnail_url" буквально) — единственное реальное поле про компанию
// это companySlug, из него и восстанавливаем читаемое название.
function companyNameFromSlug(slug?: string): string | null {
  if (!slug) return null;
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatSalary(min?: number, max?: number, currency?: string): string | null {
  if (!min && !max) return null;
  const cur = currency ?? "";
  if (min && max) return `${min.toLocaleString()}–${max.toLocaleString()} ${cur}`.trim();
  return `${(min || max)!.toLocaleString()} ${cur}`.trim();
}
