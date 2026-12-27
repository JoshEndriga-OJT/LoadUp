import Link from "next/link";
import { db } from "@/lib/db";
import { peso } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const games = await db.game.findMany({
    where: { active: true, packages: { some: { active: true } } },
    include: { packages: { where: { active: true }, orderBy: { priceCentavos: "asc" }, take: 1 } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <>
      <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Top up in under a minute.</h1>
      <p className="mt-2 text-slate-400">Pick a game to start.</p>
      {games.length === 0 && <p className="card mt-6 text-slate-400">No games are available yet.</p>}
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {games.map((g) => (
          <li key={g.id}>
            <Link href={`/games/${g.slug}`} className="card block h-full border-t-4 transition hover:-translate-y-0.5" style={{ borderTopColor: g.color }}>
              <span className="text-4xl font-black" style={{ color: g.color }} aria-hidden>{g.name.charAt(0)}</span>
              <h2 className="mt-3 font-bold">{g.name}</h2>
              <p className="text-sm text-slate-400">{g.tagline}</p>
              <p className="mt-3 text-xs text-slate-300">From {peso(g.packages[0].priceCentavos)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
