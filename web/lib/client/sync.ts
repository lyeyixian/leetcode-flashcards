"use client";

import { type ApiApp, type Entry, type SettingChange, type SettingValue, State } from "@lf/shared";
import { hc } from "hono/client";

const QUEUE_KEY = "lf.retryQueue";
const DEVICE_KEY = "lf.device";

type Queue = { entries: Entry[]; settings: SettingChange[] };

function client() {
  return hc<ApiApp>(window.location.origin);
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** A name for this browser, kept in localStorage, so a log entry says which device made it. */
export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    const kind = /iPhone|iPad|Android/.test(navigator.userAgent) ? "phone" : "desktop";
    id = `${kind}-${newId().slice(0, 8)}`;
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function readQueue(): Queue {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (raw) {
      const q = JSON.parse(raw) as Partial<Queue>;
      return { entries: q.entries ?? [], settings: q.settings ?? [] };
    }
  } catch {
    // A broken queue is dropped. It holds only what failed to send.
  }
  return { entries: [], settings: [] };
}

function writeQueue(q: Queue) {
  if (q.entries.length === 0 && q.settings.length === 0) localStorage.removeItem(QUEUE_KEY);
  else localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function queueEntry(e: Entry) {
  const q = readQueue();
  q.entries.push(e);
  writeQueue(q);
}

export function queueSetting(key: string, value: SettingValue) {
  const q = readQueue();
  // Only the latest change of a key needs to go.
  q.settings = [...q.settings.filter((s) => s.key !== key), { key, value }];
  writeQueue(q);
}

let flushing: Promise<boolean> | null = null;
let again = false;

/**
 * Sends each item in the retry queue. Returns true if the queue is empty after.
 * A call during a send waits for it, then sends what came in during that send.
 */
export async function flushQueue(): Promise<boolean> {
  if (flushing) {
    again = true;
    return flushing;
  }
  flushing = sendQueue();
  try {
    let ok = await flushing;
    while (again && ok) {
      again = false;
      ok = await sendQueue();
    }
    const left = readQueue();
    return ok && left.entries.length === 0 && left.settings.length === 0;
  } finally {
    flushing = null;
    again = false;
  }
}

/** Sends what is in the queue now. Returns false if a request failed. */
async function sendQueue(): Promise<boolean> {
  const q = readQueue();
  try {
    if (q.entries.length > 0) {
      const res = await client().api.entries.$post({ json: { entries: q.entries } });
      if (!res.ok) return false;
      const now = readQueue();
      const sent = new Set(q.entries.map((e) => e.id));
      writeQueue({ ...now, entries: now.entries.filter((e) => !sent.has(e.id)) });
    }
    if (q.settings.length > 0) {
      const res = await client().api.settings.$post({ json: { changes: q.settings } });
      if (!res.ok) return false;
      const now = readQueue();
      const sent = new Set(q.settings.map((x) => JSON.stringify(x)));
      writeQueue({ ...now, settings: now.settings.filter((x) => !sent.has(JSON.stringify(x))) });
    }
    return true;
  } catch {
    return false;
  }
}

export type LoadResult = { ok: true; state: State } | { ok: false; status: number | null };

/** Sends the retry queue, then gets the log and the synced state. Items that are still in the queue are added on top. */
export async function loadState(): Promise<LoadResult> {
  await flushQueue();
  try {
    const res = await client().api.state.$get();
    if (!res.ok) return { ok: false, status: res.status };
    const state = State.parse(await res.json());
    const q = readQueue();
    const ids = new Set(state.entries.map((e) => e.id));
    const settings = { ...state.settings };
    for (const s of q.settings) settings[s.key] = s.value;
    return { ok: true, state: { entries: [...state.entries, ...q.entries.filter((e) => !ids.has(e.id))], settings } };
  } catch {
    return { ok: false, status: null };
  }
}
