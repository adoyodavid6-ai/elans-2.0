import Link from "next/link";
import type { Solution } from "@/content/types";
import type { Catalogue } from "@/lib/content";
import { StatusBadge } from "@/components/ui/Status";
import { PackageFrom } from "./Price";

export function SolutionCard({ s, cat, showCategory = true }: { s: Solution; cat: Catalogue; showCategory?: boolean }) {
  const category = cat.categories.find((c) => c.slug === s.category);
  return (
    <article className="group relative flex h-full flex-col border-t border-espresso/80 bg-transparent pt-4 pb-2">
      <div className="flex items-start justify-between gap-3">
        {showCategory && <span className="text-xs text-muted">{category?.name}</span>}
        <StatusBadge status={s.status} className="ml-auto shrink-0" />
      </div>
      <h3 className="mt-2 font-display text-[1.2rem] leading-snug text-heading">
        <Link href={`/solutions/${s.category}/${s.slug}`} className="after:absolute after:inset-0 group-hover:text-brown group-hover:underline">
          {s.name}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{s.summary}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{s.timeline}</span>
        <span aria-hidden>·</span>
        <span>{s.complexity.charAt(0).toUpperCase() + s.complexity.slice(1)} complexity</span>
      </div>
      <div className="mt-2">
        <PackageFrom cat={cat} pkg={s.pricing.package} compact className="text-xs" />
      </div>
    </article>
  );
}
