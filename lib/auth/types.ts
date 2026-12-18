import { buildings, type BuildingId, type InstitutionId } from "../../data/catalog.ts";

export type AuthRole = "warga" | "petugas" | "admin_instansi" | "super_admin";

export interface AuthPermissions {
  canExploreVillage: boolean;
  canSubmitApplications: boolean;
  canAccessCitizenDashboard: boolean;
  canAccessAssistanceDesk: boolean;
  canAccessAdminPortal: boolean;
  canManageAllInstitutions: boolean;
  canManageInstitution: InstitutionId | null;
  managedBuildingId: BuildingId | null;
}

export interface AuthIdentity {
  id: string;
  username: string;
  name: string;
  title: string;
  role: AuthRole;
  institutionId: InstitutionId | null;
  institutionName: string | null;
  institutionShortName: string | null;
  institutionCode: string | null;
  managedBuildingId: BuildingId | null;
  permissions: AuthPermissions;
}

export function isAdminRole(auth: AuthIdentity | null | undefined): boolean {
  return auth?.role === "admin_instansi" || auth?.role === "super_admin";
}

export function canManageInstitution(
  auth: AuthIdentity | null | undefined,
  institutionId: InstitutionId,
): boolean {
  if (!auth) return false;
  if (auth.role === "super_admin") return true;
  return auth.role === "admin_instansi" && auth.institutionId === institutionId;
}

export function canManageBuilding(
  auth: AuthIdentity | null | undefined,
  buildingId: BuildingId,
): boolean {
  return canManageInstitution(auth, buildings[buildingId].institutionId);
}

export function isBuildingLockedForAuth(
  auth: AuthIdentity | null | undefined,
  buildingId: BuildingId,
): boolean {
  return auth?.role === "admin_instansi" && !canManageBuilding(auth, buildingId);
}

export function homePathForAuth(auth: AuthIdentity): string {
  switch (auth.role) {
    case "super_admin":
      return "/admin/super";
    case "admin_instansi":
      return auth.institutionId ? `/admin/${auth.institutionId}` : "/admin";
    case "petugas":
      return "/pendampingan";
    case "warga":
    default:
      return "/";
  }
}

export function roleBadgeLabel(auth: AuthIdentity): string {
  switch (auth.role) {
    case "super_admin":
      return "Super Admin";
    case "admin_instansi":
      return auth.institutionShortName ? `Admin ${auth.institutionShortName}` : "Admin Instansi";
    case "petugas":
      return "Petugas BALESEMA";
    case "warga":
    default:
      return "Pelaku UMKM";
  }
}
