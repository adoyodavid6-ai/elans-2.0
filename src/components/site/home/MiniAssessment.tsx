"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

export interface MiniOption {
  slug: string;
  name: string;
  summary: string;
  href: string;
  status: string;
  industries: string[];
  pains: string[];
}

const PAINS = [
  { key: "messages", label: "Customers wait for replies", icon: "chat" },
  { key: "payments", label: "Matching payments takes hours", icon: "money" },
  { key: "tax", label: "eTIMS & statutory compliance", icon: "shield" },
  { key: "arrears", label: "Unpaid invoices & arrears", icon: "clock" },
  { key: "documents", label: "Typing up documents", icon: "doc" },
  { key: "systems", label: "Paper, spreadsheets or old systems", icon: "layers" },
];

export function MiniAssessment({ industries, options }: { industries: { slug: string; short: string }[]; options: MiniOption[] }) {
  const [industry, setIndustry] = useState("general-smes");
  const [pain, setPain] = useState<string | null>(null);
  const results = useMemo(() => {
    if (!pain) return [];
    return options
      .filter((o) => o.pains.includes(pain))
      .map((o) => ({ o, s: (o.industries.includes(industry) ? 2 : 0) + (o.status === "pilot" ? 0.5 : 0) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((x) => x.o);
  }, [pain, industry, options]);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div>
        <label htmlFor="mini-industry" className="text-sm font-medium text-heading">
          1. Your industry
        </label>
        <select id="mini-industry" value={industry} onChange={(e) => setIndustry(e.target.value)} className="mt-2 h-11 w-full rounded-[3px] border border-espresso/25 bg-surface px-3 text-[0.95rem]">
          {industries.map((i) => (
            <option key={i.slug} value={i.slug}>
              {i.short}
            </option>
          ))}
        </select>
        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-heading">2. What costs you most right now</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PAINS.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={pain === p.key}
                onClick={() => setPain(p.key)}
                className={cx("flex items-center gap-2.5 rounded-[3px] border px-3 py-2.5 text-left text-sm transition-colors", pain === p.key ? "border-brown bg-brown text-white" : "border-espresso/20 bg-surface text-espresso hover:border-espresso/50")}
              >
                <span aria-hidden className={cx("h-3.5 w-3.5 shrink-0 rounded-full border", pain === p.key ? "border-white bg-surface/90" : "border-espresso/40")} />
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div aria-live="polite" className="flex flex-col">
        <p className="text-sm font-medium text-heading">3. Where we would usually start</p>
        {!pain ? (
          <div className="mt-2 flex flex-1 items-center border-y border-dashed border-line py-8 text-sm text-muted">Pick a problem on the left.</div>
        ) : (
          <ol className="mt-2 divide-y divide-line border-y border-line">
            {results.map((r, i) => (
              <li key={r.slug}>
                <Link href={r.href} className="group flex gap-4 py-4">
                  <span className="w-5 shrink-0 font-mono text-sm text-muted">{i + 1}.</span>
                  <span>
                    <span className="block font-medium text-heading group-hover:text-brown group-hover:underline">{r.name}</span>
                    <span className="mt-0.5 block text-sm text-muted">{r.summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-auto pt-6">
          <Link href={`/assessment?industry=${industry}`} className="inline-flex h-10 items-center rounded-[3px] bg-brown px-4 text-sm font-medium text-white hover:bg-brown-hover">
            Get the full scored report (free, about 10 minutes)
          </Link>
        </div>
      </div>
    </div>
  );
}
