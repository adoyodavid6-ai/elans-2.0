import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogue } from "@/lib/content";
import { JsonLd, organisationLd } from "@/components/site/JsonLd";
import { PhotoSlot } from "@/components/site/home/PhotoSlot";
import { PortalDemo } from "@/components/site/home/PortalDemo";
import { DepartmentCarousel } from "@/components/site/home/DepartmentCarousel";
import { SavingsCalculator } from "@/components/site/home/SavingsCalculator";
import { StageCarousel } from "@/components/site/home/StageCarousel";
import { HOME_FAQS } from "@/components/site/home/data";

export const metadata: Metadata = {
  title: { absolute: "Elans · Automation for every department" },
  description:
    "Finance, sales, operations, HR, procurement, compliance and reporting, connected on one platform. Elans designs, builds and runs the workflows, and a person approves anything that matters.",
  alternates: { canonical: "/" },
};
export const revalidate = 60;

const wrap = "mx-auto w-full max-w-[84rem] px-4 sm:px-6 lg:px-8";
const pillDark =
  "inline-flex h-12 items-center justify-center rounded-full bg-heading px-6 text-[0.95rem] font-medium text-white transition hover:bg-[#13284A]";
const pillTeal =
  "inline-flex h-12 items-center justify-center rounded-full bg-brown px-6 text-[0.95rem] font-medium text-on-brand transition hover:bg-brown-hover";
const pillLine =
  "inline-flex h-12 items-center justify-center rounded-full bg-surface px-6 text-[0.95rem] font-medium text-heading ring-1 ring-line transition hover:ring-heading/40";

const FEATURES = [
  {
    slot: "feature-finance" as const,
    eyebrow: "Finance",
    title: "Month-end without the late nights",
    body: "Invoices read, matched and coded; reconciliations prepared; anything over your limit waits for approval.",
    href: "/solutions/finance-accounting",
  },
  {
    slot: "feature-service" as const,
    eyebrow: "Sales & service",
    title: "Every enquiry answered in minutes",
    body: "WhatsApp, web, email and phone answered from your own price list and policies, with follow-ups that never slip.",
    href: "/solutions/customer-service",
  },
  {
    slot: "feature-approvals" as const,
    eyebrow: "Approvals",
    title: "You stay in charge of what matters",
    body: "Money, tax and customer-facing actions run as fixed rules and wait for a named person. Every step is logged.",
    href: "/trust",
  },
];

export default async function Home() {
  const cat = await getCatalogue();
  const solutionCount = cat.solutions.length;
  return (
    <>
      <JsonLd data={organisationLd(cat.settings)} />

      {/* Hero */}
      <section className="pb-16 pt-14 sm:pt-20">
        <div className={`${wrap} text-center`}>
          <p className="text-sm font-medium text-copper-ink">
            AI automation &amp; digital transformation · Kenya and East Africa
          </p>
          <h1 className="mx-auto mt-5 max-w-[16ch] text-[2.9rem] font-semibold leading-[1.02] tracking-[-0.035em] text-heading sm:text-[4.4rem] lg:text-[5.4rem]">
            Automation for the whole organisation
          </h1>
          <p className="mx-auto mt-6 max-w-[54ch] text-lg leading-relaxed text-muted">
            Finance, sales, operations, HR, procurement, compliance and
            reporting on one platform. We design, build and run the workflows. A
            person approves anything that matters.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/assessment" className={pillTeal}>
              Take the free assessment
            </Link>
            <Link href="/sessions" className={pillDark}>
              Book a 30-minute call
            </Link>
          </div>
        </div>
        <div className={`${wrap} mt-14`}>
          <PortalDemo />
        </div>
      </section>

      {/* Statement */}
      <section className="py-16 sm:py-24">
        <div className={`${wrap} text-center`}>
          <h2 className="mx-auto max-w-[22ch] text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3.4rem]">
            Intelligent automation, built around how you already work
          </h2>
          <p className="mx-auto mt-5 max-w-[52ch] text-lg text-muted">
            We connect the systems you already use and take the repetitive work
            off your people, department by department.
          </p>
        </div>
        <div className={`${wrap} mt-12 grid gap-5 md:grid-cols-3`}>
          {FEATURES.map((f) => (
            <Link key={f.slot} href={f.href} className="group flex flex-col">
              <PhotoSlot
                slot={f.slot}
                className="aspect-[4/3]"
                sizes="(min-width: 768px) 33vw, 100vw"
              />
              <p className="mt-5 text-sm font-medium text-copper-ink">
                {f.eyebrow}
              </p>
              <h3 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-heading group-hover:underline group-hover:decoration-heading/30 group-hover:underline-offset-4">
                {f.title}
              </h3>
              <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
            </Link>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/solutions" className={pillLine}>
            Explore all {solutionCount} solutions
          </Link>
        </div>
      </section>

      {/* Departments */}
      <section className="py-16 sm:py-24" id="departments">
        <div className={`${wrap} text-center`}>
          <h2 className="text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3.4rem]">
            One platform. Every department.
          </h2>
          <p className="mx-auto mt-4 max-w-[50ch] text-lg text-muted">
            Pick a department and watch one of its workflows run, step by step.
          </p>
        </div>
        <div className={`${wrap} mt-10`}>
          <DepartmentCarousel />
        </div>
      </section>

      {/* Split: supervised by people */}
      <section className="py-16 sm:py-24">
        <div className={wrap}>
          <div className="grid items-center gap-8 overflow-hidden rounded-[28px] bg-surface p-4 ring-1 ring-line lg:grid-cols-2 lg:gap-0 lg:p-0">
            <PhotoSlot
              slot="split-people"
              className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[520px] lg:rounded-none"
              sizes="(min-width: 1024px) 50vw, 100vw"
            />
            <div className="px-3 pb-6 lg:px-14 lg:py-14">
              <p className="text-sm font-medium text-copper-ink">
                Supervised by people
              </p>
              <h2 className="mt-3 text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-heading sm:text-[2.8rem]">
                AI does the reading. Rules handle the money. You approve.
              </h2>
              <ul className="mt-7 space-y-4">
                {[
                  [
                    "Fixed rules for money and tax",
                    "Calculations, thresholds and postings never depend on a language model.",
                  ],
                  [
                    "A named person approves",
                    "Anything financial, irreversible or customer-facing waits in your portal.",
                  ],
                  [
                    "Everything is logged",
                    "Every step, input and decision is recorded for audit.",
                  ],
                  [
                    "A kill switch you control",
                    "Pause any automation from your portal, at any time.",
                  ],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <span
                      className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brown text-[11px] text-on-brand"
                      aria-hidden
                    >
                      ✓
                    </span>
                    <span>
                      <b className="font-medium text-heading">{t}.</b>{" "}
                      <span className="text-muted">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/trust" className={`${pillDark} mt-8`}>
                How we keep it safe
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Calculator */}
      <section className="py-16 sm:py-24" id="calculator">
        <div className={`${wrap} text-center`}>
          <h2 className="text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3.4rem]">
            What could you hand back?
          </h2>
          <p className="mx-auto mt-4 max-w-[50ch] text-lg text-muted">
            Move the sliders to estimate the admin time automation could free up
            each month.
          </p>
        </div>
        <div className={`${wrap} mt-10`}>
          <SavingsCalculator />
        </div>
      </section>

      {/* Stages */}
      <section className="py-16 sm:py-24" id="how">
        <div className={`${wrap} flex flex-col items-center text-center`}>
          <h2 className="text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3.4rem]">
            From first call to running
          </h2>
          <p className="mx-auto mt-4 max-w-[52ch] text-lg text-muted">
            Six stages, one agreed number, and nothing goes live until it has
            proved itself on your real work.
          </p>
        </div>
        <div className={`${wrap} mt-10`}>
          <StageCarousel />
        </div>
      </section>

      {/* Photo band */}
      <section className="py-8 sm:py-12">
        <div className={wrap}>
          <PhotoSlot
            slot="band-demo"
            tone="dark"
            className="aspect-[4/5] sm:aspect-[21/9]"
            sizes="100vw"
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <h2 className="max-w-[18ch] text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[3.6rem]">
                See it working on your own processes
              </h2>
              <p className="mt-4 max-w-[44ch] text-[#C8D3E3]">
                A 30-minute call: you describe the work, we show you how it
                would run and what it would cost.
              </p>
              <Link
                href="/sessions"
                className="mt-7 inline-flex h-12 items-center rounded-full bg-white px-6 font-medium text-heading hover:bg-[#E6FFFA]"
              >
                Book a call
              </Link>
            </div>
          </PhotoSlot>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 sm:py-24" id="faq">
        <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.4fr]`}>
          <div>
            <h2 className="text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3.4rem]">
              Have questions?
            </h2>
            <p className="mt-4 max-w-[36ch] text-lg text-muted">
              Straight answers. If yours isn&apos;t here, ask us directly.
            </p>
            <Link href="/contact" className={`${pillLine} mt-7`}>
              Contact us
            </Link>
          </div>
          <div className="divide-y divide-line rounded-[22px] bg-surface px-6 ring-1 ring-line sm:px-8">
            {HOME_FAQS.map(([q, a]) => (
              <details
                key={q}
                className="group py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium text-heading">
                  {q}
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-heading transition group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-[62ch] leading-relaxed text-muted">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="pb-20 pt-8 sm:pb-28">
        <div className={wrap}>
          <PhotoSlot
            slot="closing"
            tone="dark"
            className="aspect-[4/5] sm:aspect-[21/9]"
            sizes="100vw"
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <h2 className="max-w-[16ch] text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-[4.2rem]">
                Start with one department. Grow from there.
              </h2>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/assessment"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#14B8A6] px-6 font-medium text-[#04211E] hover:bg-[#2DD4BF]"
                >
                  Take the free assessment
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-12 items-center justify-center rounded-full px-6 font-medium text-white ring-1 ring-white/40 hover:ring-white"
                >
                  See pricing
                </Link>
              </div>
            </div>
          </PhotoSlot>
        </div>
      </section>
    </>
  );
}
