import type { Metadata } from "next";
import { loginAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/ui";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-black">Admin login</h1>
      <ActionForm action={loginAction} submit="Sign in" className="card space-y-4">
        <label className="label">Username<input className="input" name="username" required autoComplete="username" /></label>
        <label className="label">Password<input className="input" type="password" name="password" required autoComplete="current-password" /></label>
      </ActionForm>
    </div>
  );
}
