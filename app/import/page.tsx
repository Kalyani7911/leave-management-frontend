"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  Session,
  getSession,
  importHolidays,
  importLeaves,
  importOffboard,
  importOnboard,
} from "@/lib/api";

type Outcome = {
  imported: number;
  errors: { row: number; message: string }[];
  created?: { employeeCode: string; name: string }[];
};

function downloadTemplate(name: string, text: string) {
  const blob = new Blob([text], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function UploadBox({
  title,
  intro,
  headers,
  example,
  notes,
  templateName,
  templateText,
  successText,
  onUpload,
}: {
  title: string;
  intro: string;
  headers: string[];
  example: string[];
  notes: string[];
  templateName: string;
  templateText: string;
  successText: (count: number) => string;
  onUpload: (file: File) => Promise<Outcome>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [result, setResult] = useState<Outcome | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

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
      const data = await onUpload(file);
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

  return (
    <section className="space-y-4 rounded-xl border border-t-4 border-line border-t-sky-600 bg-surface p-5">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{intro}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] border border-line text-left text-sm">
          <thead className="bg-bg">
            <tr>
              {headers.map((h) => (
                <th key={h} className="p-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              {example.map((c, i) => (
                <td key={i} className="p-2">
                  {c}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
        <li>If any row has a problem, nothing is saved, and the problems are listed below.</li>
      </ul>

      <button
        type="button"
        onClick={() => downloadTemplate(templateName, templateText)}
        className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-bg"
      >
        Download sample file
      </button>

      <form onSubmit={submit} className="space-y-3 border-t border-line pt-4">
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
          className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
        >
          {sending ? "Uploading..." : "Upload"}
        </button>
      </form>

      {result && result.imported > 0 && (
        <div className="rounded-lg bg-approved-bg p-4 text-sm text-approved">
          <p>{successText(result.imported)}</p>
          {result.created && result.created.length > 0 && (
            <ul className="mt-2 list-disc pl-5">
              {result.created.map((c) => (
                <li key={c.employeeCode}>
                  {c.employeeCode}: {c.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {result && result.errors.length > 0 && (
        <div className="rounded-lg border border-line p-4">
          <h3 className="font-semibold text-rejected">
            Nothing was imported. Please fix these {result.errors.length}{" "}
            {result.errors.length === 1 ? "problem" : "problems"} and upload again.
          </h3>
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
        </div>
      )}
    </section>
  );
}

type Tab = "leaves" | "employees" | "holidays";

export default function ImportPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [tab, setTab] = useState<Tab>("leaves");

  useEffect(() => {
    setSession(getSession());
  }, []);

  if (!session) {
    return <p className="text-muted">Loading...</p>;
  }

  if (session.role !== "HR" && session.role !== "ADMIN") {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        The import is only available to HR and ADMIN.
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "leaves", label: "Leave history" },
    { key: "employees", label: "Employees (onboarding and offboarding)" },
    { key: "holidays", label: "Festival dates" },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Import organizational data</h1>
        <p className="mt-1 text-muted">
          Upload a .csv or .xlsx file. Choose what you want to import.
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              tab === t.key
                ? "border-transparent bg-sky-700 text-white"
                : "border-line bg-surface hover:bg-bg"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "leaves" && (
        <UploadBox
          title="Historical leave records"
          intro="Upload past leave of employees. Imported records are saved as approved."
          headers={["employee_id", "leave_type", "from_date", "to_date", "reason"]}
          example={["EMP004", "Paid Off", "2025-03-10", "2025-03-11", "Family function"]}
          notes={[
            "Leave types: Paid Off, Medical Reason, Government Holiday, Loss of Pay.",
            "Dates look like 2025-03-10 (or 10-03-2025). Past years are allowed here.",
          ]}
          templateName="leave-history-template.csv"
          templateText={
            "employee_id,leave_type,from_date,to_date,reason\nEMP004,Paid Off,2025-03-10,2025-03-11,Family function\n"
          }
          successText={(n) => `Done. ${n} leave ${n === 1 ? "record was" : "records were"} imported as approved.`}
          onUpload={importLeaves}
        />
      )}

      {tab === "employees" && (
        <div className="space-y-6">
          <UploadBox
            title="Onboarding: new employees"
            intro="Add new joiners. Employee IDs are created automatically. Each person signs in with the ID and the temporary password."
            headers={["name", "email", "department", "role", "manager_employee_id", "temporary_password", "employee_type", "onboarding_date", "remarks"]}
            example={["Asha Patil", "asha.patil@example.com", "Engineering", "EMPLOYEE", "EMP002", "Welcome@123", "PERMANENT", "2026-12-14", "Joined with referral;Insurance applicable"]}
            notes={[
              "Departments: Engineering, Human Resources, Sales, Finance. Roles: EMPLOYEE, MANAGER, HR.",
              "Leave manager_employee_id empty if the person has no manager. The password needs at least 8 characters.",
                            "employee_type: PERMANENT, CONTRACT, INTERN or CONSULTANT (empty means Permanent). onboarding_date: empty means today.",
                                          "remarks (optional): remark names separated by a semicolon, for example Joined with referral;Insurance applicable. Remarks are saved once and cannot be changed later.",
            ]}
            templateName="onboarding-template.csv"
            templateText={
              "name,email,department,role,manager_employee_id,temporary_password,employee_type,onboarding_date,remarks\nAsha Patil,asha.patil@example.com,Engineering,EMPLOYEE,EMP002,Welcome@123,PERMANENT,2026-12-14,Joined with referral;Insurance applicable\n"
            }
            successText={(n) => `Done. ${n} ${n === 1 ? "employee was" : "employees were"} added.`}
            onUpload={importOnboard}
          />
                    <UploadBox
            title="Offboarding: employees who are leaving"
            intro="The person can no longer sign in and disappears from the employee list. Their leave records are kept."
            headers={["employee_id", "last_working_date", "reason"]}
            example={["EMP009", "2026-12-31", "Resignation"]}
            notes={[
              "A manager with active team members cannot be offboarded unless the team is in the same file.",
              "You cannot offboard yourself.",
              "reason: Resignation, End of contract, Termination, Retirement or Absconding (HR can add more in Dropdown list details).",
            ]}
            templateName="offboarding-template.csv"
            templateText={"employee_id,last_working_date,reason\nEMP009,2026-12-31,Resignation\n"}
            successText={(n) => `Done. ${n} ${n === 1 ? "employee was" : "employees were"} offboarded.`}
            onUpload={importOffboard}
          />
        </div>
      )}

      {tab === "holidays" && (
        <UploadBox
          title="Festival dates"
          intro="Add government holiday dates, for example the full list for a new year."
          headers={["holiday_name", "date"]}
          example={["Republic Day", "2028-01-26"]}
          notes={[
            "A date that is already in the list is refused.",
            "Employees choose from these holidays on the Government holidays page.",
          ]}
          templateName="festival-dates-template.csv"
          templateText={"holiday_name,date\nRepublic Day,2028-01-26\n"}
          successText={(n) => `Done. ${n} ${n === 1 ? "holiday was" : "holidays were"} added.`}
          onUpload={importHolidays}
        />
      )}
    </div>
  );
}