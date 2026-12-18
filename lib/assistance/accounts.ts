import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { atomic, database } from "./database.ts";
import type { Account, Role } from "./records.ts";
import { InputError } from "./records.ts";
import { cleanText } from "./validation.ts";

const passwordKey = promisify(scrypt);

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

const sessionLifetime = 60 * 60 * 24 * 7;

export const sessionMaxAge = sessionLifetime;

function cleanUsername(value: unknown) {
  const username = cleanText(value, 3, 40, "Gunakan nama pengguna sepanjang 3 sampai 40 karakter.").toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(username)) {
    throw new InputError(
      "Gunakan huruf, angka, titik, garis bawah, atau tanda hubung. Awali dengan huruf atau angka.",
    );
  }
  return username;
}

async function hashPassword(password: unknown) {
  if (typeof password !== "string" || password.length < 10 || password.length > 128) {
    throw new InputError("Gunakan kata sandi sepanjang 10 sampai 128 karakter.");
  }
  const salt = randomBytes(16).toString("hex");
  const key = (await passwordKey(password, salt, 64)) as Buffer;
  return salt + "." + key.toString("hex");
}

export async function registerAccount(name: unknown, username: unknown, password: unknown) {
  const account: Account = {
    id: randomUUID(),
    name: cleanText(name, 2, 70, "Masukkan nama panggilan sepanjang 2 sampai 70 karakter."),
    username: cleanUsername(username),
    role: "warga",
  };
  const hash = await hashPassword(password);
  const result = database()
    .prepare("INSERT OR IGNORE INTO accounts(id,username,name,passhash,role) VALUES(?,?,?,?,?)")
    .run(account.id, account.username, account.name, hash, account.role);
  if (!result.changes) throw new InputError("Nama pengguna ini sudah dipakai. Pilih nama lain.");
  return account;
}

export async function provisionStaff(usernameInput: unknown, password: unknown, nameInput: unknown) {
  const username = cleanUsername(usernameInput);
  const name = cleanText(nameInput, 2, 70, "Gunakan nama petugas sepanjang 2 sampai 70 karakter.");
  const hash = await hashPassword(password);
  atomic((db) => {
    const existing = db.prepare("SELECT id,role FROM accounts WHERE username=?").get(username);
    if (existing && existing.role !== "petugas")
      throw new InputError("Nama pengguna ini telah terdaftar sebagai warga.");
    if (existing) {
      db.prepare("UPDATE accounts SET name=?, passhash=? WHERE id=?").run(name, hash, existing.id);
      db.prepare("DELETE FROM sessions WHERE accountId=?").run(existing.id);
    } else {
      db.prepare("INSERT INTO accounts(id,username,name,passhash,role) VALUES(?,?,?,?,'petugas')").run(
        randomUUID(),
        username,
        name,
        hash,
      );
    }
    db.prepare("DELETE FROM login_attempts WHERE key=?").run(digest(username));
  });
}

export async function authenticate(usernameInput: unknown, password: unknown) {
  const username = cleanUsername(usernameInput);
  const failure = "Nama pengguna atau kata sandi belum sesuai.";
  if (typeof password !== "string" || password.length > 128 || !password.length)
    throw new InputError(failure);
  const key = digest(username);
  const now = Date.now();
  const count = atomic((db) => {
    db.prepare("DELETE FROM login_attempts WHERE until<=?").run(now);
    db.prepare(
      `INSERT INTO login_attempts(key,count,until) VALUES(?,1,?)
      ON CONFLICT(key) DO UPDATE SET count = count + 1`,
    ).run(key, now + 15 * 60_000);
    return Number(db.prepare("SELECT count FROM login_attempts WHERE key=?").get(key)?.count);
  });
  if (count > 12) throw new InputError("Terlalu banyak percobaan masuk. Coba kembali dalam 15 menit.");
  const row = database()
    .prepare("SELECT id,username,name,role,passhash FROM accounts WHERE username=?")
    .get(username);
  const [salt, hash] = row
    ? String(row.passhash).split(".")
    : ["edb54e0eede4017eb4a7ccf862b33cca", "00".repeat(64)];
  const candidate = (await passwordKey(password, salt, 64)) as Buffer;
  if (!timingSafeEqual(candidate, Buffer.from(hash, "hex")) || !row) throw new InputError(failure);
  database().prepare("DELETE FROM login_attempts WHERE key=?").run(key);
  return {
    id: String(row.id),
    username: String(row.username),
    name: String(row.name),
    role: row.role as Role,
  };
}

export function issueSession(accountId: string) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  atomic((db) => {
    db.prepare("DELETE FROM sessions WHERE expiresAt<=?").run(now);
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      digest(token),
      accountId,
      now + sessionLifetime * 1000,
    );
  });
  return token;
}

export function readSession(token?: string): Account | undefined {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return;
  return database()
    .prepare(
      `SELECT a.id,a.username,a.name,a.role FROM sessions s JOIN accounts a ON a.id=s.accountId
    WHERE s.token=? AND s.expiresAt>?`,
    )
    .get(digest(token), Date.now()) as Account | undefined;
}

export function revokeSession(token?: string) {
  if (token) database().prepare("DELETE FROM sessions WHERE token=?").run(digest(token));
}
