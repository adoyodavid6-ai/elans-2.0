"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui/primitives";
import { DEPARTMENTS, type Tag } from "./data";

const TAG: Record<Tag, string> = {
  input: "bg-white/8 text-[#C9D6EA]",
  AI: "bg-cyan-400/14 text-cyan-300",
  rule: "bg-indigo-400/16 text-indigo-200",
  "you approve": "bg-sky-400/14 text-sky-300",
  done: "bg-emerald-400/12 text-emerald-300",
};

/** "One platform. Every department." Tabs, a large card per department and a workflow that plays step by step. */
export function DepartmentCarousel() {
  const [i, setI] = useState(0);
  const [step, setStep] = useState(-1);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const d = DEPARTMENTS[i];
  const n = d.f.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Play the workflow: one step every ~0.9s, hold, then move to the next department.
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(n);
      return;
    }
    if (step < n) {
      const t = window.setTimeout(
        () => setStep((s) => s + 1),
        step < 0 ? 300 : 900,
      );
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setI((x) => (x + 1) % DEPARTMENTS.length);
      setStep(-1);
    }, 3200);
    return () => window.clearTimeout(t);
  }, [inView, step, n]);

  const go = useCallback((x: number) => {
    setI((x + DEPARTMENTS.length) % DEPARTMENTS.length);
    setStep(-1);
  }, []);

  return (
    <div ref={ref}>
      <div
        className="flex flex-wrap justify-center gap-2"
        role="tablist"
        aria-label="Departments"
      >
        {DEPARTMENTS.map((x, k) => (
          <button
            key={x.k}
            type="button"
            role="tab"
            aria-selected={k === i}
            aria-controls="dept-panel"
            onClick={() => go(k)}
            className={cx(
              "rounded-full px-4 py-2 text-sm transition",
              k === i
                ? "bg-heading text-white"
                : "bg-surface text-text ring-1 ring-line hover:ring-heading/40",
            )}
          >
            {x.k}
          </button>
        ))}
      </div>

      <div
        id="dept-panel"
        role="tabpanel"
        aria-label={d.t}
        className="mt-8 grid overflow-hidden rounded-[26px] bg-surface shadow-[var(--shadow-lift)] ring-1 ring-line lg:grid-cols-[0.95fr_1.05fr]"
      >
        <div className="flex flex-col p-7 sm:p-10">
          <p className="text-sm text-muted">{d.k}</p>
          <h3 className="mt-2 text-[1.9rem] font-semibold leading-tight tracking-[-0.03em] text-heading sm:text-[2.2rem]">
            {d.t}
          </h3>
          <p className="mt-4 max-w-[46ch] leading-relaxed text-muted">{d.p}</p>
          <ul className="mt-6 grid gap-2 text-[0.95rem]">
            {d.l.map(([name, time]) => (
              <li
                key={name}
                className="flex items-center justify-between gap-3 border-b border-line pb-2"
              >
                <span className="text-text">{name}</span>
                <span className="shrink-0 font-mono text-xs text-muted">
                  {time}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            For {d.w.join(", ").toLowerCase()} · from{" "}
            <span className="font-mono text-text">
              KES {d.pr.replace("KES ", "")}
            </span>{" "}
            <span className="text-xs">(setup / month, indicative)</span>
          </p>
          <div className="mt-auto pt-7">
            <Link
              href={d.href}
              className="inline-flex h-11 items-center rounded-[10px] bg-heading px-5 text-sm font-semibold text-white hover:bg-[#16305A]"
            >
              See {d.k.toLowerCase()} automation →
            </Link>
          </div>
        </div>

        <div className="relative bg-[linear-gradient(180deg,#0E1936,#0A1329)] p-6 text-[#EAF1FB] sm:p-8">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_0%,rgba(45,212,191,.22),transparent_70%)]"
            aria-hidden
          />
          <div className="relative flex items-center justify-between text-[13px] text-[#8FA3C2]">
            <span>Example workflow · {d.k}</span>
            <button
              type="button"
              onClick={() => setStep(-1)}
              className="rounded-lg border border-[#24375F] px-2.5 py-1 text-xs text-[#5EEAD4] hover:border-[#2DD4BF]"
            >
              ↻ Replay
            </button>
          </div>
          <ol className="relative mt-5 grid gap-2.5">
            {d.f.map((s, k) => {
              const state = k < step ? "done" : k === step ? "act" : "wait";
              return (
                <li
                  key={s}
                  className={cx(
                    "flex items-center gap-3 rounded-xl border bg-[#0A1430] px-3.5 py-3 text-[14px] transition duration-500",
                    state === "wait"
                      ? "scale-[.985] border-[#1A2A4D] opacity-40"
                      : "border-[#1A2A4D] opacity-100",
                    state === "act" &&
                      "border-[#14B8A6] shadow-[0_0_0_1px_rgba(45,212,191,.25),0_10px_30px_-12px_rgba(20,184,166,.5)]",
                  )}
                >
                  <span
                    className={cx(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-md font-mono text-xs transition",
                      state === "done"
                        ? "bg-[#2DD4BF] text-[#04201D]"
                        : "bg-[#14244A] text-[#8FA3C2]",
                    )}
                  >
                    {k + 1}
                  </span>
                  <span className="min-w-0 flex-1">{s}</span>
                  <span
                    className={cx(
                      "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      TAG[d.tg[k]],
                    )}
                  >
                    {d.tg[k]}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="relative mt-5 text-xs text-[#8FA3C2]">
            Fixed rules for money and compliance, AI for reading and writing,
            and a person wherever it matters.
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => go(i - 1)}
          aria-label="Previous department"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-heading ring-1 ring-line hover:ring-heading/40"
        >
          ←
        </button>
        <span className="font-mono text-xs text-muted" aria-live="polite">
          {i + 1} / {DEPARTMENTS.length}
        </span>
        <button
          type="button"
          onClick={() => go(i + 1)}
          aria-label="Next department"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-heading ring-1 ring-line hover:ring-heading/40"
        >
          →
        </button>
      </div>
    </div>
  );
}
