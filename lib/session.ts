// Signed, expiring admin session token. Pure functions, so they are testable.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_HOURS = 8;

function config() {
  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password, SESSION_SECRET: secret } = process.env;
  if (!username || !password || password.length < 12 || !secret || secret.length < 32) return null;
  return { username, password, secret };
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// Including the password means changing it signs everyone out.
const sign = (expires: number, c: NonNullable<ReturnType<typeof config>>) =>
  createHmac("sha256", c.secret).update(`${c.username}\n${c.password}\n${expires}`).digest("base64url");

export const isConfigured = () => config() !== null;

export function checkCredentials(username: string, password: string) {
  const c = config();
  if (!c) return false;
  const userOk = same(username, c.username);
  const passOk = same(password, c.password);
  return userOk && passOk;
}

export function createToken(now = Date.now()) {
  const c = config();
  if (!c) throw new Error("Admin environment variables are missing or too short");
  const expires = now + SESSION_HOURS * 3_600_000;
  return `${expires}.${sign(expires, c)}`;
}

export function verifyToken(token: string | undefined, now = Date.now()) {
  const c = config();
  if (!c || !token) return false;
  const [expires, signature] = token.split(".");
  return Number(expires) > now && !!signature && same(signature, sign(Number(expires), c));
}
