"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, HolidayItem, Session, getSession } from "@/lib/api";

export default function HolidaysPage() {
  const router = useRouter();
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

  async function run(h: HolidayItem, action: "avail" | "notAvail" | "submit") {
    if (
      action === "submit" &&
      !window.confirm(
        `Submit "${h.name}" as ${h.choice === "AVAIL" ? "Avail" : "Not availed"}? You cannot change it after submitting.`
      )
    ) {
      return;
    }
    setBusy(h.id);
    setError("");
    try {
      const updated =
        action === "avail"
          ? await api.availHoliday(h.id)
          : action === "notAvail"
          ? await api.notAvailHoliday(h.id)
          : await api.submitHoliday(h.id);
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

  const availed = items.filter((i) => i.choice === "AVAIL" && i.submitted).length;

  return (
    <div className="space-y-6">
      <button
        onClick={() => router.back()}
        className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-bg"
      >
        ← Back
      </button>

      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Government holidays</h1>
          <p className="mt-1 text-muted">
            Choose Avail or Not availed, then press Submit. A submitted choice cannot be changed.{" "}
            {availed} of 10 availed in {year}.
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

                {h.submitted ? (
                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${
                      h.choice === "AVAIL"
                        ? "bg-approved-bg text-approved"
                        : "bg-rejected-bg text-rejected"
                    }`}
                  >
                    {h.choice === "AVAIL" ? "Availed" : "Not availed"} · Submitted
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={busy === h.id}
                      onClick={() => run(h, "avail")}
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
                      onClick={() => run(h, "notAvail")}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                        h.choice === "NOT_AVAIL"
                          ? "bg-rejected text-white"
                          : "border border-line hover:bg-rejected-bg"
                      }`}
                    >
                      Not availed
                    </button>
                    <button
                      disabled={busy === h.id || !h.choice}
                      onClick={() => run(h, "submit")}
                      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-40"
                    >
                      Submit
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}