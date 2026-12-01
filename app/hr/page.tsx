"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Leave, Session, getSession } from "@/lib/api";
import { Avatar, leaveTone } from "@/components/ui";
import RecordsTable from "@/components/RecordsTable";

function formatRange(from: string, to: string) {
  const f = new Date(from + "T00:00:00");
  const t = new Date(to + "T00:00:00");
  const day: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const end = t.toLocaleDateString("en-IN", { ...day, year: "numeric" });
  return from === to ? end : `${f.toLocaleDateString("en-IN", day)} to ${end}`;
}

function todayIso() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export default function HrDashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [records, setRecords] = useState<Leave[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setRecords(await api.allLeaves(new Date().getFullYear(), ""));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    const current = getSession();
    if (!current) return;
    setSession(current);
    if (current.role === "HR") {
      api.employees().then((all) => setEmployeeCount(all.length)).catch((e) => setError(e.message));
      load();
    }
  }, []);

  async function decide(action: "approve" | "reject", leave: Leave) {
    setError("");
    setMessage("");
    try {
      await api[action](leave.id);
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

  if (session.role !== "HR") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        This page is only available to HR.
      </div>
    );
  }

  const today = todayIso();
  const pending = records.filter((r) => r.status === "PENDING");
  const approved = records.filter((r) => r.status === "APPROVED");
  const onLeaveToday = approved.filter((r) => r.fromDate <= today && r.toDate >= today).length;

  const stats = [
    { label: "Employees", value: employeeCount, style: "bg-sky-50 text-sky-700" },
    { label: "Waiting for approval", value: pending.length, style: "bg-amber-50 text-amber-700" },
    { label: "Approved this year", value: approved.length, style: "bg-emerald-50 text-emerald-700" },
    { label: "On leave today", value: onLeaveToday, style: "bg-violet-50 text-violet-700" },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-rose-50 p-6">
        <div>
          <div className="text-sm font-semibold text-rose-700">HR workspace</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">HR Dashboard</h1>
          <p className="mt-1 text-muted">
            See every employee&apos;s leave, approve requests and import past records.
          </p>
        </div>
        <Link
          href="/import"
          className="rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
        >
          Import leave records
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-xl p-5 ${s.style}`}>
            <div className="text-3xl font-semibold">{s.value}</div>
            <div className="mt-1 text-sm font-medium">{s.label}</div>
          </div>
        ))}
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}
      {message && (
        <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">{message}</p>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Waiting for approval ({pending.length})</h2>
          {pending.map((l) => (
            <div
              key={l.id}
              className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center"
            >
              <Avatar name={l.employeeName} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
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
              <div className="flex gap-2">
                <button
                  onClick={() => decide("approve", l)}
                  className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                >
                  Approve
                </button>
                <button
                  onClick={() => decide("reject", l)}
                  className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-rejected hover:bg-rejected-bg"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      <RecordsTable
        title="All leave records"
        subtitle="Search by employee name or ID. Change the year to see past records."
      />
    </div>
  );
}