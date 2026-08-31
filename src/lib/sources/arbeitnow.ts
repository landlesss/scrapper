import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { decodeEntities, stripHtml } from "./htmlUtils";

const ARBEITNOW_API_URL = "https://www.arbeitnow.com/api/job-board-api";
const MAX_PAGES = 1;

interface ArbeitnowItem {
  slug: string;
  company_name: string;
  title: string;
  description?: string;
  remote: boolean;
  url: string;
  tags?: string[];
  location?: string;
  created_at?: number; // unix timestamp (секунды)
}

interface ArbeitnowResponse {
  data: ArbeitnowItem[];
  links: { next: string | null };
}

export class ArbeitnowAdapter implements SourceAdapter {
  name = "arbeitnow";

  async fetch(): Promise<Vacancy[]> {
    const vacancies: Vacancy[] = [];
    let url: string | null = ARBEITNOW_API_URL;

    for (let page = 0; page < MAX_PAGES && url; page++) {
      try {
        const res: Response = await fetch(url, {
          headers: { "User-Agent": "JobRadar/1.0 (job search bot)" },
        });

        if (!res.ok) {
          console.error(`[arbeitnow] запрос упал со статусом ${res.status}`);
          break;
        }

        const data = (await res.json()) as ArbeitnowResponse;
        vacancies.push(...data.data.map(mapItem));
        url = data.links.next;
      } catch (err) {
        console.error("[arbeitnow] сбой запроса:", err);
        break;
      }
    }

    return vacancies;
  }
}

function mapItem(item: ArbeitnowItem): Vacancy {
  return {
    source: "arbeitnow",
    externalId: item.slug,
    title: decodeEntities(item.title),
    company: item.company_name ? decodeEntities(item.company_name) : null,
    url: item.url,
    description: decodeEntities(stripHtml(item.description ?? "")),
    location: item.location || null,
    remote: item.remote,
    salaryRaw: null,
    publishedAt: item.created_at ? new Date(item.created_at * 1000) : null,
    raw: item,
  };
}
