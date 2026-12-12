"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { asStaff } from "@/lib/ops/data";
import { flash } from "@/lib/flash";

const text = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);
const isId = (s: string) => /^[0-9a-f-]{36}$/.test(s);
const clean = (e: unknown) => (e as Error).message.replace(/^.*?ERROR:\s*/, "");

const DONE: Record<string, string> = {
  review: "Taken into review. The client sees “Being reviewed”.",
  quote: "Quote saved and shown to the client, with the 35% deposit and 65% balance worked out.",
  accept_quote: "Quote accepted. The 35% deposit invoice has been issued to the client.",
  start: "Work started.",
  submit_review: "Sent to the client for review.",
  rework: "Back in progress.",
  accept_completion: "Completion accepted. The 65% balance invoice has been issued to the client.",
  hold: "Put on hold.",
  resume: "Resumed.",
  decline: "Declined. The client sees your reason.",
  cancel: "Cancelled.",
  assign: "Assignee saved.",
  details: "Details saved.",
  note: "Internal note added.",
  message: "Message sent to the client.",
  add_task: "Task added.",
  toggle_task: "Task updated.",
  remove_task: "Task removed.",
};

/** Every change to a work order goes through ops_work_action, which enforces the lifecycle and the deposit rule. */
export async function workAction(id: string, action: string, fd: FormData) {
  const u = await requireStaff();
  if (!isId(id) || !(action in DONE)) redirect("/ops/work");
  const args: Record<string, string> = {};
  for (const k of ["note", "setup", "monthly", "scope", "target", "assignee", "priority", "title", "task"]) {
    const v = fd.get(k);
    if (v !== null) args[k] = text(fd, k, k === "scope" || k === "note" ? 4000 : 300);
  }
  if (action === "details" && !fd.has("target")) delete args.target;
  try {
    await asStaff(u, (tx) => tx`select ops_work_action(${id}, ${action}, ${tx.json(args)}, ${`Elans · ${u.name}`})`);
    await flash(DONE[action]);
  } catch (e) {
    await flash(`Not done: ${clean(e)}`, "error");
  }
  revalidatePath("/ops/work");
  revalidatePath(`/ops/work/${id}`);
  redirect(`/ops/work/${id}`);
}

export async function createWork(fd: FormData) {
  const u = await requireStaff();
  const tenant = text(fd, "tenantId", 40);
  const desired = text(fd, "desired", 10);
  if (!isId(tenant)) {
    await flash("Choose a client.", "error");
    redirect("/ops/work/new");
  }
  let id = "";
  try {
    const [r] = await asStaff(u, (tx) => tx<{ id: string }[]>`select ops_work_create(${tenant}, ${text(fd, "title", 200)}, ${text(fd, "description", 6000)},
      ${text(fd, "solution", 120)}, ${text(fd, "priority", 10)}, ${/^\d{4}-\d{2}-\d{2}$/.test(desired) ? desired : null}::date, ${`Elans · ${u.name}`}) as id`);
    id = r.id;
    await flash("Work order opened. Next: review it and send a quote.");
  } catch (e) {
    await flash(`Not created: ${clean(e)}`, "error");
    redirect("/ops/work/new");
  }
  revalidatePath("/ops/work");
  redirect(`/ops/work/${id}`);
}
