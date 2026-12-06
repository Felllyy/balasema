import { getCurrentAuth, resolveInstitutionActor } from "@/lib/auth/session";
import { institutions, isInstitutionId } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed, getInstitutionDashboardData } from "@/lib/platform/store";
import { notFound, redirect } from "next/navigation";
import "server-only";
type Props = {
  params: Promise<{ institution: string }>;
  searchParams: Promise<{ status?: string }>;
};
export async function loadInstitutionDashboard({ params, searchParams }: Props) {
  await ensureLocalPlatformSeed();
  const [{ institution }, query, auth] = await Promise.all([params, searchParams, getCurrentAuth()]);
  if (!isInstitutionId(institution)) notFound();

  const inst = institutions[institution];

  if (!auth) {
    redirect(`/admin/${institution}/login`);
  }

  const actor = resolveInstitutionActor(auth, institution);

  // Strict RBAC + IBAC boundary: block cross-institution admins & citizen accounts explicitly
  if (!actor) {
    const ownInst = auth.institutionId ? institutions[auth.institutionId] : null;
    return { screen: "restricted" as const, institution, auth, inst, ownInst };
  }

  const data = getInstitutionDashboardData(institution, query.status);

  return { screen: "ready" as const, institution, query, inst, actor, data };
}
