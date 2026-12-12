import Link from "next/link";
import {
  LEGAL,
  LEGAL_ORDER,
  LEGAL_VERSION,
  LEGAL_EFFECTIVE,
} from "@/content/seed/legal";

/** Side navigation shared by every legal page: the five documents, version and effective date. */
export function LegalNav({ current }: { current?: string }) {
  return (
    <nav
      aria-label="Legal documents"
      className="rounded-[20px] bg-surface p-5 ring-1 ring-line"
    >
      <Link
        href="/legal"
        className="text-sm font-semibold text-heading hover:underline"
      >
        Legal centre
      </Link>
      <ul className="mt-3 space-y-1">
        {LEGAL_ORDER.map((k) => (
          <li key={k}>
            <Link
              href={`/legal/${k}`}
              aria-current={current === k ? "page" : undefined}
              className={
                current === k
                  ? "block rounded-lg bg-[#E6F4F1] px-3 py-2 text-sm font-medium text-brown"
                  : "block rounded-lg px-3 py-2 text-sm text-text hover:bg-sand"
              }
            >
              {LEGAL[k].title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
        Version {LEGAL_VERSION} · effective {LEGAL_EFFECTIVE}. All five
        documents are updated together.
      </p>
    </nav>
  );
}
