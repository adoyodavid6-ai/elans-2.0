import "../scripts/env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { z } from "zod";
import {
  checkMessage, classifyReply, daysOverdue, eatDate, inQuietHours, parsePromiseDate, reminderText, stageAllowed, stageFor, DEFAULT_CONFIG,
} from "@/lib/solutions/collections/policy";
import { toolSchema } from "@/lib/agents/kit";

// 10:00 in Nairobi on Friday 11 December 2026.
const NOW = new Date("2026-12-11T07:00:00Z");

describe("collections policy", () => {
  it("chooses the firmest stage by age and hands old debts to a person", () => {
    expect(stageFor(0, 60)).toBeNull();
    expect(stageFor(3, 60)).toBe("friendly");
    expect(stageFor(15, 60)).toBe("firm");
    expect(stageFor(45, 60)).toBe("final");
    expect(stageFor(61, 60)).toBeNull();
  });
  it("never allows a firmer stage than the age permits, except firm after a broken promise", () => {
    expect(stageAllowed("final", 5, 60, false)).toBe(false);
    expect(stageAllowed("firm", 5, 60, false)).toBe(false);
    expect(stageAllowed("firm", 5, 60, true)).toBe(true);
    expect(stageAllowed("friendly", 40, 60, false)).toBe(true);
  });
  it("rejects threats, shaming and links, and requires the invoice and balance", () => {
    const must = { number: "INV-9", balance: 12500 };
    expect(checkMessage("Hello Jane, invoice INV-9 for KES 12,500 is overdue. Please pay soon, thank you.", must)).toEqual([]);
    expect(checkMessage("Invoice INV-9 KES 12,500: pay or we list you with CRB.", must).join()).toContain("credit-bureau");
    expect(checkMessage("Invoice INV-9 KES 12,500: pay or we take legal action today.", must).join()).toContain("legal");
    expect(checkMessage("Invoice INV-9 KES 12,500: pay here https://pay.example now please.", must).join()).toContain("links");
    expect(checkMessage("Hello Jane, your invoice is overdue, please pay as soon as you can.", must).length).toBe(2);
  });
  it("every built-in reminder template passes its own policy, in English and Swahili", () => {
    for (const stage of ["friendly", "firm", "final"] as const)
      for (const lang of ["en", "sw"] as const)
        for (const broken of [null, "2026-12-01"]) {
          const t = reminderText(stage, lang, { name: "Jane Wanjiru", number: "INV-1042", balance: 12500, days: 20, business: "Demo Hardware", paybill: "522522", account: "ACC-1", brokenPromiseDate: broken });
          expect(checkMessage(t, { number: "INV-1042", balance: 12500 })).toEqual([]);
        }
  });
  it("uses Nairobi time for days overdue and quiet hours", () => {
    expect(eatDate(new Date("2026-12-10T22:30:00Z"))).toBe("2026-12-11");
    expect(daysOverdue("2026-12-01", NOW)).toBe(10);
    expect(inQuietHours(NOW, DEFAULT_CONFIG)).toBe(false);
    expect(inQuietHours(new Date("2026-12-11T18:30:00Z"), DEFAULT_CONFIG)).toBe(true); // 21:30 EAT
    expect(inQuietHours(new Date("2026-12-11T04:30:00Z"), DEFAULT_CONFIG)).toBe(true); // 07:30 EAT
  });
  it("understands promises, disputes and payment claims in English and Swahili", () => {
    expect(classifyReply("Nitalipa ijumaa")).toBe("promise");
    expect(classifyReply("I'll pay on 20th")).toBe("promise");
    expect(classifyReply("Hii si yangu, sikupokea mzigo")).toBe("dispute");
    expect(classifyReply("I already paid, code TLK3AB12CD")).toBe("paid_claim");
    expect(classifyReply("Who is this?")).toBe("other");
    expect(parsePromiseDate("kesho", NOW)).toBe("2026-12-12");
    expect(parsePromiseDate("nitalipa ijumaa", NOW)).toBe("2026-12-18"); // today is Friday → next Friday
    expect(parsePromiseDate("I'll pay on 20th", NOW)).toBe("2026-12-20");
    expect(parsePromiseDate("I'll pay 5000 soon", NOW)).toBeNull();
  });
});

describe("agent kit tool schemas", () => {
  it("produces strict, closed JSON schemas", () => {
    const s = toolSchema({ name: "t", description: "d", effect: "read", input: z.object({ a: z.string(), b: z.object({ c: z.number() }) }), run: async () => null });
    expect(s.strict).toBe(true);
    const schema = s.input_schema as unknown as { additionalProperties: boolean; required: string[]; properties: { b: { additionalProperties: boolean } }; $schema?: string };
    expect(schema.additionalProperties).toBe(false);
    expect(schema.properties.b.additionalProperties).toBe(false);
    expect(schema.required).toEqual(["a", "b"]);
    expect(schema.$schema).toBeUndefined();
  });
});

// ───────────── The agent against a real database (every test rolls back) ─────────────

const run = process.env.DATABASE_ADMIN_URL ? describe : describe.skip;
class Rollback extends Error {}

run("collections agent", () => {
  let admin: postgres.Sql;
  beforeAll(() => {
    admin = postgres(process.env.DATABASE_ADMIN_URL!, { max: 1, onnotice: () => {}, types: { numeric: { to: 1700, from: [1700], serialize: (v: unknown) => String(v), parse: (v: string) => Number(v) } } });
  });
  afterAll(async () => admin.end());

  /** Fresh tenant + collections agent + five receivables, inside a transaction that is always rolled back. */
  async function scenario(fn: (tx: postgres.TransactionSql, inst: import("@/lib/runtime/engine").EngineInstance, ids: Record<string, string>) => Promise<void>, autonomy: Record<string, string> = {}) {
    try {
      await admin.begin(async (tx) => {
        const [t] = await tx<{ id: string }[]>`insert into tenants (name, kind) values ('Collections Test Ltd', 'client') returning id`;
        await tx`select set_config('app.tenant_id', ${t.id}, true)`;
        const cfg = { ...DEFAULT_CONFIG, businessName: "Test Hardware", paybill: "522522" };
        const [inst] = await tx<import("@/lib/runtime/engine").EngineInstance[]>`insert into engine_instances (tenant_id, solution_slug, name, status, autonomy, owner_metric, config)
          values (${t.id}, 'collections-receivables', 'Collections', 'live', ${tx.json(autonomy)}, 'Days sales outstanding', ${tx.json(cfg as never)}) returning *`;
        const ids: Record<string, string> = {};
        for (const [key, number, name, phone, balance, due] of [
          ["fresh", "INV-1", "Jane Wanjiru", "254712000111", 12500, "2026-12-08"], // 3 days → friendly
          ["month", "INV-2", "Peter Otieno", "254722000222", 8000, "2026-11-21"], // 20 days → firm
          ["old", "INV-3", "Amina Hassan", "254733000333", 23500, "2026-10-01"], // 71 days → person
          ["notdue", "INV-4", "Ali Omar", "254744000444", 5000, "2026-12-20"],
          ["nophone", "INV-5", "Cash Customer", null, 3000, "2026-12-01"],
        ] as const) {
          const [r] = await tx<{ id: string }[]>`insert into recon_receivables (tenant_id, engine_instance_id, number, customer_name, customer_phone, amount, balance, due_date)
            values (${t.id}, ${inst.id}, ${number}, ${name}, ${phone}, ${balance}, ${balance}, ${due}) returning id`;
          ids[key] = r.id;
        }
        await fn(tx, inst, ids);
        throw new Rollback();
      });
    } catch (e) {
      if (!(e instanceof Rollback)) throw e;
    }
  }

  it("rules mode: proposes reminders at the right stage, escalates old debt, skips the rest", async () => {
    const { runCollectionsSweep } = await import("@/lib/solutions/collections/agent");
    await scenario(async (tx, inst, ids) => {
      const r = await runCollectionsSweep(tx, inst, { trigger: "schedule", now: NOW, forceRules: true });
      expect(r.ok).toBe(true);
      expect(r.outcome?.mode).toBe("rules");
      const approvals = await tx<{ proposed: { receivableId: string; stage: string; message: string } }[]>`select proposed from approvals where engine_instance_id = ${inst.id}`;
      const byId = Object.fromEntries(approvals.map((a) => [a.proposed.receivableId, a.proposed]));
      expect(Object.keys(byId).sort()).toEqual([ids.fresh, ids.month].sort());
      expect(byId[ids.fresh].stage).toBe("friendly");
      expect(byId[ids.month].stage).toBe("firm");
      expect(byId[ids.month].message).toContain("522522");
      const esc = await tx`select payload->>'receivableId' as id from review_items where tenant_id = app_tenant() and kind = 'collections.escalation'`;
      expect(esc.map((e) => e.id)).toEqual([ids.old]);
      expect((await tx`select count(*)::int as n from outbox where tenant_id = app_tenant()`)[0].n).toBe(0); // nothing sent without approval

      // Same day again: the scheduled round is idempotent.
      expect((await runCollectionsSweep(tx, inst, { trigger: "schedule", now: NOW, forceRules: true })).duplicate).toBe(true);
      // A manual run the same day proposes nothing new (contact spacing, escalation already open).
      const again = await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, forceRules: true });
      expect(again.outcome?.actions.length).toBe(0);
    });
  });

  it("approving sends the reminder; rejecting is remembered", async () => {
    const { runCollectionsSweep } = await import("@/lib/solutions/collections/agent");
    const { applyApprovalDecision } = await import("@/lib/runtime/review");
    await scenario(async (tx, inst, ids) => {
      await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, forceRules: true });
      const [a1] = await tx<{ id: string }[]>`select id from approvals where tenant_id = app_tenant() and proposed->>'receivableId' = ${ids.fresh}`;
      const [a2] = await tx<{ id: string }[]>`select id from approvals where tenant_id = app_tenant() and proposed->>'receivableId' = ${ids.month}`;
      await applyApprovalDecision(tx, a1.id, { approve: true, by: "Test approver" });
      await applyApprovalDecision(tx, a2.id, { approve: false, by: "Test approver" });
      const out = await tx`select to_addr, body from outbox where tenant_id = app_tenant()`;
      expect(out).toHaveLength(1);
      expect(out[0].to_addr).toBe("254712000111");
      const kinds = await tx`select receivable_id, kind from collection_events where tenant_id = app_tenant() and kind in ('reminder_sent','reminder_rejected')`;
      expect(kinds.map((k) => `${k.receivable_id === ids.fresh ? "fresh" : "month"}:${k.kind}`).sort()).toEqual(["fresh:reminder_sent", "month:reminder_rejected"]);
      // An approver who edits in a threat is stopped.
      // Contact history is stamped with the real clock; pin it to the test's date so the 3-day gap is measured from NOW.
      await tx`update collection_events set created_at = ${NOW} where tenant_id = app_tenant()`;
      await runCollectionsSweep(tx, inst, { trigger: "manual", now: new Date(NOW.getTime() + 4 * 86_400_000), forceRules: true });
      const [a3] = await tx<{ id: string }[]>`select id from approvals where tenant_id = app_tenant() and status = 'pending' limit 1`;
      await expect(tx.savepoint(() => applyApprovalDecision(tx, a3.id, { approve: true, by: "x", editedMessage: "Pay now or we go to court." }))).rejects.toThrow(/policy/);
    });
  });

  it("automatic sending, when the client allows it, still respects quiet hours", async () => {
    const { runCollectionsSweep } = await import("@/lib/solutions/collections/agent");
    await scenario(async (tx, inst) => {
      const night = new Date("2026-12-11T19:00:00Z"); // 22:00 EAT
      expect((await runCollectionsSweep(tx, inst, { trigger: "schedule", now: night, forceRules: true })).skipped).toBe("quiet hours");
      const r = await runCollectionsSweep(tx, inst, { trigger: "manual", now: night, forceRules: true });
      expect(r.outcome?.actions.filter((x) => x.status === "refused").length).toBe(2);
      expect((await tx`select count(*)::int as n from outbox where tenant_id = app_tenant()`)[0].n).toBe(0);
      const day = await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, forceRules: true });
      expect(day.outcome?.actions.filter((x) => x.tool === "send_payment_reminder" && x.status === "done").length).toBe(2);
      expect((await tx`select count(*)::int as n from outbox where tenant_id = app_tenant()`)[0].n).toBe(2);
    }, { "collections.send_reminder": "auto" });
  });

  it("a customer's promise pauses reminders until the date; a dispute goes to a person", async () => {
    const { runCollectionsSweep, handleCustomerReply } = await import("@/lib/solutions/collections/agent");
    await scenario(async (tx, inst, ids) => {
      const p = await handleCustomerReply(tx, inst, { phone: "0722 000 222", text: "Pole, nitalipa ijumaa", messageRef: "m1", now: NOW, forceRules: true });
      expect(p.matched && p.receivableId).toBe(ids.month);
      const [promise] = await tx`select promise_date::text as d from collection_events where tenant_id = app_tenant() and kind = 'promise'`;
      expect(promise.d).toBe("2026-12-18");
      const reply = await tx`select proposed->>'message' as m from approvals where tenant_id = app_tenant() and action_type = 'collections.send_reply'`;
      expect(reply[0].m).toContain("2026-12-18");
      await handleCustomerReply(tx, inst, { phone: "+254712000111", text: "This invoice is wrong, I returned the goods", messageRef: "m2", now: NOW, forceRules: true });
      const sweep = await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, forceRules: true });
      const proposed = await tx`select proposed->>'receivableId' as id from approvals where tenant_id = app_tenant() and action_type = 'collections.send_reminder'`;
      expect(proposed).toHaveLength(0);
      expect(sweep.outcome?.actions.map((x) => x.tool)).toEqual(["escalate_to_person"]); // only the 71-day debt
      const esc = await tx`select payload->>'receivableId' as id, payload->>'reason' as reason from review_items where tenant_id = app_tenant() and kind = 'collections.escalation' and payload->>'receivableId' = ${ids.fresh}`;
      expect(esc[0].reason).toMatch(/Dispute/);
      // After the promised date passes unpaid, a firm reminder mentions the broken promise.
      await runCollectionsSweep(tx, inst, { trigger: "manual", now: new Date("2026-12-19T07:00:00Z"), forceRules: true });
      const [late] = await tx`select proposed from approvals where tenant_id = app_tenant() and action_type = 'collections.send_reminder' and proposed->>'receivableId' = ${ids.month}`;
      expect(late.proposed.message).toMatch(/2026-12-18/);
      // Replies from unknown numbers are ignored.
      expect((await handleCustomerReply(tx, inst, { phone: "254799999999", text: "hi", messageRef: "m3", now: NOW, forceRules: true })).matched).toBe(false);
    });
  });

  it("model mode: Claude's tool calls go through the same policies and approval gate", async () => {
    const { runCollectionsSweep } = await import("@/lib/solutions/collections/agent");
    await scenario(async (tx, inst, ids) => {
      let turn = 0;
      const seen: unknown[] = [];
      const use = (name: string, input: unknown) => ({ type: "tool_use", id: `tu_${turn}_${name}`, name, input });
      const reply = (content: unknown[], stop = "tool_use") => ({
        ok: true as const,
        message: { content, stop_reason: stop } as never,
        meta: { promptKey: "x", promptVersion: "1", model: "test-model", inputHash: "h", inputTokens: 10, outputTokens: 10, costUsd: 0.001, durationMs: 1 },
      });
      const model = async (req: { messages: { content: unknown }[] }) => {
        turn++;
        seen.push(req.messages.at(-1)?.content);
        if (turn === 1) return reply([{ type: "text", text: "Checking." }, use("list_overdue_invoices", { limit: 50 })]);
        if (turn === 2)
          return reply([
            use("send_payment_reminder", { receivableId: ids.fresh, stage: "final", language: "en", message: `Invoice INV-1 KES 12,500 is overdue.` }), // too firm
            use("send_payment_reminder", { receivableId: ids.month, stage: "firm", language: "en", message: "Peter, pay INV-2 (KES 8,000) or we report you to CRB." }), // threat
            use("send_payment_reminder", { receivableId: ids.notdue, stage: "friendly", language: "en", message: "Hello Ali, invoice INV-4 for KES 5,000 is due soon, thank you." }), // not overdue
          ]);
        if (turn === 3)
          return reply([
            use("send_payment_reminder", { receivableId: ids.fresh, stage: "friendly", language: "en", message: "Hello Jane, a friendly reminder that invoice INV-1 for KES 12,500 is past due. Thank you!" }),
            use("escalate_to_person", { receivableId: ids.old, reason: "71 days overdue" }),
          ]);
        return reply([{ type: "text", text: "Proposed 1 reminder and escalated 1 invoice." }], "end_turn");
      };
      const r = await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, model: model as never });
      expect(r.outcome?.mode).toBe("ai");
      expect(r.outcome?.summary).toBe("Proposed 1 reminder and escalated 1 invoice.");
      const refused = r.outcome!.actions.filter((x) => x.status === "refused").map((x) => x.error);
      expect(refused).toHaveLength(3);
      expect(refused.join(" | ")).toMatch(/too firm.*credit-bureau.*not overdue/s);
      // The refusals were sent back to the model as tool errors.
      const turn3Input = JSON.stringify(seen[2]);
      expect(turn3Input).toContain("is_error");
      const approvals = await tx`select proposed->>'receivableId' as id from approvals where tenant_id = app_tenant()`;
      expect(approvals.map((a) => a.id)).toEqual([ids.fresh]);
      const steps = await tx`select kind, count(*)::int as n from run_steps where run_id = ${r.runId} group by kind order by kind`;
      expect(Object.fromEntries(steps.map((s) => [s.kind, s.n]))).toMatchObject({ ai: 4, approval: 1 });
    });
  });

  it("falls back to rules mode when the model is unavailable before doing anything", async () => {
    const { runCollectionsSweep } = await import("@/lib/solutions/collections/agent");
    await scenario(async (tx, inst) => {
      const r = await runCollectionsSweep(tx, inst, { trigger: "manual", now: NOW, model: (async () => ({ ok: false, reason: "budget" })) as never });
      expect(r.outcome?.mode).toBe("rules");
      expect(r.outcome?.fallbackReason).toMatch(/budget/);
      expect((await tx`select count(*)::int as n from approvals where tenant_id = app_tenant()`)[0].n).toBe(2);
    });
  });
});

describe("collections language", () => {
  it("recognises Swahili payment replies the general detector misses", async () => {
    const { looksSwahili } = await import("@/lib/solutions/collections/policy");
    expect(looksSwahili("Pole kwa kuchelewa, nitalipa ijumaa")).toBe(true);
    expect(looksSwahili("I will pay on Friday")).toBe(false);
  });
});
