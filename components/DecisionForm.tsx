"use client";

import { FormEvent, useState } from "react";

export const APPROVE_REASONS = [
  "Work is covered",
  "Within leave policy",
  "Genuine reason",
  "Team capacity available",
  "Other",
];

export const REJECT_REASONS = [
  "Project deadline",
  "Not enough team coverage",
  "Too many people on leave",
  "Not enough notice",
  "Reason not valid",
  "Other",
];

const field = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm";

export default function DecisionForm({
  action,
  hrStage = false,
  managerReason = null,
  onConfirm,
  onCancel,
}: {
  action: "approve" | "reject";
  hrStage?: boolean;
  managerReason?: string | null;
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
}) {
  const approving = action === "approve";

  let reasons: string[];
  if (hrStage) {
    // HR's final decision on a long leave that the manager has already approved
    reasons = approving
      ? [
          ...(managerReason ? [`Same as manager: ${managerReason}`] : []),
          "Long leave is within company policy",
          "Team has planned for the absence",
          "Other",
        ]
      : [
          "Long absence not suitable at this time",
          "Not enough notice for a long leave",
          "Business requirement",
          "Disagree with the manager's approval",
          "Other",
        ];
  } else {
    reasons = approving ? APPROVE_REASONS : REJECT_REASONS;
  }

  const [choice, setChoice] = useState("");
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reason = choice === "Other" ? other.trim() : choice;
    if (!reason) return;
    setBusy(true);
    try {
      await onConfirm(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className={`w-full space-y-3 rounded-lg border p-4 sm:w-72 ${
        approving ? "border-brand/40 bg-emerald-50" : "border-rejected/30 bg-rejected-bg"
      }`}
    >
      <label className="block text-sm font-medium">
        {approving ? "Reason for approving" : "Reason for rejecting"}
        {hrStage && " (long leave)"}
      </label>
      <select
        required
        className={field}
        value={choice}
        onChange={(e) => {
          setChoice(e.target.value);
          setOther("");
        }}
      >
        <option value="">Choose a reason</option>
        {reasons.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>

      {choice === "Other" && (
        <input
          required
          maxLength={250}
          className={field}
          placeholder="Write the reason"
          value={other}
          onChange={(e) => setOther(e.target.value)}
        />
      )}

      <div className="flex gap-2">
        <button
          disabled={busy}
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
            approving ? "bg-brand hover:bg-brand-dark" : "bg-rejected hover:opacity-90"
          }`}
        >
          {approving ? "Confirm approve" : "Confirm reject"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-bg"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}