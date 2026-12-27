// Order state machine. Every transition is a conditional update, so repeated or
// concurrent requests can only win once.
import { randomBytes } from "node:crypto";
import { db } from "./db.ts";
import { PAYMENT_METHODS } from "./format.ts";

/** A PAID or DELIVERING order older than this is treated as interrupted. */
export const STALE_MS = 60_000;

export class UserError extends Error {}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 chars, so bytes map evenly

export function newCode() {
  const chars = [...randomBytes(16)].map((b) => ALPHABET[b % 32]).join("");
  return `LU-${chars.match(/.{4}/g)!.join("-")}`;
}

export const normalizeCode = (input: string) => input.trim().toUpperCase().slice(0, 32);

export type NewOrder = {
  gameSlug: string;
  packageId: string;
  playerId: string;
  server: string;
  paymentMethod: string;
  email: string;
  idempotencyKey: string;
};

export async function createOrder(input: NewOrder) {
  const playerId = input.playerId.trim();
  const email = input.email.trim().toLowerCase();
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(playerId)) throw new UserError("Player ID must be 4 to 32 letters, numbers, - or _.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new UserError("Enter a valid email address.");
  if (!(PAYMENT_METHODS as readonly string[]).includes(input.paymentMethod)) throw new UserError("Choose a payment method.");
  if (!/^[0-9a-f-]{36}$/.test(input.idempotencyKey)) throw new UserError("This form expired. Reload the page and try again.");

  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return existing;

  // Price and names always come from the database, never from the browser.
  const pack = await db.package.findFirst({
    where: { id: input.packageId, active: true, game: { slug: input.gameSlug, active: true } },
    include: { game: true },
  });
  if (!pack) throw new UserError("That package is no longer available. Pick another one.");
  const { game } = pack;
  if (game.servers.length && !game.servers.includes(input.server)) throw new UserError("Choose your server.");

  try {
    return await db.order.create({
      data: {
        code: newCode(),
        idempotencyKey: input.idempotencyKey,
        gameId: game.id,
        packageId: pack.id,
        gameName: game.name,
        packageName: pack.name,
        priceCentavos: pack.priceCentavos,
        playerId,
        server: game.servers.length ? input.server : null,
        paymentMethod: input.paymentMethod,
        email,
      },
    });
  } catch (error) {
    // Two identical submits raced; the unique key kept only one.
    const winner = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (winner) return winner;
    throw error;
  }
}

export type Demo = "none" | "decline" | "fail-delivery";

export async function payOrder(code: string, demo: Demo) {
  const order = await db.order.findUnique({ where: { code: normalizeCode(code) } });
  if (!order) throw new UserError("Order not found.");
  if (order.status !== "AWAITING_PAYMENT") return "already-processed" as const;

  const payment = { orderId: order.id, method: order.paymentMethod, amountCentavos: order.priceCentavos };
  if (demo === "decline") {
    await db.payment.create({ data: { ...payment, approved: false } });
    return "declined" as const;
  }

  const won = await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: "AWAITING_PAYMENT" },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (!count) return false;
    await tx.payment.create({ data: { ...payment, approved: true, approvedKey: order.id } });
    return true;
  });
  if (!won) return "already-processed" as const;

  await deliver(order.id, { source: "checkout", fail: demo === "fail-delivery" });
  return "paid" as const;
}

/**
 * Simulated delivery. A real provider call would go where the delay is, and must
 * receive the order code as its idempotency key so retries cannot double-deliver.
 */
export async function deliver(orderId: string, { source, fail = false }: { source: "checkout" | "admin"; fail?: boolean }) {
  const stamp = new Date();
  const stale = new Date(stamp.getTime() - STALE_MS);
  const claim = await db.order.updateMany({
    where: {
      id: orderId,
      OR:
        source === "checkout"
          ? [{ status: "PAID" }]
          : [{ status: "FAILED" }, { status: "PAID", paidAt: { lt: stale } }, { status: "DELIVERING", deliveringSince: { lt: stale } }],
    },
    data: { status: "DELIVERING", deliveringSince: stamp },
  });
  if (!claim.count) return false;

  await new Promise((resolve) => setTimeout(resolve, 600));
  const success = !fail;

  await db.$transaction(async (tx) => {
    // Matching the stamp stops a superseded attempt from overwriting a newer one.
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: "DELIVERING", deliveringSince: stamp },
      data: success ? { status: "DELIVERED", deliveredAt: new Date() } : { status: "FAILED" },
    });
    if (!count) return;
    await tx.deliveryAttempt.create({
      data: { orderId, source, success, error: success ? null : "Simulated provider failure" },
    });
  });
  return true;
}

/** True when a PAID or DELIVERING order was interrupted and can be retried. */
export function isStuck(order: { status: string; paidAt: Date | null; deliveringSince: Date | null }) {
  const since = order.status === "PAID" ? order.paidAt : order.status === "DELIVERING" ? order.deliveringSince : null;
  return !!since && Date.now() - since.getTime() > STALE_MS;
}

export async function refundOrder(orderId: string) {
  const { count } = await db.order.updateMany({
    where: { id: orderId, status: "FAILED" },
    data: { status: "REFUNDED", refundedAt: new Date() },
  });
  return count === 1;
}
