import { getCurrentAuth, resolveInstitutionActor } from "@/lib/auth/session";
import { isInstitutionId } from "@/lib/platform/institutions";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Semua peran masuk lewat /masuk. Alamat lama ini tetap berfungsi dan langsung memilih instansinya. */
export default async function InstitutionAdminLoginPage({
  params,
}: {
  params: Promise<{ institution: string }>;
}) {
  const { institution } = await params;
  if (!isInstitutionId(institution)) notFound();
  if (resolveInstitutionActor(await getCurrentAuth(), institution)) redirect(`/admin/${institution}`);
  redirect(`/masuk?peran=admin&instansi=${institution}`);
}
