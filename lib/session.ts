import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";

const SESSION_COOKIE = "azaboys_session";
const FLASH_COOKIE = "azaboys_flash";
const MAX_AGE = 60 * 60 * 12;

function secret() {
  if (process.env.AZABOYS_SECRET_KEY && process.env.AZABOYS_SECRET_KEY.length >= 16) {
    return process.env.AZABOYS_SECRET_KEY;
  }
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    throw new Error("AZABOYS_SECRET_KEY must be set to a long random string in production.");
  }
  const file = path.join(process.cwd(), ".session-secret");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  const value = randomBytes(32).toString("hex");
  fs.writeFileSync(file, value, { mode: 0o600 });
  return value;
}

function sign(body: string) {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export async function setSession(userId: number) {
  const body = Buffer.from(JSON.stringify({ userId, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function readSessionUserId() {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [body, signature] = raw.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { userId?: number; exp?: number };
    if (!payload.userId || !payload.exp || payload.exp < Date.now()) return null;
    return payload.userId;
  } catch {
    return null;
  }
}

export async function setFlash(tone: "success" | "danger" | "warning" | "info", message: string) {
  const jar = await cookies();
  jar.set(FLASH_COOKIE, JSON.stringify({ tone, message }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60,
  });
}

export async function readFlash() {
  const jar = await cookies();
  const raw = jar.get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { tone?: string; message?: string };
    if (!parsed.tone || !parsed.message) return null;
    return { tone: parsed.tone, message: parsed.message };
  } catch {
    return null;
  }
}

export async function clearFlash() {
  const jar = await cookies();
  jar.delete(FLASH_COOKIE);
}
