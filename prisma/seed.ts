import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

const { db } = await import("../lib/db.ts");

const games = [
  {
    slug: "arena-legends", name: "Arena Legends", tagline: "5v5 hero battles", color: "#ff7a59",
    playerIdHint: "Found under your avatar", servers: ["Luzon", "Visayas", "Mindanao"],
    unit: "Gems", packs: [[100, 4900], [500, 22900], [1200, 49900], [2600, 99900]],
  },
  {
    slug: "starfall-tactics", name: "Starfall Tactics", tagline: "Turn-based space squads", color: "#6ea8ff",
    playerIdHint: "Settings, then Account", servers: [],
    unit: "Star Crystals", packs: [[60, 4900], [330, 24900], [700, 49900]],
  },
  {
    slug: "dungeon-bloom", name: "Dungeon Bloom", tagline: "Co-op garden dungeon crawler", color: "#7ee08a",
    playerIdHint: "Shown on the pause screen", servers: ["Asia", "Global"],
    unit: "Petals", packs: [[80, 2900], [450, 14900], [950, 29900]],
  },
];

// Only fills an empty database, so redeploys never overwrite admin edits.
if ((await db.game.count()) === 0) {
  for (const { unit, packs, ...game } of games) {
    await db.game.create({
      data: {
        ...game,
        packages: { create: packs.map(([qty, price]) => ({ name: `${qty.toLocaleString("en-PH")} ${unit}`, priceCentavos: price })) },
      },
    });
  }
  console.log("Seeded demo games.");
} else {
  console.log("Games already exist; seed skipped.");
}
await db.$disconnect();
