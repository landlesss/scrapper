import Parser from "rss-parser";
import type { SourceAdapter } from "./base";
import type { Vacancy } from "../../types/vacancy";
import { stripHtml } from "./htmlUtils";

type WwrItem = Parser.Item & { region?: string };

const parser = new Parser<unknown, WwrItem>({
  customFields: { item: ["region"] },
});

export interface WeWorkRemotelyConfig {
  feedUrls: string[];
}

export class WeWorkRemotelyAdapter implements SourceAdapter {
  name = "weworkremotely";

  constructor(private config: WeWorkRemotelyConfig) {}

  async fetch(): Promise<Vacancy[]> {
    const vacancies: Vacancy[] = [];

    for (const feedUrl of this.config.feedUrls) {
      try {
        const feed = await parser.parseURL(feedUrl);
        for (const item of feed.items) {
          if (!item.link || !item.title) continue;
          vacancies.push(mapItem(item));
        }
      } catch (err) {
        console.error(`[weworkremotely] сбой загрузки фида ${feedUrl}:`, err);
      }
    }

    return vacancies;
  }
}

function mapItem(item: WwrItem): Vacancy {
  const { company, title } = splitTitle(item.title ?? "");

  return {
    source: "weworkremotely",
    externalId: item.guid ?? item.link!,
    title,
    company,
    url: item.link!,
    description: stripHtml(item.content ?? item.contentSnippet ?? ""),
    location: item.region ?? null,
    remote: true,
    salaryRaw: null,
    publishedAt: item.pubDate ? new Date(item.pubDate) : null,
    raw: item,
  };
}

// Заголовки WWR приходят в формате "Компания: Должность"
function splitTitle(rawTitle: string): { company: string | null; title: string } {
  const separatorIndex = rawTitle.indexOf(": ");
  if (separatorIndex === -1) return { company: null, title: rawTitle };
  return {
    company: rawTitle.slice(0, separatorIndex),
    title: rawTitle.slice(separatorIndex + 2),
  };
}
