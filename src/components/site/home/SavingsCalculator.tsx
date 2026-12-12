"use client";

import { useEffect, useRef, useState } from "react";

const fmt = (n: number) => Math.round(n).toLocaleString("en");
const RAMP = Array.from({ length: 12 }, (_, i) =>
  Math.min(1, i + 1 < 3 ? 0.15 * (i + 1) : 0.3 + (i - 1) * 0.07),
);

/** Time-savings estimate with low / middle / high cases. An estimate of capacity freed, not a promise. */
export function SavingsCalculator() {
  const [people, setPeople] = useState(25);
  const [hours, setHours] = useState(10);
  const [rate, setRate] = useState(900);
  const [depts, setDepts] = useState(3);
  const base = people * hours * 4.33 * (1 + (depts - 1) * 0.04);
  const cases = [
    { k: "Low", h: base * 0.25 },
    { k: "Middle", h: base * 0.4 },
    { k: "High", h: base * 0.55 },
  ];
  const shown = useAnimated(cases[1].h);
  const fields = [
    {
      id: "calc-people",
      label: "People doing repetitive admin",
      v: people,
      set: setPeople,
      min: 2,
      max: 300,
      step: 1,
      show: String(people),
    },
    {
      id: "calc-hours",
      label: "Hours each spends on it per week",
      v: hours,
      set: setHours,
      min: 1,
      max: 30,
      step: 1,
      show: String(hours),
    },
    {
      id: "calc-rate",
      label: "Average cost per hour (KES)",
      v: rate,
      set: setRate,
      min: 200,
      max: 5000,
      step: 50,
      show: fmt(rate),
    },
    {
      id: "calc-depts",
      label: "Departments in scope",
      v: depts,
      set: setDepts,
      min: 1,
      max: 7,
      step: 1,
      show: String(depts),
    },
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-[22px] bg-surface p-7 ring-1 ring-line sm:p-8">
        {fields.map((f) => (
          <div key={f.id} className="mb-7 last:mb-0">
            <label
              htmlFor={f.id}
              className="flex justify-between gap-4 text-sm text-muted"
            >
              {f.label}{" "}
              <b className="font-mono font-medium text-heading">{f.show}</b>
            </label>
            <input
              id={f.id}
              type="range"
              min={f.min}
              max={f.max}
              step={f.step}
              value={f.v}
              onChange={(e) => f.set(Number(e.target.value))}
              className="mt-3 w-full accent-[#0F766E]"
            />
          </div>
        ))}
      </div>
      <div className="rounded-[22px] bg-heading p-7 text-white sm:p-8">
        <p className="text-sm text-[#9FB0C8]">
          Time you could hand back each month (middle estimate)
        </p>
        <p
          className="mt-1 font-mono text-[3.4rem] font-semibold leading-none tracking-[-0.04em] sm:text-[4rem]"
          aria-live="polite"
        >
          {fmt(shown)}{" "}
          <span className="font-sans text-xl font-medium tracking-normal text-[#9FB0C8]">
            hours
          </span>
        </p>
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {cases.map((c) => (
            <div
              key={c.k}
              className={
                c.k === "Middle"
                  ? "rounded-xl bg-[#14B8A6]/15 p-3 ring-1 ring-[#2DD4BF]"
                  : "rounded-xl p-3 ring-1 ring-white/15"
              }
            >
              <p className="text-xs text-[#9FB0C8]">{c.k}</p>
              <p className="mt-1 font-mono text-[15px]">{fmt(c.h)} h</p>
              <p className="font-mono text-[11.5px] text-[#9FB0C8]">
                KES {fmt(c.h * rate)}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex h-20 items-end gap-1.5" aria-hidden>
          {RAMP.map((x, i) => (
            <span
              key={i}
              className="flex-1 rounded-t-md bg-[linear-gradient(180deg,#2DD4BF,rgba(20,184,166,.15))]"
              style={{ height: `${x * 100}%` }}
            />
          ))}
        </div>
        <p className="mt-1 flex justify-between text-[11px] text-[#9FB0C8]">
          <span>Month 1</span>
          <span>Typical ramp-up as workflows go live</span>
          <span>12</span>
        </p>
        <p className="mt-5 text-xs leading-relaxed text-[#9FB0C8]">
          Assumes 25% (low), 40% (middle) or 55% (high) of repetitive admin can
          be automated, over 4.33 weeks a month; more departments add a little
          more. This is capacity freed, not cash saved, and an estimate, not a
          promise. The Diagnostic measures your real baseline.
        </p>
      </div>
    </div>
  );
}

function useAnimated(target: number) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 450);
      const next = start + (target - start) * (1 - Math.pow(1 - p, 3));
      from.current = next;
      setV(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}
