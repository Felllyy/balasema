import { randomBytes, randomUUID } from "node:crypto";
import { type InstitutionId } from "../../data/catalog.ts";
import { adminSessionMaxAge, digest, hashPassword, verifyPassword } from "./credentials.ts";
import { atomic, database } from "./database.ts";
import { recordAudit } from "./events.ts";
import { institutions } from "./institutions.ts";
import type { InstitutionAdmin } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { plain } from "./rows.ts";
import { cleanText } from "./validation.ts";

export async function provisionInstitutionAdmin(
  institutionId: InstitutionId,
  usernameInput: string,
  password: string,
  nameInput: string,
  titleInput: string,
) {
  const username = cleanText(usernameInput, 3, 40, "Username admin 3 sampai 40 karakter.").toLowerCase();
  const name = cleanText(nameInput, 2, 70, "Nama admin 2 sampai 70 karakter.");
  const title = cleanText(titleInput, 2, 80, "Jabatan admin 2 sampai 80 karakter.");
  const passhash = await hashPassword(password);
  const now = Date.now();
  const db = database();
  db.prepare(
    `
    INSERT INTO institution_admins (id, institutionId, username, name, title, passhash, active, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(username) DO UPDATE SET
      institutionId = excluded.institutionId,
      name = excluded.name,
      title = excluded.title,
      passhash = excluded.passhash,
      active = 1
  `,
  ).run(randomUUID(), institutionId, username, name, title, passhash, now);
}

export async function authenticateInstitutionAdmin(
  institutionId: InstitutionId,
  usernameInput: unknown,
  passwordInput: unknown,
): Promise<InstitutionAdmin> {
  const username = cleanText(usernameInput, 3, 40, "Masukkan nama pengguna admin instansi.").toLowerCase();
  if (typeof passwordInput !== "string" || !passwordInput) {
    throw new PlatformInputError("Masukkan kata sandi admin instansi.");
  }

  const db = database();
  const attemptKey = `${institutionId}:${username}`;
  const now = Date.now();
  const attempt = db
    .prepare("SELECT count, until FROM admin_login_attempts WHERE key = ?")
    .get(attemptKey) as { count: number; until: number } | undefined;
  if (attempt && attempt.until > now && attempt.count >= 8) {
    throw new PlatformInputError("Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.");
  }

  const row = db
    .prepare(
      `
      SELECT id, institutionId, username, name, title, passhash, active
      FROM institution_admins
      WHERE username = ?
    `,
    )
    .get(username) as (InstitutionAdmin & { passhash: string; active: number }) | undefined;

  const valid = Boolean(
    row &&
    row.active === 1 &&
    row.institutionId === institutionId &&
    (await verifyPassword(passwordInput, row.passhash)),
  );

  if (!valid || !row) {
    const nextCount = attempt && attempt.until > now ? attempt.count + 1 : 1;
    db.prepare(
      `
      INSERT INTO admin_login_attempts (key, count, until) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET count = excluded.count, until = excluded.until
    `,
    ).run(attemptKey, nextCount, now + 10 * 60 * 1000);

    if (row && row.institutionId !== institutionId) {
      throw new PlatformInputError(
        `Akun ini bukan administrator untuk ${institutions[institutionId].shortName}. Gunakan halaman login instansi yang sesuai.`,
      );
    }
    throw new PlatformInputError("Nama pengguna atau kata sandi admin tidak sesuai.");
  }

  db.prepare("DELETE FROM admin_login_attempts WHERE key = ?").run(attemptKey);
  recordAudit(db, {
    actorType: "admin",
    actorId: row.id,
    actorName: row.name,
    institutionId,
    action: "admin_login",
    targetType: "institution",
    targetId: institutionId,
  });

  return {
    id: row.id,
    institutionId: row.institutionId,
    username: row.username,
    name: row.name,
    title: row.title,
  };
}

export function issueAdminSession(admin: InstitutionAdmin): string {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  atomic((db) => {
    db.prepare("DELETE FROM admin_sessions WHERE expiresAt <= ?").run(now);
    db.prepare(
      "INSERT INTO admin_sessions (token, adminId, institutionId, expiresAt) VALUES (?, ?, ?, ?)",
    ).run(digest(token), admin.id, admin.institutionId, now + adminSessionMaxAge * 1000);
  });
  return token;
}

export function readAdminSession(
  token?: string,
  requiredInstitutionId?: InstitutionId,
): InstitutionAdmin | undefined {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return undefined;
  const row = plain<InstitutionAdmin>(
    database()
      .prepare(
        `
        SELECT a.id, a.institutionId, a.username, a.name, a.title
        FROM admin_sessions s
        JOIN institution_admins a ON a.id = s.adminId
        WHERE s.token = ? AND s.expiresAt > ? AND a.active = 1
      `,
      )
      .get(digest(token), Date.now()),
  );
  if (!row) return undefined;
  if (requiredInstitutionId && row.institutionId !== requiredInstitutionId) return undefined;
  return row;
}

export function revokeAdminSession(token?: string) {
  if (!token) return;
  database().prepare("DELETE FROM admin_sessions WHERE token = ?").run(digest(token));
}
