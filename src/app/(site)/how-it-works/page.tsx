import type { Metadata } from "next";
import { method } from "@/content/seed/method";
import { ButtonLink, Container, Eyebrow, Section } from "@/components/ui/primitives";
import { PageHeader } from "@/components/site/PageHeader";
import { FinalCta } from "@/components/site/FinalCta";

export const metadata: Metadata = { title: "How it works: the Elans Method", description: "Discover, Diagnose, Design, Build, Prove, Run: how Elans delivers AI automation with a measured baseline, approval gates, a supervised Prove period and monthly reporting.", alternates: { canonical: "/how-it-works" } };

export default function HowItWorks() {
  return (
    <>
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "How It Works" }]} eyebrow="How we work" title="How a project runs" lead="Every project goes through the same six stages. We measure how things work today before we build anything, we watch the new system closely before handing it over, and we report on it every month after that." actions={<><ButtonLink href="/assessment" icon="arrow-right">Start with Discover</ButtonLink><ButtonLink href="/sessions" variant="secondary">Book a Strategy Session</ButtonLink></>} />
      <Section className="pt-12">
        <Container>
          <ol className="border-t-2 border-espresso">
            {method.map((m, i) => (
              <li key={m.key} className="grid gap-4 border-b border-line py-8 md:grid-cols-[3rem_1fr_1.2fr] md:gap-8">
                <span className="font-mono text-sm text-muted">0{i + 1}</span>
                <div>
                  <h2 className="font-display text-2xl">{m.name}</h2>
                  <p className="mt-1 text-sm text-muted">{m.duration}</p>
                  <p className="mt-3">{m.summary}</p>
                </div>
                <div>
                  <ul className="space-y-1.5 text-sm text-muted">
                    {m.detail.map((d) => <li key={d}>– {d}</li>)}
                  </ul>
                  <p className="mt-4 text-sm">
                    <span className="text-muted">You get: </span>
                    <span className="font-medium text-heading">{m.output}</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
      <Section tone="sand" labelledBy="principles-h">
        <Container>
          <Eyebrow>Engineering principles</Eyebrow>
          <h2 id="principles-h" className="mt-2 font-display text-3xl">Rules we build by</h2>
          <dl className="mt-8 grid border-t border-line md:grid-cols-2 md:gap-x-12">
            {[
              ["layers", "Rules for money, AI for language", "Money, tax, statutory calculations, approvals and permissions run as deterministic code. AI reads, classifies, summarises and drafts."],
              ["shield", "Approval gates by default", "Irreversible, financial, filing and customer-facing actions wait for a person unless you opt in to autonomy for that action type."],
              ["target", "Confidence thresholds", "Every AI output carries a confidence score. Below the threshold it goes to a review queue, never straight through."],
              ["check", "Evaluation sets", "Each solution has a test set built from your real examples, run on every prompt or model change."],
              ["doc", "Full audit trail", "Input hash, output, model, prompt version and reviewer are recorded for every step."],
              ["lock", "Prompt-injection defences", "Customer messages and documents are treated as data, never instructions. Each agent has an allow-list of tools."],
              ["power", "Kill switches", "Per automation and per account, available to you in the portal."],
              ["money", "Cost meters and budgets", "Per-client usage metering with budgets and alerts, so costs never surprise you."],
              ["route", "Idempotency and retries", "Duplicate events are detected; failed steps retry with backoff, then raise an incident."],
            ].map(([, t, b]) => (
              <div key={t} className="border-b border-line py-5">
                <dt className="font-medium text-heading">{t}</dt>
                <dd className="mt-1 text-sm text-muted">{b}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </Section>
      <FinalCta />
    </>
  );
}
