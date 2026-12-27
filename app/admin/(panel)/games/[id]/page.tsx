import { notFound } from "next/navigation";
import { savePackageAction } from "@/app/admin/actions";
import { GameForm } from "@/components/game-fields";
import { ActionForm } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Package } from "@/lib/generated/prisma/client";

function PackageForm({ gameId, pack }: { gameId: string; pack?: Package }) {
  return (
    <ActionForm action={savePackageAction} submit={pack ? "Save" : "Add package"} buttonClass="btn-quiet" className="card space-y-3">
      <input type="hidden" name="gameId" value={gameId} />
      <input type="hidden" name="id" value={pack?.id ?? ""} />
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <label className="label">Package name<input className="input" name="name" required maxLength={80} defaultValue={pack?.name} /></label>
        <label className="label">Price (₱)<input className="input" name="price" type="number" step="0.01" min="1" required defaultValue={pack ? (pack.priceCentavos / 100).toFixed(2) : ""} /></label>
      </div>
      <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={pack?.active ?? true} /> On sale</label>
    </ActionForm>
  );
}

export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const game = await db.game.findUnique({
    where: { id: (await params).id },
    include: { packages: { orderBy: { priceCentavos: "asc" } } },
  });
  if (!game) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">{game.name}</h1>
      <GameForm game={game} />
      <section className="space-y-3">
        <h2 className="font-bold">Packages</h2>
        {game.packages.map((p) => <PackageForm key={p.id} gameId={game.id} pack={p} />)}
        <PackageForm key={`new-${game.packages.length}`} gameId={game.id} />
      </section>
    </div>
  );
}
