"use client";

import Link from "next/link";
import { useActionState, useState, type ComponentProps } from "react";
import { confirmEnrolment, login, verifyMfa } from "@/app/actions/auth";
import { requestPasswordReset, resetPassword } from "@/app/actions/password-reset";
import { Field, FormMessage, Input, SubmitButton, type FormState } from "@/components/forms/fields";

/** Password field with a Show/Hide button so people can check what they typed. */
export function PasswordInput({ name, className, ...rest }: { name: string } & Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input name={name} type={visible ? "text" : "password"} className={`pr-20 ${className ?? ""}`} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...rest} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={name}
        aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-1 right-1 rounded-lg px-3 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-heading focus-visible:outline-2"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

export function LoginForm({ area }: { area: "ops" | "portal" }) {
  const [state, action] = useActionState<FormState, FormData>(login.bind(null, area), null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" required>
        <Input name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Password" name="password" required>
        <PasswordInput name="password" autoComplete="current-password" required />
      </Field>
      <div className="-mt-1 text-right text-sm">
        <Link href={`/${area}/login/forgot`} className="font-semibold text-heading underline underline-offset-4">Forgot password?</Link>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Signing in…" className="w-full">Sign in</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm({ area }: { area: "ops" | "portal" }) {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset.bind(null, area), null);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" required>
        <Input name="email" type="email" autoComplete="username" required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="Sending…" className="w-full">Email me a reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ area, token }: { area: "ops" | "portal"; token: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword.bind(null, area, token), null);
  return (
    <form action={action} className="space-y-4">
      <Field label="New password (12+ characters)" name="password" required>
        <PasswordInput name="password" autoComplete="new-password" minLength={12} required />
      </Field>
      <Field label="Type it again" name="confirm" required>
        <PasswordInput name="confirm" autoComplete="new-password" minLength={12} required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…" className="w-full">Save new password</SubmitButton>
    </form>
  );
}

export function CodeForm({ area, mode }: { area: "ops" | "portal"; mode: "verify" | "enrol" }) {
  const [state, action] = useActionState<FormState, FormData>((mode === "verify" ? verifyMfa : confirmEnrolment).bind(null, area), null);
  return (
    <form action={action} className="space-y-4">
      <Field label="6-digit code from your authenticator app" name="code" required>
        <Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required className="text-center font-mono text-xl tracking-[0.4em]" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="Checking…" className="w-full">{mode === "verify" ? "Verify" : "Turn on two-step verification"}</SubmitButton>
    </form>
  );
}
