import type { InstitutionId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import { isDemoMode } from "./demo-mode.ts";
import type { InstitutionAdmin } from "./records.ts";
import { plain } from "./rows.ts";

// Super Admin sengaja tidak punya jalur demo tanpa kata sandi.
export type DemoRole = "warga" | "petugas" | "admin";

export function findDemoCitizen(role: "warga" | "petugas") {
  if (!isDemoMode()) return undefined;
  return plain<{ id: string }>(
    database().prepare("SELECT id FROM accounts WHERE username = ? AND role = ?").get(`${role}.demo`, role),
  );
}

export function findDemoAdmin(institutionId: InstitutionId) {
  if (!isDemoMode()) return undefined;
  return plain<InstitutionAdmin>(
    database()
      .prepare(
        "SELECT id, institutionId, username, name, title FROM institution_admins WHERE institutionId = ? AND active = 1 LIMIT 1",
      )
      .get(institutionId),
  );
}
