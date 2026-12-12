import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalogue } from "@/lib/content";
import { Callout, Container, Section } from "@/components/ui/primitives";
import { Markdown } from "@/components/ui/Markdown";
import { PageHeader } from "@/components/site/PageHeader";
import {
  LEGAL,
  LEGAL_ORDER,
  LEGAL_VERSION,
  LEGAL_EFFECTIVE,
} from "@/content/seed/legal";
import { LegalNav } from "../LegalNav";

export const revalidate = 300;
export function generateStaticParams() {
  return Object.keys(LEGAL).map((doc) => ({ doc }));
}
type Props = { params: Promise<{ doc: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  const d = LEGAL[doc];
  return d
    ? {
        title: d.title,
        description: `${d.summary} Version ${LEGAL_VERSION}, effective ${LEGAL_EFFECTIVE}.`,
        alternates: { canonical: `/legal/${doc}` },
      }
    : {};
}

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default async function LegalPage({ params }: Props) {
  const { doc } = await params;
  const d = LEGAL[doc];
  if (!d) notFound();
  const { settings } = await getCatalogue();
  const body = d.body
    .replaceAll(
      "{{ENTITY}}",
      settings.legalEntity ?? "Elans (legal entity name to be confirmed)",
    )
    .replaceAll(
      "{{ODPC}}",
      settings.odpcRegistration ?? "[registration pending]",
    )
    .replaceAll("{{EMAIL}}", settings.email ?? "the [contact form](/contact)");
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const idx = LEGAL_ORDER.indexOf(doc as (typeof LEGAL_ORDER)[number]);
  const prev = idx > 0 ? LEGAL_ORDER[idx - 1] : null;
  const next = idx < LEGAL_ORDER.length - 1 ? LEGAL_ORDER[idx + 1] : null;
  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/legal", label: "Legal" },
          { label: d.title },
        ]}
        title={d.title}
        lead={`${d.nature} Version ${LEGAL_VERSION}, effective ${LEGAL_EFFECTIVE}.`}
      />
      <Section className="pt-10">
        <Container className="grid max-w-6xl gap-10 lg:grid-cols-[16rem_1fr]">
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <LegalNav current={doc} />
            {headings.length > 2 && (
              <nav aria-label="On this page" className="hidden px-1 lg:block">
                <p className="text-xs font-medium text-muted">On this page</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {headings.map((h) => (
                    <li key={h}>
                      <a
                        href={`#${slug(h)}`}
                        className="text-text hover:text-brown hover:underline"
                      >
                        {h}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>
          <div className="min-w-0 max-w-3xl">
            <Callout tone="warning" title="Draft for legal review">
              This document is a working draft prepared before launch. It will
              be reviewed by a Kenyan advocate before Elans processes client
              data in production.
            </Callout>
            <div className="mt-8">
              <Markdown source={body} />
            </div>
            <div className="mt-12 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
              {prev ? (
                <Link
                  href={`/legal/${prev}`}
                  className="rounded-[16px] bg-surface p-4 ring-1 ring-line hover:ring-heading/30"
                >
                  <span className="text-xs text-muted">← Previous</span>
                  <span className="block font-medium text-heading">
                    {LEGAL[prev].title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={`/legal/${next}`}
                  className="rounded-[16px] bg-surface p-4 text-right ring-1 ring-line hover:ring-heading/30"
                >
                  <span className="text-xs text-muted">Next →</span>
                  <span className="block font-medium text-heading">
                    {LEGAL[next].title}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
