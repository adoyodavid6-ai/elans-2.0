import "server-only";
import { z } from "zod";
import type { Tx } from "@/lib/db";
import { queueMessage } from "@/lib/outbox";
import { detectLang } from "@/lib/engines/conversation";
import { execute, requireReview, startRun, type EngineInstance } from "@/lib/runtime/engine";
import { registerAction, runAgent, type AgentCtx, type AgentDefinition, type AgentOutcome, type AgentTool, type ModelFn } from "@/lib/agents/kit";
import {
  checkMessage, classifyReply, config, looksSwahili, daysOverdue, eatDate, inQuietHours, money, parsePromiseDate, replyText, reminderText, stageAllowed, stageFor,
  type CollectionsConfig, type Lang, type Stage,
} from "./policy";

/**
 * Collections & Receivables agent (Elans Automate, Gap Map #6), built on the Agent Kit (D-051).
 * Works through the client's overdue invoices (recon_receivables), proposes reminders at the right stage,
 * records promises to pay from customer replies, and hands disputes, "I already paid" claims and old debts
 * to a person. It never marks an invoice paid: only reconciled payments do that.
 */

export const SEND_REMINDER = "collections.send_reminder";
export const SEND_REPLY = "collections.send_reply";

interface Row {
  id: string;
  number: string;
  customer_name: string;
  customer_phone: string | null;
  account_ref: string | null;
  amount: number;
  balance: number;
  due_date: string | null;
  last_contact_at: Date | null;
  last_stage: Stage | null;
  promise_date: string | null;
  promise_amount: number | null;
  on_hold: string | null;
  stopped: boolean;
}

async function loadRows(tx: Tx, where: { id?: string; phone?: string } = {}): Promise<Row[]> {
  const phone = where.phone ? where.phone.replace(/\D/g, "").slice(-9) : null;
  return tx<Row[]>`
    select r.id, r.number, r.customer_name, r.customer_phone, r.account_ref, r.amount, r.balance, r.due_date::text,
      (select max(e.created_at) from collection_events e where e.receivable_id = r.id and e.kind in ('reminder_proposed','reminder_sent','reminder_rejected')) as last_contact_at,
      (select e.stage from collection_events e where e.receivable_id = r.id and e.kind in ('reminder_proposed','reminder_sent') order by e.created_at desc limit 1) as last_stage,
      (select e.promise_date::text from collection_events e where e.receivable_id = r.id and e.kind = 'promise' order by e.created_at desc limit 1) as promise_date,
      (select e.promise_amount from collection_events e where e.receivable_id = r.id and e.kind = 'promise' order by e.created_at desc limit 1) as promise_amount,
      (select case i.kind when 'collections.escalation' then 'with a person: ' || coalesce(i.payload->>'reason', 'escalated') end
         from review_items i where i.tenant_id = r.tenant_id and i.status = 'open' and i.kind = 'collections.escalation' and i.payload->>'receivableId' = r.id::text limit 1) as on_hold,
      exists (select 1 from collection_events e where e.receivable_id = r.id and e.kind = 'note' and e.meta->>'stopReminders' = 'true') as stopped
    from recon_receivables r
    where r.tenant_id = app_tenant() and r.balance > 0.5 and r.status <> 'paid'
      and (${where.id ?? null}::uuid is null or r.id = ${where.id ?? null}::uuid)
      and (${phone}::text is null or right(regexp_replace(coalesce(r.customer_phone, ''), '\\D', '', 'g'), 9) = ${phone}::text)
    order by r.due_date nulls last, r.number`;
}

function view(r: Row, now: Date, cfg: CollectionsConfig) {
  const days = daysOverdue(r.due_date, now);
  const today = eatDate(now);
  const promise = r.promise_date ? { date: r.promise_date, amount: r.promise_amount, status: r.promise_date >= today ? "active" : "broken" } : null;
  const daysSinceContact = r.last_contact_at ? Math.floor((now.getTime() - r.last_contact_at.getTime()) / 86_400_000) : null;
  const tooSoon = daysSinceContact !== null && daysSinceContact < cfg.minDaysBetweenContacts;
  let blockedReason: string | null = null;
  if (r.stopped) blockedReason = "reminders stopped by the client's team";
  else if (r.on_hold) blockedReason = r.on_hold;
  else if (days <= 0) blockedReason = "not overdue yet";
  else if (days > cfg.maxDaysOverdue) blockedReason = `more than ${cfg.maxDaysOverdue} days overdue: a person must handle it (escalate)`;
  else if (promise?.status === "active") blockedReason = `customer promised to pay by ${promise.date}`;
  else if (tooSoon) blockedReason = `contacted ${daysSinceContact} day(s) ago; wait ${cfg.minDaysBetweenContacts} days between contacts`;
  else if (!r.customer_phone) blockedReason = "no phone number on file";
  return {
    receivableId: r.id,
    invoice: r.number,
    customer: r.customer_name,
    account: r.account_ref,
    balance: Number(r.balance),
    balanceText: money(Number(r.balance)),
    dueDate: r.due_date,
    daysOverdue: days,
    firmestStageAllowed: promise?.status === "broken" && stageFor(days, cfg.maxDaysOverdue) === "friendly" ? "firm" : stageFor(days, cfg.maxDaysOverdue),
    lastStage: r.last_stage,
    daysSinceLastContact: daysSinceContact,
    promise,
    canRemindNow: blockedReason === null,
    blockedReason,
  };
}
type View = ReturnType<typeof view>;

async function event(a: { tx: Tx; inst: EngineInstance; runId: string | null }, receivableId: string, kind: string, f: { stage?: Stage | null; body?: string | null; promiseDate?: string | null; promiseAmount?: number | null; meta?: Record<string, unknown> } = {}) {
  await a.tx`insert into collection_events (tenant_id, engine_instance_id, receivable_id, run_id, kind, stage, body, promise_date, promise_amount, meta)
    values (${a.inst.tenant_id}, ${a.inst.id}, ${receivableId}, ${a.runId}, ${kind}, ${f.stage ?? null}, ${f.body ?? null}, ${f.promiseDate ?? null}, ${f.promiseAmount ?? null}, ${a.tx.json((f.meta ?? {}) as never)})`;
}

async function one(a: AgentCtx, id: string) {
  const [r] = await loadRows(a.tx, { id });
  return r ?? null;
}

async function escalate(a: AgentCtx, receivableId: string, reason: string) {
  const r = await one(a, receivableId);
  if (!r) return { status: "not_found_or_paid" };
  if (r.on_hold) return { status: "already_with_a_person" };
  await requireReview(a.run, {
    kind: "collections.escalation",
    title: `Collections: ${r.number} · ${r.customer_name} · ${money(Number(r.balance))}`,
    payload: { receivableId, reason, invoice: r.number, customer: r.customer_name, balance: Number(r.balance), daysOverdue: daysOverdue(r.due_date, a.now) },
    queue: "client",
    slaHours: 48,
  });
  await event({ tx: a.tx, inst: a.inst, runId: a.run.runId }, receivableId, "escalated", { body: reason });
  return { status: "escalated" };
}

// ───────────── Tools ─────────────

const id = z.string().uuid();

const tools = {
  listOverdue: {
    name: "list_overdue_invoices",
    description: "Lists the client's unpaid invoices that are past due, oldest first, with days overdue, the firmest reminder stage allowed, contact history, any promise to pay, and whether a reminder may be sent now (and if not, why).",
    effect: "read",
    input: z.object({ limit: z.number().int().min(1).max(100) }),
    run: async (a, i) => {
      const cfg = config(a.inst.config);
      return (await loadRows(a.tx)).map((r) => view(r, a.now, cfg)).filter((v) => v.daysOverdue > 0).reverse().slice(0, i.limit);
    },
  } satisfies AgentTool<{ limit: number }>,

  history: {
    name: "get_invoice_history",
    description: "Returns one invoice's collection history (reminders, replies, promises, disputes, escalations) and the payments already matched to it.",
    effect: "read",
    input: z.object({ receivableId: id }),
    run: async (a, i) => {
      const events = await a.tx`select kind, stage, body, promise_date::text, promise_amount, created_at from collection_events where receivable_id = ${i.receivableId} order by created_at desc limit 20`;
      const payments = await a.tx`select txn_ref, txn_at, amount from recon_transactions where receivable_id = ${i.receivableId} and status = 'matched' order by txn_at desc limit 10`;
      return { events, payments };
    },
  } satisfies AgentTool<{ receivableId: string }>,

  sendReminder: {
    name: "send_payment_reminder",
    description:
      "Proposes a payment reminder to the customer for one overdue invoice. Allowed only when list_overdue_invoices says canRemindNow, at a stage no firmer than firmestStageAllowed. The message must name the invoice number and the exact balance, be polite and short, contain no links, and never mention CRB, legal action, courts, police, auctioneers or shaming. The client approves it before it is sent unless they have allowed automatic sending.",
    effect: "external",
    actionType: SEND_REMINDER,
    input: z.object({ receivableId: id, stage: z.enum(["friendly", "firm", "final"]), language: z.enum(["en", "sw"]), message: z.string().min(1).max(800) }),
    prepare: async (a, i) => {
      const cfg = config(a.inst.config);
      if (inQuietHours(a.now, cfg)) return { ok: false, error: `quiet hours (${cfg.quietStartHour}:00–${cfg.quietEndHour}:00 EAT): no customer messages now` };
      const r = await one(a, i.receivableId);
      if (!r) return { ok: false, error: "invoice not found or already paid" };
      const v = view(r, a.now, cfg);
      if (!v.canRemindNow) return { ok: false, error: v.blockedReason! };
      if (!stageAllowed(i.stage, v.daysOverdue, cfg.maxDaysOverdue, v.promise?.status === "broken")) return { ok: false, error: `stage "${i.stage}" is too firm for ${v.daysOverdue} days overdue (allowed: ${v.firmestStageAllowed})` };
      const problems = checkMessage(i.message, { number: r.number, balance: Number(r.balance) });
      if (problems.length) return { ok: false, error: `message rejected: ${problems.join("; ")}` };
      await event({ tx: a.tx, inst: a.inst, runId: a.run.runId }, r.id, "reminder_proposed", { stage: i.stage, body: i.message });
      return {
        ok: true,
        title: `${i.stage[0].toUpperCase()}${i.stage.slice(1)} reminder to ${r.customer_name} (${r.number}, ${money(Number(r.balance))})`,
        summary: i.message,
        proposed: { receivableId: r.id, number: r.number, to: r.customer_phone, channel: cfg.channel, stage: i.stage, message: i.message },
      };
    },
  } satisfies AgentTool<{ receivableId: string; stage: Stage; language: Lang; message: string }>,

  promise: {
    name: "record_promise_to_pay",
    description: "Records the customer's promise to pay an invoice by a date (YYYY-MM-DD, today to 45 days ahead), with the amount if they gave one. Reminders pause until that date.",
    effect: "internal",
    input: z.object({ receivableId: id, promiseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount: z.number().positive().nullable(), note: z.string().max(300) }),
    run: async (a, i) => {
      const today = eatDate(a.now);
      if (i.promiseDate < today || i.promiseDate > eatDate(a.now, 45)) throw new Error("promise date must be between today and 45 days ahead; escalate instead");
      if (!(await one(a, i.receivableId))) throw new Error("invoice not found or already paid");
      await event({ tx: a.tx, inst: a.inst, runId: a.run.runId }, i.receivableId, "promise", { promiseDate: i.promiseDate, promiseAmount: i.amount, body: i.note });
      return { status: "recorded", promiseDate: i.promiseDate };
    },
  } satisfies AgentTool<{ receivableId: string; promiseDate: string; amount: number | null; note: string }>,

  dispute: {
    name: "record_dispute",
    description: "Records that the customer disputes the invoice (wrong amount, goods not received, returned, not theirs). Pauses reminders and hands the invoice to a person.",
    effect: "internal",
    input: z.object({ receivableId: id, summary: z.string().min(3).max(400) }),
    run: async (a, i) => {
      await event({ tx: a.tx, inst: a.inst, runId: a.run.runId }, i.receivableId, "dispute", { body: i.summary });
      return escalate(a, i.receivableId, `Dispute: ${i.summary}`);
    },
  } satisfies AgentTool<{ receivableId: string; summary: string }>,

  paidClaim: {
    name: "record_paid_claim",
    description: "Records that the customer says they have already paid. Never marks the invoice paid: a person checks the statement. Pauses reminders.",
    effect: "internal",
    input: z.object({ receivableId: id, summary: z.string().min(3).max(400), mpesaCode: z.string().max(20).nullable() }),
    run: async (a, i) => {
      await event({ tx: a.tx, inst: a.inst, runId: a.run.runId }, i.receivableId, "paid_claim", { body: i.summary, meta: { mpesaCode: i.mpesaCode } });
      return escalate(a, i.receivableId, `Customer says they paid${i.mpesaCode ? ` (code ${i.mpesaCode})` : ""}: check the statement`);
    },
  } satisfies AgentTool<{ receivableId: string; summary: string; mpesaCode: string | null }>,

  escalate: {
    name: "escalate_to_person",
    description: "Hands an invoice to a person in the client's team (shown in Approvals) and pauses the agent on it. Use for debts past the agent's limit, anything unclear, hardship, or anything you should not decide.",
    effect: "internal",
    input: z.object({ receivableId: id, reason: z.string().min(3).max(300) }),
    run: async (a, i) => escalate(a, i.receivableId, i.reason),
  } satisfies AgentTool<{ receivableId: string; reason: string }>,

  reply: {
    name: "send_reply",
    description: "Proposes a short reply to a customer who wrote to us about an invoice (acknowledge a promise, say a person will check a payment or dispute). Polite, under 400 characters, no links, no threats.",
    effect: "external",
    actionType: SEND_REPLY,
    input: z.object({ receivableId: id, message: z.string().min(1).max(500) }),
    prepare: async (a, i) => {
      const r = (await a.tx<{ number: string; customer_name: string; customer_phone: string | null }[]>`select number, customer_name, customer_phone from recon_receivables where id = ${i.receivableId}`)[0];
      if (!r?.customer_phone) return { ok: false, error: "invoice or phone number not found" };
      const problems = checkMessage(i.message).concat(i.message.length > 400 ? ["reply longer than 400 characters"] : []);
      if (problems.length) return { ok: false, error: `reply rejected: ${problems.join("; ")}` };
      return { ok: true, title: `Reply to ${r.customer_name} (${r.number})`, summary: i.message, proposed: { receivableId: i.receivableId, number: r.number, to: r.customer_phone, channel: config(a.inst.config).channel, message: i.message } };
    },
  } satisfies AgentTool<{ receivableId: string; message: string }>,
};

// ───────────── Performers (run when sending is automatic, or when the client approves) ─────────────

async function deliver(tx: Tx, inst: EngineInstance, p: Record<string, unknown>, runId: string | null, kind: "reminder_sent" | "reply") {
  const problems = checkMessage(String(p.message ?? ""));
  if (problems.length) throw new Error(`The message breaks the collections policy: ${problems.join("; ")}`);
  await queueMessage(tx, { channel: (p.channel as "whatsapp" | "sms") ?? "whatsapp", to: String(p.to ?? "unknown"), body: String(p.message), meta: { kind: `collections.${kind}`, receivableId: p.receivableId } });
  await event({ tx, inst, runId }, String(p.receivableId), kind, { stage: (p.stage as Stage) ?? null, body: String(p.message), meta: { direction: "out" } });
  if (kind === "reminder_sent") await tx`insert into usage_events (tenant_id, meter, quantity, cost, run_id) values (${inst.tenant_id}, 'collections_reminder', 1, 0, ${runId})`;
}
registerAction(SEND_REMINDER, (tx, inst, p, c) => deliver(tx, inst, p, c.runId, "reminder_sent"), (tx, inst, p, c) => event({ tx, inst, runId: c.runId }, String(p.receivableId), "reminder_rejected", { stage: (p.stage as Stage) ?? null, meta: { by: c.by } }));
registerAction(SEND_REPLY, (tx, inst, p, c) => deliver(tx, inst, p, c.runId, "reply"));

// ───────────── Agents ─────────────

const languageOf = (cfg: CollectionsConfig, sample?: string): Lang => (cfg.language === "auto" ? (sample && (detectLang(sample) === "sw" || looksSwahili(sample)) ? "sw" : "en") : cfg.language);

const SHARED_RULES = (cfg: CollectionsConfig) => `You collect overdue invoices for ${cfg.businessName}, a business in Kenya, on its behalf.
Your aim is to get invoices paid while keeping the customer relationship good. Be respectful, brief and specific.
Never threaten, never mention CRB listing, lawyers, courts, police or auctioneers, never send links, never invent amounts, dates or discounts.
You cannot mark an invoice paid; only matched payments do that. Anything you should not decide goes to a person with escalate_to_person.
Every outgoing message is checked by policy and usually approved by the client before it is sent; if a tool refuses, read the reason and adjust or move on; do not retry the same thing.
${cfg.paybill ? `Customers pay via M-Pesa Paybill ${cfg.paybill}; the account is the invoice's account reference, or the invoice number if there is none.` : "Do not give payment instructions: no paybill is configured."}`;

export const collectionsSweepAgent: AgentDefinition = {
  key: "collections.sweep",
  version: "1",
  model: "primary",
  effort: "medium",
  limits: { maxTurns: 25, maxToolCalls: 80, maxExternal: 30 },
  tools: [tools.listOverdue, tools.history, tools.sendReminder, tools.escalate],
  instructions: (a) => {
    const cfg = config(a.inst.config);
    return `${SHARED_RULES(cfg)}

Daily round: call list_overdue_invoices first. For each invoice:
- canRemindNow true: propose one reminder (send_payment_reminder) at the firmestStageAllowed, or gentler if the history suggests it (check get_invoice_history when the customer has been contacted before). Write in ${cfg.language === "auto" ? "English unless the history shows the customer writes in Swahili" : cfg.language === "sw" ? "Swahili" : "English"}. If a promise was broken, mention it kindly.
- blocked because it is past the agent's limit and not yet with a person: escalate_to_person.
- otherwise: leave it.
Today is ${eatDate(a.now)} (Nairobi). When done, reply with a two-line summary for the client.`;
  },
  rulesPlan: async (a, call) => {
    const cfg = config(a.inst.config);
    const list = await call("list_overdue_invoices", { limit: 100 });
    if (!list.ok) return;
    for (const v of list.result as View[]) {
      if (v.canRemindNow && v.firmestStageAllowed) {
        const r = await one(a, v.receivableId);
        if (!r) continue;
        const stage = v.firmestStageAllowed as Stage;
        const message = reminderText(stage, languageOf(cfg), {
          name: r.customer_name, number: r.number, balance: Number(r.balance), days: v.daysOverdue, business: cfg.businessName, paybill: cfg.paybill, account: r.account_ref,
          brokenPromiseDate: v.promise?.status === "broken" ? v.promise.date : null,
        });
        await call("send_payment_reminder", { receivableId: v.receivableId, stage, language: languageOf(cfg), message });
      } else if (v.daysOverdue > cfg.maxDaysOverdue && !v.blockedReason?.startsWith("with a person") && !v.blockedReason?.startsWith("reminders stopped")) {
        await call("escalate_to_person", { receivableId: v.receivableId, reason: `${v.daysOverdue} days overdue (${v.balanceText}): past the agent's ${cfg.maxDaysOverdue}-day limit` });
      }
    }
  },
};

export const collectionsReplyAgent: AgentDefinition = {
  key: "collections.reply",
  version: "1",
  model: "primary",
  effort: "low",
  limits: { maxTurns: 8, maxToolCalls: 12, maxExternal: 1 },
  tools: [tools.history, tools.promise, tools.dispute, tools.paidClaim, tools.escalate, tools.reply],
  instructions: (a) => {
    const cfg = config(a.inst.config);
    return `${SHARED_RULES(cfg)}

A customer has replied about an overdue invoice. Decide what the reply means and act:
- a promise to pay by a clear date → record_promise_to_pay (resolve relative dates against today, ${eatDate(a.now)}, Nairobi), then a short send_reply confirming the date;
- a dispute → record_dispute, then send_reply saying a person will be in touch;
- says they already paid → record_paid_claim (include any M-Pesa code), then send_reply saying the payment is being checked;
- anything else (hardship, a question, unclear date, anger) → escalate_to_person, then send_reply saying a person will get back to them.
Reply in the customer's language (English or Swahili). One reply at most.`;
  },
  rulesPlan: async () => {
    /* replaced per call in handleCustomerReply (needs the message) */
  },
};

// ───────────── Entry points ─────────────

export interface SweepResult {
  runId: string;
  duplicate: boolean;
  skipped?: string;
  outcome?: AgentOutcome;
  ok?: boolean;
  error?: string;
}

/** The daily round. Scheduled runs are idempotent per day; manual runs always run. */
export async function runCollectionsSweep(tx: Tx, inst: EngineInstance, o: { trigger: "schedule" | "manual"; now?: Date; model?: ModelFn; forceRules?: boolean }): Promise<SweepResult> {
  const now = o.now ?? new Date();
  const cfg = config(inst.config);
  const key = o.trigger === "schedule" ? `sweep:${eatDate(now)}` : `manual:${now.toISOString()}`;
  if (o.trigger === "schedule" && inQuietHours(now, cfg)) return { runId: "", duplicate: false, skipped: "quiet hours" };
  const { ctx, duplicate } = await startRun(tx, { tenantId: inst.tenant_id, instanceId: inst.id, trigger: `collections:${o.trigger}`, idempotencyKey: key, input: { date: eatDate(now) } });
  if (duplicate) return { runId: ctx.runId, duplicate: true };
  let outcome: AgentOutcome | undefined;
  const res = await execute(ctx, async () => {
    outcome = await runAgent({ tx, run: ctx, inst, now }, collectionsSweepAgent, "Do today's collections round.", { model: o.model, forceRules: o.forceRules });
    return { ...outcome, actions: outcome.actions.length };
  });
  return { runId: ctx.runId, duplicate: false, outcome, ok: res.ok, error: res.ok ? undefined : res.error };
}

/** A customer's reply (WhatsApp/SMS) from a phone number linked to an overdue invoice. */
export async function handleCustomerReply(tx: Tx, inst: EngineInstance, o: { phone: string; text: string; messageRef: string; now?: Date; model?: ModelFn; forceRules?: boolean }) {
  const now = o.now ?? new Date();
  const cfg = config(inst.config);
  const rows = await loadRows(tx, { phone: o.phone });
  const target = rows.filter((r) => daysOverdue(r.due_date, now) > 0)[0] ?? rows[0];
  if (!target) return { matched: false as const };
  const { ctx, duplicate } = await startRun(tx, { tenantId: inst.tenant_id, instanceId: inst.id, trigger: "collections:reply", idempotencyKey: `reply:${o.messageRef}`, input: { receivableId: target.id } });
  if (duplicate) return { matched: true as const, runId: ctx.runId, duplicate: true };
  await event({ tx, inst, runId: ctx.runId }, target.id, "reply", { body: o.text.slice(0, 1000), meta: { direction: "in", untrusted: true } });
  const lang = languageOf(cfg, o.text);
  const p = { name: target.customer_name, number: target.number, business: cfg.businessName };
  const def: AgentDefinition = {
    ...collectionsReplyAgent,
    rulesPlan: async (_a, call) => {
      const kind = classifyReply(o.text);
      if (kind === "dispute") {
        await call("record_dispute", { receivableId: target.id, summary: o.text.slice(0, 400) });
        await call("send_reply", { receivableId: target.id, message: replyText("dispute", lang, p) });
      } else if (kind === "paid_claim") {
        const code = o.text.toUpperCase().match(/\b([A-Z]{2,3}[A-Z0-9]{7,8})\b/)?.[1] ?? null;
        await call("record_paid_claim", { receivableId: target.id, summary: o.text.slice(0, 400), mpesaCode: code && /\d/.test(code) ? code : null });
        await call("send_reply", { receivableId: target.id, message: replyText("paid_claim", lang, p) });
      } else if (kind === "promise" && parsePromiseDate(o.text, now)) {
        const date = parsePromiseDate(o.text, now)!;
        const amt = o.text.replace(/,/g, "").match(/\b(\d{3,7})\b/);
        const r = await call("record_promise_to_pay", { receivableId: target.id, promiseDate: date, amount: amt ? Number(amt[1]) : null, note: o.text.slice(0, 300) });
        if (r.ok) await call("send_reply", { receivableId: target.id, message: replyText("promise", lang, { ...p, date }) });
        else {
          await call("escalate_to_person", { receivableId: target.id, reason: `Promise to pay with a date the agent cannot accept: "${o.text.slice(0, 120)}"` });
          await call("send_reply", { receivableId: target.id, message: replyText("other", lang, p) });
        }
      } else {
        await call("escalate_to_person", { receivableId: target.id, reason: `Customer reply needs a person: "${o.text.slice(0, 160)}"` });
        await call("send_reply", { receivableId: target.id, message: replyText("other", lang, p) });
      }
    },
  };
  let outcome: AgentOutcome | undefined;
  const v = view(target, now, cfg);
  const res = await execute(ctx, async () => {
    outcome = await runAgent({ tx, run: ctx, inst, now }, def, `Handle this customer's reply about invoice ${target.number} (receivableId ${target.id}). Invoice state: ${JSON.stringify(v)}`, {
      untrusted: { customer_message: o.text },
      model: o.model,
      forceRules: o.forceRules,
    });
    return { ...outcome, actions: outcome.actions.length };
  });
  return { matched: true as const, runId: ctx.runId, duplicate: false, receivableId: target.id, outcome, ok: res.ok };
}

/** A person decided an escalated invoice: "resume" lets the agent continue; "stop" ends reminders for it. */
export async function onEscalationDecided(tx: Tx, item: { payload: Record<string, unknown>; run_id: string | null }, d: { resume: boolean; note: string; by: string }) {
  const receivableId = String(item.payload.receivableId ?? "");
  const [r] = await tx<{ engine_instance_id: string }[]>`select engine_instance_id from collection_events where receivable_id = ${receivableId} and kind = 'escalated' order by created_at desc limit 1`;
  if (!r) return;
  const [inst] = await tx<EngineInstance[]>`select * from engine_instances where id = ${r.engine_instance_id}`;
  await event({ tx, inst, runId: item.run_id }, receivableId, "note", { body: d.note || (d.resume ? "Handled by the team; reminders may resume." : "Reminders stopped by the team."), meta: { by: d.by, stopReminders: !d.resume } });
}
