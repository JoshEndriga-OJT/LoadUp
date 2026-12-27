import type { Metadata } from "next";
import { trackAction } from "@/app/actions";
import { ActionForm } from "@/components/ui";

export const metadata: Metadata = { title: "Track order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-black">Track your order</h1>
      <ActionForm action={trackAction} submit="Find order" className="card space-y-4">
        <label className="label">
          Reference code
          <input className="input font-mono uppercase" name="code" required maxLength={32} placeholder="LU-XXXX-XXXX-XXXX-XXXX" autoComplete="off" />
        </label>
      </ActionForm>
    </div>
  );
}
