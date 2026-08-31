import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { decodeEntities, stripHtml } from "./htmlUtils";

const REMOTEOK_API_URL = "https://remoteok.com/api";

interface RemoteOkItem {
  id?: string;
  slug?: string;
  position?: string;
  company?: string;
  description?: string;
  location?: string;
  url?: string;
  date?: string;
  salary_min?: number;
  salary_max?: number;
}

export class RemoteOkAdapter implements SourceAdapter {
  name = "remoteok";

  async fetch(): Promise<Vacancy[]> {
    try {
      const res = await fetch(REMOTEOK_API_URL, {
        headers: { "User-Agent": "JobRadar/1.0 (job search bot)" },
      });

      if (!res.ok) {
        console.error(`[remoteok] запрос упал со статусом ${res.status}`);
        return [];
      }

      const data = (await res.json()) as RemoteOkItem[];

      // Первый элемент массива — служебная запись с условиями использования API, не вакансия.
      return data.filter(isRealJob).map(mapRemoteOkItem);
    } catch (err) {
      console.error("[remoteok] сбой запроса:", err);
      return [];
    }
  }
}

function isRealJob(item: RemoteOkItem): item is Required<Pick<RemoteOkItem, "id" | "position">> &
  RemoteOkItem {
  return Boolean(item.id && item.position);
}

function mapRemoteOkItem(item: RemoteOkItem): Vacancy {
  return {
    source: "remoteok",
    externalId: item.id!,
    title: decodeEntities(item.position!),
    company: item.company ? decodeEntities(item.company) : null,
    url: item.url ?? `https://remoteok.com/remote-jobs/${item.id}`,
    description: decodeEntities(stripHtml(item.description ?? "")),
    location: item.location || null,
    remote: true,
    salaryRaw: formatSalary(item.salary_min, item.salary_max),
    publishedAt: item.date ? new Date(item.date) : null,
    raw: item,
  };
}

function formatSalary(min?: number, max?: number): string | null {
  if (!min && !max) return null;
  if (min && max) return `$${min.toLocaleString()}–$${max.toLocaleString()}`;
  return `$${(min || max)!.toLocaleString()}`;
}

