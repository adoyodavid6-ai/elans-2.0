/**
 * The Elans mark: "Forward stack" (D-058). Three stacked bars form an E and a chevron moves it forward:
 * work flowing onward, automated. Chosen by the owner on 2026-12-12; replaces the tree concepts.
 * The same drawing is used for /icon.svg, the favicon, the app icons and the link-sharing image.
 */
const NAVY = "#0B1A33";
const TEAL = "#14B8A6";
const TEAL_LIGHT = "#99F6E4";

export function LogoMark({ size = 32, title, onBrand = false }: { size?: number; title?: string; onBrand?: boolean }) {
  const label = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" {...label}>
      {/* On dark surfaces a faint ring keeps the circle's edge visible. */}
      <circle cx="24" cy="24" r={onBrand ? 23.25 : 24} fill={NAVY} stroke={onBrand ? "#FFFFFF" : "none"} strokeOpacity={0.22} strokeWidth={onBrand ? 1.5 : 0} />
      <rect x="12" y="13" width="17" height="5" rx="2.5" fill={TEAL} />
      <rect x="12" y="21.5" width="12" height="5" rx="2.5" fill={TEAL_LIGHT} />
      <rect x="12" y="30" width="17" height="5" rx="2.5" fill={TEAL} />
      <path d="M31 17l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Kept so existing imports keep working. */
export const TreeMark = LogoMark;

export function Wordmark({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={30} onBrand={tone === "light"} />
      <span className={`font-display text-[1.3rem] font-bold tracking-[-0.03em] ${tone === "light" ? "text-ivory" : "text-espresso"}`}>
        Elans
      </span>
    </span>
  );
}
