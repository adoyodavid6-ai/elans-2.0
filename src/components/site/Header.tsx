"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

export interface MenuLink {
  href: string;
  label: string;
  hint?: string;
}
export interface MenuGroup {
  title: string;
  links: MenuLink[];
}
export interface MegaMenu {
  key: string;
  label: string;
  href: string;
  groups: MenuGroup[];
  feature?: { title: string; body: string; href: string; cta: string };
}

export function Header({ menus }: { menus: MegaMenu[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node))
        setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
  }, [mobile]);

  // One plain bar (D-053): three catalogue menus, a few direct links, client login and one call to action.
  const dropdowns = menus.filter((m) => m.key !== "company");
  const simple = [
    { href: "/pricing", label: "Pricing" },
    { href: "/how-it-works", label: "How we work" },
    { href: "/about", label: "About" },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/70 bg-bg/90 backdrop-blur-md">
      <div className="hidden bg-heading text-white sm:block">
        <p className="mx-auto max-w-[84rem] px-4 py-2 text-center text-[0.82rem] sm:px-6 lg:px-8">
          Not sure where automation pays back first?{" "}
          <Link
            href="/assessment"
            className="font-medium text-[#5EEAD4] underline decoration-[#5EEAD4]/40 underline-offset-4 hover:decoration-[#5EEAD4]"
          >
            Take the free 10-minute assessment →
          </Link>
        </p>
      </div>
      <div className="relative mx-auto flex h-16 max-w-[84rem] items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Elans home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav
          ref={navRef}
          aria-label="Primary"
          className="hidden flex-1 lg:block"
        >
          <ul className="flex items-center gap-0.5 text-[0.94rem]">
            {dropdowns.map((m) => (
              <li key={m.key}>
                <button
                  type="button"
                  aria-expanded={open === m.key}
                  aria-controls={`menu-${m.key}`}
                  onClick={() => setOpen(open === m.key ? null : m.key)}
                  className={cx(
                    "flex items-center gap-1 whitespace-nowrap px-2.5 py-2 text-espresso hover:text-brown",
                    (open === m.key || pathname.startsWith(m.href)) &&
                      "text-brown",
                  )}
                >
                  {m.label}
                  <Icon
                    name="chevron-down"
                    size={14}
                    className={cx(
                      "opacity-60 transition",
                      open === m.key && "rotate-180",
                    )}
                  />
                </button>
                {open === m.key && <MegaPanel menu={m} />}
              </li>
            ))}
            {simple.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={
                    pathname.startsWith(l.href) ? "page" : undefined
                  }
                  className={cx(
                    "block whitespace-nowrap px-2.5 py-2 text-espresso hover:text-brown",
                    pathname.startsWith(l.href) &&
                      "text-brown underline decoration-brown/40 underline-offset-[6px]",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link
            href="/portal/login"
            className="hidden whitespace-nowrap px-2 py-2 text-[0.94rem] text-espresso hover:text-brown sm:block"
          >
            Client login
          </Link>
          <Link
            href="/sessions"
            className="hidden h-10 items-center whitespace-nowrap rounded-full bg-heading px-4 text-sm font-medium text-white hover:bg-[#13284A] md:inline-flex"
          >
            Book a call
          </Link>
          <Link
            href="/assessment"
            className="hidden h-10 items-center whitespace-nowrap rounded-full bg-brown px-4 text-sm font-medium text-on-brand hover:bg-brown-hover xl:inline-flex"
          >
            Free assessment
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center text-espresso lg:hidden"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            aria-controls="mobile-menu"
            onClick={() => setMobile(!mobile)}
          >
            <Icon name={mobile ? "x" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {mobile && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 bottom-0 top-16 sm:top-[100px] z-40 overflow-y-auto bg-bg px-4 pb-28 pt-4 lg:hidden"
        >
          <nav aria-label="Mobile">
            {menus.map((m) => (
              <details key={m.key} className="group border-b border-line py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-lg text-espresso">
                  {m.label}
                  <Icon
                    name="chevron-down"
                    className="transition group-open:rotate-180"
                  />
                </summary>
                <div className="space-y-4 pb-4">
                  {m.groups.map((g) => (
                    <div key={g.title}>
                      <p className="mb-1 text-xs font-medium text-muted">
                        {g.title}
                      </p>
                      <ul className="grid grid-cols-1 gap-0.5">
                        {g.links.map((l) => (
                          <li key={l.href}>
                            <Link
                              href={l.href}
                              className="block px-2 py-2 text-[0.95rem] text-text hover:text-brown"
                            >
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <Link
                    href={m.href}
                    className="inline-flex items-center gap-1 px-2 text-sm font-medium text-brown"
                  >
                    View all <Icon name="arrow-right" size={14} />
                  </Link>
                </div>
              </details>
            ))}
            {[
              ...simple,
              { href: "/resources", label: "Resources" },
              { href: "/contact", label: "Contact" },
              { href: "/assessment", label: "Free assessment" },
              { href: "/roi", label: "ROI calculators" },
              { href: "/integrations", label: "Integrations" },
              { href: "/trust", label: "Trust & security" },
              { href: "/partners", label: "Partners" },
              { href: "/sessions", label: "Book a call" },
              { href: "/portal/login", label: "Client login" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="block border-b border-line py-3.5 text-lg text-espresso"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

function MegaPanel({ menu }: { menu: MegaMenu }) {
  return (
    <div
      id={`menu-${menu.key}`}
      className="absolute inset-x-4 top-full z-50 mx-auto mt-2 max-w-[64rem] rounded-[20px] border border-line bg-surface px-6 pb-5 pt-5 shadow-[var(--shadow-lift)] sm:inset-x-6 lg:inset-x-8"
      role="region"
      aria-label={`${menu.label} menu`}
    >
      <div
        className="grid gap-8"
        style={{
          gridTemplateColumns: menu.feature
            ? "repeat(3, minmax(0,1fr)) 14rem"
            : "repeat(3, minmax(0,1fr))",
        }}
      >
        {menu.groups.map((g) => (
          <div key={g.title}>
            <p className="mb-2 border-b border-line pb-2 text-xs font-medium text-muted">
              {g.title}
            </p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="block py-1 text-[0.92rem] text-espresso hover:text-brown hover:underline"
                  >
                    {l.label}
                    {l.hint && (
                      <span className="block text-xs text-muted">{l.hint}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {menu.feature && (
          <div className="border-l border-line pl-6">
            <p className="font-display text-lg leading-snug text-heading">
              {menu.feature.title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {menu.feature.body}
            </p>
            <Link
              href={menu.feature.href}
              className="mt-3 inline-block text-sm font-medium text-brown underline decoration-brown/30 underline-offset-4 hover:decoration-brown"
            >
              {menu.feature.cta} →
            </Link>
          </div>
        )}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-sm">
        <Link
          href={menu.href}
          className="font-medium text-brown hover:underline"
        >
          All {menu.label.toLowerCase()} →
        </Link>
        {menu.key === "solutions" && (
          <Link
            href="/solutions#search"
            className="inline-flex items-center gap-1.5 text-muted hover:text-espresso"
          >
            <Icon name="search" size={14} /> Search the catalogue
          </Link>
        )}
      </div>
    </div>
  );
}
