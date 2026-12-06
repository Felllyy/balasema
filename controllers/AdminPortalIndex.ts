import { getCurrentAuth } from "@/lib/auth/session";
import { ensureLocalPlatformSeed, getScopedBuildingMapStats } from "@/lib/platform/store";
import { redirect } from "next/navigation";
import "server-only";

export async function loadAdminPortalIndex() {
  await ensureLocalPlatformSeed();
  const auth = await getCurrentAuth();

  if (!auth) {
    redirect("/masuk?peran=admin");
  }

  if (auth.role !== "admin_instansi" && auth.role !== "super_admin") {
    return { screen: "restricted" as const, auth };
  }

  const mapStats =
    auth.role === "super_admin"
      ? getScopedBuildingMapStats({ role: "super_admin" })
      : getScopedBuildingMapStats({ role: "admin_instansi", institutionId: auth.institutionId! });

  return { screen: "ready" as const, auth, mapStats };
}
