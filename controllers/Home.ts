import { locations } from "@/components/world/locations";
import { loadMapStats } from "@/controllers/mapStats";
import { buildings, findService, type BuildingId } from "@/data/catalog";
import { getCurrentAuth } from "@/lib/auth/session";
import { institutions } from "@/lib/platform/institutions";
import { ensureLocalPlatformSeed } from "@/lib/platform/store";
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

  const initialStats = loadMapStats(auth);

  const adminInst =
    auth?.role === "admin_instansi" && auth.institutionId ? institutions[auth.institutionId] : null;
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

  // Buildings visited by the scroll story on the home page: the path of a home food business,
  // from business registration to food permit to halal certification. Content comes from the catalog.
  const storyStops = (["perizinan", "pangan", "halal"] as const satisfies readonly BuildingId[]).map((id) => {
    const service = findService(id)!;
    const institution = institutions[service.institutionId];
    return {
      id,
      number: locations[id].number,
      building: buildings[id].name,
      purpose: buildings[id].purpose,
      institution: institution.name,
      institutionCode: institution.code,
      service: service.title,
      estimate: service.processingEstimate,
      steps: service.steps.map((step) => step.title),
      guide: service.actions.guide,
      village: service.actions.village,
    };
  });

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
    storyStops,
  } as const;
}
