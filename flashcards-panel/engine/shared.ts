export type EntryKind = "session" | "extra" | "new-problem" | "daily";
export type Entry = { id: string; card: number; rating: number; time: string; device: string; kind: EntryKind };
export type SettingValue = string | number | boolean | string[] | null;
export const SETTING_KEYS = { newCardsPerDay: "new_cards_per_day", dailyNewProblem: "daily_new_problem", companies: "companies" } as const;
export const DEFAULT_NEW_CARDS_PER_DAY = 5, MIN_NEW_CARDS_PER_DAY = 1, MAX_NEW_CARDS_PER_DAY = 20;
export const DEFAULT_COMPANIES: string[] = [];
