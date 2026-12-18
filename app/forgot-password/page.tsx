"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api";

const field = "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";
const empty = { employeeCode: "", email: "", newPassword: "", confirm: "" };

function PasswordField({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-muted">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          required
          minLength={8}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          className={`${field} pr-16`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-brand hover:text-brand-dark"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function ForgotPasswordPage() {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (form.newPassword !== form.confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSending(true);
    try {
      const res = await api.resetPassword({
        employeeCode: form.employeeCode.trim(),
        email: form.email.trim(),
        newPassword: form.newPassword,
      });
      setDone(res.message);
      setForm(empty);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 pt-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-1 text-muted">
          Enter your Employee ID and registered email, then choose a new password.
        </p>
      </section>

      {done ? (
        <div className="space-y-4 rounded-xl border border-t-4 border-line border-t-brand bg-surface p-6">
          <p className="rounded-lg bg-approved-bg p-3 text-sm text-approved">{done}</p>
          <Link
            href="/login"
            className="block rounded-lg bg-brand py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Go to sign in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-xl border border-t-4 border-line border-t-brand bg-surface p-6"
        >
          <div>
            <label htmlFor="code" className="mb-1 block text-sm text-muted">
              Employee ID
            </label>
            <input
              id="code"
              required
              placeholder="For example: EMP004"
              className={`${field} uppercase`}
              value={form.employeeCode}
              onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-muted">
              Registered email
            </label>
            <input
              id="email"
              required
              type="email"
              className={field}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <PasswordField
            id="pw"
            label="New password"
            hint="At least 8 characters."
            value={form.newPassword}
            onChange={(v) => setForm({ ...form, newPassword: v })}
          />
          <PasswordField
            id="pw2"
            label="Confirm new password"
            value={form.confirm}
            onChange={(v) => setForm({ ...form, confirm: v })}
          />

          {error && (
            <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
          )}

          <button
            disabled={sending}
            className="w-full rounded-lg bg-brand py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {sending ? "Saving..." : "Reset password"}
          </button>

          <p className="text-center text-sm">
            <Link href="/login" className="font-medium text-brand hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}