"use server";

import { redirect } from "next/navigation";
import { UserError, createOrder, normalizeCode, payOrder, type Demo } from "@/lib/orders";
import { db } from "@/lib/db";

export type FormState = { error?: string; ok?: string };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

function toState(error: unknown): FormState {
  if (error instanceof UserError) return { error: error.message };
  console.error(error);
  return { error: "Something went wrong on our side. Please try again." };
}

export async function createOrderAction(_: FormState, form: FormData): Promise<FormState> {
  let code: string;
  try {
    ({ code } = await createOrder({
      gameSlug: field(form, "gameSlug"),
      packageId: field(form, "packageId"),
      playerId: field(form, "playerId"),
      server: field(form, "server"),
      paymentMethod: field(form, "paymentMethod"),
      email: field(form, "email"),
      idempotencyKey: field(form, "idempotencyKey"),
    }));
  } catch (error) {
    return toState(error);
  }
  redirect(`/pay/${code}`);
}

export async function payAction(_: FormState, form: FormData): Promise<FormState> {
  const code = normalizeCode(field(form, "code"));
  if (form.get("confirmId") !== "on") return { error: "Tick the box to confirm your Player ID." };
  const choice = field(form, "demo");
  const demo: Demo = choice === "decline" || choice === "fail-delivery" ? choice : "none";
  try {
    if ((await payOrder(code, demo)) === "declined") {
      return { error: "Payment declined (simulated). You were not charged. Try again." };
    }
  } catch (error) {
    return toState(error);
  }
  redirect(`/orders/${code}`);
}

export async function trackAction(_: FormState, form: FormData): Promise<FormState> {
  const code = normalizeCode(field(form, "code"));
  try {
    const found = await db.order.findUnique({ where: { code }, select: { code: true } });
    if (!found) return { error: "No order has that reference code. Check it and try again." };
  } catch (error) {
    return toState(error);
  }
  redirect(`/orders/${code}`);
}
