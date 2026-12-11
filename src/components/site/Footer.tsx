import Link from "next/link";
import { Wordmark } from "@/components/ui/Logo";
import type { SiteSettings } from "@/content/seed/settings";

export function Footer({ settings }: { settings: SiteSettings }) {
  const cols = [
    { title: "Work we do", links: [["/solutions", "All solutions"], ["/solutions/tax-compliance/etims-compliance-reconciliation", "eTIMS checks"], ["/solutions/payments-reconciliation/mpesa-bank-reconciliation", "M-Pesa reconciliation"], ["/solutions/customer-service/whatsapp-sales-support-agent", "WhatsApp agents"], ["/solutions/digital-transformation", "Digital transformation"], ["/solutions/custom-agents", "Custom systems"]] },
    { title: "Industries", links: [["/industries/healthcare", "Healthcare"], ["/industries/saccos-lenders", "SACCOs & lenders"], ["/industries/education", "Schools"], ["/industries/property-management", "Property"], ["/industries/retail-ecommerce", "Retail"], ["/industries", "All industries"]] },
    { title: "Before you buy", links: [["/assessment", "Free assessment"], ["/roi", "ROI calculators"], ["/pricing", "Pricing"], ["/templates", "Templates"], ["/integrations", "Integrations"], ["/resources", "Guides"]] },
    { title: "Elans", links: [["/about", "About"], ["/how-it-works", "How we work"], ["/trust", "Security & privacy"], ["/partners", "Partners"], ["/careers", "Careers"], ["/contact", "Contact"]] },
  ];
  return (
    <footer className="no-print border-t border-line bg-sand" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto max-w-[88rem] px-4 pb-28 pt-14 sm:px-6 md:pb-10 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="max-w-xs text-sm leading-relaxed text-muted">
            <Wordmark />
            <p className="mt-4">AI automation and digital transformation for businesses in Kenya and East Africa.</p>
            <p className="mt-3">
              {settings.address}
              {settings.email && (
                <>
                  <br />
                  <a href={`mailto:${settings.email}`} className="text-espresso underline decoration-espresso/30 hover:decoration-espresso">
                    {settings.email}
                  </a>
                </>
              )}
              {settings.phone && (
                <>
                  <br />
                  {settings.phone}
                </>
              )}
            </p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="text-sm font-medium text-heading">{c.title}</p>
              <ul className="mt-3 space-y-1.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-muted hover:text-espresso hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-5 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} Elans{settings.legalEntity ? ` · ${settings.legalEntity}` : ""}. Client data is never used to train AI models.
            {settings.odpcRegistration ? ` ODPC registration ${settings.odpcRegistration}.` : ""}
          </p>
          <ul className="flex flex-wrap gap-4">
            {[["/legal/privacy", "Privacy"], ["/legal/terms", "Terms"], ["/legal/cookies", "Cookies"], ["/legal/dpa", "Data processing"], ["/legal/acceptable-use", "Acceptable use"]].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="hover:text-espresso hover:underline">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function MobileCtaBar() {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 p-3 backdrop-blur md:hidden">
      <div className="flex gap-2">
        <Link href="/assessment" className="flex h-11 flex-1 items-center justify-center rounded-[3px] bg-brown text-sm font-medium text-on-brand">
          Free assessment
        </Link>
        <Link href="/sessions" className="flex h-11 flex-1 items-center justify-center rounded-[3px] bg-surface text-sm font-medium text-espresso ring-1 ring-inset ring-espresso/25">
          Book a call
        </Link>
      </div>
    </div>
  );
}
