import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { decodeEntities, stripHtml } from "./htmlUtils";

const REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs";

interface RemotiveItem {
  id: number;
  url: string;
  title: string;
  company_name: string;
  tags?: string[];
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

interface RemotiveResponse {
  jobs: RemotiveItem[];
}

export class RemotiveAdapter implements SourceAdapter {
  name = "remotive";

  async fetch(): Promise<Vacancy[]> {
    try {
      // API не фильтрует по category/tag на практике (проверено вживую) — отдаёт
      // всю ленту, релевантность отсекаем сами через prefilter + LLM.
      const res = await fetch(REMOTIVE_API_URL, {
        headers: { "User-Agent": "JobRadar/1.0 (job search bot)" },
      });

      if (!res.ok) {
        console.error(`[remotive] запрос упал со статусом ${res.status}`);
        return [];
      }

      const data = (await res.json()) as RemotiveResponse;
      return data.jobs.map(mapItem);
    } catch (err) {
      console.error("[remotive] сбой запроса:", err);
      return [];
    }
  }
}

function mapItem(item: RemotiveItem): Vacancy {
  return {
    source: "remotive",
    externalId: String(item.id),
    title: decodeEntities(item.title),
    company: item.company_name ? decodeEntities(item.company_name) : null,
    url: item.url,
    description: decodeEntities(stripHtml(item.description ?? "")),
    location: item.candidate_required_location ?? null,
    remote: true,
    salaryRaw: item.salary || null,
    publishedAt: item.publication_date ? new Date(item.publication_date) : null,
    raw: item,
  };
}
