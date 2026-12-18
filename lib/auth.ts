import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getSql, ready } from "./db";
import type { SessionUser, UserRow } from "./types";
import { readSessionUserId } from "./session";

export async function currentUser(): Promise<SessionUser | null> {
  const userId = await readSessionUserId();
  if (!userId) return null;
  await ready();
  const sql = getSql();
  const [row] = await sql<Pick<UserRow, "user_id" | "username" | "role" | "alumni_id" | "is_active">[]>`
    SELECT user_id, username, role, alumni_id, is_active
    FROM users
    WHERE user_id = ${userId}
  `;
  if (!row || !row.is_active) return null;
  return {
    user_id: Number(row.user_id),
    username: row.username,
    role: row.role,
    alumni_id: row.alumni_id == null ? null : Number(row.alumni_id),
  };
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/forbidden");
  return user;
}

export async function denyUnlessAdmin(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  if (user.role !== "admin") return NextResponse.redirect(new URL("/forbidden", request.url));
  return null;
}
