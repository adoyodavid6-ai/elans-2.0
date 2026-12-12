"use server";

import { redirect } from "next/navigation";
import { dbConfigured, withDb, INTERNAL_TENANT_ID } from "@/lib/db";
import { clientIp } from "@/lib/request";
import { hashPassword, randomToken, rateLimit, sha256 } from "@/lib/security";
import { deliverSoon, queueMessage } from "@/lib/outbox";
import type { FormState } from "@/components/forms/fields";

type Area = "ops" | "portal";
const LINK_MINUTES = 60;
const SENT = "If that email belongs to an account, we have sent a link to reset the password. It works once and expires in 1 hour. Check your spam folder if it does not arrive.";
const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Sends a one-time reset link. The answer is the same whether or not the account exists, so emails can't be probed. */
export async function requestPasswordReset(area: Area, _: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter the email address you sign in with." };
  if (!dbConfigured()) return { ok: false, message: "Password reset is not available on this deployment yet." };
  const ip = await clientIp();
  if (!rateLimit(`reset:${ip}`, 5, 15 * 60_000).ok || !rateLimit(`reset:${email}`, 3, 15 * 60_000).ok) return { ok: false, message: "Too many requests. Please wait 15 minutes and try again." };

  const user = await withDb({ system: true }, async (tx) => {
    const [u] = await tx<{ id: string; name: string; staff_role: string | null; tenant_id: string | null }[]>`
      select u.id, u.name, u.staff_role, (select m.tenant_id from memberships m where m.user_id = u.id order by m.created_at limit 1) as tenant_id
      from users u where lower(u.email) = ${email}`;
    return u;
  }).catch(() => null);

  if (user && (area === "portal" || user.staff_role)) {
    const token = randomToken(32);
    const tenantId = user.staff_role ? INTERNAL_TENANT_ID : (user.tenant_id ?? INTERNAL_TENANT_ID);
    await withDb({ system: true, tenantId }, async (tx) => {
      // A new link replaces any earlier unused one.
      await tx`update password_resets set used_at = now() where user_id = ${user.id} and used_at is null`;
      await tx`insert into password_resets (user_id, token_hash, expires_at, ip) values (${user.id}, ${sha256(token)}, now() + ${LINK_MINUTES + " minutes"}::interval, ${ip})`;
      await queueMessage(tx, {
        channel: "email", to: email, subject: "Reset your Elans password",
        body: `Hello ${user.name},\n\nSomeone asked to reset the password for your Elans ${area === "ops" ? "console" : "client portal"} account. To choose a new password, open this link (it works once and expires in 1 hour):\n\n${site()}/${area}/reset/${token}\n\nIf you did not ask for this, ignore this email: your password stays the same. Two-step verification is still required after a reset.\n\nElans`,
        meta: { kind: "auth.password_reset", userId: user.id },
      });
    });
    await deliverSoon();
  }
  return { ok: true, message: SENT };
}

/** Sets a new password from a valid link, then signs the account out everywhere. Two-step verification stays on. */
export async function resetPassword(area: Area, token: string, _: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (password.length < 12) return { ok: false, message: "Use at least 12 characters." };
  if (password !== confirm) return { ok: false, message: "The two passwords do not match." };
  const ip = await clientIp();
  if (!rateLimit(`reset-use:${ip}`, 10, 15 * 60_000).ok) return { ok: false, message: "Too many attempts. Please wait 15 minutes." };
  const done = await withDb({ system: true }, async (tx) => {
    const [r] = await tx<{ id: string; user_id: string }[]>`select id, user_id from password_resets where token_hash = ${sha256(token)} and used_at is null and expires_at > now() for update`;
    if (!r) return false;
    await tx`update password_resets set used_at = now() where user_id = ${r.user_id} and used_at is null`;
    await tx`update users set password_hash = ${hashPassword(password)} where id = ${r.user_id}`;
    await tx`delete from sessions where user_id = ${r.user_id}`;
    return true;
  });
  if (!done) return { ok: false, message: "This reset link has expired or was already used. Ask for a new one." };
  redirect(`/${area}/login?reset=1`);
}

/** True when the link can still be used (for showing the form or an "expired" notice). */
export async function resetLinkValid(token: string): Promise<boolean> {
  if (!dbConfigured()) return false;
  return withDb({ system: true }, async (tx) => {
    const [r] = await tx`select 1 from password_resets where token_hash = ${sha256(token)} and used_at is null and expires_at > now()`;
    return Boolean(r);
  }).catch(() => false);
}
