"use client";

import { loginAction, type LoginState } from "@/app/admin/actions";
import { Loader2, LogIn } from "lucide-react";
import { useActionState } from "react";

export default function LoginForm({ next, disabled }: { next: string; disabled: boolean }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="mt-8 grid gap-5">
      <input type="hidden" name="next" value={next} />
      {/* Lets password managers pair the saved password with a username. */}
      <input type="text" name="username" value="admin" autoComplete="username" readOnly hidden />
      <div className="blueprint-field">
        <label htmlFor="admin-password" className="meta-mono">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          disabled={disabled}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "admin-login-error" : undefined}
          className="input-field"
        />
      </div>
      {state.error && (
        <p id="admin-login-error" role="alert" className="text-sm text-[var(--danger)]">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending || disabled} className="button-base button-primary disabled:cursor-not-allowed disabled:opacity-50">
        {pending ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <LogIn size={14} aria-hidden="true" />}
        Sign in
      </button>
    </form>
  );
}
