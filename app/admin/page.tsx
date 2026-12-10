"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Employee, Leave, Session, getSession } from "@/lib/api";
import { Avatar, leaveTone } from "@/components/ui";
import DecisionForm from "@/components/DecisionForm";
import RecordsTable from "@/components/RecordsTable";

function formatRange(from: string, to: string) {
  const f = new Date(from + "T00:00:00");
  const t = new Date(to + "T00:00:00");
  const day: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const end = t.toLocaleDateString("en-IN", { ...day, year: "numeric" });
  return from === to ? end : `${f.toLocaleDateString("en-IN", day)} to ${end}`;
}

export default function AdminDashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [pending, setPending] = useState<Leave[]>([]);
  const [hrUsers, setHrUsers] = useState<Employee[]>([]);
  const [headcount, setHeadcount] = useState(0);
  const [open, setOpen] = useState<{ id: number; action: "approve" | "reject" } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setPending(await api.pendingAdmin());
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    const current = getSession();
    if (!current) return;
    setSession(current);
    if (current.role === "ADMIN") {
      load();
      api.hrUsers().then(setHrUsers).catch((e) => setError(e.message));
      api.employees("active").then((a) => setHeadcount(a.length)).catch((e) => setError(e.message));
    }
  }, []);

  async function decide(leave: Leave, action: "approve" | "reject", reason: string) {
    setError("");
    setMessage("");
    try {
      await api[action](leave.id, reason);
      setOpen(null);
      setMessage(
        `${action === "approve" ? "Approved" : "Rejected"}: ${leave.employeeName}, ${leave.leaveType}.`
      );
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "ADMIN") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        This page is only available to the Admin.
      </div>
    );
  }

  const cards = [
    { label: "Active employees", value: headcount, style: "bg-sky-50 text-sky-700" },
    { label: "HR users", value: hrUsers.length, style: "bg-violet-50 text-violet-700" },
    { label: "HR leave waiting for you", value: pending.length, style: "bg-amber-50 text-amber-700" },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-100 p-6">
        <div>
          <div className="text-sm font-semibold text-slate-700">Admin workspace</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Admin Dashboard</h1>
          <p className="mt-1 text-muted">
            Create HR users, decide HR leave requests, and see every leave record.
          </p>
        </div>
        <Link
          href="/admin/hr-users"
          className="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-900"
        >
          Create an HR user
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl p-5 ${c.style}`}>
            <div className="text-3xl font-semibold">{c.value}</div>
            <div className="mt-1 text-sm font-medium">{c.label}</div>
          </div>
        ))}
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}
      {message && (
        <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">{message}</p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">HR leave requests waiting for you ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
            No HR leave requests are waiting.
          </p>
        ) : (
          pending.map((l) => (
            <div
              key={l.id}
              className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-start"
            >
              <Avatar name={l.employeeName} />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{l.employeeName}</span>
                  <span className="text-xs text-muted">{l.employeeCode}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${leaveTone(l.leaveType).soft} ${leaveTone(l.leaveType).text}`}
                  >
                    {l.leaveType}
                  </span>
                </div>
                <div className="text-sm text-muted">
                  {formatRange(l.fromDate, l.toDate)} ({l.days} {l.days === 1 ? "day" : "days"})
                </div>
                {l.reason && <div className="mt-1 text-sm">{l.reason}</div>}
              </div>

              {open?.id === l.id ? (
                <DecisionForm
                  action={open.action}
                  onConfirm={(reason) => decide(l, open.action, reason)}
                  onCancel={() => setOpen(null)}
                />
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setOpen({ id: l.id, action: "approve" })}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => setOpen({ id: l.id, action: "reject" })}
                    className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-rejected hover:bg-rejected-bg"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      <RecordsTable
        title="All leave records"
        subtitle="Search by employee name or ID. Change the year to see past records."
      />
    </div>
  );
}