import {
  DEFAULT_COMPANIES,
  DEFAULT_NEW_CARDS_PER_DAY,
  MAX_NEW_CARDS_PER_DAY,
  MIN_NEW_CARDS_PER_DAY,
  SETTING_KEYS,
  type SettingValue,
} from "@lf/shared";
import type { Settings } from "./plan";

/** The settings with their defaults, from the synced state. */
export function readSettings(raw: Record<string, SettingValue>): Settings {
  const n = raw[SETTING_KEYS.newCardsPerDay];
  const daily = raw[SETTING_KEYS.dailyNewProblem];
  const companies = raw[SETTING_KEYS.companies];
  return {
    newCardsPerDay:
      typeof n === "number"
        ? Math.min(MAX_NEW_CARDS_PER_DAY, Math.max(MIN_NEW_CARDS_PER_DAY, n))
        : DEFAULT_NEW_CARDS_PER_DAY,
    dailyNewProblem: daily === true,
    companies: Array.isArray(companies) ? companies : DEFAULT_COMPANIES,
  };
}
