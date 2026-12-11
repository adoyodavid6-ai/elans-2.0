import type { IntegrationStatus, Status } from "@/content/types";
import { cx } from "./primitives";

const STATUS: Record<Status, { label: string; cls: string; title: string }> = {
  live: { label: "Live", cls: "text-success", title: "Running in production for clients." },
  pilot: { label: "Pilot", cls: "text-info", title: "Built and demonstrable; being proven with first pilot clients." },
  planned: { label: "Planned", cls: "text-muted", title: "Designed and scoped; not yet built. Available as a first-client build." },
  custom: { label: "Custom assessment", cls: "text-warning", title: "Scoped individually after an assessment." },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STATUS[status];
  return (
    <span title={s.title} className={cx("inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium", s.cls, className)}>
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
      {s.label}
      <span className="sr-only">: {s.title}</span>
    </span>
  );
}
export const statusMeta = STATUS;

const ISTATUS: Record<IntegrationStatus, { label: string; cls: string }> = {
  supported: { label: "Supported", cls: "text-success" },
  planned: { label: "Planned", cls: "text-muted" },
  custom_assessment: { label: "Custom assessment", cls: "text-warning" },
};
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const s = ISTATUS[status];
  return <span className={cx("inline-flex whitespace-nowrap text-xs font-medium", s.cls)}>{s.label}</span>;
}

export function IllustrativeTag({ className, children = "Illustrative example" }: { className?: string; children?: string }) {
  return (
    <span className={cx("inline-flex items-center text-xs italic text-muted underline decoration-dotted underline-offset-4", className)}>
      {children}
    </span>
  );
}
