"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, Balance, Employee, Leave, ReasonItem, Session, getSession } from "@/lib/api";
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
  return role === "HR" || role === "ADMIN"
    ? role === "HR"
      ? "HR"
      : "Admin"
    : role.charAt(0) + role.slice(1).toLowerCase();
}

function typeLabel(type: string) {
  return type.charAt(0) + type.slice(1).toLowerCase();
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
  const [remarkOptions, setRemarkOptions] = useState<ReasonItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [savingRemarks, setSavingRemarks] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isHrUser = session?.role === "HR" || session?.role === "ADMIN";
  const allowed = isHrUser || session?.role === "MANAGER";

  useEffect(() => {
    const y = new Date().getFullYear();
    setThisYear(y);
    setYear(y);
    setEmployeeId(new URLSearchParams(window.location.search).get("id") ?? "");
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (!allowed || !employeeId) return;
    api
      .employees("all")
      .then((all) => {
        const found = all.find((e) => String(e.id) === employeeId) ?? null;
        setEmployee(found);
        setSelected(found ? found.remarks.map((r) => r.id) : []);
      })
      .catch((e) => setError(e.message));
    api.balance(employeeId).then(setBalances).catch((e) => setError(e.message));
    api
      .reasons()
      .then((all) => setRemarkOptions(all.filter((r) => r.kind === "REMARK")))
      .catch((e) => setError(e.message));
  }, [allowed, employeeId]);

  useEffect(() => {
    if (!allowed || !employeeId || !year) return;
    setLoading(true);
    api
      .myLeaves(employeeId, year)
      .then(setLeaves)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [allowed, employeeId, year]);

  function toggleRemark(id: number) {
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  async function submitRemarks() {
    if (!employee) return;
    if (!window.confirm("Submit these remarks? You cannot change them after submitting.")) {
      return;
    }
    setSavingRemarks(true);
    setError("");
    try {
      const updated = await api.setRemarks(employee.id, selected);
      setEmployee(updated);
      setSelected(updated.remarks.map((r) => r.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingRemarks(false);
    }
  }

  if (!session || !year) {
    return <p className="text-muted">Loading...</p>;
  }

  if (!allowed) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        Employee profiles are only available to managers and HR.
      </div>
    );
  }

  if (!employeeId) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        No employee selected. Open one from your dashboard.
      </div>
    );
  }

  if (session.role === "MANAGER" && employee && employee.manager !== session.name) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        You can only open the profiles of people in your team.
      </div>
    );
  }

  const years = Array.from({ length: 7 }, (_, i) => thisYear + 1 - i);
  const sortedBalances = [...balances].sort((a, b) => a.leaveType.localeCompare(b.leaveType));
  const locked = employee?.remarksSubmitted ?? false;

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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={employee.name} />
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{employee.name}</h1>
                <p className="text-muted">
                  {roleLabel(employee.role)} · {employee.department}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                employee.active
                  ? "bg-approved-bg text-approved"
                  : "bg-rejected-bg text-rejected"
              }`}
            >
              {employee.active ? "Active" : "Offboarded"}
            </span>
          </div>

          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-4">
            <div>
              <dt className="text-muted">Employee ID</dt>
              <dd className="font-medium">{employee.employeeCode}</dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="font-medium">{employee.email}</dd>
            </div>
            <div>
              <dt className="text-muted">Employee type</dt>
              <dd className="font-medium">{typeLabel(employee.employeeType)}</dd>
            </div>
            <div>
              <dt className="text-muted">Reports to</dt>
              <dd className="font-medium">{employee.manager ?? "No manager"}</dd>
            </div>
            <div>
              <dt className="text-muted">Onboarding date</dt>
              <dd className="font-medium">{employee.joiningDate}</dd>
            </div>
            <div>
              <dt className="text-muted">Last working day</dt>
              <dd className="font-medium">{employee.lastWorkingDate ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-muted">Offboarding reason</dt>
              <dd className="font-medium">{employee.offboardReason ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-muted">Status</dt>
              <dd className="font-medium">{employee.active ? "Active" : "Offboarded"}</dd>
            </div>
          </dl>

          <div className="mt-6 border-t border-line pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-semibold">Remarks</h2>
              {locked && (
                <span className="rounded-full bg-bg px-3 py-1 text-xs font-semibold text-muted">
                  Submitted · cannot be changed
                </span>
              )}
            </div>

            {locked || !isHrUser ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {employee.remarks.length === 0 ? (
                  <span className="text-sm text-muted">
                    {isHrUser && !locked ? "No remarks." : "No remarks recorded."}
                  </span>
                ) : (
                  employee.remarks.map((r) => (
                    <span
                      key={r.id}
                      className="rounded-full bg-sky-50 px-3 py-1 text-sm font-medium text-sky-700"
                    >
                      {r.label}
                    </span>
                  ))
                )}
              </div>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">
                  Tick every remark that applies, then submit. You can submit only once.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {remarkOptions.map((o) => (
                    <label
                      key={o.id}
                      className="flex items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(o.id)}
                        onChange={() => toggleRemark(o.id)}
                      />
                      <span>{o.label}</span>
                    </label>
                  ))}
                  {remarkOptions.length === 0 && (
                    <p className="text-sm text-muted">No remarks have been set up yet.</p>
                  )}
                </div>
                <div className="mt-3">
                  <button
                    onClick={submitRemarks}
                    disabled={savingRemarks}
                    className="rounded-lg bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
                  >
                    {savingRemarks ? "Submitting..." : "Submit remarks"}
                  </button>
                </div>
              </>
            )}
          </div>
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