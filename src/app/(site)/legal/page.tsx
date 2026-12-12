import type { Metadata } from "next";
import Link from "next/link";
import { Callout, Container, Section } from "@/components/ui/primitives";
import { PageHeader } from "@/components/site/PageHeader";
import {
  LEGAL,
  LEGAL_ORDER,
  LEGAL_PRECEDENCE,
  LEGAL_VERSION,
  LEGAL_EFFECTIVE,
} from "@/content/seed/legal";

export const metadata: Metadata = {
  title: "Legal centre",
  description:
    "Elans' Terms of Service, Privacy Notice, Cookie Notice, Data Processing Agreement and Acceptable Use Policy, and how they fit together.",
  alternates: { canonical: "/legal" },
};

export default function LegalCentre() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Legal" }]}
        title="Legal centre"
        lead={`Five documents that work as one set. Version ${LEGAL_VERSION}, effective ${LEGAL_EFFECTIVE}.`}
      />
      <Section className="pt-10">
        <Container className="max-w-5xl">
          <Callout tone="warning" title="Draft for legal review">
            These documents are working drafts prepared before launch. They will
            be reviewed by a Kenyan advocate before Elans processes client data
            in production.
          </Callout>

          <h2 className="mt-12 text-2xl font-semibold tracking-[-0.02em] text-heading">
            How they fit together
          </h2>
          <p className="mt-2 max-w-[68ch] text-muted">
            The Terms of Service are the master agreement. They bring the other
            four documents into force, and their definitions apply in all of
            them. If two documents ever disagree, the one higher in this list
            wins.
          </p>
          <ol className="mt-6 space-y-3">
            {LEGAL_PRECEDENCE.map((p, i) => (
              <li
                key={p.label}
                className="flex gap-4 rounded-[18px] bg-surface p-4 ring-1 ring-line"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-heading font-mono text-sm text-white">
                  {i + 1}
                </span>
                <span>
                  {p.href ? (
                    <Link
                      href={p.href}
                      className="font-medium text-heading hover:underline"
                    >
                      {p.label}
                    </Link>
                  ) : (
                    <b className="font-medium text-heading">{p.label}</b>
                  )}
                  <span className="block text-sm text-muted">{p.note}</span>
                </span>
              </li>
            ))}
          </ol>

          <h2 className="mt-14 text-2xl font-semibold tracking-[-0.02em] text-heading">
            The documents
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {LEGAL_ORDER.map((k) => (
              <Link
                key={k}
                href={`/legal/${k}`}
                className="group flex flex-col rounded-[20px] bg-surface p-6 ring-1 ring-line transition hover:ring-heading/30"
              >
                <span className="text-lg font-semibold text-heading group-hover:underline">
                  {LEGAL[k].title}
                </span>
                <span className="mt-1 text-xs font-medium text-copper-ink">
                  {LEGAL[k].nature}
                </span>
                <span className="mt-3 text-sm leading-relaxed text-muted">
                  {LEGAL[k].summary}
                </span>
              </Link>
            ))}
          </div>

          <h2 className="mt-14 text-2xl font-semibold tracking-[-0.02em] text-heading">
            Commitments that appear across the set
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-2 pr-4 font-medium">Commitment</th>
                  <th className="py-2 pr-4 font-medium">Where it is binding</th>
                </tr>
              </thead>
              <tbody className="text-text">
                {[
                  [
                    "Client data is never used to train AI models",
                    "Terms §7 · DPA §4 · Privacy §5",
                  ],
                  [
                    "Financial, irreversible and customer-facing actions wait for a person",
                    "Terms §5, §7 · AUP §3",
                  ],
                  [
                    "Breaches: Elans tells clients within 48 hours; ODPC notified within 72 hours",
                    "DPA §7 · Privacy §7",
                  ],
                  [
                    "Suspension only for the reasons listed, with an explanation",
                    "Terms §9 · AUP §8",
                  ],
                  [
                    "30 days' notice of material changes and new sub-processors",
                    "Terms §14 · DPA §5",
                  ],
                  [
                    "Kenyan law; negotiation, then arbitration in Nairobi",
                    "Terms §15 (applies to every document)",
                  ],
                ].map(([c, w]) => (
                  <tr key={c} className="border-b border-line align-top">
                    <td className="py-3 pr-4">{c}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-muted">
                      {w}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </Section>
    </>
  );
}
