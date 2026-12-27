import Link from "next/link";
import { GameForm } from "@/components/game-fields";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Games() {
  await requireAdmin();
  const games = await db.game.findMany({ include: { _count: { select: { packages: true } } }, orderBy: { createdAt: "asc" } });

  return (
    <div className="space-y-6">
      {games.length === 0 ? (
        <p className="card text-sm text-slate-400">No games yet. Add one below.</p>
      ) : (
        <ul className="card divide-y divide-slate-800 !py-0">
          {games.map((g) => (
            <li key={g.id}>
              <Link href={`/admin/games/${g.id}`} className="flex justify-between gap-3 py-3 text-sm">
                <span className="font-semibold">{g.name}</span>
                <span className="text-slate-400">{g._count.packages} packages · {g.active ? "Visible" : "Hidden"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section>
        <h2 className="mb-2 font-bold">Add a game</h2>
        <GameForm />
      </section>
    </div>
  );
}
