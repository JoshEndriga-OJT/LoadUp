// Integration tests. They write rows, so they refuse to run against a non-local database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";

if (existsSync(".env")) process.loadEnvFile(".env");
const url = new URL(process.env.DATABASE_URL ?? "postgresql://unset/unset");
if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Tests only run against a local database.");

const { db } = await import("../lib/db.ts");
const orders = await import("../lib/orders.ts");
const session = await import("../lib/session.ts");

let base: Parameters<typeof orders.createOrder>[0];

before(async () => {
  const slug = `test-${randomUUID()}`;
  const game = await db.game.create({
    data: { slug, name: "Test Game", tagline: "", color: "#ffffff", servers: ["One"], active: true, packages: { create: { name: "10 Coins", priceCentavos: 1234 } } },
    include: { packages: true },
  });
  base = { gameSlug: slug, packageId: game.packages[0].id, playerId: "player1", server: "One", paymentMethod: "E-wallet", email: "a@example.com", idempotencyKey: "" };
});
after(async () => {
  await db.game.updateMany({ where: { slug: base.gameSlug }, data: { active: false } });
  await db.$disconnect();
});

const make = () => orders.createOrder({ ...base, idempotencyKey: randomUUID() });
const read = (id: string) => db.order.findUniqueOrThrow({ where: { id }, include: { payments: true, attempts: true } });

test("double submit creates one order with the database price", async () => {
  const input = { ...base, idempotencyKey: randomUUID() };
  const [a, b] = await Promise.all([orders.createOrder(input), orders.createOrder(input)]);
  assert.equal(a.id, b.id);
  assert.equal(a.priceCentavos, 1234);
});

test("invalid input is rejected", async () => {
  for (const bad of [{ playerId: "a b" }, { server: "Nope" }, { email: "nope" }, { paymentMethod: "Cash" }, { packageId: "missing" }]) {
    await assert.rejects(orders.createOrder({ ...base, idempotencyKey: randomUUID(), ...bad }), orders.UserError);
  }
});

test("double tap on Pay charges and delivers once", async () => {
  const order = await make();
  await Promise.all([orders.payOrder(order.code, "none"), orders.payOrder(order.code, "none")]);
  const result = await read(order.id);
  assert.equal(result.status, "DELIVERED");
  assert.equal(result.payments.filter((p) => p.approved).length, 1);
  assert.equal(result.attempts.length, 1);
});

test("declined payment leaves the order payable", async () => {
  const order = await make();
  assert.equal(await orders.payOrder(order.code, "decline"), "declined");
  assert.equal((await read(order.id)).status, "AWAITING_PAYMENT");
  await orders.payOrder(order.code, "none");
  assert.equal((await read(order.id)).status, "DELIVERED");
});

test("failed delivery can be retried once", async () => {
  const order = await make();
  await orders.payOrder(order.code, "fail-delivery");
  assert.equal((await read(order.id)).status, "FAILED");
  const results = await Promise.all([orders.deliver(order.id, { source: "admin" }), orders.deliver(order.id, { source: "admin" })]);
  assert.deepEqual(results.sort(), [false, true]);
  assert.equal((await read(order.id)).status, "DELIVERED");
  assert.equal(await orders.refundOrder(order.id), false);
});

test("failed delivery can be refunded and then not retried", async () => {
  const order = await make();
  await orders.payOrder(order.code, "fail-delivery");
  assert.equal(await orders.refundOrder(order.id), true);
  assert.equal(await orders.deliver(order.id, { source: "admin" }), false);
  assert.equal((await read(order.id)).status, "REFUNDED");
});

test("a stuck delivery becomes retryable only after the timeout", async () => {
  const order = await make();
  await db.order.update({ where: { id: order.id }, data: { status: "DELIVERING", deliveringSince: new Date() } });
  assert.equal(await orders.deliver(order.id, { source: "admin" }), false);
  await db.order.update({ where: { id: order.id }, data: { deliveringSince: new Date(Date.now() - orders.STALE_MS - 1000) } });
  assert.equal(await orders.deliver(order.id, { source: "admin" }), true);
});

test("admin session rejects tampering, expiry and weak setup", () => {
  Object.assign(process.env, { ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "test-password-123", SESSION_SECRET: "x".repeat(32) });
  const token = session.createToken();
  assert.ok(session.verifyToken(token));
  assert.ok(!session.verifyToken(`${Number(token.split(".")[0]) + 1}.${token.split(".")[1]}`));
  assert.ok(!session.verifyToken(token, Date.now() + 9 * 3_600_000));
  assert.ok(!session.checkCredentials("admin", "wrong"));
  process.env.ADMIN_PASSWORD = "short";
  assert.ok(!session.verifyToken(token));
});
