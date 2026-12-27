import { OrderList } from "@/components/order-list";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { peso } from "@/lib/format";

export default async function Dashboard() {
  await requireAdmin();
  const [sales, byGame, byStatus, failed] = await Promise.all([
    db.order.aggregate({ where: { status: "DELIVERED" }, _sum: { priceCentavos: true }, _count: true }),
    db.order.groupBy({ by: ["gameName"], where: { status: "DELIVERED" }, _sum: { priceCentavos: true }, orderBy: { _sum: { priceCentavos: "desc" } } }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.findMany({ where: { status: "FAILED" }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const count = (status: string) => byStatus.find((s) => s.status === status)?._count ?? 0;
  const total = sales._sum.priceCentavos ?? 0;

  const stats = [
    ["Delivered sales", peso(total)],
    ["Delivered orders", sales._count],
    ["Failed, need action", count("FAILED")],
    ["Paid or delivering", count("PAID") + count("DELIVERING")],
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card"><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-1 text-xl font-black">{value}</dd></div>
        ))}
      </dl>
      <section>
        <h2 className="mb-2 font-bold">Sales by game</h2>
        <div className="card space-y-3">
          {byGame.length === 0 && <p className="text-sm text-slate-400">No delivered orders yet.</p>}
          {byGame.map((g) => (
            <div key={g.gameName} className="text-sm">
              <div className="flex justify-between"><span>{g.gameName}</span><span>{peso(g._sum.priceCentavos ?? 0)}</span></div>
              <div className="mt-1 h-2 rounded bg-slate-800"><div className="h-2 rounded bg-lime-300" style={{ width: `${((g._sum.priceCentavos ?? 0) / total) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 font-bold">Latest failed orders</h2>
        <OrderList orders={failed} empty="Nothing has failed." />
      </section>
    </div>
  );
}
