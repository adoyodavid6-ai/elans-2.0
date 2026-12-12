import Link from "next/link";
import { notFound } from "next/navigation";
import { isSuper, requireStaff } from "@/lib/auth";
import { asStaff, relTime } from "@/lib/ops/data";
import { formatMoney } from "@/lib/core/money";
import { workAction } from "@/app/ops/work-actions";
import { WORK_STATUS, WORK_STEPS, isLate, splitSetup, stepIndex, type WorkStatus } from "@/lib/work";
import { Badge, PageTitle, Panel } from "@/components/app/AppShell";
import { Field, Input, Select, SubmitButton, Textarea } from "@/components/app/Form";

export const metadata = { title: "Work order" };

type Detail = {
  id: string; tenant_id: string; tenant_name: string; number: string; title: string; description: string; solution_slug: string | null; source: string;
  priority: string; status: WorkStatus; hold_from: string | null; setup_amount: number | null; monthly_amount: number | null; currency: string;
  deposit_amount: number | null; balance_amount: number | null; scope: string | null; assigned_to: string | null; desired_date: string | null;
  target_date: string | null; submitted_label: string; created_at: Date; quoted_at: Date | null; accepted_at: Date | null; deposit_paid_at: Date | null;
  started_at: Date | null; review_at: Date | null; completed_at: Date | null; closed_at: Date | null;
  deposit_invoice: string | null; deposit_status: string | null; deposit_due: string | null; balance_invoice: string | null; balance_status: string | null; balance_due: string | null;
};
type Event = { id: string; kind: string; visibility: string; body: string; actor_label: string; created_at: Date };
type Task = { id: string; title: string; done: boolean };

const fmtDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export default async function WorkOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const u = await requireStaff();
  const sup = isSuper(u);
  const d = await asStaff(u, async (tx) => ({
    w: (await tx<Detail[]>`select id, tenant_id, tenant_name, number, title, description, solution_slug, source, priority, status, hold_from, setup_amount, monthly_amount,
      currency, deposit_amount, balance_amount, scope, assigned_to, desired_date::text, target_date::text, submitted_label, created_at, quoted_at, accepted_at,
      deposit_paid_at, started_at, review_at, completed_at, closed_at, deposit_invoice, deposit_status, deposit_due::text, balance_invoice, balance_status, balance_due::text
      from ops_work_detail(${id})`)[0],
    events: await tx<Event[]>`select id, kind, visibility, body, actor_label, created_at from ops_work_events(${id})`,
    tasks: await tx<Task[]>`select id, title, done from ops_work_tasks(${id})`,
    staff: await tx<{ name: string }[]>`select name from ops_staff_directory()`.catch(() => [] as { name: string }[]),
  }));
  const w = d.w;
  if (!w) notFound();
  const act = (a: string) => workAction.bind(null, w.id, a);
  const st = WORK_STATUS[w.status];
  const step = stepIndex(w.status, w.hold_from);
  const money = (n: number | null) => (n == null ? "—" : formatMoney(Number(n), w.currency));
  const ended = ["closed", "declined", "cancelled"].includes(w.status);
  const done = d.tasks.filter((t) => t.done).length;

  return (
    <>
      <PageTitle
        crumbs={[{ href: "/ops/work", label: "Client work" }]}
        title={w.title}
        description={<>{w.number} · <Link className="underline" href={`/ops/clients/${w.tenant_id}`}>{w.tenant_name}</Link> · {w.source === "portal" ? `submitted in the portal by ${w.submitted_label}` : `opened by ${w.submitted_label}`} {relTime(w.created_at)}</>}
        actions={<span className="flex items-center gap-2"><Badge tone={st.tone}>{st.label}</Badge>{w.priority !== "normal" && <Badge tone={w.priority === "urgent" ? "bad" : w.priority === "high" ? "warn" : "neutral"}>{w.priority}</Badge>}</span>}
      />

      {!["declined", "cancelled"].includes(w.status) && (
        <ol className="mb-6 grid grid-cols-7 gap-1.5 text-center text-[0.7rem] font-semibold" aria-label="Progress">
          {WORK_STEPS.map((s, i) => (
            <li key={s.label} aria-current={i === step ? "step" : undefined}
              className={`rounded-lg px-1 py-2 ${i < step || w.status === "closed" ? "bg-success-bg text-success" : i === step ? "bg-heading text-white" : "bg-surface-2 text-muted"}`}>
              {s.label}
            </li>
          ))}
        </ol>
      )}
      {w.status === "on_hold" && <p className="mb-6 rounded-xl bg-warning-bg p-3 text-sm text-warning">On hold. It was at “{WORK_STATUS[w.hold_from as WorkStatus]?.label ?? "review"}” and returns there when resumed.</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Panel title="Next step">
            <NextStep w={w} act={act} sup={sup} />
          </Panel>

          <Panel title="Request and scope">
            <p className="whitespace-pre-line text-sm">{w.description || <span className="text-muted">No description.</span>}</p>
            {w.solution_slug && <p className="mt-2 text-xs text-muted">Related solution: {w.solution_slug}</p>}
            {w.desired_date && <p className="mt-1 text-xs text-muted">Client would like it by {w.desired_date}</p>}
            {w.scope && <div className="mt-4 rounded-lg bg-surface-2 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Agreed scope</p><p className="mt-1 whitespace-pre-line text-sm">{w.scope}</p></div>}
          </Panel>

          <Panel title={<span className="flex items-center gap-2">Delivery tasks <Badge tone={d.tasks.length && done === d.tasks.length ? "good" : "neutral"}>{done}/{d.tasks.length}</Badge></span>}>
            {d.tasks.length > 0 && (
              <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={d.tasks.length} aria-label="Tasks done">
                <div className="h-full bg-brown" style={{ width: `${Math.round((done / d.tasks.length) * 100)}%` }} />
              </div>
            )}
            <ul className="divide-y divide-line">
              {d.tasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <form action={act("toggle_task")} className="flex items-center gap-2">
                    <input type="hidden" name="task" value={t.id} />
                    <button aria-label={t.done ? `Mark “${t.title}” not done` : `Mark “${t.title}” done`} className={`flex h-5 w-5 items-center justify-center rounded border ${t.done ? "border-brown bg-brown text-white" : "border-line"}`}>{t.done ? "✓" : ""}</button>
                    <span className={t.done ? "text-muted line-through" : ""}>{t.title}</span>
                  </form>
                  <form action={act("remove_task")}><input type="hidden" name="task" value={t.id} /><button className="text-xs text-muted hover:text-danger">Remove</button></form>
                </li>
              ))}
            </ul>
            {!ended && (
              <form action={act("add_task")} className="mt-3 flex gap-2">
                <label htmlFor="newtask" className="sr-only">New task</label>
                <Input id="newtask" name="title" placeholder="Add a task, e.g. Connect M-Pesa statement feed" required minLength={2} />
                <SubmitButton tone="secondary" className="h-10 px-3 text-sm" pendingText="…">Add</SubmitButton>
              </form>
            )}
            <p className="mt-2 text-xs text-muted">The client sees task progress in the portal.</p>
          </Panel>

          <Panel title="Timeline">
            <div className="mb-5 grid gap-4 md:grid-cols-2">
              <form action={act("message")} className="space-y-2">
                <Field label="Message the client" hint="Shown in the client's portal."><Textarea name="note" rows={3} required /></Field>
                <SubmitButton className="h-9 px-3 text-sm" pendingText="Sending…">Send to client</SubmitButton>
              </form>
              <form action={act("note")} className="space-y-2">
                <Field label="Internal note" hint="Elans staff only."><Textarea name="note" rows={3} required /></Field>
                <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="Saving…">Add note</SubmitButton>
              </form>
            </div>
            <ul className="space-y-3">
              {d.events.map((e) => (
                <li key={e.id} className={`rounded-xl p-3 text-sm ${e.visibility === "internal" ? "border border-dashed border-line" : e.kind === "payment" ? "bg-success-bg/60" : "bg-surface-2"}`}>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="font-semibold text-heading">{e.actor_label}</span> · {relTime(e.created_at)}
                    <Badge tone={e.visibility === "internal" ? "neutral" : e.kind === "payment" ? "good" : e.kind === "message" ? "info" : "brand"}>{e.visibility === "internal" ? "internal" : e.kind}</Badge>
                  </p>
                  <p className="mt-1 whitespace-pre-line">{e.body}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Money">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Set-up amount</dt><dd className="font-mono font-semibold">{money(w.setup_amount)}</dd></div>
              <div className="rounded-lg bg-surface-2 p-3">
                <div className="flex justify-between"><dt>Deposit (35%)</dt><dd className="font-mono">{money(w.deposit_amount)}</dd></div>
                <InvoiceLine number={w.deposit_invoice} status={w.deposit_status} due={w.deposit_due} pending="Invoiced when the quote is accepted" />
              </div>
              <div className="rounded-lg bg-surface-2 p-3">
                <div className="flex justify-between"><dt>Balance (65%)</dt><dd className="font-mono">{money(w.balance_amount)}</dd></div>
                <InvoiceLine number={w.balance_invoice} status={w.balance_status} due={w.balance_due} pending="Invoiced when the client accepts the finished work" />
              </div>
              {w.monthly_amount != null && <div className="flex justify-between"><dt className="text-muted">Monthly run fee after go-live</dt><dd className="font-mono">{money(w.monthly_amount)}</dd></div>}
            </dl>
            {(w.deposit_invoice || w.balance_invoice) && <Link href={`/ops/billing?client=${w.tenant_id}`} className="mt-3 inline-block text-sm text-copper-ink underline">Open in Billing</Link>}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link href={`/ops/documents/new?kind=quotation&from=work:${w.id}`} className="text-copper-ink underline">Quotation PDF</Link>
              {Number(w.setup_amount) > 0 && <Link href={`/ops/documents/new?kind=invoice&from=work:${w.id}`} className="text-copper-ink underline">Invoice PDF</Link>}
              <Link href={`/ops/documents/new?kind=contract&from=work:${w.id}`} className="text-copper-ink underline">Contract PDF</Link>
            </div>
            <p className="mt-3 text-xs text-muted">Invoices are paid by the client in the portal (M-Pesa or card) and this work order moves on automatically. Marking an invoice paid by hand is done by the super admin in Billing.</p>
          </Panel>

          <Panel title="Details">
            <form action={act("assign")} className="flex items-end gap-2">
              <Field label="Assigned to" className="flex-1">
                <Input name="assignee" list="staff-names" defaultValue={w.assigned_to ?? ""} placeholder="Engineer or consultant" />
              </Field>
              <datalist id="staff-names">{d.staff.map((s) => <option key={s.name} value={s.name} />)}</datalist>
              <SubmitButton tone="secondary" className="h-10 px-3 text-sm" pendingText="…">Save</SubmitButton>
            </form>
            <form action={act("details")} className="mt-4 space-y-3">
              <Field label="Title"><Input name="title" defaultValue={w.title} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Priority"><Select name="priority" defaultValue={w.priority}>{["low", "normal", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
                <Field label="Target date"><Input type="date" name="target" defaultValue={w.target_date ?? ""} /></Field>
              </div>
              <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="Saving…">Save details</SubmitButton>
            </form>
            {isLate(w) && <p className="mt-3 rounded-lg bg-danger-bg p-2 text-xs text-danger">Past its target date.</p>}
          </Panel>

          <Panel title="Key dates">
            <dl className="space-y-1.5 text-sm">
              {([
                ["Submitted", fmtDate(w.created_at)], ["Quoted", fmtDate(w.quoted_at)], ["Quote accepted", fmtDate(w.accepted_at)],
                ["Deposit paid", fmtDate(w.deposit_paid_at)], ["Work started", fmtDate(w.started_at)], ["Sent for review", fmtDate(w.review_at)],
                ["Completion accepted", fmtDate(w.completed_at)], ["Closed", fmtDate(w.closed_at)],
              ] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v ?? "—"}</dd></div>)}
            </dl>
          </Panel>

          {!ended && (
            <Panel title="Hold, decline or cancel">
              {w.status === "on_hold"
                ? <form action={act("resume")} className="space-y-2"><Field label="Note (optional)"><Input name="note" /></Field><SubmitButton className="h-9 px-3 text-sm" pendingText="…">Resume</SubmitButton></form>
                : <form action={act("hold")} className="space-y-2"><Field label="Reason (optional)"><Input name="note" placeholder="e.g. Waiting for supplier API keys" /></Field><SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="…">Put on hold</SubmitButton></form>}
              {["submitted", "reviewing", "quoted"].includes(w.status) && (
                <form action={act("decline")} className="mt-4 space-y-2 border-t border-line pt-4">
                  <Field label="Decline: reason for the client *"><Input name="note" required /></Field>
                  <SubmitButton tone="secondary" className="h-9 px-3 text-sm" pendingText="…">Decline</SubmitButton>
                </form>
              )}
              <form action={act("cancel")} className="mt-4 space-y-2 border-t border-line pt-4">
                <Field label="Cancel: reason *" hint={w.deposit_paid_at ? (sup ? "The deposit is paid. Agree any refund with the client separately." : "The deposit is paid, so only the super admin can cancel.") : "Any unpaid deposit or balance invoice is voided."}><Input name="note" required disabled={!!w.deposit_paid_at && !sup} /></Field>
                <SubmitButton tone="secondary" className="h-9 px-3 text-sm text-danger" pendingText="…" disabled={!!w.deposit_paid_at && !sup}>Cancel work order</SubmitButton>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function InvoiceLine({ number, status, due, pending }: { number: string | null; status: string | null; due: string | null; pending: string }) {
  if (!number) return <p className="mt-1 text-xs text-muted">{pending}</p>;
  const tone = status === "paid" ? "good" : status === "overdue" ? "bad" : status === "void" ? "neutral" : "warn";
  return <p className="mt-1 flex items-center justify-between text-xs"><span className="font-mono">{number}{due && status !== "paid" ? ` · due ${due}` : ""}</span><Badge tone={tone}>{status === "issued" ? "unpaid" : status}</Badge></p>;
}

function NextStep({ w, act, sup }: { w: Detail; act: (a: string) => (fd: FormData) => Promise<void>; sup: boolean }) {
  const btn = "h-10 px-4 text-sm";
  switch (w.status) {
    case "submitted":
      return (
        <div className="space-y-4">
          <p className="text-sm">A new request. Take it into review to tell the client you are on it, or go straight to a quote below.</p>
          <form action={act("review")} className="flex flex-wrap items-end gap-2"><Field label="Message to the client (optional)" className="min-w-0 flex-1"><Input name="note" placeholder="We are reviewing your request and will send a quote within 2 working days." /></Field><SubmitButton className={btn} pendingText="…">Take into review</SubmitButton></form>
          <QuoteForm w={w} act={act} />
        </div>
      );
    case "reviewing":
    case "quoted":
      return (
        <div className="space-y-4">
          {w.status === "quoted" && <p className="rounded-lg bg-warning-bg p-3 text-sm text-warning">Quote sent {w.quoted_at ? `on ${w.quoted_at.toISOString().slice(0, 10)}` : ""}. Waiting for the client to accept it in the portal. You can revise it until it is accepted.</p>}
          <QuoteForm w={w} act={act} />
          {w.status === "quoted" && (
            <form action={act("accept_quote")} className="space-y-2 border-t border-line pt-4">
              <p className="text-sm font-semibold text-heading">Client accepted outside the portal?</p>
              <Field label="How did they accept? *" hint="Recorded on the work order. The 35% deposit invoice is issued immediately."><Input name="note" required placeholder="e.g. Signed quote received by email on 12 Dec 2026" /></Field>
              <SubmitButton tone="secondary" className={btn} pendingText="Issuing deposit…">Record acceptance and issue 35% deposit</SubmitButton>
            </form>
          )}
        </div>
      );
    case "awaiting_deposit":
      return <p className="text-sm">Deposit invoice <b>{w.deposit_invoice}</b> for <b>{formatMoney(Number(w.deposit_amount), w.currency)}</b> is {w.deposit_status === "overdue" ? <b className="text-danger">overdue</b> : "waiting for payment"}. Work cannot start until it is paid. When the client pays in the portal this moves to “ready to start” automatically.{sup ? " If they paid another way, mark the invoice paid in Billing." : " If they paid another way, ask the super admin to mark it paid in Billing."}</p>;
    case "ready":
      return (
        <form action={act("start")} className="space-y-3">
          <p className="text-sm">The 35% deposit is paid. Assign an owner, add delivery tasks and start the work.</p>
          <Field label="Message to the client (optional)"><Input name="note" placeholder="Work has started. Your engineer is …" /></Field>
          <SubmitButton className={btn} pendingText="…">Start work</SubmitButton>
        </form>
      );
    case "in_progress":
      return (
        <form action={act("submit_review")} className="space-y-3">
          <p className="text-sm">When the work is finished and tested, send it to the client to review. If they accept it, the 65% balance invoice is issued.</p>
          <Field label="What to review (shown to the client)"><Textarea name="note" rows={3} placeholder="The reconciliation now runs daily at 7am. Please check last week's matches and accept, or tell us what to change." /></Field>
          <SubmitButton className={btn} pendingText="…">Send for client review</SubmitButton>
        </form>
      );
    case "client_review":
      return (
        <div className="space-y-4">
          <p className="text-sm">With the client. They accept or ask for changes in the portal.</p>
          <form action={act("accept_completion")} className="space-y-2">
            <Field label="Client accepted outside the portal? How? *" hint="The 65% balance invoice is issued immediately."><Input name="note" required placeholder="e.g. Approved on a call with the finance manager, 12 Dec 2026" /></Field>
            <SubmitButton className={btn} pendingText="Issuing balance…">Record acceptance and issue 65% balance</SubmitButton>
          </form>
          <form action={act("rework")} className="space-y-2 border-t border-line pt-4">
            <Field label="Back to in progress (optional note)"><Input name="note" /></Field>
            <SubmitButton tone="secondary" className={btn} pendingText="…">Back to in progress</SubmitButton>
          </form>
        </div>
      );
    case "awaiting_balance":
      return <p className="text-sm">The client accepted the work. Balance invoice <b>{w.balance_invoice}</b> for <b>{formatMoney(Number(w.balance_amount), w.currency)}</b> is {w.balance_status === "overdue" ? <b className="text-danger">overdue</b> : "waiting for payment"}. The work order closes automatically when it is paid.</p>;
    case "on_hold":
      return <p className="text-sm">On hold. Resume it from the panel on the right.</p>;
    case "closed":
      return <p className="text-sm">Paid in full and closed. {w.monthly_amount != null ? "The monthly run fee is billed separately." : ""}</p>;
    default:
      return <p className="text-sm">This work order is {WORK_STATUS[w.status].label.toLowerCase()}. No further steps.</p>;
  }
}

function QuoteForm({ w, act }: { w: Detail; act: (a: string) => (fd: FormData) => Promise<void> }) {
  const ex = w.setup_amount ? splitSetup(Number(w.setup_amount)) : null;
  return (
    <form action={act("quote")} className="space-y-3 rounded-xl border border-line p-4">
      <p className="text-sm font-semibold text-heading">{w.status === "quoted" ? "Revise the quote" : "Send a quote"}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={`Set-up amount (${w.currency}) *`}><Input name="setup" type="number" min={1} step={1} required defaultValue={w.setup_amount ?? ""} /></Field>
        <Field label={`Monthly run fee (${w.currency})`} hint="Optional, after go-live"><Input name="monthly" type="number" min={0} step={1} defaultValue={w.monthly_amount ?? ""} /></Field>
        <Field label="Target date"><Input name="target" type="date" defaultValue={w.target_date ?? ""} /></Field>
      </div>
      <Field label="Scope and deliverables (shown to the client)"><Textarea name="scope" rows={4} defaultValue={w.scope ?? ""} placeholder="What we will deliver, what the client provides, and how we will know it works." /></Field>
      <p className="text-xs text-muted">Payment terms are fixed: 35% deposit before work starts{ex ? ` (${formatMoney(ex.deposit, w.currency)})` : ""}, 65% balance on completion{ex ? ` (${formatMoney(ex.balance, w.currency)})` : ""}.</p>
      <SubmitButton className="h-10 px-4 text-sm" pendingText="Saving…">{w.status === "quoted" ? "Update quote" : "Send quote to client"}</SubmitButton>
    </form>
  );
}
