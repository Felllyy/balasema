import { type PortalTab } from "@/components/auth/CentralPortal";
import { getCurrentAuth, safeReturnPath } from "@/lib/auth/session";
import { homePathForAuth } from "@/lib/auth/types";
import { isInstitutionId } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed, isDemoMode } from "@/lib/platform/store";
import { redirect } from "next/navigation";
import "server-only";

export async function loadCentralLogin({
  searchParams,
}: {
  searchParams: Promise<{
    peran?: string;
    mode?: string;
    instansi?: string;
    kembali?: string;
  }>;
}) {
  await ensureLocalPlatformSeed();
  const [auth, query] = await Promise.all([getCurrentAuth(), searchParams]);

  // If already authenticated, route directly to the user's authorized workspace
  if (auth) {
    redirect(homePathForAuth(auth));
  }

  // "?peran=super" tidak lagi membuka apa pun di portal publik; jatuh kembali ke tab warga.
  const initialTab: PortalTab = query.peran === "admin" ? "admin" : "warga";
  const initialMode = query.mode === "daftar" ? "daftar" : "masuk";
  const initialInstitution = query.instansi && isInstitutionId(query.instansi) ? query.instansi : "dpmptsp";
  const returnTo = safeReturnPath(query.kembali, "/");

  return { initialTab, initialMode, initialInstitution, returnTo, demo: isDemoMode() } as const;
}
