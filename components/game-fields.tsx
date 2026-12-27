import { saveGameAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/ui";
import type { Game } from "@/lib/generated/prisma/client";

export function GameForm({ game }: { game?: Game }) {
  return (
    <ActionForm action={saveGameAction} submit={game ? "Save game" : "Add game"} className="card space-y-3">
      <input type="hidden" name="id" value={game?.id ?? ""} />
      <label className="label">Name (use a made-up one)<input className="input" name="name" required maxLength={80} defaultValue={game?.name} /></label>
      <label className="label">Tagline<input className="input" name="tagline" maxLength={80} defaultValue={game?.tagline} /></label>
      <label className="label">Color<input className="input h-11" type="color" name="color" defaultValue={game?.color ?? "#bef264"} /></label>
      <label className="label">ID field label<input className="input" name="playerIdLabel" required maxLength={80} defaultValue={game?.playerIdLabel ?? "Player ID"} /></label>
      <label className="label">ID field hint<input className="input" name="playerIdHint" maxLength={80} defaultValue={game?.playerIdHint} /></label>
      <label className="label">
        Servers
        <input className="input" name="servers" defaultValue={game?.servers.join(", ")} />
        <span className="hint">Comma separated. Leave empty if the game has no servers.</span>
      </label>
      <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={game?.active ?? true} /> Visible in the store</label>
    </ActionForm>
  );
}
