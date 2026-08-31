export type VacancySource =
  | "hh"
  | "remoteok"
  | "weworkremotely"
  | "remotive"
  | "arbeitnow"
  | "jobicy"
  | "himalayas";

export interface Vacancy {
  source: VacancySource;
  externalId: string;
  title: string;
  company: string | null;
  url: string;
  description: string;
  location: string | null;
  remote: boolean | null;
  salaryRaw: string | null;
  publishedAt: Date | null;
  raw: unknown;
}
