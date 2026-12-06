import { findService, type BuildingId, type InstitutionId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import { institutionByBuilding, institutions } from "./institutions.ts";
import type { BuildingMapStat } from "./records.ts";

export type MapStatsScope =
  | { role: "super_admin" }
  | { role: "admin_instansi"; institutionId: InstitutionId }
  | { role: "warga"; ownerId: string }
  | { role: "petugas" };

type MapCounts = Pick<
  BuildingMapStat,
  "pendingApplications" | "newApplications" | "documentsToReview" | "totalApplications"
>;

function emptyMapCounts(): MapCounts {
  return { pendingApplications: 0, newApplications: 0, documentsToReview: 0, totalApplications: 0 };
}

function addCounts(total: MapCounts, counts: MapCounts) {
  total.pendingApplications += counts.pendingApplications;
  total.newApplications += counts.newApplications;
  total.documentsToReview += counts.documentsToReview;
  total.totalApplications += counts.totalApplications;
}

export function getInstitutionMapTotals(
  stats: Record<BuildingId, BuildingMapStat>,
  id: InstitutionId,
): MapCounts {
  const totals = emptyMapCounts();
  for (const stat of Object.values(stats)) {
    if (stat.institutionId === id) addCounts(totals, stat);
  }
  return totals;
}

export function getBuildingMapStats(): Record<BuildingId, BuildingMapStat> {
  return getScopedBuildingMapStats({ role: "super_admin" });
}

export function getScopedBuildingMapStats(scope: MapStatsScope): Record<BuildingId, BuildingMapStat> {
  const result = {} as Record<BuildingId, BuildingMapStat>;
  const visibility = {
    super_admin: "all",
    admin_instansi: "institution",
    warga: "citizen",
    petugas: "public",
  } as const;
  for (const buildingId of Object.keys(institutionByBuilding) as BuildingId[]) {
    const institution = institutionByBuilding[buildingId];
    result[buildingId] = {
      buildingId,
      institutionId: institution.id,
      institutionName: institution.name,
      shortName: institution.shortName,
      ...emptyMapCounts(),
      badgeText: "",
      locked: scope.role === "admin_instansi" && scope.institutionId !== institution.id,
      scope: visibility[scope.role],
    };
  }
  if (scope.role === "petugas") return result;

  let filter = "";
  const params: string[] = [];
  if (scope.role === "admin_instansi") {
    filter = "WHERE a.currentInstitutionId = ?";
    params.push(scope.institutionId);
  } else if (scope.role === "warga") {
    filter = "WHERE a.ownerId = ?";
    params.push(scope.ownerId);
  }
  const citizen = scope.role === "warga";
  const rows = database()
    .prepare(
      `
    SELECT a.currentInstitutionId, a.serviceId,
      COUNT(*) AS totalApplications,
      SUM(a.status IN ('diajukan','diajukan_ulang')) AS newApplications,
      SUM(a.status IN ('diajukan','ditinjau','diajukan_ulang','diteruskan') OR
          (? = 1 AND a.status = 'perlu_revisi')) AS pendingApplications,
      SUM(CASE WHEN a.status NOT IN ('terbit','ditolak') THEN (
        SELECT COUNT(*) FROM application_documents d
        WHERE d.applicationId = a.id AND (d.status = 'menunggu' OR (? = 1 AND d.status = 'perlu_revisi'))
      ) ELSE 0 END) AS documentsToReview
    FROM applications a ${filter}
    GROUP BY a.currentInstitutionId, a.serviceId
  `,
    )
    .all(Number(citizen), Number(citizen), ...params) as (MapCounts & {
    currentInstitutionId: InstitutionId;
    serviceId: string;
  })[];

  for (const row of rows) {
    const service = findService(row.serviceId);
    // Cross-institution stages follow the active reviewer's main counter.
    const buildingId =
      service && institutionByBuilding[service.buildingId].id === row.currentInstitutionId
        ? service.buildingId
        : institutions[row.currentInstitutionId].buildingId;
    addCounts(result[buildingId], row);
  }
  for (const stat of Object.values(result)) {
    if (stat.pendingApplications > 0) {
      stat.badgeText =
        String(stat.pendingApplications).padStart(2, "0") + (citizen ? " Ajuan Anda" : " Menunggu");
    } else if (!citizen && stat.documentsToReview > 0) {
      stat.badgeText = String(stat.documentsToReview).padStart(2, "0") + " Berkas";
    }
  }
  return result;
}
