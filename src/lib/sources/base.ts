import type { Vacancy } from "../../types/vacancy";

export interface SourceAdapter {
  name: string;

  /**
   * Забрать вакансии из источника и привести их к общему формату Vacancy.
   * Не должен бросать исключение на ожидаемых сбоях (сеть, рейт-лимит) —
   * логировать проблему и вернуть то, что успело получиться (даже []).
   */
  fetch(): Promise<Vacancy[]>;
}
