"use client";

import { useEffect, useState } from "react";
import { api, Leave, Session, getSession } from "@/lib/api";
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

export default function ManagerPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [pending, setPending] = useState<Leave[]>([]);
  const [open, setOpen] = useState<{ id: number; action: "approve" | "reject" } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load(id: number) {
    try {
      setPending(await api.pending(id));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    const current = getSession();
    if (!current) return;
    setSession(current);
    if (current.role === "MANAGER") {
      load(current.employeeId);
    }
  }, []);

  async function decide(leave: Leave, action: "approve" | "reject", reason: string) {
    if (!session) return;
    setError("");
    setMessage("");
    try {
      await api[action](leave.id, reason);
      setOpen(null);
      setMessage(
        `${action === "approve" ? "Approved" : "Rejected"}: ${leave.employeeName}, ${leave.leaveType}.`
      );
      await load(session.employeeId);
    } catch (err) {
      setError((err as Error).message);
    }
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

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-violet-50 p-6">
        <div className="text-sm font-semibold text-violet-700">Manager workspace</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your team</h1>
        <p className="mt-1 text-muted">
          Approve requests from your team and see their leave records. {pending.length} waiting
          for you.
        </p>
      </section>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}
      {message && (
        <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">{message}</p>
      )}

      {pending.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
          You are all caught up. No requests are waiting for approval.
        </div>
      ) : (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            {pending.length} {pending.length === 1 ? "request" : "requests"} waiting
          </h2>
          {pending.map((l) => (
            <div
              key={l.id}
              className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-start"
            >
              <Avatar name={l.employeeName} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{l.employeeName}</span>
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
                                {l.days > 5 && (
                  <div className="mt-1 text-xs font-medium text-sky-700">
                    Long leave: after you approve, it goes to HR for the final decision.
                  </div>
                )}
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
          ))}
        </section>
      )}

      <RecordsTable
        title="Team leave records"
        subtitle="Leave records of the people who report to you."
      />
    </div>
  );
}