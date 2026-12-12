import Link from "next/link";
import { notFound } from "next/navigation";
import { portal } from "@/lib/portal";
import { canApprove } from "@/lib/auth";
import { formatMoney } from "@/lib/core/money";
import { workClientAction } from "@/app/portal/actions";
import { WORK_STATUS, WORK_STEPS, stepIndex, type WorkStatus } from "@/lib/work";
import { Badge, PageTitle, Panel } from "@/components/app/AppShell";
import { Field, Input, SubmitButton, Textarea } from "@/components/app/Form";

export const metadata = { title: "Work request" };

type W = {
  id: string; number: string; title: string; description: string; status: WorkStatus; hold_from: string | null; setup_amount: number | null; monthly_amount: number | null;
  deposit_amount: number | null; balance_amount: number | null; currency: string; scope: string | null; target_date: string | null; created_at: Date;
  deposit_number: string | null; deposit_status: string | null; deposit_due: string | null; balance_number: string | null; balance_status: string | null; balance_due: string | null;
};

export default async function PortalWorkOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await portal();
  const d = await c.db(async (tx) => ({
    w: (await tx<W[]>`select w.id, w.number, w.title, w.description, w.status, w.hold_from, w.setup_amount, w.monthly_amount, w.deposit_amount, w.balance_amount, w.currency,
        w.scope, w.target_date::text, w.created_at,
        di.number as deposit_number, case when di.status = 'issued' and di.due_date < current_date then 'overdue' else di.status end as deposit_status, di.due_date::text as deposit_due,
        bi.number as balance_number, case when bi.status = 'issued' and bi.due_date < current_date then 'overdue' else bi.status end as balance_status, bi.due_date::text as balance_due
      from work_orders w left join invoices di on di.id = w.deposit_invoice_id left join invoices bi on bi.id = w.balance_invoice_id where w.id = ${id}`)[0],
    events: await tx<{ id: string; kind: string; body: string; actor_label: string; created_at: Date }[]>`select id, kind, body, actor_label, created_at from work_order_events where work_order_id = ${id} order by created_at desc`,
    tasks: await tx<{ title: string; done: boolean }[]>`select title, done from work_order_tasks where work_order_id = ${id} order by sort, created_at`,
  }));
  const w = d.w;
  if (!w) notFound();
  const act = (a: string) => workClientAction.bind(null, w.id, a);
  const approver = canApprove(c.role);
  const money = (n: number | null) => (n == null ? "—" : formatMoney(Number(n), w.currency));
  const step = stepIndex(w.status, w.hold_from);
  const done = d.tasks.filter((t) => t.done).length;

  return (
    <>
      <PageTitle crumbs={[{ href: "/portal/work", label: "Work requests" }]} title={w.title} description={`${w.number} · submitted ${w.created_at.toISOString().slice(0, 10)}`}
        actions={<Badge tone={WORK_STATUS[w.status].tone}>{WORK_STATUS[w.status].client}</Badge>} />
      {!["declined", "cancelled"].includes(w.status) && (
        <ol className="mb-6 grid grid-cols-7 gap-1.5 text-center text-[0.7rem] font-semibold" aria-label="Progress">
          {WORK_STEPS.map((s, i) => <li key={s.label} aria-current={i === step ? "step" : undefined} className={`rounded-lg px-1 py-2 ${i < step || w.status === "closed" ? "bg-success-bg text-success" : i === step ? "bg-heading text-white" : "bg-surface-2 text-muted"}`}>{s.label}</li>)}
        </ol>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {w.status === "quoted" && (
            <Panel title="Your quote">
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-lg bg-surface-2 p-3"><dt className="text-muted">Set-up</dt><dd className="font-mono text-lg font-semibold">{money(w.setup_amount)}</dd></div>
                <div className="rounded-lg bg-surface-2 p-3"><dt className="text-muted">Deposit before we start (35%)</dt><dd className="font-mono text-lg font-semibold">{money(w.deposit_amount)}</dd></div>
                <div className="rounded-lg bg-surface-2 p-3"><dt className="text-muted">Balance on completion (65%)</dt><dd className="font-mono text-lg font-semibold">{money(w.balance_amount)}</dd></div>
              </dl>
              {w.monthly_amount != null && <p className="mt-3 text-sm">Monthly run fee after go-live: <b>{money(w.monthly_amount)}</b>.</p>}
              {w.scope && <div className="mt-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Scope</p><p className="mt-1 whitespace-pre-line text-sm">{w.scope}</p></div>}
              {w.target_date && <p className="mt-3 text-sm text-muted">Target date: {w.target_date}</p>}
              {approver ? (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <form action={act("accept_quote")} className="space-y-2">
                    <p className="text-sm">Accepting issues your 35% deposit invoice. We start work once it is paid.</p>
                    <SubmitButton className="h-10 px-4 text-sm" pendingText="Accepting…">Accept quote</SubmitButton>
                  </form>
                  <form action={act("question_quote")} className="space-y-2">
                    <Field label="Ask for a change"><Textarea name="note" rows={2} required /></Field>
                    <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="…">Send</SubmitButton>
                  </form>
                </div>
              ) : <p className="mt-4 rounded-lg bg-info-bg p-3 text-sm text-info">An owner, admin or approver in your team can accept this quote.</p>}
            </Panel>
          )}

          {(w.status === "awaiting_deposit" || w.status === "awaiting_balance") && (
            <Panel title={w.status === "awaiting_deposit" ? "Deposit due" : "Balance due"}>
              <p className="text-sm">
                {w.status === "awaiting_deposit"
                  ? <>Invoice <b>{w.deposit_number}</b> for <b>{money(w.deposit_amount)}</b> (35% of set-up){w.deposit_due ? <>, due {w.deposit_due}</> : null}. We start work as soon as it is paid.</>
                  : <>Invoice <b>{w.balance_number}</b> for <b>{money(w.balance_amount)}</b> (the remaining 65%){w.balance_due ? <>, due {w.balance_due}</> : null}. This work closes when it is paid.</>}
              </p>
              <Link href="/portal/billing" className="mt-3 inline-flex h-10 items-center rounded-lg bg-brown px-4 text-sm font-semibold text-white">Pay by M-Pesa or card</Link>
            </Panel>
          )}

          {w.status === "client_review" && (
            <Panel title="Ready for your review">
              <p className="text-sm">Please check the work. Accepting it issues the 65% balance invoice ({money(w.balance_amount)}). If something is not right, tell us and it goes back into progress.</p>
              {approver ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <form action={act("accept_completion")} className="space-y-2">
                    <Field label="Comment (optional)"><Input name="note" /></Field>
                    <SubmitButton className="h-10 px-4 text-sm" pendingText="Accepting…">Accept the work</SubmitButton>
                  </form>
                  <form action={act("request_changes")} className="space-y-2">
                    <Field label="What should change? *"><Textarea name="note" rows={2} required /></Field>
                    <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="…">Request changes</SubmitButton>
                  </form>
                </div>
              ) : <p className="mt-4 rounded-lg bg-info-bg p-3 text-sm text-info">An owner, admin or approver in your team can accept the work.</p>}
            </Panel>
          )}

          <Panel title="Request">
            <p className="whitespace-pre-line text-sm">{w.description}</p>
            {w.status !== "quoted" && w.scope && <div className="mt-4 rounded-lg bg-surface-2 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Agreed scope</p><p className="mt-1 whitespace-pre-line text-sm">{w.scope}</p></div>}
          </Panel>

          <Panel title="Updates">
            <form action={act("message")} className="mb-4 flex flex-wrap items-end gap-2">
              <Field label="Message Elans" className="min-w-0 flex-1"><Input name="note" required /></Field>
              <SubmitButton tone="secondary" className="h-10 px-3 text-sm" pendingText="…">Send</SubmitButton>
            </form>
            <ul className="space-y-3">
              {d.events.map((e) => (
                <li key={e.id} className={`rounded-xl p-3 text-sm ${e.kind === "payment" ? "bg-success-bg/60" : "bg-surface-2"}`}>
                  <p className="text-xs text-muted"><span className="font-semibold text-heading">{e.actor_label}</span> · {e.created_at.toISOString().slice(0, 16).replace("T", " ")}</p>
                  <p className="mt-1 whitespace-pre-line">{e.body}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Payments">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Set-up</dt><dd className="font-mono font-semibold">{w.setup_amount != null ? money(w.setup_amount) : "To be quoted"}</dd></div>
              <PayRow label="Deposit (35%)" amount={money(w.deposit_amount)} number={w.deposit_number} status={w.deposit_status} when="Before work starts" />
              <PayRow label="Balance (65%)" amount={money(w.balance_amount)} number={w.balance_number} status={w.balance_status} when="When you accept the finished work" />
            </dl>
          </Panel>
          {d.tasks.length > 0 && (
            <Panel title="Progress">
              <p className="text-sm">{done} of {d.tasks.length} delivery tasks done</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-brown" style={{ width: `${Math.round((done / d.tasks.length) * 100)}%` }} /></div>
              <ul className="mt-3 space-y-1 text-sm">{d.tasks.map((t, i) => <li key={i} className={t.done ? "text-muted line-through" : ""}>{t.done ? "✓ " : "○ "}{t.title}</li>)}</ul>
            </Panel>
          )}
          {["submitted", "reviewing", "quoted"].includes(w.status) && (
            <Panel title="Withdraw">
              <form action={act("withdraw")} className="space-y-2">
                <p className="text-xs text-muted">Nothing has been charged. You can withdraw this request.</p>
                <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="…">Withdraw request</SubmitButton>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function PayRow({ label, amount, number, status, when }: { label: string; amount: string; number: string | null; status: string | null; when: string }) {
  const tone = status === "paid" ? "good" : status === "overdue" ? "bad" : status === "issued" ? "warn" : "neutral";
  return (
    <div className="rounded-lg bg-surface-2 p-3">
      <div className="flex justify-between"><dt>{label}</dt><dd className="font-mono">{amount}</dd></div>
      <p className="mt-1 flex items-center justify-between text-xs text-muted"><span>{number ?? when}</span>{number && <Badge tone={tone}>{status === "issued" ? "due" : status}</Badge>}</p>
    </div>
  );
}
