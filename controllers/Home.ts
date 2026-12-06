import { loadMapStats } from "@/controllers/mapStats";
import { buildings, findService } from "@/data/catalog";
import { getCurrentAuth } from "@/lib/auth/session";
import { institutions } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed } from "@/lib/platform/store";
import { redirect } from "next/navigation";
import "server-only";

export async function loadHome({
  searchParams,
}: {
  searchParams: Promise<{ lokasi?: string | string[]; mode?: string | string[] }>;
}) {
  await ensureLocalPlatformSeed();
  const [query, auth] = await Promise.all([searchParams, getCurrentAuth()]);
  const rawLocation = typeof query.lokasi === "string" ? query.lokasi : null;
  const initialLocation = rawLocation && Object.hasOwn(buildings, rawLocation) ? rawLocation : null;
  const initialMode = query.mode === "eksplorasi" ? "explore" : "showcase";

  // Central Authentication Portal is the mandatory entry point before entering the 3D village
  if (!auth) {
    if (initialLocation) {
      redirect(`/masuk?kembali=${encodeURIComponent(`/?lokasi=${initialLocation}`)}`);
    }
    redirect("/masuk");
  }

  const initialStats = loadMapStats(auth);

  const adminInst =
    auth.role === "admin_instansi" && auth.institutionId ? institutions[auth.institutionId] : null;
  const adminServices = adminInst
    ? adminInst.serviceIds
        .map((id) => findService(id))
        .filter((svc): svc is NonNullable<typeof svc> => Boolean(svc))
    : [];

  const nibService = findService("perizinan")!;
  const umkmService = findService("umkm")!;
  const panganService = findService("pangan")!;
  const directoryIndexServices = (["halal", "informasi", "bangunan", "lingkungan"] as const)
    .map((id) => findService(id)!)
    .filter(Boolean);

  return {
    auth,
    initialLocation,
    initialMode,
    initialStats,
    adminInst,
    adminServices,
    nibService,
    umkmService,
    panganService,
    directoryIndexServices,
  } as const;
}
