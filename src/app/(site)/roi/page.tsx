import type { Metadata } from "next";
import Link from "next/link";
import { calculators } from "@/lib/core/roi";
import { Container, Section } from "@/components/ui/primitives";
import { PageHeader } from "@/components/site/PageHeader";
import { FinalCta } from "@/components/site/FinalCta";

export const metadata: Metadata = { title: "ROI calculators", description: "Transparent automation ROI calculators with every formula shown: master calculator with low/base/high scenarios, missed calls, WhatsApp leakage, reconciliation hours, eTIMS exposure, SHA claims, collections and content cost.", alternates: { canonical: "/roi" } };

export default function RoiHub() {
  const [master, ...rest] = calculators;
  return (
    <>
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "ROI calculators" }]} eyebrow="Estimate before you spend" title="ROI calculators" lead="Each calculator shows its formulas and assumptions. It keeps time saved separate from cash saved, and gives a low, a middle and a high estimate. These are estimates, not promises." />
      <Section className="pt-10">
        <Container>
          <Link href={`/roi/${master.slug}`} className="group flex flex-col gap-4 border-y-2 border-wine-700 bg-sand px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div>
              <p className="text-xs font-medium text-muted">Start here</p>
              <h2 className="mt-2 font-display text-3xl">{master.name}</h2>
              <p className="mt-2 max-w-2xl text-muted">{master.summary}</p>
            </div>
            <span className="inline-flex items-center gap-2 font-medium text-wine-700 underline underline-offset-4">Open the calculator →</span>
          </Link>
          <ul className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((c) => (
              <li key={c.slug}>
                <Link href={`/roi/${c.slug}`} className="group flex h-full flex-col border-t border-espresso/70 pt-4 pb-2">
                  <h2 className="mt-3 text-lg font-semibold text-heading">{c.name}</h2>
                  <p className="mt-2 flex-1 text-sm text-muted">{c.summary}</p>
                  <span className="mt-4 text-sm font-semibold text-copper-ink">Open calculator →</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <FinalCta />
    </>
  );
}
