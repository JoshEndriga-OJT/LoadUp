"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { deliver, refundOrder } from "@/lib/orders";
import { checkCredentials, isConfigured } from "@/lib/session";

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  if (!isConfigured()) return { error: "Admin login is not set up. Check the environment variables in the README." };
  // Password is read untrimmed: spaces may be part of it.
  if (!checkCredentials(field(form, "username"), String(form.get("password") ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Wrong username or password." };
  }
  await startSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

export async function retryAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(form, "orderId");
  try {
    if (!(await deliver(id, { source: "admin", fail: form.get("fail") === "on" }))) {
      return { error: "This order can't be retried right now. Refresh to see its status." };
    }
  } catch (error) {
    console.error(error);
    return { error: "Delivery could not run. Try again in a minute." };
  }
  revalidatePath(`/admin/orders/${id}`);
  return { ok: "Delivery attempt finished." };
}

export async function refundAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(form, "orderId");
  if (form.get("confirm") !== "on") return { error: "Tick the box to confirm the refund." };
  try {
    if (!(await refundOrder(id))) return { error: "Only failed deliveries can be refunded." };
  } catch (error) {
    console.error(error);
    return { error: "Refund could not be saved. Try again." };
  }
  revalidatePath(`/admin/orders/${id}`);
  return { ok: "Marked as refunded." };
}

export async function saveGameAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(form, "id");
  const data = {
    name: field(form, "name"),
    tagline: field(form, "tagline"),
    color: field(form, "color"),
    playerIdLabel: field(form, "playerIdLabel"),
    playerIdHint: field(form, "playerIdHint"),
    servers: [...new Set(field(form, "servers").split(",").map((s) => s.trim()).filter(Boolean))],
    active: form.get("active") === "on",
  };
  if (!data.name || !data.playerIdLabel) return { error: "Name and ID label are required." };
  if ([data.name, data.tagline, data.playerIdLabel, data.playerIdHint, ...data.servers].some((v) => v.length > 80)) {
    return { error: "Keep each field to 80 characters or fewer." };
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(data.color)) return { error: "Pick a valid color." };

  let createdId: string | undefined;
  try {
    if (id) {
      await db.game.update({ where: { id }, data });
    } else {
      const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!slug) return { error: "The name needs at least one letter or number." };
      if (await db.game.findUnique({ where: { slug } })) return { error: "A game with that name already exists." };
      createdId = (await db.game.create({ data: { ...data, slug } })).id;
    }
  } catch (error) {
    console.error(error);
    return { error: "Could not save the game." };
  }
  revalidatePath("/", "layout");
  if (createdId) redirect(`/admin/games/${createdId}`);
  return { ok: "Saved." };
}

export async function savePackageAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(form, "id");
  const gameId = field(form, "gameId");
  const name = field(form, "name");
  const price = field(form, "price");
  if (!name || name.length > 80) return { error: "Enter a package name (80 characters or fewer)." };
  const priceCentavos = Math.round(Number(price) * 100);
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(price) || priceCentavos < 100) {
    return { error: "Price must be from ₱1 to ₱999,999.99, with up to 2 decimals." };
  }
  const data = { name, priceCentavos, active: form.get("active") === "on" };
  try {
    if (id) await db.package.update({ where: { id, gameId }, data });
    else await db.package.create({ data: { ...data, gameId } });
  } catch (error) {
    console.error(error);
    return { error: "Could not save the package." };
  }
  revalidatePath("/", "layout");
  return { ok: id ? "Saved." : "Package added." };
}
