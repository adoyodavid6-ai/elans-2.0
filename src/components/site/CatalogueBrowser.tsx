"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

export interface CatalogueItem {
  slug: string;
  name: string;
  summary: string;
  href: string;
  category: string;
  categoryName: string;
  division: string;
  industries: string[];
  complexity: string;
  timeline: string;
  status: string;
  priceBand: string;
  priceLabel: string;
  search: string;
}
interface Opt {
  value: string;
  label: string;
}

const STATUS_LABEL: Record<string, string> = { live: "Live", pilot: "Pilot", planned: "Planned", custom: "Custom assessment" };
const STATUS_CLS: Record<string, string> = { live: "text-success", pilot: "text-info", planned: "text-muted", custom: "text-warning" };

type BrowserProps = { items: CatalogueItem[]; categories: Opt[]; industries: Opt[]; divisions: Opt[] };

/** Interactive catalogue; filters live in the URL so results can be shared. */
export function CatalogueBrowser(props: BrowserProps) {
  const sp = useSearchParams();
  return <CatalogueView {...props} sp={sp} />;
}

/**
 * Server-rendered placeholder with exactly the unfiltered layout, used while the URL filters are read on
 * the client. Prevents the page from jumping (layout shift) when the interactive catalogue takes over.
 */
export function CatalogueBrowserStatic(props: BrowserProps) {
  return <CatalogueView {...props} sp={new URLSearchParams()} />;
}

function CatalogueView({ items, categories, industries, divisions, sp }: BrowserProps & { sp: URLSearchParams | ReturnType<typeof useSearchParams> }) {
  const router = useRouter();
  const pathname = usePathname();
  const [, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const f = {
    category: sp.get("category") ?? "",
    industry: sp.get("industry") ?? "",
    division: sp.get("division") ?? "",
    complexity: sp.get("complexity") ?? "",
    status: sp.get("status") ?? "",
    price: sp.get("price") ?? "",
  };

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(
    () =>
      items.filter(
        (i) =>
          (!f.category || i.category === f.category) &&
          (!f.industry || i.industries.includes(f.industry)) &&
          (!f.division || i.division === f.division) &&
          (!f.complexity || i.complexity === f.complexity) &&
          (!f.status || i.status === f.status) &&
          (!f.price || i.priceBand === f.price) &&
          terms.every((t) => i.search.includes(t)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, sp, q],
  );
  const active = Object.values(f).filter(Boolean).length + (q ? 1 : 0);

  const select = (key: keyof typeof f, label: string, opts: Opt[]) => (
    <div>
      <label htmlFor={`f-${key}`} className="mb-1 block text-xs font-medium text-muted">
        {label}
      </label>
      <select id={`f-${key}`} value={f[key]} onChange={(e) => set(key, e.target.value)} className="h-10 w-full rounded-[3px] border border-espresso/25 bg-surface px-2.5 text-sm">
        <option value="">All</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div>
      <div id="search" className="border-y border-line py-5">
        <label htmlFor="catalogue-q" className="sr-only">
          Search solutions
        </label>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id="catalogue-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => set("q", q)}
            placeholder="Search by task or problem, e.g. 'fee arrears', 'eTIMS', 'missed calls'"
            className="h-12 w-full rounded-[3px] border border-espresso/30 bg-surface pl-12 pr-4 text-[0.98rem]"
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {select("category", "Function", categories)}
          {select("industry", "Industry", industries)}
          {select("division", "Division", divisions)}
          {select("complexity", "Complexity", [
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ])}
          {select("status", "Status", Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })))}
          {select("price", "Starting price", [
            { value: "launch", label: "Launch tier" },
            { value: "growth", label: "Growth tier" },
            { value: "scale", label: "Scale tier" },
            { value: "quoted", label: "Quoted" },
          ])}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
        <p className="text-sm text-muted">
          <span className="font-semibold text-heading">{results.length}</span> of {items.length} solutions
        </p>
        {active > 0 && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              start(() => router.replace(pathname, { scroll: false }));
            }}
            className="text-sm font-semibold text-copper-ink hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <div className="mt-6 border-y border-line py-10 text-center">
          <p className="font-semibold text-heading">No catalogue solution matches.</p>
          <p className="mt-1 text-sm text-muted">Many processes need a custom design. Tell us about yours.</p>
          <Link href="/assessment" className="mt-4 inline-flex h-10 items-center rounded-[3px] bg-brown px-4 text-sm font-medium text-on-brand">
            Take the assessment
          </Link>
        </div>
      ) : (
        <table className="mt-4 w-full border-collapse text-left text-sm">
          <caption className="sr-only">Matching solutions</caption>
          <thead className="hidden md:table-header-group">
            <tr className="border-b-2 border-espresso text-xs text-muted">
              <th scope="col" className="py-2 pr-4 font-normal">Solution</th>
              <th scope="col" className="w-28 px-3 py-2 font-normal">Status</th>
              <th scope="col" className="w-36 px-3 py-2 font-normal">Timeline</th>
              <th scope="col" className="w-40 py-2 pl-3 text-right font-normal">Setup from</th>
            </tr>
          </thead>
          <tbody>
            {results.map((i, n) => {
              const group = n === 0 || results[n - 1].categoryName !== i.categoryName;
              return (
                <Fragment key={i.slug}>
                  {group && (
                    <tr>
                      <th colSpan={4} scope="colgroup" className="pb-2 pt-8 text-left font-display text-lg font-normal text-heading">
                        {i.categoryName}
                      </th>
                    </tr>
                  )}
                  <tr className="group relative block border-t border-line py-3 md:table-row md:py-0">
                    <td className="block py-1 pr-4 md:table-cell md:py-3.5">
                      <Link href={i.href} className="font-medium text-heading underline-offset-4 after:absolute after:inset-0 group-hover:text-wine-700 group-hover:underline">
                        {i.name}
                      </Link>
                      <span className="mt-0.5 block max-w-[52rem] text-muted">{i.summary}</span>
                    </td>
                    <td className="inline-block py-1 pr-3 md:table-cell md:px-3 md:py-3.5">
                      <span className={cx("text-xs font-medium", STATUS_CLS[i.status])}>{STATUS_LABEL[i.status]}</span>
                    </td>
                    <td className="inline-block py-1 pr-3 text-muted md:table-cell md:px-3 md:py-3.5">{i.timeline}</td>
                    <td className="inline-block py-1 font-mono text-xs text-heading md:table-cell md:py-3.5 md:pl-3 md:text-right">{i.priceLabel.replace(/^from /i, "")}</td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
