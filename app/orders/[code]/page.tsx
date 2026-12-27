import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Status } from "@/components/status";
import { db } from "@/lib/db";
import { dateTime, maskEmail, maskId, peso } from "@/lib/format";
import { normalizeCode } from "@/lib/orders";

export const metadata: Metadata = { title: "Order status", robots: { index: false }, referrer: "no-referrer" };

const MESSAGE = {
  AWAITING_PAYMENT: "This order hasn't been paid yet.",
  PAID: "Payment received. Delivery is about to start.",
  DELIVERING: "Delivery is in progress. Refresh in a moment.",
  DELIVERED: "Your top-up has been delivered.",
  FAILED: "You've paid, but delivery failed. Don't order again: support will retry or refund it.",
  REFUNDED: "This order was refunded (simulated).",
};

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  const order = await db.order.findUnique({ where: { code } });
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-black">Order status</h1>
      <div className="card space-y-3">
        <Status value={order.status} />
        <p>{MESSAGE[order.status]}</p>
        <div>
          <p className="text-xs text-slate-400">Reference code. Save it to track this order.</p>
          <p className="font-mono text-lg font-bold break-all select-all">{order.code}</p>
        </div>
        <dl className="divide-y divide-slate-800 border-t border-slate-800">
          <div className="row"><dt>Game</dt><dd>{order.gameName}</dd></div>
          <div className="row"><dt>Package</dt><dd>{order.packageName}</dd></div>
          <div className="row"><dt>Player ID</dt><dd>{maskId(order.playerId)}</dd></div>
          <div className="row"><dt>Email</dt><dd>{maskEmail(order.email)}</dd></div>
          <div className="row"><dt>Total</dt><dd>{peso(order.priceCentavos)}</dd></div>
          <div className="row"><dt>Ordered</dt><dd>{dateTime(order.createdAt)}</dd></div>
        </dl>
      </div>
      {order.status === "AWAITING_PAYMENT" ? (
        <Link href={`/pay/${order.code}`} className="btn">Continue to payment</Link>
      ) : (
        <Link href="/" className="btn">Top up again</Link>
      )}
    </div>
  );
}
