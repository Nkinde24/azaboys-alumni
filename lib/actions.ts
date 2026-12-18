"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "./auth";
import { getSql, isUniqueViolation, ready } from "./db";
import { membershipNo, saveChildren } from "./data";
import { hashPassword, verifyPassword } from "./password";
import { clearSession, setFlash, setSession } from "./session";
import type { MembershipStatus, UserRow } from "./types";

const GENDERS = new Set(["Male", "Female", "Other"]);
const STATUSES = new Set<MembershipStatus>(["Pending", "Approved", "Rejected"]);

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function readChildren(formData: FormData) {
  const fromFields = formData
    .getAll("child_name")
    .map((value) => String(value).trim())
    .filter(Boolean);
  if (fromFields.length > 0) return fromFields.join("\n");
  return String(formData.get("children") ?? "");
}

function readProfile(formData: FormData) {
  const gender = text(formData, "gender");
  return {
    first_name: text(formData, "first_name"),
    middle_name: text(formData, "middle_name"),
    surname: text(formData, "surname"),
    gender,
    work: text(formData, "work"),
    wife_name: text(formData, "wife_name"),
    father_name: text(formData, "father_name"),
    mother_name: text(formData, "mother_name"),
    residential_area: text(formData, "residential_area"),
    children: readChildren(formData),
  };
}

export async function loginAction(formData: FormData) {
  const username = text(formData, "username");
  const password = String(formData.get("password") ?? "");
  await ready();
  const sql = getSql();
  const [user] = await sql<UserRow[]>`SELECT * FROM users WHERE username = ${username}`;
  if (!user || !user.is_active || !verifyPassword(user.password_hash, password)) {
    await setFlash("danger", "Invalid username or password, or account is inactive.");
    redirect("/login");
  }
  await setSession(Number(user.user_id));
  await setFlash("success", "Welcome to Azaboys Alumni.");
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSession();
  await setFlash("info", "You have been logged out.");
  redirect("/login");
}

export async function registerAction(formData: FormData) {
  const username = text(formData, "username");
  const password = String(formData.get("password") ?? "");
  const profile = readProfile(formData);
  if (!username || !password || !profile.first_name || !profile.surname || !GENDERS.has(profile.gender)) {
    await setFlash("warning", "Please complete all required fields.");
    redirect("/register");
  }
  if (username.length < 3) {
    await setFlash("warning", "Username must be at least 3 characters.");
    redirect("/register");
  }
  if (password.length < 10) {
    await setFlash("warning", "Use a password with at least 10 characters.");
    redirect("/register");
  }

  await ready();
  const sql = getSql();
  try {
    await sql.begin(async (tx) => {
      const [alumni] = await tx<{ alumni_id: number }[]>`
        INSERT INTO alumni(
          first_name, middle_name, surname, gender, work, wife_name, father_name, mother_name, residential_area, status
        ) VALUES (
          ${profile.first_name}, ${profile.middle_name}, ${profile.surname}, ${profile.gender},
          ${profile.work}, ${profile.wife_name}, ${profile.father_name}, ${profile.mother_name},
          ${profile.residential_area}, 'Pending'
        )
        RETURNING alumni_id
      `;
      const alumniId = Number(alumni.alumni_id);
      await tx`UPDATE alumni SET membership_no = ${membershipNo(alumniId)} WHERE alumni_id = ${alumniId}`;
      const names = profile.children
        .split(/\r?\n/)
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name) => name.slice(0, 120));
      for (const name of names) {
        await tx`INSERT INTO children(alumni_id, child_name) VALUES (${alumniId}, ${name})`;
      }
      await tx`
        INSERT INTO users(username, password_hash, role, alumni_id)
        VALUES (${username}, ${hashPassword(password)}, 'alumni', ${alumniId})
      `;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      await setFlash("danger", "That username is already in use. Please choose another.");
      redirect("/register");
    }
    console.error("registerAction failed", error);
    await setFlash(
      "danger",
      "Registration could not be saved. Check that DATABASE_URL uses the Supabase Transaction pooler (port 6543).",
    );
    redirect("/register");
  }

  await setFlash("success", "Registration submitted. Your account is pending administrator approval.");
  redirect("/login");
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  if (user.role === "admin" || !user.alumni_id) redirect("/directory?notice=no-profile");
  const profile = readProfile(formData);
  if (!profile.first_name || !profile.surname || !GENDERS.has(profile.gender)) {
    await setFlash("warning", "First name and surname are required.");
    redirect("/profile");
  }
  await ready();
  const sql = getSql();
  const alumniId = user.alumni_id as number;
  await sql.begin(async (tx) => {
    await tx`
      UPDATE alumni SET
        first_name = ${profile.first_name},
        middle_name = ${profile.middle_name},
        surname = ${profile.surname},
        gender = ${profile.gender},
        work = ${profile.work},
        wife_name = ${profile.wife_name},
        father_name = ${profile.father_name},
        mother_name = ${profile.mother_name},
        residential_area = ${profile.residential_area},
        status = 'Pending',
        updated_at = CURRENT_TIMESTAMP
      WHERE alumni_id = ${alumniId}
    `;
    await tx`DELETE FROM children WHERE alumni_id = ${alumniId}`;
    const names = profile.children
      .split(/\r?\n/)
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => name.slice(0, 120));
    for (const name of names) {
      await tx`INSERT INTO children(alumni_id, child_name) VALUES (${alumniId}, ${name})`;
    }
  });
  await setFlash("success", "Profile changes submitted for administrator review.");
  redirect("/profile");
}

export async function editMemberAction(formData: FormData) {
  await requireAdmin();
  const alumniId = Number(formData.get("alumni_id"));
  const profile = readProfile(formData);
  if (!Number.isInteger(alumniId) || alumniId < 1) redirect("/admin/members");
  if (!profile.first_name || !profile.surname || !GENDERS.has(profile.gender)) {
    await setFlash("warning", "First name, surname, and gender are required.");
    redirect(`/admin/members/${alumniId}`);
  }
  await ready();
  const sql = getSql();
  const result = await sql`
    UPDATE alumni SET
      first_name = ${profile.first_name},
      middle_name = ${profile.middle_name},
      surname = ${profile.surname},
      gender = ${profile.gender},
      work = ${profile.work},
      wife_name = ${profile.wife_name},
      father_name = ${profile.father_name},
      mother_name = ${profile.mother_name},
      residential_area = ${profile.residential_area},
      updated_at = CURRENT_TIMESTAMP
    WHERE alumni_id = ${alumniId}
  `;
  if (result.count === 0) {
    await setFlash("danger", "That member record was not found.");
    redirect("/admin/members?status=All");
  }
  await saveChildren(alumniId, profile.children);
  await setFlash("success", "Member record updated.");
  redirect("/admin/members?status=All");
}

export async function setStatusAction(formData: FormData) {
  await requireAdmin();
  const alumniId = Number(formData.get("alumni_id"));
  const status = text(formData, "status") as MembershipStatus;
  if (!Number.isInteger(alumniId) || !STATUSES.has(status)) {
    await setFlash("danger", "That status change is not valid.");
    redirect("/admin/members");
  }
  await ready();
  const sql = getSql();
  const result = await sql`
    UPDATE alumni SET status = ${status}, updated_at = CURRENT_TIMESTAMP WHERE alumni_id = ${alumniId}
  `;
  if (result.count === 0) {
    await setFlash("danger", "That member record was not found.");
    redirect("/admin/members");
  }
  await setFlash("success", `Membership status changed to ${status}.`);
  redirect("/admin/members?status=Pending");
}

export async function accountAction(formData: FormData) {
  const me = await requireAdmin();
  const userId = Number(formData.get("user_id"));
  const action = text(formData, "action");
  if (!Number.isInteger(userId)) redirect("/admin/users");
  if (userId === me.user_id && (action === "deactivate" || action === "activate")) {
    await setFlash("warning", "You cannot deactivate your own account.");
    redirect("/admin/users");
  }
  await ready();
  const sql = getSql();
  if (action === "activate") {
    await sql`UPDATE users SET is_active = TRUE WHERE user_id = ${userId}`;
    await setFlash("success", "Account activated.");
  } else if (action === "deactivate") {
    await sql`UPDATE users SET is_active = FALSE WHERE user_id = ${userId}`;
    await setFlash("success", "Account deactivated.");
  } else if (action === "reset") {
    const temporary = randomBytes(12).toString("base64url");
    await sql`UPDATE users SET password_hash = ${hashPassword(temporary)} WHERE user_id = ${userId}`;
    await setFlash("warning", `Temporary password (share securely): ${temporary}`);
  } else {
    await setFlash("danger", "That account action is not valid.");
  }
  redirect("/admin/users");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser();
  await ready();
  const sql = getSql();
  const [row] = await sql<{ password_hash: string }[]>`
    SELECT password_hash FROM users WHERE user_id = ${user.user_id}
  `;
  const current = String(formData.get("old_password") ?? "");
  const next = String(formData.get("new_password") ?? "");
  if (!row || !verifyPassword(row.password_hash, current)) {
    await setFlash("danger", "Current password is incorrect.");
    redirect("/password");
  }
  if (next.length < 10) {
    await setFlash("warning", "New password must contain at least 10 characters.");
    redirect("/password");
  }
  await sql`UPDATE users SET password_hash = ${hashPassword(next)} WHERE user_id = ${user.user_id}`;
  await setFlash("success", "Password updated.");
  redirect("/dashboard");
}
