import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_HOURS, createToken, verifyToken } from "./session.ts";

const COOKIE = "loadup_admin";

export async function requireAdmin() {
  if (!verifyToken((await cookies()).get(COOKIE)?.value)) redirect("/admin/login");
}

export async function startSession() {
  (await cookies()).set(COOKIE, createToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
