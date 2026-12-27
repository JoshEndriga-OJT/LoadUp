"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import type { FormState } from "@/app/actions";

export function SubmitButton({ children, className = "btn", busy }: { children: ReactNode; className?: string; busy?: boolean }) {
  const { pending } = useFormStatus();
  const loading = busy ?? pending;
  return (
    <button className={className} disabled={loading}>
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Form wired to a server action. Keeps the typed values when the action returns an error. */
export function ActionForm({
  action,
  children,
  submit,
  className = "space-y-4",
  buttonClass,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  submit: ReactNode;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  // Submitting by hand avoids React's automatic form reset.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className={className}>
      {children}
      {state.error && <p role="alert" className="alert alert-error">{state.error}</p>}
      {state.ok && <p role="status" className="alert alert-ok">{state.ok}</p>}
      <SubmitButton className={buttonClass} busy={pending}>{submit}</SubmitButton>
    </form>
  );
}
