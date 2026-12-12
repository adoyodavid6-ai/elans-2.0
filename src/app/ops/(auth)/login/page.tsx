import type { Metadata } from "next";
import { AuthCard } from "@/components/app/AuthCard";
import { LoginForm } from "@/components/app/AuthForms";
import { Callout } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Console sign in", robots: { index: false } };

type Props = { searchParams: Promise<{ reset?: string }> };

export default async function OpsLogin({ searchParams }: Props) {
  const { reset } = await searchParams;
  return (
    <AuthCard area="ops" title="Sign in to the Elans console" subtitle="For Elans staff. Two-step verification is required." footer="Client? Use the client portal instead.">
      {reset && <Callout tone="success" className="mb-4">Your password has been changed. Sign in with the new one.</Callout>}
      <LoginForm area="ops" />
    </AuthCard>
  );
}
