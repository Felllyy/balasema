import { getCurrentAuth } from "@/lib/auth/session";
import { ensureLocalPlatformSeed, getSuperAdminOverview } from "@/lib/platform/store";
import { redirect } from "next/navigation";
import "server-only";

export async function loadSuperAdminDashboard() {
  await ensureLocalPlatformSeed();
  const auth = await getCurrentAuth();

  if (!auth) {
    redirect("/masuk?peran=super");
  }

  if (auth.role !== "super_admin") {
    return { screen: "restricted" as const, auth };
  }

  const data = getSuperAdminOverview();

  return { screen: "ready" as const, auth, data };
}
