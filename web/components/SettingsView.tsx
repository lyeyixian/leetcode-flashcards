"use client";

import { MAX_NEW_CARDS_PER_DAY, MIN_NEW_CARDS_PER_DAY, SETTING_KEYS } from "@lf/shared";
import Link from "next/link";
import { useApp } from "./AppProvider";

export function SettingsView() {
  const { settings, setSetting } = useApp();
  const n = settings.newCardsPerDay;
  return (
    <div>
      <h1>Settings</h1>
      <section className="setting">
        <h2 id="new-cards-label">New cards a day</h2>
        <fieldset className="stepper" aria-labelledby="new-cards-label">
          <button
            type="button"
            className="button"
            aria-label="Fewer new cards a day"
            disabled={n <= MIN_NEW_CARDS_PER_DAY}
            onClick={() => setSetting(SETTING_KEYS.newCardsPerDay, n - 1)}
          >
            −
          </button>
          <output data-testid="new-cards-a-day" aria-live="polite">
            {n}
          </output>
          <button
            type="button"
            className="button"
            aria-label="More new cards a day"
            disabled={n >= MAX_NEW_CARDS_PER_DAY}
            onClick={() => setSetting(SETTING_KEYS.newCardsPerDay, n + 1)}
          >
            +
          </button>
        </fieldset>
      </section>
      <section className="setting row-between">
        <h2 id="daily-label">Daily new problem</h2>
        <button
          type="button"
          role="switch"
          aria-checked={settings.dailyNewProblem}
          aria-labelledby="daily-label"
          className="switch"
          onClick={() => setSetting(SETTING_KEYS.dailyNewProblem, !settings.dailyNewProblem)}
        >
          <span>{settings.dailyNewProblem ? "On" : "Off"}</span>
        </button>
      </section>
      <section className="setting">
        <Link href="/settings/companies" className="button wide secondary">
          Company lists
        </Link>
      </section>
    </div>
  );
}
