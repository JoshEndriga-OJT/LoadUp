import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { db } from "@/lib/db";

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = await db.game.findFirst({
    where: { slug, active: true },
    include: { packages: { where: { active: true }, orderBy: { priceCentavos: "asc" } } },
  });
  if (!game) notFound();

  return (
    <>
      <h1 className="mt-2 mb-6 text-3xl font-black" style={{ color: game.color }}>{game.name}</h1>
      {game.packages.length === 0 ? (
        <p className="card text-slate-400">No packages are available for this game yet.</p>
      ) : (
        <CheckoutForm
          initialKey={randomUUID()}
          game={{ slug: game.slug, playerIdLabel: game.playerIdLabel, playerIdHint: game.playerIdHint, servers: game.servers }}
          packages={game.packages.map(({ id, name, priceCentavos }) => ({ id, name, priceCentavos }))}
        />
      )}
    </>
  );
}
