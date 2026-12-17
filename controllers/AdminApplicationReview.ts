import { getCurrentAuth, resolveInstitutionActor } from "@/lib/auth/session";
import { institutions, isInstitutionId } from "@/lib/platform/institutions";
import {
  ensureLocalPlatformSeed,
  getInstitutionApplicationDetail,
  PlatformAccessError,
} from "@/lib/platform/store";
import { workflowOptions } from "@/lib/platform/workflow-rules";
import { notFound, redirect } from "next/navigation";
import "server-only";

export async function loadAdminApplicationReview({
  params,
  searchParams,
}: {
  params: Promise<{ institution: string; id: string }>;
  searchParams: Promise<{ diproses?: string }>;
}) {
  await ensureLocalPlatformSeed();
  const [{ institution, id }, query, auth] = await Promise.all([params, searchParams, getCurrentAuth()]);
  if (!isInstitutionId(institution)) notFound();
  if (!auth) redirect(`/admin/${institution}/login`);

  const inst = institutions[institution];
  const actor = resolveInstitutionActor(auth, institution);

  if (!actor) {
    const ownInst = auth.institutionId ? institutions[auth.institutionId] : null;
    return { screen: "restricted" as const, institution, auth, inst, ownInst };
  }

  let detail;
  try {
    detail = getInstitutionApplicationDetail(actor.admin, id, actor.isSuperAdmin);
  } catch (error) {
    if (error instanceof PlatformAccessError) {
      return { screen: "unavailable" as const, institution, inst, error };
    }
    throw error;
  }

  if (!detail) notFound();

  const { application, business, documents, history, issued, stages, canAct } = detail;
  const { forwardStage, finalizeBlocker } = workflowOptions(
    stages,
    application,
    documents.map((doc) => doc.status),
  );

  return {
    screen: "ready" as const,
    institution,
    query,
    inst,
    application,
    business,
    documents,
    history,
    issued,
    stages,
    canAct,
    forwardTo: forwardStage?.institutionId,
    finalizeBlocker,
  };
}
