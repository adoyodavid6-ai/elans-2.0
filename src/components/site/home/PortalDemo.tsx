"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/components/ui/primitives";

/**
 * Interactive sample of the Elans client portal (D-056): filter by department, then approve, edit or
 * decline what the agents have queued. Every name and figure is sample data and is labelled as such.
 */
type DeptKey = "all" | "fin" | "sal" | "ops" | "hr" | "pro" | "com" | "it";
type Tone = "ok" | "w" | "a";
const DEPTS: Record<DeptKey, { n: string; c: number }> = {
  all: { n: "All departments", c: 42 },
  fin: { n: "Finance", c: 9 },
  sal: { n: "Sales & service", c: 11 },
  ops: { n: "Operations", c: 8 },
  hr: { n: "People & HR", c: 5 },
  pro: { n: "Procurement", c: 4 },
  com: { n: "Compliance", c: 3 },
  it: { n: "IT & systems", c: 2 },
};
type Row = {
  d: DeptKey;
  name: string;
  detail: string;
  tone: Tone;
  status: string;
};
const ROWS: Row[] = [
  {
    d: "fin",
    name: "Month-end close checklist",
    detail: "14 / 18",
    tone: "w",
    status: "In progress",
  },
  {
    d: "fin",
    name: "Supplier invoices coded & matched",
    detail: "86",
    tone: "ok",
    status: "Done",
  },
  {
    d: "fin",
    name: "Bank & M-Pesa reconciliation",
    detail: "412 of 431",
    tone: "ok",
    status: "Matched",
  },
  {
    d: "sal",
    name: "Leads answered within a minute",
    detail: "38",
    tone: "ok",
    status: "Live",
  },
  {
    d: "sal",
    name: "Quotation drafted for Kilimani Builders",
    detail: "QT-311",
    tone: "a",
    status: "Needs approval",
  },
  {
    d: "sal",
    name: "Customer messages answered",
    detail: "186",
    tone: "ok",
    status: "Live",
  },
  {
    d: "ops",
    name: "Stock below reorder point",
    detail: "12 SKUs",
    tone: "w",
    status: "Suggested",
  },
  {
    d: "ops",
    name: "Delivery notes captured",
    detail: "64",
    tone: "ok",
    status: "Done",
  },
  {
    d: "hr",
    name: "New-hire onboarding pack sent",
    detail: "3 hires",
    tone: "ok",
    status: "Done",
  },
  {
    d: "hr",
    name: "Leave requests routed to managers",
    detail: "9",
    tone: "ok",
    status: "Done",
  },
  {
    d: "hr",
    name: "Payroll statutory check (PAYE, NSSF, SHIF)",
    detail: "June",
    tone: "w",
    status: "Review",
  },
  {
    d: "pro",
    name: "Purchase order drafted from request",
    detail: "PO-0832",
    tone: "a",
    status: "Needs approval",
  },
  {
    d: "pro",
    name: "Three-way match: PO, delivery, invoice",
    detail: "22",
    tone: "ok",
    status: "Matched",
  },
  {
    d: "com",
    name: "Statutory deadline calendar",
    detail: "4 due",
    tone: "w",
    status: "This month",
  },
  {
    d: "com",
    name: "Data subject request logged",
    detail: "DSR-014",
    tone: "ok",
    status: "On track",
  },
  {
    d: "it",
    name: "Support tickets triaged & routed",
    detail: "27",
    tone: "ok",
    status: "Done",
  },
  {
    d: "it",
    name: "Access request for new hire",
    detail: "3",
    tone: "a",
    status: "Needs approval",
  },
];
type Item = {
  id: number;
  d: DeptKey;
  who: string;
  text: string;
  checks: string[];
};
const QUEUE: Item[] = [
  {
    id: 1,
    d: "pro",
    who: "Procurement agent",
    text: "PO-0832 · 40 bags of cement from Mombasa Steel, KES 31,600. Three quotes compared; this is the lowest that meets the delivery date.",
    checks: [
      "Within budget (KES 212,400 left)",
      "Approved supplier",
      "3 quotes on file",
    ],
  },
  {
    id: 2,
    d: "sal",
    who: "Sales agent",
    text: "Quotation QT-311 for Kilimani Builders: 120 site hours and materials, KES 486,000 excl. VAT, valid 14 days. Drafted from your price list.",
    checks: [
      "Prices from current list",
      "Discount within limit (5%)",
      "Customer credit status: good",
    ],
  },
  {
    id: 3,
    d: "it",
    who: "IT agent",
    text: "Create accounts for 3 new hires (email, shared drive, finance system read-only), as listed in the HR onboarding form.",
    checks: [
      "Roles match job titles",
      "Manager approval on file",
      "No admin rights requested",
    ],
  },
];
const TONE: Record<Tone, string> = {
  ok: "bg-emerald-400/12 text-emerald-300",
  w: "bg-amber-400/12 text-amber-300",
  a: "bg-sky-400/14 text-sky-300",
};

export function PortalDemo() {
  const [cur, setCur] = useState<DeptKey>("all");
  const [rows, setRows] = useState(ROWS);
  const [queue, setQueue] = useState(QUEUE);
  const [editing, setEditing] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [tasks, setTasks] = useState(3180);
  const [pts, setPts] = useState([
    8, 12, 9, 14, 13, 17, 15, 19, 18, 22, 21, 24,
  ]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setTasks((t) => t + Math.ceil(Math.random() * 3));
      setPts((p) => [
        ...p.slice(1),
        Math.max(6, p[p.length - 1] + Math.round(Math.random() * 6 - 2.5)),
      ]);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const say = (t: string) => {
    setToast(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };
  const shown = rows
    .filter((r) => cur === "all" || r.d === cur)
    .slice(0, cur === "all" ? 7 : 6);
  const waiting = queue.filter((q) => cur === "all" || q.d === cur);
  const item = waiting[0];
  const spark = useMemo(() => {
    const max = Math.max(...pts);
    return pts
      .map(
        (p, i) =>
          `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(1)},${(26 - (p / max) * 22).toFixed(1)}`,
      )
      .join(" ");
  }, [pts]);

  const decide = (status: string, tone: Tone, message: string) => {
    if (!item) return;
    setLeaving(true);
    window.setTimeout(() => {
      setRows((rs) => {
        const i = rs.findIndex(
          (r) => r.status === "Needs approval" && r.d === item.d,
        );
        if (i < 0) return rs;
        const next = [...rs];
        next[i] = { ...next[i], status, tone };
        return next;
      });
      setQueue((q) => q.filter((x) => x.id !== item.id));
      setEditing(null);
      setLeaving(false);
      setTasks((t) => t + 1);
    }, 280);
    say(message);
  };

  return (
    <div className="relative overflow-hidden rounded-[22px] border border-[#24375F] bg-[linear-gradient(180deg,#0E1936,#0A1329)] text-left text-[#EAF1FB] shadow-[0_40px_100px_-40px_rgba(11,26,51,.6)]">
      <div className="flex h-11 items-center gap-2 border-b border-[#1A2A4D] px-4 text-[12.5px] text-[#8FA3C2]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#1E2C4F]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#1E2C4F]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#1E2C4F]" />
        <span className="ml-3 truncate">Elans portal · Demo Group Ltd</span>
        <span className="ml-2 shrink-0 rounded-full bg-sky-400/12 px-2 py-0.5 text-[11px] text-sky-300">
          Sample data
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[12px] text-[#5EEAD4]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2DD4BF]" />
          Live
        </span>
      </div>
      <div className="grid md:grid-cols-[200px_1fr] lg:grid-cols-[210px_1fr_320px] lg:min-h-[470px]">
        <div
          className="flex gap-1.5 overflow-x-auto border-b border-[#1A2A4D] p-2.5 md:block md:space-y-0.5 md:border-b-0 md:border-r"
          role="tablist"
          aria-label="Department"
        >
          {(Object.keys(DEPTS) as DeptKey[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={cur === k}
              onClick={() => setCur(k)}
              className={cx(
                "flex w-auto shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] transition md:w-full",
                cur === k
                  ? "bg-[linear-gradient(90deg,rgba(20,184,166,.18),rgba(20,184,166,.04))] text-white shadow-[inset_2px_0_0_#2DD4BF]"
                  : "text-[#8FA3C2] hover:bg-white/[.03] hover:text-white",
              )}
            >
              {DEPTS[k].n}
              <span className="font-mono text-[11px] text-[#5EEAD4]">
                {k === "all"
                  ? rows.length
                  : rows.filter((r) => r.d === k).length}
              </span>
            </button>
          ))}
        </div>
        <div className="min-w-0 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Kpi
              label="Automations running"
              value={String(cur === "all" ? 42 : DEPTS[cur].c)}
              note={
                cur === "all" ? "across 7 departments" : `in ${DEPTS[cur].n}`
              }
            />
            <Kpi
              label="Tasks completed this week"
              value={tasks.toLocaleString("en")}
              note="61 sent to a person"
            >
              <svg
                viewBox="0 0 100 26"
                preserveAspectRatio="none"
                className="mt-1.5 h-6 w-full"
                aria-hidden
              >
                <defs>
                  <linearGradient id="pdsg" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#2DD4BF" stopOpacity=".45" />
                    <stop offset="1" stopColor="#2DD4BF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${spark} L100,26 L0,26 Z`} fill="url(#pdsg)" />
                <path
                  d={spark}
                  fill="none"
                  stroke="#2DD4BF"
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </Kpi>
            <Kpi
              className="hidden sm:block"
              label="Hours handed back"
              value="212"
              note="estimate, this month"
            />
          </div>
          <table className="mt-4 w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#1A2A4D] text-left text-[11.5px] text-[#5E7396]">
                <th className="py-2 pr-2 font-medium">Workflow</th>
                <th className="hidden py-2 pr-2 font-medium sm:table-cell">
                  Department
                </th>
                <th className="hidden py-2 pr-2 font-medium sm:table-cell">
                  Detail
                </th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr
                  key={r.name}
                  className="border-b border-[#121F3D] transition hover:bg-[rgba(94,234,212,.04)]"
                >
                  <td className="py-2.5 pr-2">{r.name}</td>
                  <td className="hidden py-2.5 pr-2 text-[#8FA3C2] sm:table-cell">
                    {DEPTS[r.d].n}
                  </td>
                  <td className="hidden py-2.5 pr-2 font-mono text-[12.5px] sm:table-cell">
                    {r.detail}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={cx(
                        "whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        TONE[r.tone],
                      )}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col border-t border-[#1A2A4D] p-4 md:col-span-2 lg:col-span-1 lg:border-l lg:border-t-0">
          <div className="flex justify-between text-[12px] text-[#8FA3C2]">
            <span>Waiting for you</span>
            <span>{waiting.length}</span>
          </div>
          {item ? (
            <>
              <div
                className={cx(
                  "mt-3 rounded-xl border border-[#1A2A4D] bg-[#0A1430] p-3.5 text-[13px] leading-relaxed transition duration-300",
                  leaving && "translate-x-5 opacity-0",
                )}
              >
                <div className="mb-1.5 flex justify-between gap-2 text-[11.5px] text-[#8FA3C2]">
                  <span>{item.who}</span>
                  <span>{DEPTS[item.d].n}</span>
                </div>
                {editing !== null ? (
                  <textarea
                    aria-label="Edit the request"
                    value={editing}
                    onChange={(e) => setEditing(e.target.value)}
                    className="min-h-[96px] w-full resize-y rounded-lg border border-[#24375F] bg-[#071026] p-2 text-[13px] text-[#EAF1FB]"
                  />
                ) : (
                  <p>{item.text}</p>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-[12.5px] font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    decide(
                      "Approved",
                      "ok",
                      "Approved. The agent has carried it out and logged it.",
                    )
                  }
                  className="rounded-lg bg-[#2DD4BF] py-2 text-[#04201D] hover:bg-[#5EEAD4]"
                >
                  Approve
                </button>
                {editing !== null ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQueue((q) =>
                        q.map((x) =>
                          x.id === item.id ? { ...x, text: editing } : x,
                        ),
                      );
                      setEditing(null);
                      say("Edit saved. The policy check ran again and passed.");
                    }}
                    className="rounded-lg border border-[#24375F] py-2 hover:border-[#2DD4BF]"
                  >
                    Save
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(item.text)}
                    className="rounded-lg border border-[#24375F] py-2 hover:border-[#2DD4BF]"
                  >
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    decide(
                      "Declined",
                      "w",
                      "Declined. The agent will not act, and the requester was told.",
                    )
                  }
                  className="rounded-lg border border-[#24375F] py-2 hover:border-[#2DD4BF]"
                >
                  Decline
                </button>
              </div>
              <ul className="mt-3 grid gap-1.5 text-[12px] text-[#8FA3C2]">
                {item.checks.map((c) => (
                  <li key={c} className="flex items-center gap-2">
                    <span className="font-bold text-emerald-300" aria-hidden>
                      ✓
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="m-auto py-8 text-center text-[13px] text-[#8FA3C2]">
              <div className="mb-1 text-3xl" aria-hidden>
                ✓
              </div>
              Nothing waiting in {DEPTS[cur].n}.
              <br />
              Everything else ran by the rules.
            </div>
          )}
        </div>
      </div>
      <div
        role="status"
        aria-live="polite"
        className={cx(
          "pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-xl border border-[#14B8A6] bg-[#0F1F44] px-4 py-2.5 text-[13px] text-white shadow-xl transition",
          toast ? "opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        {toast}
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  note,
  children,
  className,
}: {
  label: string;
  value: string;
  note: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-xl border border-[#1A2A4D] bg-white/[.015] p-3",
        className,
      )}
    >
      <p className="text-[11.5px] text-[#8FA3C2]">{label}</p>
      <p className="mt-1 font-mono text-[24px] font-semibold tracking-tight">
        {value}
      </p>
      <p className="text-[11px] text-[#5EEAD4]">{note}</p>
      {children}
    </div>
  );
}
