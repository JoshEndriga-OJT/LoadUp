import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { payAction } from "@/app/actions";
import { ActionForm } from "@/components/ui";
import { db } from "@/lib/db";
import { maskEmail, peso } from "@/lib/format";

export default async function PayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = await db.order.findUnique({ where: { code }, include: { game: true } });
  if (!order) notFound();
  if (order.status !== "AWAITING_PAYMENT") redirect(`/orders/${order.code}`);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-black">Review and pay</h1>
      <div className="card">
        <p className="text-sm text-slate-400">{order.game.playerIdLabel}: check every character</p>
        <p className="mt-1 font-mono text-2xl font-bold break-all text-lime-300">{order.playerId}</p>
        {order.server && <p className="text-sm">Server: {order.server}</p>}
        <dl className="mt-4 divide-y divide-slate-800 border-t border-slate-800">
          <div className="row"><dt>Game</dt><dd>{order.gameName}</dd></div>
          <div className="row"><dt>Package</dt><dd>{order.packageName}</dd></div>
          <div className="row"><dt>Payment</dt><dd>{order.paymentMethod}</dd></div>
          <div className="row"><dt>Email</dt><dd>{maskEmail(order.email)}</dd></div>
          <div className="row text-base"><dt>Total</dt><dd className="font-bold">{peso(order.priceCentavos)}</dd></div>
        </dl>
        <Link href={`/games/${order.game.slug}`} className="text-sm text-slate-300 underline">Something wrong? Start over</Link>
      </div>

      <ActionForm action={payAction} submit={`Pay ${peso(order.priceCentavos)} (simulated)`}>
        <input type="hidden" name="code" value={order.code} />
        <label className="flex gap-2 text-sm">
          <input type="checkbox" name="confirmId" required className="mt-0.5 size-4 accent-lime-300" />
          My Player ID is correct. Top-ups sent to a wrong ID can&apos;t be undone.
        </label>
        <fieldset className="rounded-xl border border-dashed border-amber-300/50 p-3 text-sm">
          <legend className="px-1 font-semibold text-amber-300">Demo controls</legend>
          {[["none", "Succeed"], ["decline", "Decline payment"], ["fail-delivery", "Pay, then fail delivery"]].map(([value, label]) => (
            <label key={value} className="flex gap-2 py-0.5">
              <input type="radio" name="demo" value={value} defaultChecked={value === "none"} className="accent-amber-300" />
              {label}
            </label>
          ))}
        </fieldset>
      </ActionForm>
    </div>
  );
}
