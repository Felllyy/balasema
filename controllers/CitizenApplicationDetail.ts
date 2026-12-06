import { findService } from "@/data/catalog";
import { getCurrentAuth } from "@/lib/auth/session";
import { homePathForAuth } from "@/lib/auth/types";
import { institutions } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed, getCitizenApplicationDetail } from "@/lib/platform/store";
import { notFound, redirect } from "next/navigation";
import "server-only";

export async function loadCitizenApplicationDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ terkirim?: string; diperbarui?: string }>;
}) {
  await ensureLocalPlatformSeed();
  const [{ id }, query, auth] = await Promise.all([params, searchParams, getCurrentAuth()]);
  if (!auth) redirect(`/akun?kembali=${encodeURIComponent(`/dasbor/permohonan/${id}`)}`);
  if (auth.role !== "warga") redirect(homePathForAuth(auth));
  const account = auth;

  const detail = getCitizenApplicationDetail(account.id, id);
  if (!detail) notFound();

  const { application, business, documents, history, issued, stages } = detail;
  const service = findService(application.serviceId);
  const currentInst = institutions[application.currentInstitutionId];

  return { query, application, business, documents, history, issued, stages, service, currentInst };
}
