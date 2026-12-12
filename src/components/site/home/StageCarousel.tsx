"use client";

import { useRef } from "react";
import { STAGES } from "./data";

/** "From first call to running": the six delivery stages as a horizontally scrolling row of cards. */
export function StageCarousel() {
  const ref = useRef<HTMLOListElement>(null);
  const move = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.min(el.clientWidth * 0.8, 420),
      behavior: "smooth",
    });
  };
  return (
    <div>
      <ol
        ref={ref}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [&::-webkit-scrollbar]:hidden"
        aria-label="Delivery stages"
      >
        {STAGES.map(([name, time, summary, gets], i) => (
          <li
            key={name}
            className="flex w-[82%] shrink-0 snap-start flex-col rounded-[22px] bg-surface p-7 ring-1 ring-line sm:w-[380px]"
          >
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-heading font-mono text-sm text-white">
                {i + 1}
              </span>
              <span className="rounded-full bg-sand px-3 py-1 font-mono text-xs text-muted">
                {time}
              </span>
            </div>
            <h3 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-heading">
              {name}
            </h3>
            <p className="mt-2 leading-relaxed text-muted">{summary}</p>
            <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm text-text">
              {gets.map((g) => (
                <li key={g} className="flex gap-2">
                  <span className="text-copper-ink" aria-hidden>
                    →
                  </span>
                  {g}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Previous stages"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-heading ring-1 ring-line hover:ring-heading/40"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label="Next stages"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-heading ring-1 ring-line hover:ring-heading/40"
        >
          →
        </button>
      </div>
    </div>
  );
}
