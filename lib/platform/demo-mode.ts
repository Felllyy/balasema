import { randomBytes } from "node:crypto";

/** Mode demo mengisi data contoh dan membuka tombol "Coba dengan akun demo". */
export function isDemoMode() {
  return process.env.NODE_ENV !== "production" || process.env.CIVITOWN_SEED_DEMO === "1";
}

/**
 * Kata sandi bawaan di README hanya berlaku saat pengembangan lokal. Di server publik, akun demo tanpa
 * kata sandi dari operator mendapat nilai acak dan hanya dapat dibuka lewat tombol demo.
 */
export function demoPassword(variable: string, localDefault: string) {
  const configured = process.env[variable];
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? randomBytes(24).toString("base64url") : localDefault;
}
