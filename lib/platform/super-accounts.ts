import { randomBytes, randomUUID } from "node:crypto";
import { adminSessionMaxAge, digest, hashPassword, verifyPassword } from "./credentials.ts";
import { atomic, database } from "./database.ts";
import { recordAudit } from "./events.ts";
import type { SuperAdmin } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { plain } from "./rows.ts";
import { cleanText } from "./validation.ts";

export async function provisionSuperAdmin(
  usernameInput: string,
  password: string,
  nameInput: string,
  titleInput: string,
) {
  const username = cleanText(usernameInput, 3, 40, "Username super admin 3 sampai 40 karakter.").toLowerCase();
  const name = cleanText(nameInput, 2, 70, "Nama super admin 2 sampai 70 karakter.");
  const title = cleanText(titleInput, 2, 80, "Jabatan super admin 2 sampai 80 karakter.");
  const passhash = await hashPassword(password);
  const now = Date.now();
  database()
    .prepare(
      `
    INSERT INTO super_admins (id, username, name, title, passhash, active, createdAt)
    VALUES (?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(username) DO UPDATE SET
      name = excluded.name,
      title = excluded.title,
      passhash = excluded.passhash,
      active = 1
  `,
    )
    .run(randomUUID(), username, name, title, passhash, now);
}

export async function authenticateSuperAdmin(
  usernameInput: unknown,
  passwordInput: unknown,
): Promise<SuperAdmin> {
  const username = cleanText(usernameInput, 3, 40, "Masukkan nama pengguna Super Admin.").toLowerCase();
  if (typeof passwordInput !== "string" || !passwordInput) {
    throw new PlatformInputError("Masukkan kata sandi Super Admin.");
  }
  const db = database();
  const attemptKey = `super:${username}`;
  const now = Date.now();
  const attempt = db
    .prepare("SELECT count, until FROM admin_login_attempts WHERE key = ?")
    .get(attemptKey) as { count: number; until: number } | undefined;
  if (attempt && attempt.until > now && attempt.count >= 8) {
    throw new PlatformInputError("Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.");
  }

  const row = plain<SuperAdmin & { passhash: string; active: number }>(
    db
      .prepare("SELECT id, username, name, title, passhash, active FROM super_admins WHERE username = ?")
      .get(username),
  );
  const valid = Boolean(row && row.active === 1 && (await verifyPassword(passwordInput, row.passhash)));
  if (!valid || !row) {
    const nextCount = attempt && attempt.until > now ? attempt.count + 1 : 1;
    db.prepare(
      `
      INSERT INTO admin_login_attempts (key, count, until) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET count = excluded.count, until = excluded.until
    `,
    ).run(attemptKey, nextCount, now + 10 * 60 * 1000);
    throw new PlatformInputError("Nama pengguna atau kata sandi Super Admin tidak sesuai.");
  }

  db.prepare("DELETE FROM admin_login_attempts WHERE key = ?").run(attemptKey);
  recordAudit(db, {
    actorType: "super_admin",
    actorId: row.id,
    actorName: row.name,
    institutionId: null,
    action: "super_admin_login",
    targetType: "system",
    targetId: "civitown",
  });
  return { id: row.id, username: row.username, name: row.name, title: row.title };
}

export function issueSuperAdminSession(admin: SuperAdmin): string {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  atomic((db) => {
    db.prepare("DELETE FROM super_admin_sessions WHERE expiresAt <= ?").run(now);
    db.prepare("INSERT INTO super_admin_sessions (token, superAdminId, expiresAt) VALUES (?, ?, ?)").run(
      digest(token),
      admin.id,
      now + adminSessionMaxAge * 1000,
    );
  });
  return token;
}

export function readSuperAdminSession(token?: string): SuperAdmin | undefined {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return undefined;
  return plain<SuperAdmin>(
    database()
      .prepare(
        `
        SELECT s.id, s.username, s.name, s.title
        FROM super_admin_sessions ses
        JOIN super_admins s ON s.id = ses.superAdminId
        WHERE ses.token = ? AND ses.expiresAt > ? AND s.active = 1
      `,
      )
      .get(digest(token), Date.now()),
  );
}

export function revokeSuperAdminSession(token?: string) {
  if (!token) return;
  database().prepare("DELETE FROM super_admin_sessions WHERE token = ?").run(digest(token));
}
