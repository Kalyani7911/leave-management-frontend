"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, LeaveType, ReasonItem, Session, getSession } from "@/lib/api";

const field = "rounded-lg border border-line bg-surface px-3 py-2 text-sm";

const SECTIONS: { kind: string; title: string; help: string }[] = [
  { kind: "APPROVE", title: "Reasons for approving (manager)", help: "Shown to managers when they approve a leave." },
  { kind: "REJECT", title: "Reasons for rejecting (manager)", help: "Shown to managers when they reject a leave." },
  { kind: "HR_APPROVE", title: "Reasons for approving a long leave (HR)", help: "Shown to HR when approving a long leave." },
  { kind: "HR_REJECT", title: "Reasons for rejecting a long leave (HR)", help: "Shown to HR when rejecting a long leave." },
    { kind: "REMARK", title: "Employee remarks", help: "Remark names that can be used in the remarks column of the onboarding file." },
      { kind: "OFFBOARD", title: "Reasons for offboarding", help: "Allowed values for the reason column in the offboarding file." },
];

function ReasonList({
  title,
  help,
  items,
  onAdd,
  onToggle,
}: {
  title: string;
  help: string;
  items: ReasonItem[];
  onAdd: (label: string) => Promise<void>;
  onToggle: (item: ReasonItem) => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!label.trim()) return;
    setBusy(true);
    setError("");
    try {
      await onAdd(label.trim());
      setLabel("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted">{help}</p>

      <ul className="mt-3 divide-y divide-line">
        {items.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className={r.archived ? "text-muted line-through" : ""}>
              {r.label}
              {r.archived && <span className="ml-2 text-xs no-underline">(archived)</span>}
            </span>
            <button
              onClick={() => onToggle(r)}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                r.archived
                  ? "border-approved text-approved hover:bg-approved-bg"
                  : "border-line text-muted hover:bg-bg"
              }`}
            >
              {r.archived ? "Restore" : "Archive"}
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="py-2 text-sm text-muted">Nothing here yet.</li>}
      </ul>

      <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
        <input
          className={`${field} min-w-0 flex-1`}
          maxLength={100}
          placeholder="Add a new reason"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button
          disabled={busy}
          className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
        >
          Add
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-rejected">{error}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [all, setAll] = useState<ReasonItem[]>([]);
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if ((current?.role === "HR" || current?.role === "ADMIN")) {
      api.allReasons().then(setAll).catch((e) => setError(e.message));
      api.leaveTypes().then(setTypes).catch((e) => setError(e.message));
    }
  }, []);

  async function add(kind: string, label: string, category?: string) {
    const created = await api.addReason(kind, label, category);
    setAll((list) => [...list, created]);
  }

  async function toggle(item: ReasonItem) {
    const updated = item.archived ? await api.restoreReason(item.id) : await api.archiveReason(item.id);
    setAll((list) => list.map((r) => (r.id === updated.id ? updated : r)));
  }

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "HR" && session.role !== "ADMIN") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        Settings are only available to HR.
      </div>
    );
  }

  const requestTypes = [...types]
    .filter((t) => t.name !== "Government Holiday")
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Dropdown list details</h1>
        <p className="mt-1 text-muted">
          Edit the dropdown lists. You can add new items and archive old ones. Nothing is deleted:
          archived items disappear from the dropdowns, but old records keep them, and you can
          restore an item at any time.
        </p>
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Reasons for requesting leave</h2>
        <p className="text-sm text-muted">
          Employees choose from these when they request leave. &quot;Other&quot; is always available.
          Government holidays use the holiday list instead.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {requestTypes.map((t) => (
            <ReasonList
              key={t.id}
              title={t.name}
              help="Reasons shown for this category."
              items={all.filter((r) => r.kind === "REQUEST" && r.category === t.name)}
              onAdd={(label) => add("REQUEST", label, t.name)}
              onToggle={toggle}
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Reasons for approving and rejecting</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {SECTIONS.map((s) => (
            <ReasonList
              key={s.kind}
              title={s.title}
              help={s.help}
              items={all.filter((r) => r.kind === s.kind)}
              onAdd={(label) => add(s.kind, label)}
              onToggle={toggle}
            />
          ))}
        </div>
      </section>
    </div>
  );
}