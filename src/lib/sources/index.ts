import type { SourceAdapter } from "./base";
import { HhAdapter } from "./hh";
import { RemoteOkAdapter } from "./remoteok";
import { WeWorkRemotelyAdapter } from "./weworkremotely";
import { RemotiveAdapter } from "./remotive";
import { ArbeitnowAdapter } from "./arbeitnow";
import { JobicyAdapter } from "./jobicy";
import { HimalayasAdapter } from "./himalayas";
import type { Profile } from "../config";

export function buildAdapters(profile: Profile): SourceAdapter[] {
  const adapters: SourceAdapter[] = [];

  if (profile.sources.hh?.enabled) {
    adapters.push(
      new HhAdapter({
        searchText: profile.sources.hh.searchText,
        schedule: profile.sources.hh.schedule,
      }),
    );
  }

  if (profile.sources.remoteok?.enabled) {
    adapters.push(new RemoteOkAdapter());
  }

  if (profile.sources.weworkremotely?.enabled) {
    adapters.push(new WeWorkRemotelyAdapter({ feedUrls: profile.sources.weworkremotely.feedUrls }));
  }

  if (profile.sources.remotive?.enabled) {
    adapters.push(new RemotiveAdapter());
  }

  if (profile.sources.arbeitnow?.enabled) {
    adapters.push(new ArbeitnowAdapter());
  }

  if (profile.sources.jobicy?.enabled) {
    adapters.push(new JobicyAdapter({ tag: profile.sources.jobicy.tag }));
  }

  if (profile.sources.himalayas?.enabled) {
    adapters.push(new HimalayasAdapter());
  }

  return adapters;
}
