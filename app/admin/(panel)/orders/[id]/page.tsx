import { notFound } from "next/navigation";
import { refundAction, retryAction } from "@/app/admin/actions";
import { Status } from "@/components/status";
import { ActionForm } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, peso } from "@/lib/format";
import { isStuck } from "@/lib/orders";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const order = await db.order.findUnique({
    where: { id: (await params).id },
    include: { payments: { orderBy: { createdAt: "asc" } }, attempts: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) notFound();

  const events = [
    ...order.payments.map((p) => ({ at: p.createdAt, text: `Payment ${p.approved ? "approved" : "declined"} (${p.method})` })),
    ...order.attempts.map((a) => ({ at: a.createdAt, text: `Delivery by ${a.source}: ${a.success ? "succeeded" : a.error}` })),
    ...(order.refundedAt ? [{ at: order.refundedAt, text: "Marked refunded" }] : []),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  return (
    <div className="space-y-4">
      <div className="card">
        <Status value={order.status} />
        <p className="mt-2 font-mono font-bold break-all">{order.code}</p>
        <dl className="mt-3 divide-y divide-slate-800">
          <div className="row"><dt>Item</dt><dd>{order.gameName}: {order.packageName}</dd></div>
          <div className="row"><dt>Total</dt><dd>{peso(order.priceCentavos)}</dd></div>
          <div className="row"><dt>Player ID</dt><dd>{order.playerId}{order.server ? ` (${order.server})` : ""}</dd></div>
          <div className="row"><dt>Email</dt><dd>{order.email}</dd></div>
          <div className="row"><dt>Ordered</dt><dd>{dateTime(order.createdAt)}</dd></div>
        </dl>
      </div>

      {(order.status === "FAILED" || isStuck(order)) && (
        <ActionForm action={retryAction} submit="Retry delivery" className="card space-y-3">
          <input type="hidden" name="orderId" value={order.id} />
          <label className="flex gap-2 text-sm text-amber-300"><input type="checkbox" name="fail" /> Demo: make this retry fail too</label>
        </ActionForm>
      )}
      {order.status === "FAILED" && (
        <ActionForm action={refundAction} submit="Mark as refunded" className="card space-y-3" buttonClass="btn-quiet">
          <input type="hidden" name="orderId" value={order.id} />
          <label className="flex gap-2 text-sm"><input type="checkbox" name="confirm" required /> Refund {peso(order.priceCentavos)}. This is final.</label>
        </ActionForm>
      )}

      <section className="card">
        <h2 className="mb-2 font-bold">History</h2>
        {events.length === 0 && <p className="text-sm text-slate-400">No payment attempts yet.</p>}
        <ol className="space-y-2 text-sm">
          {events.map((e, i) => <li key={i}><span className="text-slate-400">{dateTime(e.at)}</span> · {e.text}</li>)}
        </ol>
      </section>
    </div>
  );
}
