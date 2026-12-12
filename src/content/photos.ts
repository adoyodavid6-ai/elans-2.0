/**
 * Photo slots on the public site (D-056). Each slot shows a placeholder until a real photo is supplied.
 * To add one: put the file in /public/photos/ and set `src` (e.g. "/photos/hero.jpg") and an accurate `alt`.
 * Use only photos Elans owns or has the right to use, of real Elans people, offices or client sites
 * (with their permission). Temporary AI-generated stand-ins must set `illustrative: true`, which labels them
 * "Illustrative image" so they are never presented as Elans staff, offices or clients.
 */
export interface PhotoSlotSpec {
  /** What the photo should show (shown on the placeholder and used as a brief for the shoot). */
  brief: string;
  /** Suggested size in pixels. */
  size: string;
  src?: string;
  alt?: string;
  /** True for AI-generated stand-ins: shown with an "Illustrative image" label until replaced by a real photo. */
  illustrative?: boolean;
  /** True for a designed brand graphic (not a photo): needs no label and no scrim behind text. */
  graphic?: boolean;
}

export const PHOTOS = {
  "feature-finance": { brief: "Finance team reviewing figures together", size: "1200 × 900", src: "/photos/feature-finance.jpg", alt: "Illustrative image: two colleagues reviewing financial charts on a laptop and printed reports", illustrative: true },
  "feature-service": { brief: "Staff member answering customers on a phone", size: "1200 × 900", src: "/photos/feature-service.jpg", alt: "Illustrative image: a staff member smiling while replying to messages on a phone at her desk", illustrative: true },
  "feature-approvals": { brief: "Manager approving a request on a laptop", size: "1200 × 900", src: "/photos/feature-approvals.jpg", alt: "Illustrative image: a manager reviewing a request on a laptop", illustrative: true },
  "split-people": { brief: "Elans engineer working alongside a client's staff", size: "1600 × 1200", src: "/photos/split-people.jpg", alt: "Illustrative image: a man showing a colleague a workflow dashboard on a laptop in an open-plan office", illustrative: true },
  "band-demo": { brief: "Wide shot: a workshop session with a client team", size: "2400 × 1200", src: "/photos/band-demo.jpg", alt: "Illustrative image: a team in an evening meeting while one person presents a process map on a large screen", illustrative: true },
  "closing": { brief: "Wide shot: the Elans team or office in Nairobi", size: "2400 × 1200", src: "/photos/closing.jpg", alt: "", graphic: true },
} satisfies Record<string, PhotoSlotSpec>;

export type PhotoSlotKey = keyof typeof PHOTOS;
