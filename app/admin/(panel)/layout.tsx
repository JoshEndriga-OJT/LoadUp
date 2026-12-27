import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Each page and action checks again; a layout alone is not a security boundary.
  await requireAdmin();
  return (
    <>
      <nav className="mb-6 flex items-center gap-4 border-b border-slate-800 pb-3 text-sm font-semibold">
        <Link href="/admin">Dashboard</Link>
        <Link href="/admin/orders">Orders</Link>
        <Link href="/admin/games">Games</Link>
        <form action={logoutAction} className="ml-auto"><button className="btn-quiet">Sign out</button></form>
      </nav>
      {children}
    </>
  );
}
