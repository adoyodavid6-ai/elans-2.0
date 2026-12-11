import "server-only";
import { withDb } from "@/lib/db";
import { loadInstance } from "@/lib/runtime/engine";
import { runCollectionsSweep } from "@/lib/solutions/collections/agent";
import { eatHour } from "@/lib/solutions/collections/policy";

/**
 * Daily agent rounds, called by the 5-minute cron (/api/cron/reminders). Each round is idempotent per day
 * (idempotency key sweep:YYYY-MM-DD), so frequent calls are cheap no-ops; the first call after 09:00 Nairobi
 * time does the work. Each tenant runs in its own transaction: one failing client never blocks the others.
 */
export async function runDailyAgentRounds(now = new Date()) {
  if (eatHour(now) < 9 || eatHour(now) >= 17) return { collections: 0, skipped: "outside 09:00–17:00 EAT" };
  const instances = await withDb({ system: true }, (tx) => tx<{ id: string; tenant_id: string }[]>`select * from collections_instances()`);
  let ran = 0;
  const errors: string[] = [];
  for (const i of instances) {
    try {
      const r = await withDb({ tenantId: i.tenant_id }, async (tx) => {
        const inst = await loadInstance(tx, i.id);
        return inst ? runCollectionsSweep(tx, inst, { trigger: "schedule", now }) : null;
      });
      if (r && !r.duplicate && !r.skipped) ran++;
    } catch (e) {
      errors.push(`${i.id}: ${(e as Error).message.slice(0, 120)}`);
    }
  }
  return { collections: ran, errors };
}
