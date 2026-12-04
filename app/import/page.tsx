"use client";

import { FormEvent, useEffect, useState } from "react";
import { ImportResult, Session, getSession, importLeaves } from "@/lib/api";

const SAMPLE =
  "employee_id,leave_type,from_date,to_date,reason\n" +
  "EMP004,Paid Off,2025-03-10,2025-03-11,Family function\n" +
  "EMP005,Government Holiday,2025-08-15,2025-08-15,Independence Day\n";

function downloadTemplate() {
  const blob = new Blob([SAMPLE], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "leave-history-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function ImportPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setSession(getSession());
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setError("Please choose a .csv or .xlsx file first.");
      return;
    }
    setError("");
    setResult(null);
    setSending(true);
    try {
      const data = await importLeaves(file);
      setResult(data);
      if (data.imported > 0) {
        setFile(null);
        setInputKey((k) => k + 1);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "HR") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        Importing leave records is only available to HR.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Import leave records</h1>
        <p className="mt-1 text-muted">
          Upload past leave records of employees. Imported records are saved as approved.
        </p>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold">File format</h2>
        <p className="mt-1 text-sm text-muted">
          A .csv or .xlsx file with these five columns in the first sheet, one leave per row:
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] border border-line text-left text-sm">
            <thead className="bg-bg">
              <tr>
                <th className="p-2">employee_id</th>
                <th className="p-2">leave_type</th>
                <th className="p-2">from_date</th>
                <th className="p-2">to_date</th>
                <th className="p-2">reason</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="p-2">EMP004</td>
                <td className="p-2">Paid Off</td>
                <td className="p-2">2025-03-10</td>
                <td className="p-2">2025-03-11</td>
                <td className="p-2">Family function</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>
            Leave types: Paid Off, Medical Reason, Government Holiday, Loss of Pay. Dates look like 2025-03-10
            (or 10-03-2025).
          </li>
          <li>If any row has a problem, nothing is saved, and the problems are listed below.</li>
        </ul>
        <button
          type="button"
          onClick={downloadTemplate}
          className="mt-3 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-bg"
        >
          Download sample file
        </button>
      </section>

      <form
        onSubmit={submit}
        className="space-y-4 rounded-xl border border-t-4 border-line border-t-brand bg-surface p-5"
      >
        <h2 className="text-lg font-semibold">Upload a file</h2>
        <input
          key={inputKey}
          type="file"
          accept=".csv,.xlsx"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setResult(null);
            setError("");
          }}
          className="block w-full text-sm"
        />

        {error && (
          <p className="rounded-lg bg-rejected-bg p-3 text-sm text-rejected">{error}</p>
        )}

        <button
          disabled={sending}
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {sending ? "Uploading..." : "Upload"}
        </button>
      </form>

      {result && result.imported > 0 && (
        <p className="rounded-lg bg-approved-bg p-4 text-sm text-approved">
          Done. {result.imported} leave {result.imported === 1 ? "record was" : "records were"}{" "}
          imported as approved.
        </p>
      )}

      {result && result.errors.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-lg font-semibold text-rejected">
            Nothing was imported. Please fix these {result.errors.length}{" "}
            {result.errors.length === 1 ? "problem" : "problems"} and upload again.
          </h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {result.errors.map((er, i) => (
              <li key={i} className="flex gap-3 py-2">
                <span className="w-20 shrink-0 font-semibold">
                  {er.row > 0 ? `Row ${er.row}` : "File"}
                </span>
                <span>{er.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}