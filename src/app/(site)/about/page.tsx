import type { Metadata } from "next";
import { getCatalogue } from "@/lib/content";
import { Container, Eyebrow, Section } from "@/components/ui/primitives";
import { PageHeader } from "@/components/site/PageHeader";
import { FinalCta } from "@/components/site/FinalCta";

export const revalidate = 300;
export const metadata: Metadata = { title: "About Elans", description: "Elans is an AI automation and digital transformation company launching in Nairobi, Kenya, serving East Africa and international clients. We find operational gaps and build accountable systems to close them.", alternates: { canonical: "/about" } };

export default async function About() {
  const cat = await getCatalogue();
  return (
    <>
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "About" }]} eyebrow="About" title="About Elans" lead={cat.settings.marketScope} />
      <Section className="pt-12">
        <Container className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div className="prose-elans max-w-none text-[1.05rem]">
            <p>Elans builds automation and digital systems for businesses in Kenya and East Africa. We look for the places where a business loses time, cash or customers to manual work, build something that fixes it, and keep it running. Each system we build is measured against one number we agree with you before we start.</p>
            <h2>Why we started</h2>
            <p>Large companies are adopting AI much faster than the small and mid-sized businesses that employ most people. The reasons are cost, skills, complexity and worry about data protection. Self-serve tools don&apos;t remove those problems. Having someone design, build, test and run the system for you does.</p>
            <h2>How we work differently</h2>
            <ul>
              <li><strong>We measure.</strong> One agreed number per automation, a baseline taken before we build, and a named engineer responsible for it.</li>
              <li><strong>We start from Kenyan reality.</strong> eTIMS, M-Pesa, SHA claims, customers who switch between English and Swahili, and businesses that run on WhatsApp.</li>
              <li><strong>We fix the foundations first.</strong> If paper, spreadsheets or an old system are the real problem, we sort that out before automating anything on top.</li>
              <li><strong>We say what&apos;s real.</strong> Every solution on this site shows whether it is live, in pilot or planned. Examples are labelled as examples. We don&apos;t claim certifications we don&apos;t hold.</li>
            </ul>
            <h2>The name</h2>
            <p>Elans grew out of two earlier ventures, LassElans and La Mada, which worked on operations agents and marketing. Elans now does only automation and digital transformation. The logo is a tree: the roots are the systems, the trunk is the platform, and the canopy is the business it supports.</p>
          </div>
          <aside className="space-y-10 text-sm">
            <div>
              <Eyebrow>How the work is organised</Eyebrow>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                {cat.divisions.map((d) => (
                  <div key={d.key} className="py-3">
                    <dt className="font-medium text-heading">{d.name}</dt>
                    <dd className="text-muted">{d.tagline}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <Eyebrow>Company details</Eyebrow>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                <div className="py-3"><dt className="text-muted">Based in</dt><dd className="text-heading">{cat.settings.address}</dd></div>
                <div className="py-3"><dt className="text-muted">Legal entity</dt><dd className="text-heading">{cat.settings.legalEntity || "Published on registration"}</dd></div>
                <div className="py-3"><dt className="text-muted">Currency</dt><dd className="text-heading">KES by default; international quotes in your currency</dd></div>
              </dl>
            </div>
          </aside>
        </Container>
      </Section>
      <FinalCta />
    </>
  );
}
