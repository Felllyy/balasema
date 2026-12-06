import { getCurrentAuth, resolveInstitutionActor } from "@/lib/auth/session";
import { institutions, isInstitutionId } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed } from "@/lib/platform/store";
import { notFound, redirect } from "next/navigation";
import "server-only";
type Props = { params: Promise<{ institution: string }> };
export async function loadInstitutionAdminLogin({ params }: Props) {
  await ensureLocalPlatformSeed();
  const { institution } = await params;
  if (!isInstitutionId(institution)) notFound();

  const auth = await getCurrentAuth();
  if (resolveInstitutionActor(auth, institution)) {
    redirect(`/admin/${institution}`);
  }

  const inst = institutions[institution];

  return { institution, auth, inst };
}
