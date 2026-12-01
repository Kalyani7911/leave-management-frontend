"use client";

import { useEffect, useState } from "react";
import { api, HolidayItem, Session, getSession } from "@/lib/api";

export default function HolidaysPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [thisYear, setThisYear] = useState(0);
  const [year, setYear] = useState(0);
  const [items, setItems] = useState<HolidayItem[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const y = new Date().getFullYear();
    setThisYear(y);
    setYear(y);
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (!session || !year) return;
    setError("");
    api.holidays(year).then(setItems).catch((e) => setError(e.message));
  }, [session, year]);

  async function choose(h: HolidayItem, avail: boolean) {
    setBusy(h.id);
    setError("");
    try {
      const updated = avail ? await api.availHoliday(h.id) : await api.notAvailHoliday(h.id);
      setItems((list) => list.map((i) => (i.id === updated.id ? updated : i)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!session || !year) {
    return <p className="text-muted">Loading...</p>;
  }

  const availed = items.filter((i) => i.choice === "AVAIL").length;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Government holidays</h1>
          <p className="mt-1 text-muted">
            Choose Avail for the holidays you take off. {availed} of 10 availed in {year}.
          </p>
        </div>
        <div>
          <label htmlFor="year" className="mb-1 block text-sm text-muted">
            Year
          </label>
          <select
            id="year"
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[thisYear, thisYear + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}

      <section className="rounded-xl border border-t-4 border-line border-t-violet-500 bg-surface p-5">
        {items.length === 0 ? (
          <p className="text-sm text-muted">No holidays are listed for {year}.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((h) => (
              <li
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <div className="font-medium">{h.name}</div>
                  <div className="text-sm text-muted">
                    {new Date(h.date + "T00:00:00").toLocaleDateString("en-IN", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={busy === h.id}
                    onClick={() => choose(h, true)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                      h.choice === "AVAIL"
                        ? "bg-approved text-white"
                        : "border border-line hover:bg-approved-bg"
                    }`}
                  >
                    Avail
                  </button>
                  <button
                    disabled={busy === h.id}
                    onClick={() => choose(h, false)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                      h.choice === "NOT_AVAIL"
                        ? "bg-rejected text-white"
                        : "border border-line hover:bg-rejected-bg"
                    }`}
                  >
                    Not avail
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}