/**
 * Client work orders (D-059): shared labels and the payment rule.
 * Every piece of work: a 35% deposit of the set-up amount before work starts, the remaining 65% on completion.
 * The rule is enforced in the database (db/migrations/012_work_orders.sql); this file only describes it.
 */
export const DEPOSIT_PCT = 35;

export function splitSetup(setup: number) {
  const deposit = Math.round(setup * (DEPOSIT_PCT / 100));
  return { deposit, balance: setup - deposit };
}

export type WorkStatus =
  | "submitted" | "reviewing" | "quoted" | "awaiting_deposit" | "ready" | "in_progress" | "client_review"
  | "awaiting_balance" | "closed" | "on_hold" | "declined" | "cancelled";

export const WORK_STATUS: Record<WorkStatus, { label: string; client: string; tone: "neutral" | "info" | "warn" | "good" | "bad"; owner: "elans" | "client" | "none" }> = {
  submitted: { label: "New submission", client: "Submitted", tone: "info", owner: "elans" },
  reviewing: { label: "Reviewing / scoping", client: "Being reviewed", tone: "info", owner: "elans" },
  quoted: { label: "Quote sent", client: "Quote ready for you", tone: "warn", owner: "client" },
  awaiting_deposit: { label: "Awaiting 35% deposit", client: "Deposit due", tone: "warn", owner: "client" },
  ready: { label: "Deposit paid: ready to start", client: "Deposit received", tone: "good", owner: "elans" },
  in_progress: { label: "In progress", client: "In progress", tone: "info", owner: "elans" },
  client_review: { label: "With client for review", client: "Ready for your review", tone: "warn", owner: "client" },
  awaiting_balance: { label: "Awaiting 65% balance", client: "Balance due", tone: "warn", owner: "client" },
  closed: { label: "Closed (paid in full)", client: "Complete", tone: "good", owner: "none" },
  on_hold: { label: "On hold", client: "On hold", tone: "neutral", owner: "none" },
  declined: { label: "Declined", client: "Declined", tone: "bad", owner: "none" },
  cancelled: { label: "Cancelled", client: "Cancelled", tone: "neutral", owner: "none" },
};

/** The main path, for the progress stepper. */
export const WORK_STEPS: { key: WorkStatus[]; label: string }[] = [
  { key: ["submitted", "reviewing"], label: "Review" },
  { key: ["quoted"], label: "Quote" },
  { key: ["awaiting_deposit"], label: "35% deposit" },
  { key: ["ready", "in_progress"], label: "Build" },
  { key: ["client_review"], label: "Client review" },
  { key: ["awaiting_balance"], label: "65% balance" },
  { key: ["closed"], label: "Closed" },
];

export function stepIndex(status: WorkStatus, holdFrom?: string | null) {
  const s = (status === "on_hold" ? holdFrom : status) as WorkStatus;
  return WORK_STEPS.findIndex((x) => x.key.includes(s));
}

export const ACTIVE: WorkStatus[] = ["submitted", "reviewing", "quoted", "awaiting_deposit", "ready", "in_progress", "client_review", "awaiting_balance", "on_hold"];
export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export type WorkRow = {
  id: string; tenant_id: string; tenant_name: string; number: string; title: string; solution_slug: string | null; source: string; priority: string;
  status: WorkStatus; hold_from: string | null; setup_amount: number | null; deposit_amount: number | null; balance_amount: number | null; currency: string;
  deposit_status: string | null; balance_status: string | null; assigned_to: string | null; desired_date: string | null; target_date: string | null;
  created_at: Date; updated_at: Date; started_at: Date | null; closed_at: Date | null; tasks_total: number; tasks_done: number;
};

export const isLate = (r: { status: WorkStatus; target_date: string | null }) =>
  !!r.target_date && r.target_date < new Date().toISOString().slice(0, 10) && ACTIVE.includes(r.status) && r.status !== "awaiting_balance";
