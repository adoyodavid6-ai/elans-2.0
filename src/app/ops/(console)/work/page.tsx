import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { asStaff, relTime } from "@/lib/ops/data";
import { formatMoney } from "@/lib/core/money";
import { ACTIVE, WORK_STATUS, isLate, type WorkRow, type WorkStatus } from "@/lib/work";
import { Badge, Kpi, PageTitle, Panel, Table } from "@/components/app/AppShell";

export const metadata = { title: "Client work" };


const VIEWS: { key: string; label: string; match: (r: WorkRow) => boolean }[] = [
  { key: "active", label: "All active", match: (r) => ACTIVE.includes(r.status) },
  { key: "new", label: "New & reviewing", match: (r) => r.status === "submitted" || r.status === "reviewing" },
  { key: "client", label: "Waiting on client", match: (r) => WORK_STATUS[r.status].owner === "client" },
  { key: "deposit", label: "Awaiting deposit", match: (r) => r.status === "awaiting_deposit" },
  { key: "build", label: "Ready & in progress", match: (r) => r.status === "ready" || r.status === "in_progress" },
  { key: "balance", label: "Awaiting balance", match: (r) => r.status === "awaiting_balance" },
  { key: "overdue", label: "Past target date", match: (r) => isLate(r) },
  { key: "closed", label: "Closed", match: (r) => r.status === "closed" },
  { key: "all", label: "Everything", match: () => true },
];
const PRIO_TONE: Record<string, string> = { urgent: "bad", high: "warn", normal: "neutral", low: "neutral" };

type Props = { searchParams: Promise<{ view?: string; client?: string; q?: string; who?: string }> };

export default async function Work({ searchParams }: Props) {
  const sp = await searchParams;
  const u = await requireStaff();
  const rows = await asStaff(u, (tx) => tx<WorkRow[]>`
    select id, tenant_id, tenant_name, number, title, solution_slug, source, priority, status, hold_from, setup_amount, deposit_amount, balance_amount, currency,
      deposit_status, balance_status, assigned_to, desired_date::text, target_date::text, created_at, updated_at, started_at, closed_at, tasks_total, tasks_done
    from ops_work_queue()`);
  const view = VIEWS.find((v) => v.key === sp.view) ?? VIEWS[0];
  const q = (sp.q ?? "").toLowerCase().trim();
  const shown = rows.filter((r) => view.match(r) && (!sp.client || r.tenant_id === sp.client) && (!sp.who || (r.assigned_to ?? "") === sp.who)
    && (!q || `${r.number} ${r.title} ${r.tenant_name}`.toLowerCase().includes(q)));
  const sum = (f: (r: WorkRow) => boolean, k: "deposit_amount" | "balance_amount" | "setup_amount") => rows.filter(f).reduce((a, r) => a + Number(r[k] ?? 0), 0);
  const month = new Date().toISOString().slice(0, 7);
  const count = (s: WorkStatus[]) => rows.filter((r) => s.includes(r.status)).length;
  const clients = [...new Map(rows.map((r) => [r.tenant_id, r.tenant_name])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const people = [...new Set(rows.map((r) => r.assigned_to).filter(Boolean) as string[])].sort();
  const href = (k: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [a, b] of Object.entries({ view: sp.view, client: sp.client, q: sp.q, who: sp.who, ...k })) if (b) p.set(a, b);
    const s = p.toString();
    return `/ops/work${s ? `?${s}` : ""}`;
  };
  const board: WorkStatus[] = ["submitted", "reviewing", "quoted", "awaiting_deposit", "ready", "in_progress", "client_review", "awaiting_balance"];

  return (
    <>
      <PageTitle
        title="Client work"
        description="Every piece of client work, from submission to final payment. A 35% deposit is invoiced when a quote is accepted and work cannot start until it is paid; the 65% balance is invoiced when the client accepts the finished work, and the work order closes when it is paid."
        actions={<Link href="/ops/work/new" className="inline-flex h-10 items-center rounded-lg bg-brown px-4 text-sm font-semibold text-white hover:opacity-90">New work order</Link>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="New to review" value={count(["submitted", "reviewing"])} tone={count(["submitted"]) ? "warn" : undefined} hint={`${count(["submitted"])} not yet opened`} href={href({ view: "new" })} />
        <Kpi label="Waiting on client" value={rows.filter((r) => WORK_STATUS[r.status].owner === "client").length} hint="quotes, reviews and payments" href={href({ view: "client" })} />
        <Kpi label="Deposits due" value={formatMoney(sum((r) => r.status === "awaiting_deposit", "deposit_amount"), "KES", { compact: true })} hint={`${count(["awaiting_deposit"])} work orders`} tone={rows.some((r) => r.status === "awaiting_deposit" && r.deposit_status === "overdue") ? "bad" : undefined} href={href({ view: "deposit" })} />
        <Kpi label="In build" value={count(["ready", "in_progress"])} hint={`${count(["ready"])} paid and not started`} tone={count(["ready"]) ? "warn" : undefined} href={href({ view: "build" })} />
        <Kpi label="Balances due" value={formatMoney(sum((r) => r.status === "awaiting_balance", "balance_amount"), "KES", { compact: true })} hint={`${count(["awaiting_balance"])} work orders`} tone={rows.some((r) => r.status === "awaiting_balance" && r.balance_status === "overdue") ? "bad" : undefined} href={href({ view: "balance" })} />
        <Kpi label="Closed this month" value={rows.filter((r) => r.status === "closed" && r.closed_at && r.closed_at.toISOString().slice(0, 7) === month).length}
          hint={formatMoney(sum((r) => r.status === "closed" && !!r.closed_at && r.closed_at.toISOString().slice(0, 7) === month, "setup_amount"), "KES", { compact: true }) + " set-up"} tone="good" href={href({ view: "closed" })} />
      </div>

      <Panel title="Pipeline" className="mb-6">
        <div className="grid gap-3 overflow-x-auto pb-1 [grid-template-columns:repeat(8,minmax(11rem,1fr))]" tabIndex={0} role="region" aria-label="Work pipeline by stage">
          {board.map((s) => {
            const items = rows.filter((r) => r.status === s);
            return (
              <div key={s} className="rounded-xl bg-surface-2 p-2.5">
                <p className="flex items-center justify-between text-xs font-semibold text-heading">{WORK_STATUS[s].label}<Badge tone={WORK_STATUS[s].tone}>{items.length}</Badge></p>
                <ul className="mt-2 space-y-2">
                  {items.slice(0, 5).map((r) => (
                    <li key={r.id}>
                      <Link href={`/ops/work/${r.id}`} className={`block rounded-lg border bg-surface p-2 text-xs hover:shadow-[var(--shadow-soft)] ${isLate(r) ? "border-danger/50" : "border-line"}`}>
                        <span className="block font-semibold text-heading">{r.title}</span>
                        <span className="block text-muted">{r.tenant_name}</span>
                        {r.setup_amount != null && <span className="mt-1 block font-mono">{formatMoney(Number(r.setup_amount), r.currency)}</span>}
                      </Link>
                    </li>
                  ))}
                  {items.length > 5 && <li><Link href={href({ view: "all" })} className="text-xs text-copper-ink underline">+{items.length - 5} more</Link></li>}
                </ul>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel
        title={<span className="flex items-center gap-2">{view.label} <Badge>{shown.length}</Badge></span>}
      >
          <form className="mb-4 flex flex-wrap items-center gap-2" action="/ops/work">
            {sp.view && <input type="hidden" name="view" value={sp.view} />}
            <label className="sr-only" htmlFor="wq">Search</label>
            <input id="wq" name="q" defaultValue={sp.q} placeholder="Search number, title, client" className="h-9 w-full min-w-0 rounded-lg sm:w-52 border border-line bg-surface px-3 text-sm" />
            <label className="sr-only" htmlFor="wc">Client</label>
            <select id="wc" name="client" defaultValue={sp.client ?? ""} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm">
              <option value="">All clients</option>
              {clients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <label className="sr-only" htmlFor="ww">Assignee</label>
            <select id="ww" name="who" defaultValue={sp.who ?? ""} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm">
              <option value="">Anyone</option>
              {people.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <button className="h-9 rounded-lg px-3 text-sm font-semibold ring-1 ring-line hover:bg-surface-2">Filter</button>
          </form>
        <nav className="mb-4 flex flex-wrap gap-1.5" aria-label="Views">
          {VIEWS.map((v) => (
            <Link key={v.key} href={href({ view: v.key })} aria-current={v.key === view.key ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${v.key === view.key ? "bg-heading text-white" : "bg-surface-2 text-muted hover:text-heading"}`}>
              {v.label} <span className="opacity-70">{rows.filter(v.match).length}</span>
            </Link>
          ))}
        </nav>
        <Table head={["Work order", "Client", "Status", "Set-up", "Deposit (35%)", "Balance (65%)", "Owner", "Target", "Updated"]} empty="No work orders in this view." label="Work orders">
          {shown.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="px-3 py-3">
                <Link href={`/ops/work/${r.id}`} className="font-semibold text-heading hover:underline">{r.title}</Link>
                <p className="text-xs text-muted">{r.number} · {r.source === "portal" ? "from portal" : "opened by Elans"}{r.priority !== "normal" && <> · <Badge tone={PRIO_TONE[r.priority]}>{r.priority}</Badge></>}</p>
                {r.tasks_total > 0 && <p className="text-xs text-muted">Tasks {r.tasks_done}/{r.tasks_total}</p>}
              </td>
              <td className="px-3 py-3">{r.tenant_name}</td>
              <td className="px-3 py-3"><Badge tone={WORK_STATUS[r.status].tone}>{WORK_STATUS[r.status].label}</Badge>{r.status === "on_hold" && r.hold_from && <p className="mt-1 text-xs text-muted">was {WORK_STATUS[r.hold_from as WorkStatus]?.label}</p>}</td>
              <td className="px-3 py-3 font-mono">{r.setup_amount != null ? formatMoney(Number(r.setup_amount), r.currency) : <span className="text-muted">to quote</span>}</td>
              <td className="px-3 py-3"><PayCell amount={r.deposit_amount} currency={r.currency} status={r.deposit_status} /></td>
              <td className="px-3 py-3"><PayCell amount={r.balance_amount} currency={r.currency} status={r.balance_status} /></td>
              <td className="px-3 py-3">{r.assigned_to ?? <span className="text-muted">Unassigned</span>}</td>
              <td className={`px-3 py-3 ${isLate(r) ? "font-semibold text-danger" : ""}`}>{r.target_date ?? "—"}</td>
              <td className="px-3 py-3 text-xs text-muted">{relTime(r.updated_at)}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

function PayCell({ amount, currency, status }: { amount: number | null; currency: string; status: string | null }) {
  if (amount == null) return <span className="text-muted">—</span>;
  const tone = status === "paid" ? "good" : status === "overdue" ? "bad" : status === "issued" ? "warn" : "neutral";
  return (
    <span>
      <span className="block font-mono">{formatMoney(Number(amount), currency)}</span>
      <Badge tone={tone}>{status ? (status === "issued" ? "invoiced" : status) : "not invoiced"}</Badge>
    </span>
  );
}
