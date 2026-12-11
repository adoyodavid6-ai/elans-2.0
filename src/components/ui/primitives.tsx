import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./Icon";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Container({ className, children, wide }: { className?: string; children: ReactNode; wide?: boolean }) {
  return <div className={cx("mx-auto w-full px-4 sm:px-6 lg:px-8", wide ? "max-w-[88rem]" : "max-w-7xl", className)}>{children}</div>;
}

export function Section({ className, children, tone = "default", id, labelledBy }: { className?: string; children: ReactNode; tone?: "default" | "sand" | "teal" | "dark" | "white"; id?: string; labelledBy?: string }) {
  const tones = { default: "", sand: "border-y border-line bg-sand", teal: "border-y border-line bg-sand", dark: "surface-brand text-muted", white: "bg-surface" };
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx("py-14 sm:py-20", tones[tone], className)}>
      {children}
    </section>
  );
}

export function Eyebrow({ children, className, tone = "default" }: { children: ReactNode; className?: string; tone?: "default" | "light" }) {
  return (
    <p className={cx("flex items-center gap-2.5 text-[0.82rem] font-medium", tone === "light" ? "text-white/80" : "text-muted", className)}>
      <span aria-hidden className={cx("h-px w-6", tone === "light" ? "bg-surface/50" : "bg-brown")} />
      {children}
    </p>
  );
}

export function Heading({ as: As = "h2", children, className, id, size = "lg" }: { as?: "h1" | "h2" | "h3"; children: ReactNode; className?: string; id?: string; size?: "xl" | "lg" | "md" | "sm" }) {
  const sizes = {
    xl: "text-[2.35rem] leading-[1.08] sm:text-5xl lg:text-[3.6rem]",
    lg: "text-[1.9rem] leading-[1.15] sm:text-[2.35rem]",
    md: "text-2xl leading-snug sm:text-[1.75rem]",
    sm: "text-xl leading-snug",
  };
  return (
    <As id={id} className={cx("font-display", sizes[size], className)}>
      {children}
    </As>
  );
}

export function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[1.075rem] leading-relaxed text-muted sm:text-lg", className)}>{children}</p>;
}

type Variant = "primary" | "secondary" | "ghost" | "light" | "outline-light" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-brown text-on-brand hover:bg-brown-hover",
  secondary: "bg-surface text-espresso ring-1 ring-inset ring-espresso/25 hover:ring-espresso/60",
  ghost: "text-espresso underline decoration-espresso/30 underline-offset-4 hover:decoration-espresso",
  light: "bg-bg text-espresso hover:bg-surface",
  "outline-light": "text-ivory ring-1 ring-inset ring-ivory/40 hover:bg-surface/10",
  danger: "bg-danger text-on-brand hover:opacity-90",
};
const sizes = { sm: "h-9 px-3 text-sm", md: "h-10 px-4 text-[0.95rem]", lg: "h-12 px-5 text-base" };

export function ButtonLink({ href, variant = "primary", size = "md", children, className, icon, ...rest }: { href: string; variant?: Variant; size?: keyof typeof sizes; children: ReactNode; className?: string; icon?: string } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={cx("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[3px] font-medium transition-colors", variants[variant], sizes[size], className)} {...rest}>
      {children}
      {icon && <Icon name={icon} size={18} />}
    </Link>
  );
}

export function Button({ variant = "primary", size = "md", children, className, icon, ...rest }: { variant?: Variant; size?: keyof typeof sizes; icon?: string } & ComponentProps<"button">) {
  return (
    <button className={cx("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[3px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55", variants[variant], sizes[size], className)} {...rest}>
      {children}
      {icon && <Icon name={icon} size={18} />}
    </button>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx("inline-flex items-center gap-1 font-medium text-brown underline decoration-brown/30 underline-offset-4 hover:decoration-brown", className)}>
      {children}
      <span aria-hidden>→</span>
    </Link>
  );
}

export function Card({ children, className, as: As = "div", interactive }: { children: ReactNode; className?: string; as?: "div" | "article" | "li"; interactive?: boolean }) {
  return (
    <As className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-6", interactive && "transition-colors hover:border-espresso/40", className)}>
      {children}
    </As>
  );
}

export function Pill({ children, className, tone = "sand" }: { children: ReactNode; className?: string; tone?: "sand" | "dark" | "copper" | "white" }) {
  const t = { sand: "bg-sand text-espresso", dark: "surface-brand text-ivory", copper: "bg-copper/15 text-copper-ink", white: "bg-surface text-espresso ring-1 ring-line" };
  return <span className={cx("inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-xs font-medium", t[tone], className)}>{children}</span>;
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <Icon name="chevron-right" size={14} className="opacity-50" />}
            {it.href && i < items.length - 1 ? (
              <Link href={it.href} className="hover:text-espresso hover:underline">
                {it.label}
              </Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined} className="text-espresso">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function CheckList({ items, className, tone = "default" }: { items: ReactNode[]; className?: string; tone?: "default" | "light" }) {
  return (
    <ul className={cx("space-y-2.5", className)}>
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden className={cx("mt-[0.7em] h-px w-3 shrink-0", tone === "light" ? "bg-surface/60" : "bg-brown")} />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

export function Callout({ tone = "info", title, children, className }: { tone?: "info" | "warning" | "success" | "danger" | "neutral"; title?: string; children: ReactNode; className?: string }) {
  const t = {
    info: "bg-info-bg text-info border-info/20",
    warning: "bg-warning-bg text-warning border-warning/25",
    success: "bg-success-bg text-success border-success/20",
    danger: "bg-danger-bg text-danger border-danger/20",
    neutral: "bg-surface-2 text-text border-line",
  };
  const icon = { info: "info", warning: "alert", success: "check", danger: "alert", neutral: "info" }[tone];
  return (
    <div role={tone === "danger" ? "alert" : undefined} className={cx("flex gap-3 rounded-[3px] border p-4 text-sm", t[tone], className)}>
      <Icon name={icon} size={18} className="mt-0.5 shrink-0" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-[0.92rem] leading-relaxed [&_a]:underline">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-[3px] border border-line bg-surface p-4", className)}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1.5 font-mono text-2xl font-medium text-heading tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-6 py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sand text-brown">
        <Icon name={icon} />
      </span>
      <p className="mt-4 font-semibold text-heading">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Faqs({ items, className }: { items: { q: string; a: string }[]; className?: string }) {
  return (
    <div className={cx("divide-y divide-line border-y border-line", className)}>
      {items.map((f, i) => (
        <details key={i} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-medium text-heading">
            {f.q}
            <span aria-hidden className="mt-0.5 shrink-0 font-mono text-muted group-open:hidden">+</span>
            <span aria-hidden className="mt-0.5 hidden shrink-0 font-mono text-muted group-open:inline">−</span>
          </summary>
          <p className="mt-2 max-w-[68ch] leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
