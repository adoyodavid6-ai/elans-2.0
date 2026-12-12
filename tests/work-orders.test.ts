import "../scripts/env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { splitSetup } from "@/lib/work";
import { withDb, type Tx } from "@/lib/db";

/** Client work orders (D-059): the 35% deposit gate and the 65% balance on completion, enforced in the database. */
describe("deposit split", () => {
  it("is 35% rounded to a whole unit, with the balance making up the exact set-up amount", () => {
    expect(splitSetup(100000)).toEqual({ deposit: 35000, balance: 65000 });
    expect(splitSetup(100001)).toEqual({ deposit: 35000, balance: 65001 });
    expect(splitSetup(99999)).toEqual({ deposit: 35000, balance: 64999 });
  });
});

const run = process.env.DATABASE_URL && process.env.DATABASE_ADMIN_URL ? describe : describe.skip;

run("work order lifecycle", () => {
  let admin: postgres.Sql;
  let tenant = "", approver = "", viewer = "", staff = "", superAdmin = "";
  beforeAll(async () => {
    admin = postgres(process.env.DATABASE_ADMIN_URL!, { max: 1, onnotice: () => {} });
    const [t] = await admin<{ id: string }[]>`insert into tenants (name, kind) values ('Work Orders Test Ltd', 'client') returning id`;
    tenant = t.id;
    const mk = async (email: string, role: string | null, staffRole: string | null = null) => {
      const [u] = await admin<{ id: string }[]>`insert into users (email, name, password_hash, staff_role) values (${email}, ${email.split("@")[0]}, 'x', ${staffRole}) returning id`;
      if (role) await admin`insert into memberships (tenant_id, user_id, role) values (${tenant}, ${u.id}, ${role})`;
      return u.id;
    };
    approver = await mk("approver@wo-test.example", "approver");
    viewer = await mk("viewer@wo-test.example", "viewer");
    staff = await mk("admin@wo-test.example", null, "admin");
    superAdmin = await mk("super@wo-test.example", null, "super_admin");
  });
  afterAll(async () => {
    await admin`delete from tenants where id = ${tenant}`;
    await admin`delete from users where email like '%@wo-test.example'`;
    await admin.end();
  });

  const asClient = <T,>(user: string, fn: (tx: Tx) => Promise<T>) => withDb({ tenantId: tenant, userId: user }, fn);
  const asStaff = <T,>(role: "admin" | "super_admin", fn: (tx: Tx) => Promise<T>) =>
    withDb({ tenantId: "00000000-0000-4000-8000-000000000001", userId: role === "admin" ? staff : superAdmin, staffRole: role }, fn);
  const act = (role: "admin" | "super_admin", id: string, action: string, args: Record<string, string> = {}) =>
    asStaff(role, (tx) => tx`select ops_work_action(${id}, ${action}, ${tx.json(args)}, 'Test staff')`);
  const status = async (id: string) => (await admin<{ status: string }[]>`select status from work_orders where id = ${id}`)[0].status;

  it("runs submission → quote → 35% deposit → build → review → 65% balance → closed, and blocks a start before the deposit is paid", async () => {
    const [{ id }] = await asClient(approver, (tx) => tx<{ id: string }[]>`select portal_work_submit('Automate leave requests', 'Leave requests arrive on paper and WhatsApp.', '', 'high', null, 'Approver') as id`);
    expect(await status(id)).toBe("submitted");

    // Clients cannot write work orders directly.
    await expect(asClient(approver, (tx) => tx`insert into work_orders (tenant_id, number, title, submitted_label) values (${tenant}, 'WO-HACK', 'x', 'x')`)).rejects.toThrow();
    await expect(asClient(approver, (tx) => tx`update work_orders set status = 'ready' where id = ${id}`).then(() => status(id))).resolves.toBe("submitted");

    await expect(act("admin", id, "start")).rejects.toThrow(/deposit/);
    await act("admin", id, "quote", { setup: "100001", scope: "Leave on WhatsApp" });
    const [q] = await admin<{ deposit_amount: string; balance_amount: string }[]>`select deposit_amount, balance_amount from work_orders where id = ${id}`;
    expect(Number(q.deposit_amount)).toBe(35000);
    expect(Number(q.balance_amount)).toBe(65001);

    await expect(asClient(viewer, (tx) => tx`select portal_work_action(${id}, 'accept_quote', '', 'Viewer')`)).rejects.toThrow(/not permitted/);
    await asClient(approver, (tx) => tx`select portal_work_action(${id}, 'accept_quote', '', 'Approver')`);
    expect(await status(id)).toBe("awaiting_deposit");
    const [dep] = await admin<{ id: string; amount: string; status: string }[]>`select i.id, i.amount, i.status from invoices i join work_orders w on w.deposit_invoice_id = i.id where w.id = ${id}`;
    expect(Number(dep.amount)).toBe(35000);
    expect(dep.status).toBe("issued");

    // The quote is fixed once accepted, and work cannot start while the deposit is unpaid.
    await expect(act("admin", id, "quote", { setup: "50000" })).rejects.toThrow(/fixed/);
    await expect(act("admin", id, "start")).rejects.toThrow(/35% deposit/);

    // Internal notes are hidden from the client.
    await act("admin", id, "note", { note: "Client is price-sensitive" });
    const seen = await asClient(approver, (tx) => tx<{ body: string }[]>`select body from work_order_events where work_order_id = ${id}`);
    expect(seen.some((e) => e.body.includes("price-sensitive"))).toBe(false);

    // Paying the deposit (any route that marks the invoice paid) makes the work ready.
    await admin`update invoices set status = 'paid', paid_at = now() where id = ${dep.id}`;
    expect(await status(id)).toBe("ready");

    // A paid deposit means only the super admin can cancel.
    await expect(act("admin", id, "cancel", { note: "Changed mind" })).rejects.toThrow(/super admin/);

    await act("admin", id, "start");
    await act("admin", id, "add_task", { title: "Connect HR sheet" });
    await act("admin", id, "submit_review");
    await asClient(approver, (tx) => tx`select portal_work_action(${id}, 'accept_completion', 'Looks good', 'Approver')`);
    expect(await status(id)).toBe("awaiting_balance");
    const [bal] = await admin<{ id: string; amount: string }[]>`select i.id, i.amount from invoices i join work_orders w on w.balance_invoice_id = i.id where w.id = ${id}`;
    expect(Number(bal.amount)).toBe(65001);

    await admin`update invoices set status = 'paid', paid_at = now() where id = ${bal.id}`;
    expect(await status(id)).toBe("closed");
    const total = await admin<{ s: string }[]>`select sum(amount)::text as s from invoices where tenant_id = ${tenant}`;
    expect(Number(total[0].s)).toBe(100001);
  });

  it("voids an unpaid deposit invoice when the work is cancelled before payment", async () => {
    const [{ id }] = await asClient(approver, (tx) => tx<{ id: string }[]>`select portal_work_submit('Stock transfers', 'Track transfers between branches.', '', 'normal', null, 'Approver') as id`);
    await act("admin", id, "quote", { setup: "20000" });
    await act("admin", id, "accept_quote", { note: "Signed by email" });
    await act("admin", id, "cancel", { note: "Budget moved" });
    expect(await status(id)).toBe("cancelled");
    const [inv] = await admin<{ status: string }[]>`select i.status from invoices i join work_orders w on w.deposit_invoice_id = i.id where w.id = ${id}`;
    expect(inv.status).toBe("void");
  });
});
