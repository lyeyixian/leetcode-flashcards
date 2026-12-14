"use client";

import type { Entry, EntryKind, SettingValue } from "@lf/shared";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { deviceId, flushQueue, loadState, newId, queueEntry, queueSetting } from "@/lib/client/sync";
import type { Settings } from "@/lib/plan";
import { readSettings } from "@/lib/settings";
import { isoWithOffset } from "@/lib/time";

type AppData = {
  entries: Entry[];
  rawSettings: Record<string, SettingValue>;
  settings: Settings;
  rate: (card: number, rating: number, kind: EntryKind) => void;
  setSetting: (key: string, value: SettingValue) => void;
};

const AppContext = createContext<AppData | null>(null);

export function useApp(): AppData {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp needs AppProvider");
  return ctx;
}

export const NO_CONNECTION = "No connection. Check your signal and Tailscale.";

export function AppProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready" | "offline" | "forbidden">("loading");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [rawSettings, setRawSettings] = useState<Record<string, SettingValue>>({});

  const load = useCallback(async () => {
    setStatus("loading");
    const r = await loadState();
    if (r.ok) {
      setEntries(r.state.entries);
      setRawSettings(r.state.settings);
      setStatus("ready");
    } else {
      setStatus(r.status === 403 ? "forbidden" : "offline");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Send the retry queue again when the browser is back online, when the page comes back to the front, and every 20 s.
  useEffect(() => {
    const flush = () => void flushQueue();
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", flush);
    const timer = window.setInterval(flush, 20_000);
    return () => {
      window.removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", flush);
      window.clearInterval(timer);
    };
  }, []);

  const lastTime = useRef(0);
  const rate = useCallback((card: number, rating: number, kind: EntryKind) => {
    // Two ratings never share a time, so the log always replays in the order of the taps.
    const t = Math.max(Date.now(), lastTime.current + 1);
    lastTime.current = t;
    const entry: Entry = { id: newId(), card, rating, time: isoWithOffset(new Date(t)), device: deviceId(), kind };
    queueEntry(entry);
    setEntries((list) => [...list, entry]);
    void flushQueue();
  }, []);

  const setSetting = useCallback((key: string, value: SettingValue) => {
    queueSetting(key, value);
    setRawSettings((s) => ({ ...s, [key]: value }));
    void flushQueue();
  }, []);

  const value = useMemo<AppData>(
    () => ({ entries, rawSettings, settings: readSettings(rawSettings), rate, setSetting }),
    [entries, rawSettings, rate, setSetting],
  );

  if (status === "loading") {
    return (
      <p className="status" aria-busy="true">
        Loading…
      </p>
    );
  }
  if (status !== "ready") {
    return (
      <div className="status" role="alert">
        <p>{status === "forbidden" ? "This site accepts only its owner." : NO_CONNECTION}</p>
        <button type="button" className="button" onClick={() => void load()}>
          Try again
        </button>
      </div>
    );
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
