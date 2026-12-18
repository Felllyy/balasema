import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { PlatformInputError } from "./records.ts";

const passwordKey = promisify(scrypt);

export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export const adminSessionMaxAge = 60 * 60 * 12;

export async function hashPassword(password: string) {
  if (password.length < 10 || password.length > 128) {
    throw new PlatformInputError("Gunakan kata sandi sepanjang 10 sampai 128 karakter.");
  }
  const salt = randomBytes(16).toString("hex");
  const key = (await passwordKey(password, salt, 64)) as Buffer;
  return `${salt}.${key.toString("hex")}`;
}

export async function verifyPassword(password: string, passhash: string) {
  const [salt, hex] = passhash.split(".");
  if (!salt || !hex) return false;
  const derived = (await passwordKey(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hex, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
