import type { AuthIdentity } from "@/lib/auth/types";
import { getScopedBuildingMapStats } from "@/lib/platform/map-stats";
import "server-only";
export function loadMapStats(auth: AuthIdentity | null) {
  return auth?.role === "super_admin"
    ? getScopedBuildingMapStats({ role: "super_admin" })
    : auth?.role === "admin_instansi" && auth.institutionId
      ? getScopedBuildingMapStats({ role: "admin_instansi", institutionId: auth.institutionId })
      : auth?.role === "warga"
        ? getScopedBuildingMapStats({ role: "warga", ownerId: auth.id })
        : getScopedBuildingMapStats({ role: "petugas" });
}
