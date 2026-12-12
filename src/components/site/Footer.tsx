import Link from "next/link";
import { Wordmark } from "@/components/ui/Logo";
import { LEGAL, LEGAL_ORDER, LEGAL_VERSION } from "@/content/seed/legal";
import type { SiteSettings } from "@/content/seed/settings";

export function Footer({ settings }: { settings: SiteSettings }) {
  const cols = [
    {
      title: "Departments",
      links: [
        ["/solutions/finance-accounting", "Finance"],
        ["/solutions/customer-service", "Sales & service"],
        ["/solutions/inventory-supply", "Operations"],
        ["/solutions/hr-recruitment", "People & HR"],
        ["/solutions/business-intelligence", "Reporting"],
        ["/solutions", "All solutions"],
      ],
    },
    {
      title: "Industries",
      links: [
        ["/industries/healthcare", "Healthcare"],
        ["/industries/saccos-lenders", "SACCOs & lenders"],
        ["/industries/education", "Schools"],
        ["/industries/property-management", "Property"],
        ["/industries/retail-ecommerce", "Retail"],
        ["/industries", "All industries"],
      ],
    },
    {
      title: "Before you buy",
      links: [
        ["/assessment", "Free assessment"],
        ["/roi", "ROI calculators"],
        ["/pricing", "Pricing"],
        ["/templates", "Templates"],
        ["/integrations", "Integrations"],
        ["/resources", "Guides"],
      ],
    },
    {
      title: "Elans",
      links: [
        ["/about", "About"],
        ["/how-it-works", "How we work"],
        ["/trust", "Security & privacy"],
        ["/partners", "Partners"],
        ["/careers", "Careers"],
        ["/contact", "Contact"],
      ],
    },
    {
      title: "Legal",
      links: [
        ["/legal", "Legal centre"],
        ...LEGAL_ORDER.map((k) => [`/legal/${k}`, LEGAL[k].title]),
      ],
    },
  ];
  return (
    <footer
      className="no-print bg-[#0B1A33] text-[#C8D3E3] [--heading:#fff] [--text-muted:#9FB0C8] [--espresso:#fff] [--border:rgba(255,255,255,.12)]"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto max-w-[84rem] px-4 pb-28 pt-16 sm:px-6 md:pb-10 lg:px-8">
        <div className="mb-14 flex flex-col items-start justify-between gap-6 border-b border-white/10 pb-14 lg:flex-row lg:items-end">
          <p className="max-w-[18ch] text-[2.2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[3rem]">
            Automation that runs the whole organisation.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/assessment"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#14B8A6] px-6 font-medium text-[#04211E] hover:bg-[#2DD4BF]"
            >
              Free assessment
            </Link>
            <Link
              href="/sessions"
              className="inline-flex h-12 items-center justify-center rounded-full px-6 font-medium text-white ring-1 ring-white/30 hover:ring-white"
            >
              Book a call
            </Link>
          </div>
        </div>
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[1.3fr_repeat(5,1fr)]">
          <div className="max-w-xs text-sm leading-relaxed text-muted">
            <Wordmark tone="light" />
            <p className="mt-4">
              AI automation and digital transformation for businesses in Kenya
              and East Africa.
            </p>
            <p className="mt-3">
              {settings.address}
              {settings.email && (
                <>
                  <br />
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-espresso underline decoration-espresso/30 hover:decoration-espresso"
                  >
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
                    <Link
                      href={href}
                      className="text-sm text-muted hover:text-espresso hover:underline"
                    >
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
            © {new Date().getFullYear()} Elans
            {settings.legalEntity ? ` · ${settings.legalEntity}` : ""}. Client
            data is never used to train AI models.
            {settings.odpcRegistration
              ? ` ODPC registration ${settings.odpcRegistration}.`
              : ""}
          </p>
          <p className="max-w-[60ch] md:text-right">
            Use of this website and our services is governed by our{" "}
            <Link href="/legal/terms" className="underline hover:text-espresso">
              Terms of Service
            </Link>
            , which include the Privacy Notice, Cookie Notice, Data Processing
            Agreement and Acceptable Use Policy (legal set v{LEGAL_VERSION}).
          </p>
        </div>
      </div>
    </footer>
  );
}

export function MobileCtaBar() {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 p-3 backdrop-blur md:hidden">
      <div className="flex gap-2">
        <Link
          href="/assessment"
          className="flex h-11 flex-1 items-center justify-center rounded-full bg-brown text-sm font-medium text-on-brand"
        >
          Free assessment
        </Link>
        <Link
          href="/sessions"
          className="flex h-11 flex-1 items-center justify-center rounded-full bg-surface text-sm font-medium text-espresso ring-1 ring-inset ring-espresso/25"
        >
          Book a call
        </Link>
      </div>
    </div>
  );
}
