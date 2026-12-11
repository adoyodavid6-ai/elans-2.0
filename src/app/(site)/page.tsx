import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/content";
import { ButtonLink, Container, Faqs } from "@/components/ui/primitives";
import { IndicativeTag, priceLabel } from "@/components/site/Price";
import { MiniAssessment, type MiniOption } from "@/components/site/home/MiniAssessment";
import { method } from "@/content/seed/method";
import { JsonLd, organisationLd } from "@/components/site/JsonLd";
import type { Catalogue } from "@/lib/content";
import type { PackageKey } from "@/content/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const revalidate = 60;

const PAIN_MAP: Record<string, string[]> = {
  messages: ["whatsapp-sales-support-agent", "ai-voice-receptionist", "web-chat-agent", "instant-lead-response", "restaurant-booking-agent", "parent-helpdesk", "tenant-helpdesk", "order-status-agent"],
  payments: ["mpesa-bank-reconciliation", "payment-confirmation-agent", "school-fee-collection", "rent-collection", "auto-receipting"],
  tax: ["etims-compliance-reconciliation", "statutory-deadline-guardian", "pre-filing-variance-report", "dpa-operations", "supplier-onboarding-compliance"],
  arrears: ["collections-receivables", "school-fee-collection", "rent-collection", "sha-claims-scrubber", "dunning-escalation-ladder", "failed-payment-recovery"],
  documents: ["document-extraction", "ap-invoice-capture", "sha-claims-scrubber", "delivery-note-capture", "claims-document-intake", "kyc-document-checks"],
  systems: ["digital-transformation-roadmap", "spreadsheet-to-system", "paper-to-digital-processes", "legacy-modernisation-migration", "digital-adoption-enablement"],
};

/** Common problems and the piece of work that usually fixes each one (plain statements, not quotes: there are no clients to quote yet). */
const ASKS = [
  { ask: "Customers message us on WhatsApp at 9pm and buy from whoever answers first.", fix: "WhatsApp sales & support agent", slug: "whatsapp-sales-support-agent" },
  { ask: "Someone spends two days a month matching M-Pesa payments to invoices.", fix: "M-Pesa and bank reconciliation", slug: "mpesa-bank-reconciliation" },
  { ask: "We only find out a supplier invoice isn’t on eTIMS when we file.", fix: "eTIMS invoice checks", slug: "etims-compliance-reconciliation" },
  { ask: "Claims keep coming back for a missing signature or a wrong date.", fix: "SHA claim checks before submission", slug: "sha-claims-scrubber" },
  { ask: "Some customers get chased every day, others are forgotten.", fix: "Collections and promise-to-pay tracking", slug: "collections-receivables" },
  { ask: "The whole business runs on one spreadsheet that only one person understands.", fix: "Spreadsheet-to-system migration", slug: "spreadsheet-to-system" },
];

function fromPrice(cat: Catalogue, pkg: PackageKey | "quoted") {
  if (pkg === "quoted" || pkg === "enterprise") return { setup: "Quoted", monthly: "", indicative: false };
  const p = cat.packages.find((x) => x.key === pkg);
  if (!p) return { setup: "Quoted", monthly: "", indicative: false };
  const s = priceLabel(cat, p.setupKey);
  const m = priceLabel(cat, p.monthlyKey);
  return { setup: s.text.replace(/^KES\s?/, ""), monthly: m.text.replace(/^KES\s?/, ""), indicative: !s.confirmed || !m.confirmed };
}

export default async function Home() {
  const cat = await getCatalogue();
  const sol = (slug: string) => cat.solutions.find((s) => s.slug === slug);
  const featured = cat.solutions.filter((s) => s.featured).sort((a, b) => (a.gapRank ?? 99) - (b.gapRank ?? 99)).slice(0, 7);
  const transformation = cat.solutions.filter((s) => s.category === "digital-transformation");
  const statusText: Record<string, string> = { live: "Live", pilot: "In pilot", planned: "Planned", custom: "Scoped per client" };
  const miniOptions: MiniOption[] = Object.entries(PAIN_MAP).flatMap(([pain, slugs]) =>
    slugs
      .map((slug) => sol(slug))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, href: `/solutions/${s.category}/${s.slug}`, status: s.status, industries: s.industries, pains: [pain] })),
  );
  const mergedOptions = Object.values(
    miniOptions.reduce<Record<string, MiniOption>>((acc, o) => {
      acc[o.slug] = acc[o.slug] ? { ...acc[o.slug], pains: [...acc[o.slug].pains, ...o.pains] } : o;
      return acc;
    }, {}),
  );
  const contact = cat.settings;

  const faqs = [
    { q: "Is the assessment really free?", a: "Yes. It is ten minutes of questions and you get a scored report straight away. Nobody calls you unless you ask. The paid steps are a Strategy Session and the Automation Diagnostic, and the Diagnostic fee is credited against your build." },
    { q: "Will AI make decisions about money or tax?", a: "No. Amounts, tax and statutory calculations are ordinary code with fixed rules. AI is used for reading documents and understanding messages. Anything that moves money, files something or messages a customer waits for a person to approve it, unless you decide otherwise for that one action." },
    { q: "What happens if something breaks?", a: "Every automation is monitored, has an audit trail and has an off switch in your portal. A named engineer at Elans is responsible for it and you get a monthly report, including incidents." },
    { q: "Do you have case studies?", a: `Not yet. We are a new company and we will not make them up. The examples on this site are labelled as illustrative${cat.settings.caseStudyDate ? `; first client results will be published from ${cat.settings.caseStudyDate}` : ""}.` },
    { q: "Do you work outside Kenya?", a: "Yes. Most of our work is in Kenya and East Africa, but currency, tax rules, language and where data is stored are settings, not rebuilds." },
    { q: "Do you use our data to train AI?", a: "No. Client data is never used to train models, and personal details are removed before a model sees a document wherever that is possible." },
  ];

  return (
    <>
      <JsonLd data={organisationLd(cat.settings)} />

      {/* Opening: what we do, for whom, what it costs */}
      <section aria-labelledby="intro-h" className="border-b border-line">
        <Container wide className="grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <p className="text-sm text-muted">Elans · Nairobi · AI automation and digital transformation</p>
            <h1 id="intro-h" className="mt-5 max-w-[20ch] font-display text-[2.4rem] leading-[1.08] text-heading sm:text-5xl lg:text-[3.5rem]">
              We automate the paperwork, payments and messages that slow your business down.
            </h1>
            <div className="mt-6 max-w-[60ch] space-y-4 text-[1.075rem] leading-relaxed text-muted">
              <p>
                Checking supplier invoices against eTIMS. Matching M-Pesa payments to the right invoice. Answering WhatsApp enquiries after hours. Moving a business off paper and spreadsheets.
              </p>
              <p>
                We build it, run it, and report to you every month on one number we agree at the start: hours saved, payments matched, claims accepted. If the number doesn’t move, you’ll see that too.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href="/assessment" size="lg">
                Take the free assessment
              </ButtonLink>
              <ButtonLink href="/sessions" variant="secondary" size="lg">
                Book a 30-minute call
              </ButtonLink>
            </div>
            <p className="mt-3 text-sm text-muted">The assessment takes about ten minutes and gives you a scored report. No sales call unless you ask for one.</p>
          </div>

          <div className="lg:pt-2">
            <div className="flex items-baseline justify-between border-b border-espresso pb-2">
              <h2 className="font-display text-xl text-heading">Common starting points</h2>
              <span className="text-xs text-muted">Prices in KES, excl. VAT</span>
            </div>
            <table className="w-full text-sm">
              <caption className="sr-only">Most requested solutions with status and starting prices</caption>
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th scope="col" className="py-2 pr-3 font-normal">Work</th>
                  <th scope="col" className="py-2 pr-3 font-normal">Status</th>
                  <th scope="col" className="py-2 text-right font-normal">Setup / month from</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {featured.map((s) => {
                  const p = fromPrice(cat, s.pricing.package);
                  return (
                    <tr key={s.slug} className="align-top">
                      <td className="py-3 pr-3">
                        <Link href={`/solutions/${s.category}/${s.slug}`} className="text-heading hover:text-brown hover:underline">
                          {s.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-3 text-muted">{statusText[s.status] ?? s.status}</td>
                      <td className="whitespace-nowrap py-3 text-right font-mono text-[0.82rem] text-heading">
                        {p.monthly ? (
                          <>
                            {p.setup} <span className="text-muted">/</span> {p.monthly}
                          </>
                        ) : (
                          <span className="font-sans text-sm text-muted">{p.setup}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm text-muted">
              <span>
                Prices are starting points until confirmed in your quote.
                {featured.some((s) => fromPrice(cat, s.pricing.package).indicative) && <IndicativeTag />}
              </span>
              <Link href="/solutions" className="font-medium text-brown hover:underline">
                All {cat.solutions.length} solutions →
              </Link>
            </p>
          </div>
        </Container>
      </section>

      {/* Problems in the client's own words */}
      <section aria-labelledby="asks-h" className="py-14 sm:py-20">
        <Container wide className="grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
          <div>
            <h2 id="asks-h" className="font-display text-[1.9rem] leading-tight text-heading">Sound familiar?</h2>
            <p className="mt-3 text-muted">Common problems in Kenyan businesses, and the piece of work that usually fixes each one.</p>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {ASKS.map((a) => {
              const s = sol(a.slug);
              return (
                <li key={a.slug} className="grid gap-1 py-4 sm:grid-cols-[1fr_17rem] sm:gap-8">
                  <p className="font-display text-lg leading-snug text-heading">{a.ask}</p>
                  {s ? (
                    <Link href={`/solutions/${s.category}/${s.slug}`} className="self-center text-[0.95rem] text-brown underline decoration-brown/30 underline-offset-4 hover:decoration-brown">
                      {a.fix} →
                    </Link>
                  ) : (
                    <span className="self-center text-[0.95rem] text-muted">{a.fix}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* How a project runs */}
      <section aria-labelledby="method-h" className="border-y border-line bg-sand py-14 sm:py-20">
        <Container wide>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h2 id="method-h" className="font-display text-[1.9rem] leading-tight text-heading">How a project runs</h2>
              <p className="mt-3 text-muted">The same six steps every time. We measure how things are today before we build anything, and the automation runs under close review before we call it done.</p>
            </div>
            <Link href="/how-it-works" className="shrink-0 font-medium text-brown hover:underline">
              The method in detail →
            </Link>
          </div>
          <ol className="mt-10 grid border-t border-espresso md:grid-cols-3 lg:grid-cols-6">
            {method.map((m, i) => (
              <li key={m.key} className="border-b border-line py-5 md:border-r md:px-5 md:first:pl-0 lg:border-b-0 lg:last:border-r-0">
                <p className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-1 font-display text-xl text-heading">{m.name}</p>
                <p className="mt-0.5 text-xs text-muted">{m.duration}</p>
                <p className="mt-3 text-sm leading-relaxed text-text">{m.summary}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Digital transformation */}
      <section aria-labelledby="transform-h" className="py-14 sm:py-20">
        <Container wide className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div>
            <h2 id="transform-h" className="font-display text-[1.9rem] leading-tight text-heading">
              Sometimes the first job isn’t automation
            </h2>
            <div className="mt-4 space-y-4 leading-relaxed text-muted">
              <p>Automation needs information that is written down once and can be found again. If the real system is a receipt book, a WhatsApp group and a spreadsheet, we sort that out first, one process at a time.</p>
              <p>Our advice is vendor-neutral. We don’t sell software licences, so we have no reason to push you towards one product.</p>
            </div>
            <Link href="/solutions/digital-transformation" className="mt-6 inline-block font-medium text-brown hover:underline">
              Digital transformation services →
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {transformation.map((s) => (
              <li key={s.slug}>
                <Link href={`/solutions/${s.category}/${s.slug}`} className="group grid gap-1 py-4 sm:grid-cols-[15rem_1fr] sm:gap-6">
                  <span className="font-medium text-heading group-hover:text-brown group-hover:underline">{s.name}</span>
                  <span className="text-sm leading-relaxed text-muted">{s.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Quick finder */}
      <section aria-labelledby="discover-h" className="border-y border-line bg-white py-14 sm:py-20">
        <Container wide>
          <div className="max-w-2xl">
            <h2 id="discover-h" className="font-display text-[1.9rem] leading-tight text-heading">Where would you start?</h2>
            <p className="mt-3 text-muted">Pick your industry and the problem that costs you most. This is a rough pointer; the full assessment scores it properly.</p>
          </div>
          <div className="mt-8">
            <MiniAssessment industries={cat.industries.map((i) => ({ slug: i.slug, short: i.short }))} options={mergedOptions} />
          </div>
        </Container>
      </section>

      {/* What you can hold us to */}
      <section aria-labelledby="terms-h" className="py-14 sm:py-20">
        <Container wide>
          <h2 id="terms-h" className="max-w-2xl font-display text-[1.9rem] leading-tight text-heading">
            What you can hold us to
          </h2>
          <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <h3 className="border-b border-espresso pb-2 text-sm font-medium text-heading">We will</h3>
              <ul className="divide-y divide-line text-[0.97rem]">
                {[
                  "Agree one number per automation with you, and measure it before we start.",
                  "Name the engineer responsible for your automation. A person, not a ticket queue.",
                  "Send a monthly report: results against the starting point, incidents and costs.",
                  "Give you an off switch for every automation in your portal.",
                  "Keep a record of every step: what came in, what was decided, by what and by whom.",
                ].map((t) => (
                  <li key={t} className="py-3">{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="border-b border-espresso pb-2 text-sm font-medium text-heading">We won’t</h3>
              <ul className="divide-y divide-line text-[0.97rem]">
                {[
                  "Let AI decide amounts, tax or anything statutory. That is fixed rules, checked in code.",
                  "Message your customers or move money without approval, unless you switch that on.",
                  "Use your data to train AI models.",
                  "Claim certifications or partnerships we don’t have.",
                  "Publish client results we can’t back up. There are none yet, so there are none here.",
                ].map((t) => (
                  <li key={t} className="py-3">{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-6 text-sm text-muted">
            The technical detail (database isolation, access controls, how we handle data requests) is on the{" "}
            <Link href="/trust" className="text-brown underline decoration-brown/30 hover:decoration-brown">
              security and privacy page
            </Link>
            .
          </p>
        </Container>
      </section>

      {/* Industries */}
      <section aria-labelledby="industries-h" className="border-t border-line py-14 sm:py-16">
        <Container wide className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-16">
          <div>
            <h2 id="industries-h" className="font-display text-[1.9rem] leading-tight text-heading">By industry</h2>
            <p className="mt-3 text-muted">The common jobs in each sector, the systems they use and the rules that apply.</p>
          </div>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {cat.industries.map((i) => (
              <li key={i.slug} className="border-b border-line">
                <Link href={`/industries/${i.slug}`} className="flex items-baseline justify-between gap-3 py-2.5 text-[0.97rem] text-heading hover:text-brown">
                  {i.short}
                  <span aria-hidden className="text-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Questions + how to reach us */}
      <section aria-labelledby="faq-h" className="border-t border-line bg-sand py-14 sm:py-20">
        <Container wide className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <h2 id="faq-h" className="font-display text-[1.9rem] leading-tight text-heading">Questions people ask first</h2>
            <div className="mt-6 space-y-3 text-[0.97rem] leading-relaxed text-muted">
              <p>Still not sure whether this is for you? Talk to us. A consultant replies within one business day.</p>
              <p className="flex flex-wrap gap-x-5 gap-y-2">
                <Link href="/sessions" className="font-medium text-brown underline decoration-brown/30 hover:decoration-brown">
                  Book a call
                </Link>
                <Link href="/contact" className="font-medium text-brown underline decoration-brown/30 hover:decoration-brown">
                  Send a message
                </Link>
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="font-medium text-brown underline decoration-brown/30 hover:decoration-brown">
                    {contact.email}
                  </a>
                )}
                {contact.phone && <span>{contact.phone}</span>}
              </p>
            </div>
          </div>
          <Faqs items={faqs} />
        </Container>
      </section>
    </>
  );
}
