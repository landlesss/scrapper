import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { decodeEntities, stripHtml } from "./htmlUtils";

const JOBICY_API_URL = "https://jobicy.com/api/v2/remote-jobs";

export interface JobicyConfig {
  tag?: string;
  count?: number;
}

interface JobicyItem {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  jobGeo?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
}

interface JobicyResponse {
  jobs: JobicyItem[];
}

export class JobicyAdapter implements SourceAdapter {
  name = "jobicy";

  constructor(private config: JobicyConfig = {}) {}

  async fetch(): Promise<Vacancy[]> {
    const params = new URLSearchParams({ count: String(this.config.count ?? 50) });
    if (this.config.tag) params.set("tag", this.config.tag);

    try {
      const res = await fetch(`${JOBICY_API_URL}?${params.toString()}`, {
        headers: { "User-Agent": "JobRadar/1.0 (job search bot)" },
      });

      if (!res.ok) {
        console.error(`[jobicy] запрос упал со статусом ${res.status}`);
        return [];
      }

      const data = (await res.json()) as JobicyResponse;
      return data.jobs.map(mapItem);
    } catch (err) {
      console.error("[jobicy] сбой запроса:", err);
      return [];
    }
  }
}

function mapItem(item: JobicyItem): Vacancy {
  return {
    source: "jobicy",
    externalId: String(item.id),
    title: decodeEntities(item.jobTitle),
    company: item.companyName ? decodeEntities(item.companyName) : null,
    url: item.url,
    description: decodeEntities(stripHtml(item.jobDescription ?? item.jobExcerpt ?? "")),
    location: item.jobGeo ?? null,
    remote: true,
    salaryRaw: formatSalary(item.salaryMin, item.salaryMax, item.salaryCurrency),
    publishedAt: item.pubDate ? new Date(item.pubDate) : null,
    raw: item,
  };
}

function formatSalary(min?: number, max?: number, currency?: string): string | null {
  if (!min && !max) return null;
  const cur = currency ?? "";
  if (min && max) return `${min.toLocaleString()}–${max.toLocaleString()} ${cur}`.trim();
  return `${(min || max)!.toLocaleString()} ${cur}`.trim();
}
