import type { Flow, FlowKind } from "@/content/types";
import { cx } from "./primitives";

/** Short plain tags for each kind of step. Only the steps worth flagging get a tag. */
const KIND: Record<FlowKind, { label: string; tag?: string; cls?: string }> = {
  input: { label: "Input" },
  manual: { label: "Manual step", tag: "by hand" },
  wait: { label: "Waiting", tag: "waiting", cls: "text-warning" },
  ai: { label: "AI step", tag: "AI", cls: "text-copper-ink" },
  rule: { label: "Rule (deterministic)", tag: "rule" },
  approval: { label: "Human approval", tag: "you approve", cls: "text-wine-700 font-medium" },
  action: { label: "Action" },
  outcome: { label: "Outcome", tag: "result", cls: "text-success" },
  risk: { label: "Risk / leakage", tag: "risk", cls: "text-danger" },
};

/** Renders a before/after workflow from JSON as a numbered, ruled list. */
export function WorkflowDiagram({ flow, title, variant = "after", className }: { flow: Flow; title?: string; variant?: "before" | "after"; className?: string }) {
  return (
    <figure className={cx(className)}>
      {title && (
        <figcaption className={cx("border-b-2 pb-2 text-sm font-medium text-heading", variant === "before" ? "border-line" : "border-wine-700")}>
          {title}
        </figcaption>
      )}
      <ol>
        {flow.map((s, i) => {
          const k = KIND[s.kind];
          return (
            <li key={i} className="grid grid-cols-[1.75rem_1fr_auto] gap-x-3 border-b border-line py-3">
              <span className="font-mono text-sm text-muted">{i + 1}</span>
              <div>
                <p className="leading-snug text-heading">
                  <span className="sr-only">{k.label}: </span>
                  {s.label}
                </p>
                {s.note && <p className="mt-0.5 text-sm text-muted">{s.note}</p>}
              </div>
              {k.tag ? <span className={cx("pt-0.5 font-mono text-xs text-muted", k.cls)} aria-hidden>{k.tag}</span> : <span />}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

export function BeforeAfter({ before, after, className }: { before: Flow; after: Flow; className?: string }) {
  return (
    <div className={cx("grid gap-10 md:grid-cols-2", className)}>
      <WorkflowDiagram flow={before} title="How it works today" variant="before" />
      <WorkflowDiagram flow={after} title="How it works with Elans" variant="after" />
    </div>
  );
}

export function FlowLegend() {
  return (
    <p className="text-xs text-muted">
      Tags: <span className="font-mono text-copper-ink">AI</span> model step · <span className="font-mono">rule</span> fixed logic ·{" "}
      <span className="font-mono text-wine-700">you approve</span> a person signs off
    </p>
  );
}
