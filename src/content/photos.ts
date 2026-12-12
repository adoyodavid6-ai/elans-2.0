/**
 * Photo slots on the public site (D-056). Each slot shows a placeholder until a real photo is supplied.
 * To add one: put the file in /public/photos/ and set `src` (e.g. "/photos/hero.jpg") and an accurate `alt`.
 * Use only photos Elans owns or has the right to use, of real Elans people, offices or client sites
 * (with their permission). No stock or AI-generated images presented as Elans.
 */
export interface PhotoSlotSpec {
  /** What the photo should show (shown on the placeholder and used as a brief for the shoot). */
  brief: string;
  /** Suggested size in pixels. */
  size: string;
  src?: string;
  alt?: string;
}

export const PHOTOS = {
  "feature-finance": { brief: "Finance team reviewing figures together", size: "1200 × 900" },
  "feature-service": { brief: "Staff member answering customers on a phone", size: "1200 × 900" },
  "feature-approvals": { brief: "Manager approving a request on a laptop", size: "1200 × 900" },
  "split-people": { brief: "Elans engineer working alongside a client's staff", size: "1600 × 1200" },
  "band-demo": { brief: "Wide shot: a workshop session with a client team", size: "2400 × 1200" },
  "closing": { brief: "Wide shot: the Elans team or office in Nairobi", size: "2400 × 1200" },
} satisfies Record<string, PhotoSlotSpec>;

export type PhotoSlotKey = keyof typeof PHOTOS;
