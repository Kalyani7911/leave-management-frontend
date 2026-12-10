"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Employee, Leave, Session, getSession } from "@/lib/api";
import { Avatar, StatusBadge, leaveTone } from "@/components/ui";
import RecordsTable from "@/components/RecordsTable";

type View = "team" | "approved" | "today";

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

export default function ManagerDashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [team, setTeam] = useState<Employee[]>([]);
  const [records, setRecords] = useState<Leave[]>([]);
  const [waiting, setWaiting] = useState(0);
  const [view, setView] = useState<View>("team");
  const [error, setError] = useState("");

  useEffect(() => {
    const current = getSession();
    if (!current) return;
    setSession(current);
    if (current.role === "MANAGER") {
      Promise.all([
        api.employees("active"),
        api.allLeaves(new Date().getFullYear(), ""),
        api.pending(current.employeeId),
      ])
        .then(([emps, recs, pend]) => {
          setTeam(emps.filter((e) => e.manager === current.name));
          setRecords(recs);
          setWaiting(pend.length);
        })
        .catch((e) => setError(e.message));
    }
  }, []);

  function openView(next: View) {
    setView(next);
    setTimeout(() => {
      document.getElementById("details")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "MANAGER") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        This page is only available to managers.
      </div>
    );
  }

  const today = todayIso();
  const approved = records.filter((r) => r.status === "APPROVED");
  const onLeaveToday = approved.filter((r) => r.fromDate <= today && r.toDate >= today);
  const list = view === "approved" ? approved : onLeaveToday;

  const cards: { key: View; label: string; value: number; style: string }[] = [
    { key: "team", label: "Team members", value: team.length, style: "bg-violet-50 text-violet-700" },
    { key: "approved", label: "Approved this year", value: approved.length, style: "bg-emerald-50 text-emerald-700" },
    { key: "today", label: "On leave today", value: onLeaveToday.length, style: "bg-sky-50 text-sky-700" },
  ];

  const titles: Record<View, string> = {
    team: `Your team (${team.length})`,
    approved: `Approved this year (${approved.length})`,
    today: `On leave today (${onLeaveToday.length})`,
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-violet-50 p-6">
        <div className="text-sm font-semibold text-violet-700">Manager workspace</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Manager Dashboard</h1>
        <p className="mt-1 text-muted">Your team, their leave records, and who is away today.</p>
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <button
            key={c.key}
            onClick={() => openView(c.key)}
            className={`rounded-xl p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${c.style} ${
              view === c.key ? "ring-2 ring-current ring-offset-2" : ""
            }`}
          >
            <div className="text-3xl font-semibold">{c.value}</div>
            <div className="mt-1 text-sm font-medium">{c.label}</div>
            <div className="mt-2 text-xs opacity-80">Click to view</div>
          </button>
        ))}
        <Link
          href="/manager/approvals"
          className="rounded-xl bg-amber-50 p-5 text-left text-amber-700 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="text-3xl font-semibold">{waiting}</div>
          <div className="mt-1 text-sm font-medium">Waiting for approval</div>
          <div className="mt-2 text-xs opacity-80">Open approvals →</div>
        </Link>
      </section>

      <section id="details" className="scroll-mt-6 space-y-3">
        <h2 className="text-lg font-semibold">{titles[view]}</h2>

        {view === "team" ? (
          team.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
              Nobody reports to you yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
                            {team.map((e) => (
                <Link
                  key={e.id}
                  href={`/hr/employee?id=${e.id}`}
                  className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Avatar name={e.name} />
                  <div className="flex-1">
                    <div className="font-semibold">{e.name}</div>
                    <div className="text-sm text-muted">
                      {e.employeeCode} · {e.department}
                    </div>
                    <div className="text-xs text-muted">
                      {e.employeeType.charAt(0) + e.employeeType.slice(1).toLowerCase()} · joined{" "}
                      {e.joiningDate}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-violet-700">View →</span>
                </Link>
              ))}
            </div>
          )
        ) : list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
            {view === "today" ? "Nobody in your team is on leave today." : "No approved leave this year yet."}
          </p>
        ) : (
          list.map((l) => (
            <div
              key={l.id}
              className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center"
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
              <StatusBadge status={l.status} />
            </div>
          ))
        )}
      </section>

      <RecordsTable
        title="Team leave records"
        subtitle="Leave records of the people who report to you."
      />
    </div>
  );
}