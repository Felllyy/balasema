import type { InstitutionId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import { isDemoMode } from "./demo-mode.ts";
import type { InstitutionAdmin, SuperAdmin } from "./records.ts";
import { plain } from "./rows.ts";

export type DemoRole = "warga" | "petugas" | "admin" | "super";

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

export function findDemoSuperAdmin() {
  if (!isDemoMode()) return undefined;
  return plain<SuperAdmin>(
    database().prepare("SELECT id, username, name, title FROM super_admins WHERE active = 1 LIMIT 1").get(),
  );
}
