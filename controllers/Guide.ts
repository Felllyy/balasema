import { findService } from "@/data/catalog";
import { getCurrentAuth } from "@/lib/auth/session";
import { canManageInstitution, isAdminRole } from "@/lib/auth/types";
import { institutions, resolveWorkflowStages } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed, listBusinesses, listCitizenApplications } from "@/lib/platform/store";
import { notFound } from "next/navigation";
import "server-only";
type Props = { params: Promise<{ id: string }> };
export async function loadGuide({ params }: Props) {
  await ensureLocalPlatformSeed();
  const [{ id }, auth] = await Promise.all([params, getCurrentAuth()]);
  const service = findService(id);
  if (!service) notFound();

  const institution = institutions[service.institutionId];
  const defaultStages = resolveWorkflowStages(service.id, "rendah");
  const isCitizen = auth?.role === "warga";
  const isAdmin = isAdminRole(auth);
  const canManageThisService = canManageInstitution(auth, service.institutionId);
  const businesses = isCitizen && auth ? listBusinesses(auth.id) : [];
  const existingApps = isCitizen && auth ? listCitizenApplications(auth.id, service.id) : [];
  const loginReturn = `/akun?kembali=${encodeURIComponent(`/layanan/${service.id}`)}`;

  return {
    auth,
    service,
    institution,
    defaultStages,
    isCitizen,
    isAdmin,
    canManageThisService,
    businesses,
    existingApps,
    loginReturn,
  };
}
