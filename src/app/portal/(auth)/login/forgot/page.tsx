import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/app/AuthCard";
import { ForgotPasswordForm } from "@/components/app/AuthForms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function Forgot() {
  return (
    <AuthCard area="portal" title="Reset your password" subtitle="Enter the email you sign in with. We'll email you a link to choose a new password." footer={<Link href="/portal/login" className="underline">Back to sign in</Link>}>
      <ForgotPasswordForm area="portal" />
    </AuthCard>
  );
}
