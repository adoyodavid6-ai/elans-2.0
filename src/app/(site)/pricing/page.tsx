import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogue } from "@/lib/content";
import { ButtonLink, Callout, Container, Eyebrow, Faqs, Section, cx } from "@/components/ui/primitives";
import { PageHeader } from "@/components/site/PageHeader";
import { priceLabel, IndicativeTag } from "@/components/site/Price";
import { FinalCta } from "@/components/site/FinalCta";

export const revalidate = 60;
export const metadata: Metadata = { title: "Pricing", description: "Published starting prices for Elans automation packages (Launch, Growth, Scale, Enterprise), digital transformation work and paid strategy sessions. Retainer plus usage, fixed scope, KES by default.", alternates: { canonical: "/pricing" } };

export default async function PricingPage() {
  const cat = await getCatalogue();
  const unconfirmed = cat.pricePoints.some((p) => !p.confirmed && p.amount !== null);
  return (
    <>
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "Pricing" }]} eyebrow="Pricing" title="What it costs" lead="You pay a one-off setup fee, 35% before we start and 65% when you accept the finished work, then a monthly fee for running and supporting it. Every quote is for a fixed scope. If you want something added later, we price it before we start." />
      <Section className="pt-10">
        <Container>
          {unconfirmed && (
            <Callout tone="neutral" className="mb-8" title="About these prices">
              Prices marked Indicative are our suggested starting points and may change before launch. Your written quotation is always the final price. All prices exclude VAT.
            </Callout>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left align-top text-sm">
              <caption className="sr-only">Elans packages compared</caption>
              <thead>
                <tr className="border-b-2 border-espresso">
                  <th scope="col" className="w-[11rem] py-3 pr-4 font-normal text-muted">Package</th>
                  {cat.packages.map((p, i) => (
                    <th key={p.key} scope="col" className={cx("px-4 py-3 align-bottom", i === 1 && "bg-sand")}>
                      {i === 1 && <span className="mb-1 block text-xs font-normal text-wine-700">Our usual recommendation</span>}
                      <span className="font-display text-xl font-normal text-heading">{p.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="[&_td]:px-4 [&_td]:py-4 [&_th]:py-4 [&_th]:pr-4 [&_tr]:border-b [&_tr]:border-line">
                <tr>
                  <th scope="row" className="font-normal text-muted">Best for</th>
                  {cat.packages.map((p, i) => <td key={p.key} className={cx(i === 1 && "bg-sand")}>{p.forWho}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="font-normal text-muted">Setup from</th>
                  {cat.packages.map((p, i) => {
                    const s = priceLabel(cat, p.setupKey);
                    return (
                      <td key={p.key} className={cx(i === 1 && "bg-sand")}>
                        {p.key === "enterprise" ? <span className="text-heading">Quoted</span> : <><span className="font-mono text-base text-heading">{s.text}</span> {!s.confirmed && <IndicativeTag />}</>}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th scope="row" className="font-normal text-muted">Then monthly</th>
                  {cat.packages.map((p, i) => {
                    const m = priceLabel(cat, p.monthlyKey);
                    return (
                      <td key={p.key} className={cx(i === 1 && "bg-sand")}>
                        {p.key === "enterprise" ? "Quoted" : <><span className="font-mono text-heading">{m.text}</span>{p.key === "scale" ? " + usage" : ""}</>}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th scope="row" className="font-normal text-muted">What you get</th>
                  {cat.packages.map((p, i) => (
                    <td key={p.key} className={cx(i === 1 && "bg-sand")}>
                      <p>{p.summary}</p>
                      <ul className="mt-3 space-y-1.5 text-muted">
                        {p.scope.map((x) => <li key={x}>– {x}</li>)}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row"><span className="sr-only">Next step</span></th>
                  {cat.packages.map((p, i) => (
                    <td key={p.key} className={cx(i === 1 && "bg-sand")}>
                      <ButtonLink href={`/contact?topic=quote&package=${p.key}`} variant={i === 1 ? "primary" : "secondary"} className="w-full justify-center">
                        Request a quote
                      </ButtonLink>
                      <Link href={`/pricing/${p.key}`} className="mt-2 block text-center text-sm text-copper-ink underline underline-offset-4">
                        Full details
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Container>
      </Section>

      <Section tone="sand" labelledBy="other-h">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div>
            <Eyebrow>Sessions & diagnostics</Eyebrow>
            <h2 id="other-h" className="mt-2 font-display text-3xl">Calls and diagnostics</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {[
                ["session.discovery", "Short qualification call to see whether we can help."],
                ["session.strategy", "60–90 minutes with an Elans consultant: your processes, priorities and a written action list. Booked and paid online."],
                ["diagnostic", "Baseline measurement, scored opportunities and a fixed-scope quote. Fully credited if you go ahead with a build."],
                ["session.support", "Extra Client Support Sessions beyond your package allowance."],
              ].map(([key, d]) => {
                const p = cat.pricePoints.find((x) => x.key === key)!;
                const l = priceLabel(cat, key);
                return (
                  <li key={key} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-heading">{p.label}</p>
                      <p className="text-sm text-muted">{d}</p>
                    </div>
                    <p className="shrink-0 font-mono text-heading">
                      {p.amount === 0 ? "Free" : l.text} {!l.confirmed && p.amount !== 0 && <IndicativeTag />}
                    </p>
                  </li>
                );
              })}
            </ul>
            <ButtonLink href="/sessions" className="mt-5" icon="arrow-right">
              Book a session
            </ButtonLink>
          </div>
          <div>
            <Eyebrow>Billing</Eyebrow>
            <h2 className="mt-2 font-display text-3xl">How you pay us</h2>
            <dl className="mt-6 divide-y divide-line border-y border-line text-[0.95rem]">
              {[
                ["Setup fee", "Fixed price for the agreed scope. A 35% deposit is paid before work starts; the remaining 65% when you accept the finished work."],
                ["Run retainer", "Monthly fee for monitoring, maintenance, support and reporting."],
                ["Usage", "Voice minutes, WhatsApp conversations, document pages and AI tokens: included allowance, then published unit rates."],
                ["Per resolved conversation (Converse option)", "Pay only when the agent closes a customer request without a person taking over, and the customer does not come back about it within 72 hours."],
                ["Outcome fees (selective)", "Only where a clean baseline was agreed in the Diagnostic."],
              ].map(([t, d]) => (
                <div key={t} className="py-4">
                  <dt className="font-medium text-heading">{t}</dt>
                  <dd className="text-sm text-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </Section>

      <Section labelledBy="pfaq">
        <Container className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
          <h2 id="pfaq" className="font-display text-3xl">Pricing questions</h2>
          <Faqs
            items={[
              { q: "Is there a minimum term?", a: `Yes: ${cat.settings.minTermMonths} months for run retainers, because the first months include the supervised Prove period. Discounts are available only for longer terms.` },
              { q: "Why not the cheapest option?", a: "We price for accountability: a measured baseline, supervision, monitoring and a named engineer. Cheap automation that nobody maintains usually stops working." },
              { q: "What is not included?", a: "Third-party licences and messaging fees unless stated, bespoke integrations beyond the agreed scope, and data clean-up beyond the baseline sample. Every package page lists its exclusions." },
              { q: "Can I pay by M-Pesa?", a: "Yes. Strategy Sessions can be paid online by M-Pesa or card, and invoices can be paid by M-Pesa, card or bank transfer." },
              { q: "Do prices differ outside Kenya?", a: "Prices are shown in KES by default and quoted in your currency where appropriate." },
            ]}
          />
        </Container>
      </Section>
      <FinalCta />
    </>
  );
}
