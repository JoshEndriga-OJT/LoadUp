"use client";

import { useState } from "react";
import { createOrderAction } from "@/app/actions";
import { ActionForm } from "@/components/ui";
import { PAYMENT_METHODS, peso } from "@/lib/format";

type Props = {
  game: { slug: string; playerIdLabel: string; playerIdHint: string; servers: string[] };
  packages: { id: string; name: string; priceCentavos: number }[];
};

export function CheckoutForm({ game, packages, initialKey }: Props & { initialKey: string }) {
  // Issued per page load so a double submit of this form reuses one order.
  // Changing any field issues a new key, so an edited form makes a new order.
  const [key, setKey] = useState(initialKey);

  return (
    <div onChange={() => setKey(crypto.randomUUID())}>
      <ActionForm action={createOrderAction} submit="Review order" className="space-y-6">
        <input type="hidden" name="gameSlug" value={game.slug} />
        <input type="hidden" name="idempotencyKey" value={key} readOnly />

        <fieldset className="card space-y-4">
          <legend className="step">1. Your account</legend>
          <label className="label">
            {game.playerIdLabel}
            <input className="input" name="playerId" required minLength={4} maxLength={32} pattern="[A-Za-z0-9_\-]+" autoComplete="off" />
            {game.playerIdHint && <span className="hint">{game.playerIdHint}</span>}
          </label>
          {game.servers.length > 0 && (
            <label className="label">
              Server
              <select className="input" name="server" required defaultValue="">
                <option value="" disabled>Choose a server</option>
                {game.servers.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          )}
        </fieldset>

        <fieldset className="card">
          <legend className="step">2. Package</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {packages.map((p) => (
              <label key={p.id} className="choice">
                <input type="radio" name="packageId" value={p.id} required className="sr-only" />
                <span className="font-semibold">{p.name}</span>
                <span className="text-sm text-slate-400">{peso(p.priceCentavos)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="card space-y-4">
          <legend className="step">3. Payment</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {PAYMENT_METHODS.map((m) => (
              <label key={m} className="choice">
                <input type="radio" name="paymentMethod" value={m} required className="sr-only" />
                {m}
              </label>
            ))}
          </div>
          <label className="label">
            Email
            <input className="input" type="email" name="email" required maxLength={254} autoComplete="email" />
            <span className="hint">Demo only: use a made-up address. No email is sent.</span>
          </label>
        </fieldset>
      </ActionForm>
    </div>
  );
}
