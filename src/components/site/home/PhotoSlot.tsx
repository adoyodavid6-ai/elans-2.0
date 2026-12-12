import Image from "next/image";
import {
  PHOTOS,
  type PhotoSlotKey,
  type PhotoSlotSpec,
} from "@/content/photos";
import { cx } from "@/components/ui/primitives";

/**
 * A large rounded image panel. Shows the real photo when one is configured in content/photos.ts;
 * until then, a calm navy/teal placeholder marked "Photo to come" (D-056).
 */
export function PhotoSlot({
  slot,
  className,
  children,
  priority,
  sizes = "100vw",
  tone = "dark",
}: {
  slot: PhotoSlotKey;
  className?: string;
  children?: React.ReactNode;
  priority?: boolean;
  sizes?: string;
  tone?: "dark" | "light";
}) {
  const spec: PhotoSlotSpec = PHOTOS[slot];
  return (
    <div
      className={cx(
        "relative isolate overflow-hidden rounded-[22px]",
        className,
      )}
      data-photo-slot={slot}
    >
      {spec.src ? (
        <>
          <Image
            src={spec.src}
            alt={spec.alt ?? ""}
            fill
            priority={priority}
            sizes={sizes}
            className="-z-10 object-cover"
          />
          {/* Text placed over a photo needs a scrim to stay readable. */}
          {children && !spec.graphic && <div aria-hidden className="absolute inset-0 -z-10 bg-[#0B1A33]/60" />}
        </>
      ) : (
        <div
          aria-hidden
          className={cx(
            "absolute inset-0 -z-10",
            tone === "dark" ? "bg-[#0B1A33]" : "bg-[#DCE5E4]",
          )}
        >
          <div
            className={cx(
              "absolute inset-0",
              tone === "dark"
                ? "bg-[radial-gradient(60%_70%_at_20%_20%,rgba(45,212,191,.35),transparent_70%),radial-gradient(50%_60%_at_85%_30%,rgba(34,211,238,.22),transparent_70%),radial-gradient(70%_60%_at_50%_100%,rgba(30,64,175,.45),transparent_70%)]"
                : "bg-[radial-gradient(60%_70%_at_20%_20%,rgba(20,184,166,.28),transparent_70%),radial-gradient(50%_60%_at_85%_30%,rgba(34,211,238,.18),transparent_70%),radial-gradient(70%_60%_at_50%_100%,rgba(11,26,51,.12),transparent_70%)]",
            )}
          />
          <div
            className={cx(
              "absolute inset-0 [background-size:48px_48px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,#000_30%,transparent_80%)]",
              tone === "dark"
                ? "bg-[linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)]"
                : "bg-[linear-gradient(rgba(11,26,51,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(11,26,51,.06)_1px,transparent_1px)]",
            )}
          />
        </div>
      )}
      {!spec.src && (
        <span
          className={cx(
            "absolute bottom-3 left-3 z-10 rounded-full px-2.5 py-1 text-[0.7rem] font-medium backdrop-blur",
            tone === "dark"
              ? "bg-white/10 text-white/75"
              : "bg-white/70 text-[#52627A]",
          )}
          title={`Suggested: ${spec.brief} (${spec.size})`}
        >
          Photo to come
        </span>
      )}
      {spec.src && spec.illustrative && (
        <span className="absolute bottom-3 left-3 z-10 rounded-full bg-black/45 px-2.5 py-1 text-[0.7rem] font-medium text-white/90 backdrop-blur">Illustrative image</span>
      )}
      {children}
    </div>
  );
}
