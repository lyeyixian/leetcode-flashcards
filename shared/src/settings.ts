/** The keys of the synced state, and the value each one has before a change. */
export const SETTING_KEYS = {
  newCardsPerDay: "newCardsPerDay",
  dailyNewProblem: "dailyNewProblem",
  companies: "companies",
} as const;

export const DEFAULT_NEW_CARDS_PER_DAY = 5;
export const MIN_NEW_CARDS_PER_DAY = 0;
export const MAX_NEW_CARDS_PER_DAY = 30;
export const DEFAULT_COMPANIES = ["jane-street", "google", "stripe", "supabase", "tiktok"];

/** A tick on the desk list is one key for each week and card, such as desk:2026-12-14:3. */
export function deskTickKey(weekStart: string, card: number): string {
  return `desk:${weekStart}:${card}`;
}
