import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalogue } from "@/lib/content";
import { seed } from "@/content/seed";
import { ButtonLink, CheckList, Container, Eyebrow, Section } from "@/components/ui/primitives";
import { IntegrationBadge, StatusBadge } from "@/components/ui/Status";
import { WorkflowDiagram } from "@/components/ui/WorkflowDiagram";
import { PageHeader } from "@/components/site/PageHeader";
import { PackageFrom } from "@/components/site/Price";
import { FinalCta } from "@/components/site/FinalCta";
import { rankBySeedFit } from "@/lib/content/industry";

export const revalidate = 60;
export function generateStaticParams() {
  return seed.industries.map((i) => ({ industry: i.slug }));
}
type Props = { params: Promise<{ industry: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { industry } = await params;
  const i = (await getCatalogue()).industries.find((x) => x.slug === industry);
  if (!i) return {};
  return { title: `AI automation for ${i.short.toLowerCase()}`, description: i.summary, alternates: { canonical: `/industries/${i.slug}` } };
}

export default async function IndustryPage({ params }: Props) {
  const { industry } = await params;
  const cat = await getCatalogue();
  const ind = cat.industries.find((x) => x.slug === industry);
  if (!ind) notFound();
  const solutions = rankBySeedFit(cat, ind);
  const integrations = ind.integrations.map((s) => cat.integrations.find((i) => i.slug === s)).filter(Boolean) as typeof cat.integrations;
  const packs = cat.packs.filter((p) => ind.packs.includes(p.slug));

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { href: "/industries", label: "Industries" }, { label: ind.short }]}
        eyebrow="Industry"
        title={ind.name}
        lead={ind.summary}
        actions={
          <>
            <ButtonLink href={`/assessment?industry=${ind.slug}`} icon="arrow-right">
              Assess my {ind.short.toLowerCase()} business
            </ButtonLink>
            <ButtonLink href="/sessions" variant="secondary">
              Book a Strategy Session
            </ButtonLink>
          </>
        }
      />
      <Section className="pt-12 sm:pt-16">
        <Container className="grid gap-14">
          <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Eyebrow>Context</Eyebrow>
              <h2 className="mt-2 font-display text-3xl">What is happening in your sector</h2>
              <p className="mt-4 text-lg leading-relaxed">{ind.context}</p>
            </div>
            <div className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <Eyebrow>Where money and time go missing</Eyebrow>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {ind.leakage.map((l) => (
                  <li key={l} className="py-2.5 text-[0.95rem]">{l}</li>
                ))}
              </ul>
            </div>
          </section>

          <section>
            <Eyebrow>Operational challenges</Eyebrow>
            <h2 className="mt-2 font-display text-3xl">Common problems</h2>
            <ul className="mt-6 grid border-t border-line md:grid-cols-2 md:gap-x-12">
              {ind.challenges.map((c) => (
                <li key={c.title} className="border-b border-line py-5">
                  <p className="font-medium text-heading">{c.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.detail}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid gap-8 lg:grid-cols-2">
            <div>
              <Eyebrow>Frequent manual tasks</Eyebrow>
              <h2 className="mt-2 font-display text-2xl">Repetitive work worth automating</h2>
              <CheckList className="mt-5" items={ind.repetitiveTasks} />
            </div>
            <div>
              <Eyebrow>Suggested workflow architecture</Eyebrow>
              <WorkflowDiagram className="mt-4" flow={ind.architecture} title="How the pieces connect" />
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>High-value opportunities</Eyebrow>
                <h2 className="mt-2 font-display text-3xl">Where to start, in order</h2>
                <p className="mt-2 text-sm text-muted">Ordered by typical fit for {ind.short.toLowerCase()} and the Elans Opportunity Score. Your assessment re-ranks them for your business.</p>
              </div>
            </div>
            <ol className="mt-6 border-t-2 border-espresso">
              {solutions.map((s, idx) => (
                <li key={s.slug}>
                  <Link href={`/solutions/${s.category}/${s.slug}`} className="group grid gap-3 border-b border-line py-4 md:grid-cols-[3rem_1fr_auto] md:items-center">
                    <span className="font-mono text-sm text-muted">{String(idx + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-heading underline-offset-4 group-hover:text-wine-700 group-hover:underline">{s.name}</span>
                        <StatusBadge status={s.status} />
                      </span>
                      <span className="mt-1 block text-sm text-muted">{s.summary}</span>
                    </span>
                    <PackageFrom cat={cat} pkg={s.pricing.package} compact className="text-xs md:text-right" />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="grid gap-8 lg:grid-cols-2">
            <div>
              <Eyebrow>Numbers worth tracking</Eyebrow>
              <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
                {ind.kpis.map((k) => <li key={k} className="py-2.5">{k}</li>)}
              </ul>
            </div>
            <div>
              <Eyebrow>Security and compliance</Eyebrow>
              <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
                {ind.compliance.map((k) => <li key={k} className="py-2.5">{k}</li>)}
              </ul>
            </div>
          </section>

          <section>
            <Eyebrow>Example integrations</Eyebrow>
            <ul className="mt-4 grid border-t border-line sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4">
              {integrations.map((i) => (
                <li key={i.slug} className="flex items-center justify-between gap-2 border-b border-line py-3 text-sm">
                  <span className="font-medium">{i.name.replace(/ \(.*\)$/, "")}</span>
                  <IntegrationBadge status={i.status} />
                </li>
              ))}
            </ul>
          </section>

          {packs.length > 0 && (
            <section className="border-y-2 border-wine-700 bg-sand px-6 py-8 sm:px-10">
              <Eyebrow>Industry Pack</Eyebrow>
              {packs.map((p) => (
                <div key={p.slug} className="mt-3 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-center">
                  <div>
                    <h2 className="font-display text-3xl">{p.name}</h2>
                    <p className="mt-2">{p.summary}</p>
                    <p className="mt-3 text-sm text-muted">Ideal for: {p.idealFor}</p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <PackageFrom cat={cat} pkg={p.package} />
                    <ButtonLink href={`/industries/${p.industry}/packs/${p.slug}`} icon="arrow-right">
                      See what&apos;s in the pack
                    </ButtonLink>
                  </div>
                </div>
              ))}
            </section>
          )}
        </Container>
      </Section>
      <FinalCta title={`Find the right starting point for your ${ind.short.toLowerCase()} business`} body="The assessment is pre-filled for your industry. Ten minutes, free, with a scored report." />
    </>
  );
}
