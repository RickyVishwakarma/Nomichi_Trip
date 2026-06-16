"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, type AuthState } from "@/app/actions/auth";

const initialState: AuthState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Signing you in" : "Sign in"}
    </button>
  );
}

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="card p-7 sm:p-8">
      <input type="hidden" name="redirectTo" value={redirectTo} />

      {state.error && (
        <p className="mb-5 rounded-xl bg-rust/10 px-4 py-3 text-sm text-rust" role="alert">
          {state.error}
        </p>
      )}

      <div className="mb-4">
        <label htmlFor="email" className="field-label">
          Work email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          className="field-input"
          placeholder="you@thenomichi.com"
          required
        />
      </div>

      <div className="mb-6">
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="field-input"
          placeholder="Your password"
          required
        />
      </div>

      <SubmitButton />
    </form>
  );
}
