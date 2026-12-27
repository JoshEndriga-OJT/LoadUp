import Link from "next/link";
import { OrderList } from "@/components/order-list";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/format";
import type { OrderStatus } from "@/lib/generated/prisma/client";

const PAGE_SIZE = 20;

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 64) : "";
  const status = typeof params.status === "string" && Object.hasOwn(STATUS_LABEL, params.status) ? (params.status as OrderStatus) : undefined;
  const page = Math.min(Math.max(Math.trunc(Number(params.page)) || 1, 1), 10_000);

  const orders = await db.order.findMany({
    where: {
      status,
      ...(q && { OR: [{ code: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { playerId: { contains: q, mode: "insensitive" } }] }),
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1,
  });
  const href = (p: number) => `/admin/orders?${new URLSearchParams({ q, status: status ?? "", page: String(p) })}`;

  return (
    <div className="space-y-4">
      <form className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
        <input className="input" name="q" defaultValue={q} placeholder="Code, email or Player ID" aria-label="Search orders" />
        <select className="input" name="status" defaultValue={status ?? ""} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button className="btn-quiet">Search</button>
      </form>
      <OrderList orders={orders.slice(0, PAGE_SIZE)} empty="No orders match." />
      <div className="flex justify-between">
        {page > 1 ? <Link className="btn-quiet" href={href(page - 1)}>Newer</Link> : <span />}
        {orders.length > PAGE_SIZE && <Link className="btn-quiet" href={href(page + 1)}>Older</Link>}
      </div>
    </div>
  );
}
