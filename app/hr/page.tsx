"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { api, Employee, Leave, Session, getSession } from "@/lib/api";
import { Avatar, StatusBadge, leaveTone } from "@/components/ui";
import DecisionForm from "@/components/DecisionForm";
import RecordsTable from "@/components/RecordsTable";

type View = "employees" | "pending" | "approved" | "today";
type EmpStatus = "active" | "offboarded" | "all";

const field = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm";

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

function roleLabel(role: string) {
  return role === "HR" ? "HR" : role === "ADMIN" ? "Admin" : role.charAt(0) + role.slice(1).toLowerCase();
}

function typeLabel(type: string) {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

export default function HrDashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [activeList, setActiveList] = useState<Employee[]>([]);
  const [empStatus, setEmpStatus] = useState<EmpStatus>("active");
  const [records, setRecords] = useState<Leave[]>([]);
  const [pendingHr, setPendingHr] = useState<Leave[]>([]);
  const [view, setView] = useState<View>("pending");
  const [open, setOpen] = useState<{ id: number; action: "approve" | "reject" } | null>(null);
  const [offReasons, setOffReasons] = useState<string[]>([]);
  const [offOpen, setOffOpen] = useState(false);
  const [offForm, setOffForm] = useState({ employeeId: "", date: "", reason: "" });
  const [offBusy, setOffBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadLeaves() {
    try {
      setRecords(await api.allLeaves(new Date().getFullYear(), ""));
      setPendingHr(await api.pendingHr());
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function loadActive() {
    try {
      setActiveList(await api.employees("active"));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function loadEmployees(status: EmpStatus) {
    try {
      setEmployees(await api.employees(status));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    const current = getSession();
    if (!current) return;
    setSession(current);
    if (current.role === "HR") {
      loadLeaves();
      loadActive();
      api
        .reasons()
        .then((all) => setOffReasons(all.filter((r) => r.kind === "OFFBOARD").map((r) => r.label)))
        .catch((e) => setError(e.message));
    }
  }, []);

  useEffect(() => {
    if (session?.role === "HR") {
      loadEmployees(empStatus);
    }
  }, [session, empStatus]);

  async function decide(leave: Leave, action: "approve" | "reject", reason: string) {
    setError("");
    setMessage("");
    try {
      await api[action](leave.id, reason);
      setOpen(null);
      setMessage(
        `${action === "approve" ? "Approved" : "Rejected"}: ${leave.employeeName}, ${leave.leaveType}.`
      );
      await loadLeaves();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function openOffboard() {
    setOffForm({ employeeId: "", date: todayIso(), reason: "" });
    setOffOpen(true);
    setError("");
    setMessage("");
  }

  async function submitOffboard(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const person = activeList.find((p) => String(p.id) === offForm.employeeId);
    if (!person) return;
    if (
      !window.confirm(
        `Offboard ${person.name} (${person.employeeCode})? They will no longer be able to sign in.`
      )
    ) {
      return;
    }
    setOffBusy(true);
    setError("");
    try {
      await api.offboard(person.id, offForm.date, offForm.reason);
      setMessage(`${person.name} is now inactive.`);
      setOffOpen(false);
      await Promise.all([loadActive(), loadEmployees(empStatus), loadLeaves()]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOffBusy(false);
    }
  }

  function openView(next: View) {
    setView(next);
    setOpen(null);
    setTimeout(() => {
      document.getElementById("details")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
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
  const pending = pendingHr;
  const approved = records.filter((r) => r.status === "APPROVED");
  const onLeaveToday = approved.filter((r) => r.fromDate <= today && r.toDate >= today);
  const offboardable = activeList.filter(
    (p) => p.role !== "HR" && p.role !== "ADMIN" && p.id !== session.employeeId
  );

  const cards: { key: View; label: string; value: number; style: string }[] = [
    { key: "employees", label: "All employees", value: activeList.length, style: "bg-sky-50 text-sky-700" },
    { key: "pending", label: "Waiting for approval", value: pending.length, style: "bg-amber-50 text-amber-700" },
    { key: "approved", label: "Approved this year", value: approved.length, style: "bg-emerald-50 text-emerald-700" },
    { key: "today", label: "On leave today", value: onLeaveToday.length, style: "bg-violet-50 text-violet-700" },
  ];

  const titles: Record<View, string> = {
    employees: "Employees",
    pending: `Waiting for approval (${pending.length})`,
    approved: `Approved this year (${approved.length})`,
    today: `On leave today (${onLeaveToday.length})`,
  };
  const emptyText: Record<View, string> = {
    employees: "No employees in this list.",
    pending: "You are all caught up. No requests are waiting for approval.",
    approved: "No approved leave this year yet.",
    today: "Nobody is on leave today.",
  };
  const list = view === "pending" ? pending : view === "approved" ? approved : onLeaveToday;

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-sky-50 p-6">
        <div className="text-sm font-semibold text-sky-700">HR workspace</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">HR Dashboard</h1>
        <p className="mt-1 text-muted">
          See every employee&apos;s leave, approve requests and offboard employees.
        </p>
      </section>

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
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}
      {message && (
        <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">{message}</p>
      )}

      <section id="details" className="scroll-mt-6 space-y-3">
        <h2 className="text-lg font-semibold">{titles[view]}</h2>

        {view === "employees" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="empStatus" className="text-sm text-muted">
                Show
              </label>
              <select
                id="empStatus"
                className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                value={empStatus}
                onChange={(e) => setEmpStatus(e.target.value as EmpStatus)}
              >
                <option value="active">Current employees</option>
                <option value="offboarded">Inactive employees</option>
                <option value="all">All employees</option>
              </select>
              <span className="text-sm text-muted">{employees.length} shown</span>
              
            </div>


            {employees.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
                {emptyText.employees}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="w-full min-w-[48rem] text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="p-3 font-medium">Employee</th>
                      <th className="p-3 font-medium">Type</th>
                      <th className="p-3 font-medium">Onboarded</th>
                      <th className="p-3 font-medium">Last working day</th>
                      <th className="p-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {employees.map((e) => (
                      <tr key={e.id} className="hover:bg-bg">
                        <td className="p-3">
                          <Link href={`/hr/employee?id=${e.id}`} className="flex items-center gap-3">
                            <Avatar name={e.name} />
                            <span>
                              <span className="block font-semibold text-sky-700 hover:underline">
                                {e.name}
                              </span>
                              <span className="block text-xs text-muted">
                                {e.employeeCode} · {roleLabel(e.role)} · {e.department}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="p-3">{typeLabel(e.employeeType)}</td>
                        <td className="p-3">{e.joiningDate}</td>
                        <td className="p-3">
                          {e.lastWorkingDate ?? "-"}
                          {e.offboardReason && (
                            <div className="text-xs text-muted">{e.offboardReason}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              e.active
                                ? "bg-approved-bg text-approved"
                                : "bg-rejected-bg text-rejected"
                            }`}
                          >
                            {e.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
            {emptyText[view]}
          </p>
        ) : (
          list.map((l) => (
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
                {l.managerReason && (
                  <div className="mt-1 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-700">
                    Manager&apos;s reason for approving: {l.managerReason}
                  </div>
                )}
                {l.decisionReason && (
                  <div className="mt-1 text-sm text-muted">Decision: {l.decisionReason}</div>
                )}
              </div>

              {view === "pending" ? (
                open?.id === l.id ? (
                  <DecisionForm
                    action={open.action}
                    hrStage={l.stage === "WAITING_HR"}
                    managerReason={l.managerReason}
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
                )
              ) : (
                <StatusBadge status={l.status} />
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