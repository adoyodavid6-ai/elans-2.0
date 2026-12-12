import type { Metadata } from "next";
import { Container, Eyebrow, Section, Callout } from "@/components/ui/primitives";
import { LogoMark } from "@/components/ui/Logo";
import { PageHeader } from "@/components/site/PageHeader";
import { StatusBadge, IntegrationBadge, IllustrativeTag } from "@/components/ui/Status";
import { Button } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Brand & design system", robots: { index: false, follow: false } };

const COLOURS = [
  ["--espresso", "#06122B", "Deepest wine: headings, dark sections"],
  ["--brown", "#0F766E", "Brand wine: primary buttons, key panels"],
  ["--copper", "#C25B80", "Rose accent: large text and UI only (4.0:1 on #FCFCFC)"],
  ["--copper-ink", "#8C1D47", "Small accent text and links (8.6:1)"],
  ["--ivory", "#FCFCFC", "Page background"],
  ["--sand", "#CCFBF1", "Wine tint: panels, soft sections"],
  ["--graphite", "#242424", "Body text"],
];

export default function Brand() {
  return (
    <>
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "Brand" }]} eyebrow="Brand" title="Brand & design system" lead="Logo, typography, colour tokens and core components. This page is not indexed." />
      <Section className="pt-10">
        <Container className="space-y-16">
          <section>
            <Eyebrow>Logo: Forward stack</Eyebrow>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              <div className="border-t border-espresso/70 pt-4">
                <div className="flex items-end gap-5">
                  <LogoMark size={96} title="Elans logo" />
                  <LogoMark size={32} />
                  <LogoMark size={16} />
                </div>
                <p className="mt-4 text-sm text-muted">Mark and favicon sizes.</p>
              </div>
              <div className="border-t border-espresso/70 pt-4">
                <div className="flex items-center gap-2.5">
                  <LogoMark size={32} />
                  <span className="font-display text-2xl text-espresso">Elans</span>
                </div>
                <div className="mt-4 flex items-center gap-2.5 rounded-xl surface-brand p-3">
                  <LogoMark size={28} onBrand />
                  <span className="font-display text-xl text-ivory">Elans</span>
                </div>
              </div>
              <div className="border-t border-espresso/70 pt-4">
                <p className="font-semibold text-heading">Three stacked bars form an E; a chevron moves it forward.</p>
                <p className="mt-1 text-sm text-muted">Work flowing onward, automated. Midnight navy circle, teal bars, white chevron. On dark surfaces the circle gets a faint white ring.</p>
              </div>
            </div>
            <Callout tone="info" className="mt-6">An original drawing created for Elans. A trademark search is recommended before registering it.</Callout>
          </section>

          <section>
            <Eyebrow>Typography</Eyebrow>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="border-t border-espresso/70 pt-4">
                <p className="text-xs font-medium text-muted">Source Serif 4 (headings) + IBM Plex Sans (body) + IBM Plex Mono (figures)</p>
                <p className="mt-4 font-display text-4xl text-espresso">Intelligent Systems. Measurable Results.</p>
                <p className="mt-3 text-[1.05rem] leading-relaxed">Elans finds where your business leaks time, cash and customers, and builds the systems to fix it. Plex Sans stays clear on low-end Android screens; the serif is kept for headings only.</p>
              </div>
              <div className="border-t border-espresso/70 pt-4">
                <p className="text-xs font-medium text-muted">Scale and usage</p>
                <ul className="mt-4 space-y-2">
                  <li className="font-display text-3xl text-espresso">Headings · Serif, weight 560</li>
                  <li className="text-lg font-semibold text-heading">Subheadings · Plex Sans Medium 500</li>
                  <li className="text-base">Body · Regular 400, 1.6 line height</li>
                  <li className="text-sm text-muted">Labels · small, sentence case, after a short wine rule</li>
                  <li className="font-mono text-base">Prices · KES 1,250,000 · 98.6%</li>
                </ul>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">Open-source (SIL Open Font Licence) and self-hosted: no licence fees and no third-party font requests. It replaces Plus Jakarta Sans (D-053).</p>
          </section>

          <section>
            <Eyebrow>Colour tokens</Eyebrow>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COLOURS.map(([t, hex, use]) => (
                <li key={t} className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="h-20" style={{ background: hex }} />
                  <div className="p-3 text-sm">
                    <p className="font-mono text-xs">{t} · {hex}</p>
                    <p className="mt-1 text-muted">{use}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <Eyebrow>Components</Eyebrow>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <StatusBadge status="live" />
              <StatusBadge status="pilot" />
              <StatusBadge status="planned" />
              <StatusBadge status="custom" />
              <IntegrationBadge status="supported" />
              <IntegrationBadge status="planned" />
              <IntegrationBadge status="custom_assessment" />
              <IllustrativeTag />
            </div>
          </section>
        </Container>
      </Section>
    </>
  );
}
