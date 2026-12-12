import Link from "next/link";
import type { PortalCtx } from "@/lib/portal";
import { canApprove } from "@/lib/auth";
import { runCollectionsNow, simulateCollectionsReply } from "@/app/portal/actions";
import { Badge, Kpi, Panel, Table } from "@/components/app/AppShell";
import { formatMoney } from "@/lib/core/money";
import { relTime } from "@/lib/ops/data";
import { config, daysOverdue, eatDate, stageFor } from "@/lib/solutions/collections/policy";
import { aiAvailable } from "@/lib/ai";

const KIND: Record<string, { label: string; tone: string }> = {
  reminder_proposed: { label: "reminder proposed", tone: "warn" },
  reminder_sent: { label: "reminder sent", tone: "good" },
  reminder_rejected: { label: "reminder rejected", tone: "neutral" },
  promise: { label: "promise to pay", tone: "info" },
  dispute: { label: "dispute", tone: "bad" },
  paid_claim: { label: "says already paid", tone: "info" },
  reply: { label: "customer replied", tone: "neutral" },
  our_reply: { label: "we replied", tone: "good" },
  escalated: { label: "with a person", tone: "warn" },
  note: { label: "team note", tone: "neutral" },
};

const SHORT: Record<string, string> = {
  reminder_proposed: "to approve", reminder_sent: "reminded", reminder_rejected: "rejected", promise: "promised", dispute: "disputed",
  paid_claim: "says paid", reply: "replied", escalated: "with team", note: "noted",
};

export async function CollectionsWorkspace({ ctx, instanceId }: { ctx: PortalCtx; instanceId: string }) {
  const now = new Date();
  const d = await ctx.db(async (tx) => {
    const [inst] = await tx<{ config: Record<string, unknown>; autonomy: Record<string, string> }[]>`select config, autonomy from engine_instances where id = ${instanceId}`;
    const rows = await tx<{ id: string; number: string; customer_name: string; customer_phone: string | null; balance: number; due_date: string | null; last: string | null; last_at: Date | null; promise: string | null }[]>`
      select r.id, r.number, r.customer_name, r.customer_phone, r.balance, r.due_date::text,
        (select e.kind from collection_events e where e.receivable_id = r.id order by e.created_at desc limit 1) as last,
        (select max(e.created_at) from collection_events e where e.receivable_id = r.id) as last_at,
        (select e.promise_date::text from collection_events e where e.receivable_id = r.id and e.kind = 'promise' order by e.created_at desc limit 1) as promise
      from recon_receivables r where r.balance > 0.5 and r.status <> 'paid' order by r.due_date nulls last limit 200`;
    const events = await tx<{ id: string; kind: string; stage: string | null; body: string | null; promise_date: string | null; created_at: Date; number: string; customer_name: string; outgoing: boolean }[]>`
      select e.id, e.kind, coalesce(e.meta->>'direction' = 'out', false) as outgoing, e.stage, e.body, e.promise_date::text, e.created_at, r.number, r.customer_name
      from collection_events e join recon_receivables r on r.id = e.receivable_id where e.engine_instance_id = ${instanceId} order by e.created_at desc, e.kind limit 40`;
    const [pending] = await tx<{ n: number }[]>`select count(*)::int as n from approvals where engine_instance_id = ${instanceId} and status = 'pending'`;
    const [held] = await tx<{ n: number }[]>`select count(*)::int as n from review_items where engine_instance_id = ${instanceId} and status = 'open'`;
    return { cfg: config(inst?.config), autonomy: inst?.autonomy ?? {}, rows, events, pending: pending.n, held: held.n };
  });
  const overdue = d.rows.map((r) => ({ ...r, days: daysOverdue(r.due_date, now) })).filter((r) => r.days > 0).sort((a, b) => b.days - a.days);
  const total = overdue.reduce((s, r) => s + Number(r.balance), 0);
  const today = eatDate(now);
  const promises = overdue.filter((r) => r.promise && r.promise >= today).length;
  const auto = d.autonomy["collections.send_reminder"] === "auto";
  const phones = overdue.filter((r) => r.customer_phone).slice(0, 12);
  return (
    <div className="space-y-6">
      {ctx.isDemo && <p className="rounded-xl bg-info-bg p-3 text-sm text-info">Illustrative example: customers and invoices here are synthetic.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Overdue" value={formatMoney(total, "KES", { compact: true })} hint={`${overdue.length} invoice${overdue.length === 1 ? "" : "s"}`} tone={overdue.length ? "warn" : "good"} />
        <Kpi label="Reminders waiting for you" value={d.pending} href="/portal/approvals" tone={d.pending ? "warn" : undefined} hint={auto ? "sending is automatic" : "you approve each one"} />
        <Kpi label="Promises to pay" value={promises} hint="reminders paused until the date" />
        <Kpi label="With your team" value={d.held} href="/portal/approvals" hint="disputes, payment claims, old debts" tone={d.held ? "warn" : undefined} />
      </div>

      <Panel title="How this agent works">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Once a day (and when you press the button) it goes through overdue invoices and proposes a reminder: friendly up to 7 days, firm up to 30, final up to {d.cfg.maxDaysOverdue}. Older debts go to your team, never to the agent.</li>
          <li>It waits at least {d.cfg.minDaysBetweenContacts} days between messages to the same customer, never messages between {d.cfg.quietStartHour}:00 and {d.cfg.quietEndHour}:00, never sends links, and never threatens (no CRB, lawyers, courts, police or auctioneers). These rules are checked in code on every message, including ones you edit.</li>
          <li>Customer replies: a promise to pay pauses reminders until that date; a dispute or &ldquo;I already paid&rdquo; goes to your team. It never marks an invoice paid; only matched payments do.</li>
          <li>{aiAvailable() ? "Messages are written by Claude within these rules." : "Running in rules mode: messages come from approved English and Swahili templates."}</li>
        </ul>
        <form action={runCollectionsNow.bind(null, instanceId)} className="mt-4">
          <button disabled={!canApprove(ctx.role) && !ctx.isDemo} className="rounded-lg bg-brown px-4 py-2 text-sm font-semibold text-on-brand disabled:opacity-50">Run today&apos;s collections round now</button>
        </form>
      </Panel>

      <div className="grid gap-6 2xl:grid-cols-2">
        <Panel title="Overdue invoices">
          <Table head={["Invoice", "Customer", "Balance", "Overdue", "Status"]} empty="Nothing overdue. Well done.">
            {overdue.map((r) => {
              const stage = stageFor(r.days, d.cfg.maxDaysOverdue);
              return (
                <tr key={r.id} className="align-top">
                  <td className="px-3 py-2 font-mono text-xs">{r.number}</td>
                  <td className="px-3 py-2 text-sm">{r.customer_name}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatMoney(Number(r.balance))}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{r.days} days<br /><span className="text-xs text-muted">{stage ? `${stage} stage` : "team only"}</span></td>
                  <td className="px-3 py-2">
                    {r.promise && r.promise >= today ? <Badge tone="info">promised</Badge> : r.last ? <Badge tone={KIND[r.last]?.tone ?? "neutral"}>{SHORT[r.last] ?? r.last}</Badge> : <Badge>new</Badge>}
                    {r.promise && r.promise >= today && <p className="text-xs text-muted">by {r.promise}</p>}
                    {r.last_at && <p className="text-xs text-muted">{relTime(r.last_at)}</p>}
                  </td>
                </tr>
              );
            })}
          </Table>
        </Panel>
        <Panel title="Activity">
          <ul className="divide-y divide-line text-sm">
            {d.events.length === 0 && <li className="py-2 text-muted">No activity yet. Run a collections round to start.</li>}
            {d.events.map((e) => ({ ...e, kind: e.kind === "reply" && e.outgoing ? "our_reply" : e.kind })).map((e) => (
              <li key={e.id} className="py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><Badge tone={KIND[e.kind]?.tone ?? "neutral"}>{KIND[e.kind]?.label ?? e.kind}</Badge> <b>{e.number}</b> · {e.customer_name}{e.stage ? ` · ${e.stage}` : ""}{e.promise_date ? ` · by ${e.promise_date}` : ""}</span>
                  <span className="text-xs text-muted">{relTime(e.created_at)}</span>
                </div>
                {e.body && <p className="mt-1 whitespace-pre-wrap text-xs text-muted">{e.body}</p>}
              </li>
            ))}
          </ul>
          {d.pending > 0 && <Link href="/portal/approvals" className="mt-3 inline-block text-sm font-semibold text-copper-ink underline">Review {d.pending} proposed message{d.pending === 1 ? "" : "s"}</Link>}
        </Panel>
      </div>

      <Panel title="Try a customer reply">
        <p className="text-sm text-muted">Simulates a WhatsApp/SMS reply from a customer with an overdue invoice. Try &ldquo;Nitalipa ijumaa&rdquo;, &ldquo;I already paid, code TLK3AB12CD&rdquo; or &ldquo;This invoice is wrong&rdquo;.</p>
        <form action={simulateCollectionsReply.bind(null, instanceId)} className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,14rem)_1fr_auto]">
          <label htmlFor="cr-phone" className="sr-only">Customer</label>
          <select id="cr-phone" name="phone" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
            {phones.map((r) => <option key={r.id} value={r.customer_phone!}>{r.customer_name} ({r.number})</option>)}
          </select>
          <label htmlFor="cr-text" className="sr-only">Message</label>
          <input id="cr-text" name="text" required maxLength={1000} placeholder="Customer's message" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm" />
          <button disabled={!phones.length} className="rounded-lg bg-brown px-4 py-2 text-sm font-semibold text-on-brand disabled:opacity-50">Send as customer</button>
        </form>
      </Panel>
    </div>
  );
}
