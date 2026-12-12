"use client";

import { useRouter } from "next/navigation";

export type RecordOption = { value: string; label: string };
export type RecordGroup = { label: string; options: RecordOption[] };

/** Choosing a record reloads the composer with the customer's name, contact and amounts filled in. */
export function RecordPicker({ kind, current, groups }: { kind: string; current: string | null; groups: RecordGroup[] }) {
  const router = useRouter();
  const any = groups.some((g) => g.options.length);
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-heading">Fill in from a client record</span>
      <select
        className="h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-sm focus:border-brown focus:outline-none"
        value={current ?? ""}
        disabled={!any}
        onChange={(e) => router.push(`/ops/documents/new?kind=${kind}${e.target.value ? `&from=${encodeURIComponent(e.target.value)}` : ""}`)}
      >
        <option value="">{any ? "Choose a work order, invoice or lead…" : "No client records yet"}</option>
        {groups.filter((g) => g.options.length).map((g) => (
          <optgroup key={g.label} label={g.label}>{g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
        ))}
      </select>
      <span className="mt-1 block text-xs text-muted">The customer&apos;s name, contact and amounts are copied in. You can still edit everything before saving.</span>
    </label>
  );
}
