/**
 * Collections & Receivables policy (D-051). Pure functions, no database: the agent's tools call these before
 * anything reaches a customer, whether Claude or the rules planner is driving.
 *
 * Kenya context: debt-collection messages must not harass, threaten or shame (Consumer Protection Act,
 * CBK guidance for lenders, Data Protection Act on contacting people). The agent therefore never mentions
 * CRB listing, legal action, auctioneers or police, never sends links, never messages at night, and leaves
 * anything older than the configured limit, any dispute and any "I already paid" to a person.
 */

export type Stage = "friendly" | "firm" | "final";
export type Lang = "en" | "sw";

export interface CollectionsConfig {
  businessName: string;
  paybill: string;
  channel: "whatsapp" | "sms";
  language: Lang | "auto";
  minDaysBetweenContacts: number;
  maxDaysOverdue: number; // older debts go to a person, never to the agent
  quietStartHour: number; // EAT, e.g. 20 → no messages from 20:00
  quietEndHour: number; // EAT, e.g. 8 → until 08:00
}

export const DEFAULT_CONFIG: CollectionsConfig = {
  businessName: "our business",
  paybill: "",
  channel: "whatsapp",
  language: "auto",
  minDaysBetweenContacts: 3,
  maxDaysOverdue: 60,
  quietStartHour: 20,
  quietEndHour: 8,
};

export function config(raw: Record<string, unknown> | null | undefined): CollectionsConfig {
  return { ...DEFAULT_CONFIG, ...(raw ?? {}) } as CollectionsConfig;
}

const DAY = 86_400_000;
const EAT_OFFSET = 3 * 3_600_000; // Kenya has no daylight saving

/** Today's date in Nairobi as YYYY-MM-DD. */
export function eatDate(now: Date, plusDays = 0) {
  return new Date(now.getTime() + EAT_OFFSET + plusDays * DAY).toISOString().slice(0, 10);
}
export function eatHour(now: Date) {
  return new Date(now.getTime() + EAT_OFFSET).getUTCHours();
}
export function inQuietHours(now: Date, cfg: Pick<CollectionsConfig, "quietStartHour" | "quietEndHour">) {
  const h = eatHour(now);
  return cfg.quietStartHour > cfg.quietEndHour ? h >= cfg.quietStartHour || h < cfg.quietEndHour : h >= cfg.quietStartHour && h < cfg.quietEndHour;
}

/** Whole days between the due date and today (Nairobi). Negative or zero = not overdue. */
export function daysOverdue(dueDate: string | null, now: Date) {
  if (!dueDate) return 0;
  return Math.round((Date.parse(eatDate(now)) - Date.parse(dueDate.slice(0, 10))) / DAY);
}

/** The firmest stage allowed for this age. null = past the agent's limit: a person handles it. */
export function stageFor(days: number, maxDaysOverdue: number): Stage | null {
  if (days <= 0 || days > maxDaysOverdue) return null;
  if (days <= 7) return "friendly";
  if (days <= 30) return "firm";
  return "final";
}
const RANK: Record<Stage, number> = { friendly: 0, firm: 1, final: 2 };
export function stageAllowed(requested: Stage, days: number, maxDaysOverdue: number, brokenPromise: boolean) {
  const max = stageFor(days, maxDaysOverdue);
  if (!max) return false;
  const ceiling = brokenPromise && RANK[max] < RANK.firm ? "firm" : max;
  return RANK[requested] <= RANK[ceiling];
}

const FORBIDDEN: [RegExp, string][] = [
  [/\b(crb|credit reference|blacklist|black-list|list(ed)? you)\b/i, "credit-bureau threats"],
  [/\b(legal action|lawyer|advocate|court|sue|summons|demand letter)\b/i, "legal threats"],
  [/\b(police|arrest|jail|prison|polisi|korti|mahakama)\b/i, "police or court threats"],
  [/\b(auction(eer)?s?|repossess|seize|attach your|dalali)\b/i, "repossession threats"],
  [/\b(shame|expose|tell your (family|friends|employer|boss)|aibu)\b/i, "shaming"],
  [/https?:\/\/|www\.|bit\.ly/i, "links (customers must never be sent links to pay)"],
];

/** Checks a message that will go to a customer. Returns a list of problems; empty = acceptable. */
export function checkMessage(text: string, must?: { number: string; balance: number }) {
  const problems: string[] = [];
  const t = text.trim();
  if (t.length < 20) problems.push("message too short");
  if (t.length > 640) problems.push("message longer than 640 characters");
  for (const [re, why] of FORBIDDEN) if (re.test(t)) problems.push(`contains ${why}`);
  if (must) {
    if (!t.toUpperCase().includes(must.number.toUpperCase())) problems.push(`does not mention invoice ${must.number}`);
    const plain = String(Math.round(must.balance));
    const grouped = Math.round(must.balance).toLocaleString("en-GB");
    if (!t.replace(/,/g, "").includes(plain) && !t.includes(grouped)) problems.push(`does not state the balance (KES ${grouped})`);
  }
  return problems;
}

export const money = (n: number) => `KES ${Math.round(n).toLocaleString("en-GB")}`;

export function reminderText(stage: Stage, lang: Lang, p: { name: string; number: string; balance: number; days: number; business: string; paybill: string; account: string | null; brokenPromiseDate?: string | null }) {
  const first = p.name.split(" ")[0];
  const pay = p.paybill ? (lang === "sw" ? ` Lipa kwa M-Pesa Paybill ${p.paybill}, akaunti ${p.account ?? p.number}.` : ` You can pay via M-Pesa Paybill ${p.paybill}, account ${p.account ?? p.number}.`) : "";
  if (lang === "sw") {
    if (p.brokenPromiseDate) return `Habari ${first}, ni ${p.business}. Ulituahidi kulipa ${p.number} kufikia ${p.brokenPromiseDate}, lakini bado tunaona salio la ${money(p.balance)}.${pay} Kama kuna tatizo, tujibu hapa tupange pamoja.`;
    if (stage === "friendly") return `Habari ${first}, ni ${p.business}. Tunakukumbusha kwa upole kwamba ankara ${p.number} ya ${money(p.balance)} imepita tarehe ya kulipa.${pay} Kama umeshalipa, tafadhali puuza ujumbe huu. Asante!`;
    if (stage === "firm") return `Habari ${first}, ankara ${p.number} ya ${money(p.balance)} kutoka ${p.business} imechelewa kwa siku ${p.days}.${pay} Tafadhali tujibu na tarehe utakayolipa, au tuambie kama kuna tatizo.`;
    return `Habari ${first}, hii ni kumbukumbu ya mwisho kutoka ${p.business} kuhusu ankara ${p.number}: salio ni ${money(p.balance)}, siku ${p.days} baada ya tarehe ya kulipa.${pay} Tafadhali tujibu leo ili tupange mpango wa kulipa unaokufaa.`;
  }
  if (p.brokenPromiseDate) return `Hello ${first}, this is ${p.business}. You let us know you would pay ${p.number} by ${p.brokenPromiseDate}, and we still show a balance of ${money(p.balance)}.${pay} If something has come up, reply here and we can agree a plan.`;
  if (stage === "friendly") return `Hello ${first}, this is ${p.business}. A friendly reminder that invoice ${p.number} for ${money(p.balance)} is now past its due date.${pay} If you have already paid, please ignore this. Thank you!`;
  if (stage === "firm") return `Hello ${first}, invoice ${p.number} from ${p.business} for ${money(p.balance)} is now ${p.days} days overdue.${pay} Please reply with the date you expect to pay, or let us know if there is a problem.`;
  return `Hello ${first}, this is a final reminder from ${p.business} about invoice ${p.number}: ${money(p.balance)} is outstanding, ${p.days} days after the due date.${pay} Please reply today so we can agree a payment plan that works for you.`;
}

// ───────────── Customer replies (rules mode) ─────────────

const SW_CUES = /\b(nitalipa|nitatuma|nitakulipa|nimelipa|nililipa|nimetuma|nimeshalipa|pole|samahani|kesho|leo|wiki|mwezi|sikubali|si yangu|sikupokea|nilirudisha|asante|tafadhali|sawa|habari|pesa|deni|jumatatu|jumanne|jumatano|alhamisi|ijumaa|jumamosi|jumapili|nipe muda)\b/i;
/** Swahili if the message uses common Swahili payment words (the shared detector covers general chat only). */
export function looksSwahili(text: string) {
  return SW_CUES.test(text);
}

export type ReplyKind = "dispute" | "paid_claim" | "promise" | "other";

export function classifyReply(text: string): ReplyKind {
  const t = text.toLowerCase();
  if (/\b(wrong|not mine|dispute|overcharg|never (got|received|ordered)|returned|complain|sikubali|si yangu|sikupokea|nilirudisha|makosa)\b/.test(t)) return "dispute";
  if (/\b(already paid|i paid|i have paid|i've paid|paid (it|already|yesterday|today)|sent (the )?(money|payment)|nimelipa|nililipa|nimetuma|nimeshalipa)\b/.test(t)) return "paid_claim";
  if (/\b(will pay|i'?ll pay|can pay|pay (on|by|next|tomorrow|this|end)|nitalipa|nitatuma|nitakulipa|nipe muda|give me (time|until|till))\b/.test(t)) return "promise";
  return "other";
}

const WEEKDAYS: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  jumapili: 0, jumatatu: 1, jumanne: 2, jumatano: 3, alhamisi: 4, ijumaa: 5, jumamosi: 6,
};

/** Finds a promised payment date in a reply (Nairobi calendar). null = no clear date: a person follows up. */
export function parsePromiseDate(text: string, now: Date): string | null {
  const t = text.toLowerCase();
  const today = new Date(Date.parse(eatDate(now)));
  const plus = (n: number) => eatDate(now, n);
  if (/\b(today|leo)\b/.test(t)) return plus(0);
  if (/\b(tomorrow|kesho)\b/.test(t)) return plus(1);
  if (/\b(next week|wiki ijayo)\b/.test(t)) return plus(7);
  if (/\b(end of (the )?month|month end|mwisho wa mwezi)\b/.test(t)) {
    return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  }
  for (const [name, dow] of Object.entries(WEEKDAYS)) {
    if (new RegExp(`\\b${name}\\b`).test(t)) {
      const diff = (dow - today.getUTCDay() + 7) % 7 || 7;
      return plus(diff);
    }
  }
  const dm = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?(?:\s*[/.-]\s*(\d{1,2}))?\b/);
  if (dm && /\b(on|by|tarehe|the)\b|\d(st|nd|rd|th)|[/.-]/.test(t)) {
    const day = Number(dm[1]);
    const month = dm[2] ? Number(dm[2]) - 1 : today.getUTCMonth();
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
      let d = new Date(Date.UTC(today.getUTCFullYear(), month, day));
      if (d < today) d = new Date(Date.UTC(today.getUTCFullYear() + (dm[2] ? 1 : 0), month + (dm[2] ? 0 : 1), day));
      return d.toISOString().slice(0, 10);
    }
  }
  return null;
}

export function replyText(kind: ReplyKind | "promise_unclear", lang: Lang, p: { name: string; number: string; date?: string | null; business: string }) {
  const first = p.name.split(" ")[0];
  const sw = lang === "sw";
  if (kind === "promise") return sw ? `Asante ${first}. Tumeandika kwamba utalipa ${p.number} kufikia ${p.date}. Hatutakukumbusha tena kabla ya tarehe hiyo.` : `Thank you ${first}. We've noted that you'll pay ${p.number} by ${p.date}. We won't remind you again before then.`;
  if (kind === "paid_claim") return sw ? `Asante ${first}. Tunaangalia malipo yako ya ${p.number} na mmoja wa timu ya ${p.business} atakujibu hivi karibuni.` : `Thank you ${first}. We're checking your payment for ${p.number}, and someone from ${p.business} will confirm shortly.`;
  if (kind === "dispute") return sw ? `Asante kwa kutujulisha, ${first}. Tumesimamisha vikumbusho vya ${p.number} na mmoja wa timu ya ${p.business} atawasiliana nawe.` : `Thank you for letting us know, ${first}. We've paused reminders for ${p.number}, and someone from ${p.business} will contact you about it.`;
  return sw ? `Asante ${first}. Mmoja wa timu ya ${p.business} atakujibu kuhusu ${p.number} hivi karibuni.` : `Thank you ${first}. Someone from ${p.business} will get back to you about ${p.number} shortly.`;
}
