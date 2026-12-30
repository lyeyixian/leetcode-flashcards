/** Times on the clock of the device. A day ends at midnight on that clock. */

const DAY = 86_400_000, MIN = 60_000;

/** Midnight before `now`, on a clock that is `offset` minutes ahead of UTC. */
export function startOfDay(now: Date, offset: number): Date {
  return new Date(Math.floor((now.getTime() + offset * MIN) / DAY) * DAY - offset * MIN);
}

export function endOfDay(now: Date, offset: number): Date {
  return new Date(startOfDay(now, offset).getTime() + DAY);
}

/** Monday 00:00 of the week of `now`. */
export function startOfWeek(now: Date): Date {
  const day = (now.getDay() + 6) % 7; // Monday is 0
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** The local date, such as 2026-12-14. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** An ISO time with the UTC offset of the device, such as 2026-12-14T08:15:00.000+08:00. */
export function isoWithOffset(d: Date): string {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  const abs = Math.abs(off);
  return (
    `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

export function formatDay(d: Date): string {
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
