import { readFileSync } from "node:fs";
import { parse } from "yaml";

export interface Profile {
  role: {
    titles: string[];
    seniority: string[];
  };
  skills: {
    mustHave: string[];
    niceToHave: string[];
  };
  location: {
    remoteOnly: boolean;
  };
  exclude: {
    companies: string[];
    keywords: string[];
  };
  notes?: string;
  llm: {
    model: string;
    relevanceThreshold: number;
  };
  sources: {
    hh?: {
      enabled: boolean;
      searchText: string;
      schedule?: "remote" | "fullDay" | "shift" | "flexible";
    };
    remoteok?: {
      enabled: boolean;
    };
    weworkremotely?: {
      enabled: boolean;
      feedUrls: string[];
    };
    remotive?: {
      enabled: boolean;
    };
    arbeitnow?: {
      enabled: boolean;
    };
    jobicy?: {
      enabled: boolean;
      tag?: string;
    };
    himalayas?: {
      enabled: boolean;
    };
  };
}

export function loadProfile(path = "profile.yaml"): Profile {
  const raw = readFileSync(path, "utf-8");
  return parse(raw) as Profile;
}
