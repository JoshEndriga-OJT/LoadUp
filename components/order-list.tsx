import Link from "next/link";
import { Status } from "@/components/status";
import { dateTime, peso } from "@/lib/format";
import type { Order } from "@/lib/generated/prisma/client";

export function OrderList({ orders, empty }: { orders: Order[]; empty: string }) {
  if (!orders.length) return <p className="card text-sm text-slate-400">{empty}</p>;
  return (
    <ul className="card divide-y divide-slate-800 !py-0">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{o.gameName}: {o.packageName}</span>
              <span className="block truncate text-xs text-slate-400">{dateTime(o.createdAt)} · {o.code}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-sm font-semibold">{peso(o.priceCentavos)}</span>
              <Status value={o.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
