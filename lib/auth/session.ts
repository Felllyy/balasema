import "server-only";
import { cookies } from "next/headers";
import { isVillageLocationPath, type InstitutionId } from "@/data/catalog";
import { issueSession, readSession, revokeSession, sessionMaxAge } from "@/lib/assistance/store";
import { institutions } from "@/lib/platform/institutions";
import {
  adminSessionMaxAge,
  issueAdminSession,
  issueSuperAdminSession,
  readAdminSession,
  readSuperAdminSession,
  revokeAdminSession,
  revokeSuperAdminSession,
  type InstitutionAdmin,
  type SuperAdmin,
} from "@/lib/platform/store";
import type { AuthIdentity } from "./types";

export const CITIZEN_COOKIE = "civitown_sid";
export const ADMIN_COOKIE = "civitown_admin_sid";
export const SUPER_ADMIN_COOKIE = "civitown_super_sid";

function cookieOptions(maxAge: number) {
  return {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge,
  };
}

/**
 * Revokes and deletes EVERY auth cookie across citizen, institution admin, and super admin.
 * Guarantees strict single-session mutual exclusion with zero cross-account residue.
 */
export async function clearAllAuthCookies() {
  const jar = await cookies();
  const citizenToken = jar.get(CITIZEN_COOKIE)?.value;
  const adminToken = jar.get(ADMIN_COOKIE)?.value;
  const superToken = jar.get(SUPER_ADMIN_COOKIE)?.value;

  if (citizenToken) revokeSession(citizenToken);
  if (adminToken) revokeAdminSession(adminToken);
  if (superToken) revokeSuperAdminSession(superToken);

  jar.delete(CITIZEN_COOKIE);
  jar.delete(ADMIN_COOKIE);
  jar.delete(SUPER_ADMIN_COOKIE);
}

export async function openCitizenSession(accountId: string) {
  await clearAllAuthCookies();
  const jar = await cookies();
  jar.set(CITIZEN_COOKIE, issueSession(accountId), cookieOptions(sessionMaxAge));
}

export async function openInstitutionAdminSession(admin: InstitutionAdmin) {
  await clearAllAuthCookies();
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, issueAdminSession(admin), cookieOptions(adminSessionMaxAge));
}

export async function openSuperAdminSession(admin: SuperAdmin) {
  await clearAllAuthCookies();
  const jar = await cookies();
  jar.set(SUPER_ADMIN_COOKIE, issueSuperAdminSession(admin), cookieOptions(adminSessionMaxAge));
}

/**
 * Single source of truth for the currently authenticated user, verified strictly on the server
 * from HTTP-only session cookies against SQLite. Always returns a plain RSC-serializable object.
 */
export async function getCurrentAuth(): Promise<AuthIdentity | null> {
  const jar = await cookies();

  const superToken = jar.get(SUPER_ADMIN_COOKIE)?.value;
  if (superToken) {
    const superAdmin = readSuperAdminSession(superToken);
    if (superAdmin) {
      return {
        id: superAdmin.id,
        username: superAdmin.username,
        name: superAdmin.name,
        title: superAdmin.title,
        role: "super_admin",
        institutionId: null,
        institutionName: "Lintas Instansi CIVITOWN",
        institutionShortName: "Super Admin",
        institutionCode: "SUPER",
        managedBuildingId: null,
        permissions: {
          canExploreVillage: true,
          canSubmitApplications: false,
          canAccessCitizenDashboard: false,
          canAccessAssistanceDesk: false,
          canAccessAdminPortal: true,
          canManageAllInstitutions: true,
          canManageInstitution: null,
          managedBuildingId: null,
        },
      };
    }
  }

  const adminToken = jar.get(ADMIN_COOKIE)?.value;
  if (adminToken) {
    const admin = readAdminSession(adminToken);
    if (admin) {
      const inst = institutions[admin.institutionId];
      return {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        title: admin.title,
        role: "admin_instansi",
        institutionId: admin.institutionId,
        institutionName: inst.name,
        institutionShortName: inst.shortName,
        institutionCode: inst.code,
        managedBuildingId: inst.buildingId,
        permissions: {
          canExploreVillage: true,
          canSubmitApplications: false,
          canAccessCitizenDashboard: false,
          canAccessAssistanceDesk: false,
          canAccessAdminPortal: true,
          canManageAllInstitutions: false,
          canManageInstitution: admin.institutionId,
          managedBuildingId: inst.buildingId,
        },
      };
    }
  }

  const citizenToken = jar.get(CITIZEN_COOKIE)?.value;
  if (citizenToken) {
    const account = readSession(citizenToken);
    if (account) {
      const isCitizen = account.role === "warga";
      return {
        id: account.id,
        username: account.username,
        name: account.name,
        title: isCitizen ? "Pelaku UMKM / Masyarakat" : "Petugas Pendampingan CIVITOWN",
        role: account.role,
        institutionId: null,
        institutionName: null,
        institutionShortName: null,
        institutionCode: null,
        managedBuildingId: null,
        permissions: {
          canExploreVillage: true,
          canSubmitApplications: isCitizen,
          canAccessCitizenDashboard: isCitizen,
          canAccessAssistanceDesk: true,
          canAccessAdminPortal: false,
          canManageAllInstitutions: false,
          canManageInstitution: null,
          managedBuildingId: null,
        },
      };
    }
  }

  return null;
}

/**
 * Resolves an InstitutionAdmin actor context when the authenticated session is authorized
 * to manage `institutionId` (either the institution's own admin or a Super Admin).
 */
export function resolveInstitutionActor(
  auth: AuthIdentity | null,
  institutionId: InstitutionId,
): { admin: InstitutionAdmin; isSuperAdmin: boolean } | null {
  if (!auth) return null;
  if (auth.role === "super_admin") {
    return {
      admin: {
        id: auth.id,
        institutionId,
        username: auth.username,
        name: auth.name,
        title: auth.title,
      },
      isSuperAdmin: true,
    };
  }
  if (auth.role === "admin_instansi" && auth.institutionId === institutionId) {
    return {
      admin: {
        id: auth.id,
        institutionId,
        username: auth.username,
        name: auth.name,
        title: auth.title,
      },
      isSuperAdmin: false,
    };
  }
  return null;
}

export function safeReturnPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (trimmed === "/" || trimmed === "/akun") return trimmed;
  if (isVillageLocationPath(trimmed)) return trimmed;
  if (/^\/pendampingan(?:\?layanan=[a-z0-9-]{1,80}|\/[0-9A-F]{16})?$/.test(trimmed)) return trimmed;
  if (/^\/dasbor(?:\/permohonan\/[A-Z0-9-]{6,32})?(?:\?tab=[a-z-]+)?$/.test(trimmed)) return trimmed;
  if (/^\/layanan(?:\/[a-z-]{2,32}(?:#ajukan)?)?$/.test(trimmed)) return trimmed;
  return fallback;
}
