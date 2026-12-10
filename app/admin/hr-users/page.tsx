"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, Employee, Session, getSession } from "@/lib/api";
import { Avatar } from "@/components/ui";

const field = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm";
const DEPARTMENTS = ["Human Resources", "Engineering", "Sales", "Finance"];
const empty = { name: "", email: "", department: "Human Resources", password: "" };

export default function HrUsersPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [users, setUsers] = useState<Employee[]>([]);
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Employee | null>(null);

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (current?.role === "ADMIN") {
      api.hrUsers().then(setUsers).catch((e) => setError(e.message));
    }
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setCreated(null);
    setSending(true);
    try {
      const user = await api.createHr(form);
      setCreated(user);
      setUsers((list) => [...list, user]);
      setForm(empty);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "ADMIN") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        Only the Admin can create HR users.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">HR users</h1>
        <p className="mt-1 text-muted">
          Create new HR users. Each one signs in with the Employee ID shown after saving and the
          temporary password you set here.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-5">
        <form
          onSubmit={submit}
          className="space-y-4 rounded-xl border border-t-4 border-line border-t-slate-700 bg-surface p-5 md:col-span-2"
        >
          <h2 className="text-lg font-semibold">Create an HR user</h2>

          <div>
            <label className="mb-1 block text-sm text-muted">Full name</label>
            <input
              required
              className={field}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Email</label>
            <input
              required
              type="email"
              className={field}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Department</label>
            <select
              className={field}
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Temporary password</label>
            <input
              required
              minLength={8}
              className={field}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
          </div>

          {error && (
            <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
          )}
          {created && (
            <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">
              Created {created.name}. Employee ID: <strong>{created.employeeCode}</strong>
            </p>
          )}

          <button
            disabled={sending}
            className="w-full rounded-lg bg-slate-800 py-2.5 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
          >
            {sending ? "Creating..." : "Create HR user"}
          </button>
        </form>

        <div className="rounded-xl border border-line bg-surface p-5 md:col-span-3">
          <h2 className="text-lg font-semibold">Current HR users ({users.length})</h2>
          <ul className="mt-2 divide-y divide-line">
            {users.map((u) => (
              <li key={u.id} className="flex items-center gap-4 py-3">
                <Avatar name={u.name} />
                <div className="flex-1">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-sm text-muted">
                    {u.employeeCode} · {u.department}
                  </div>
                  <div className="text-xs text-muted">{u.email}</div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    u.active ? "bg-approved-bg text-approved" : "bg-rejected-bg text-rejected"
                  }`}
                >
                  {u.active ? "Active" : "Offboarded"}
                </span>
              </li>
            ))}
            {users.length === 0 && <li className="py-3 text-sm text-muted">No HR users yet.</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}