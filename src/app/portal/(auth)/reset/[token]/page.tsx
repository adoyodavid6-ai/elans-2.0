import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/app/AuthCard";
import { ResetPasswordForm } from "@/components/app/AuthForms";
import { Callout } from "@/components/ui/primitives";
import { resetLinkValid } from "@/app/actions/password-reset";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };
type Props = { params: Promise<{ token: string }> };

export default async function Reset({ params }: Props) {
  const { token } = await params;
  if (!(await resetLinkValid(token))) {
    return (
      <AuthCard area="portal" title="Reset link unavailable">
        <Callout tone="warning">This link has expired or was already used. Links work once and last 1 hour.</Callout>
        <Link href="/portal/login/forgot" className="mt-4 inline-flex h-11 items-center rounded-full bg-brown px-5 font-semibold text-on-brand">Send a new link</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard area="portal" title="Choose a new password" subtitle="You'll be signed out on other devices. Two-step verification stays on.">
      <ResetPasswordForm area="portal" token={token} />
    </AuthCard>
  );
}
