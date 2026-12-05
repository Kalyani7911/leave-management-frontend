"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, Balance, Employee, Leave, Session, getSession } from "@/lib/api";
import { Avatar, DayBlocks, StageBadge, StatusBadge, leaveTone } from "@/components/ui";

const field = "rounded-lg border border-line bg-surface px-3 py-2 text-sm";

function formatRange(from: string, to: string) {
  const f = new Date(from + "T00:00:00");
  const t = new Date(to + "T00:00:00");
  const day: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const end = t.toLocaleDateString("en-IN", { ...day, year: "numeric" });
  return from === to ? end : `${f.toLocaleDateString("en-IN", day)} to ${end}`;
}

function roleLabel(role: string) {
  return role === "HR" ? "HR" : role.charAt(0) + role.slice(1).toLowerCase();
}

export default function EmployeeProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [employeeId, setEmployeeId] = useState("");
  const [thisYear, setThisYear] = useState(0);
  const [year, setYear] = useState(0);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const y = new Date().getFullYear();
    setThisYear(y);
    setYear(y);
    setEmployeeId(new URLSearchParams(window.location.search).get("id") ?? "");
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (!session || session.role !== "HR" || !employeeId) return;
    api
      .employees()
      .then((all) => setEmployee(all.find((e) => String(e.id) === employeeId) ?? null))
      .catch((e) => setError(e.message));
    api.balance(employeeId).then(setBalances).catch((e) => setError(e.message));
  }, [session, employeeId]);

  useEffect(() => {
    if (!session || session.role !== "HR" || !employeeId || !year) return;
    setLoading(true);
    api
      .myLeaves(employeeId, year)
      .then(setLeaves)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [session, employeeId, year]);

  if (!session || !year) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "HR") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        Employee profiles are only available to HR.
      </div>
    );
  }

  if (!employeeId) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        No employee selected. Open one from the HR Dashboard.
      </div>
    );
  }

  const years = Array.from({ length: 7 }, (_, i) => thisYear + 1 - i);
  const sortedBalances = [...balances].sort((a, b) => a.leaveType.localeCompare(b.leaveType));

  return (
    <div className="space-y-6">
      <button
        onClick={() => router.back()}
        className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-bg"
      >
        ← Back
      </button>

      {error && (
        <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
      )}

      {employee && (
        <section className="rounded-xl border border-t-4 border-line border-t-sky-600 bg-surface p-6">
          <div className="flex items-center gap-4">
            <Avatar name={employee.name} />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{employee.name}</h1>
              <p className="text-muted">
                {roleLabel(employee.role)} · {employee.department}
              </p>
            </div>
          </div>
          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted">Employee ID</dt>
              <dd className="font-medium">{employee.employeeCode}</dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="font-medium">{employee.email}</dd>
            </div>
            <div>
              <dt className="text-muted">Department</dt>
              <dd className="font-medium">{employee.department}</dd>
            </div>
            <div>
              <dt className="text-muted">Reports to</dt>
              <dd className="font-medium">{employee.manager ?? "No manager"}</dd>
            </div>
          </dl>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Leave balance this year</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sortedBalances.map((b) => {
            const tone = leaveTone(b.leaveType);
            return (
              <div
                key={b.leaveType}
                className={`rounded-xl border border-t-4 border-line ${tone.edge} ${tone.soft} p-5`}
              >
                <div className={`text-sm font-semibold ${tone.text}`}>{b.leaveType}</div>
                {b.quota === null || b.remaining === null ? (
                  <>
                    <div className="mt-2 text-2xl font-semibold">Unlimited</div>
                    <div className="mt-3 text-xs text-muted">{b.used} days taken</div>
                  </>
                ) : (
                  <>
                    <div className="mt-2 text-2xl font-semibold">
                      {b.remaining}
                      <span className="ml-1 text-sm font-normal text-muted">left</span>
                    </div>
                    <div className="mt-3">
                      <DayBlocks quota={b.quota} used={b.used} tone={tone} />
                    </div>
                    <div className="mt-2 text-xs text-muted">
                      {b.used} of {b.quota} days used
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Leave records</h2>
          <select
            aria-label="Year"
            className={field}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-muted">Loading...</p>
        ) : leaves.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-line p-8 text-center text-sm text-muted">
            No leave records for {year}.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {leaves.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="flex items-center gap-3">
                  <span className={`h-10 w-1.5 rounded-full ${leaveTone(l.leaveType).bar}`} />
                  <div>
                    <div className="font-medium">{l.leaveType}</div>
                    <div className="text-sm text-muted">
                      {formatRange(l.fromDate, l.toDate)} ({l.days} {l.days === 1 ? "day" : "days"})
                    </div>
                    <div className="text-sm">{l.reason}</div>
                    {l.managerReason && (
                      <div className="mt-1 text-sm text-muted">Manager: {l.managerReason}</div>
                    )}
                    {l.decisionReason && (
                      <div className="mt-1 text-sm text-muted">Decision: {l.decisionReason}</div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={l.status} />
                  <StageBadge stage={l.stage} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}