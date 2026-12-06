import { DatabaseSync } from "node:sqlite";
import { type ServiceId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import { resolveWorkflowStages } from "./institutions.ts";
import type {
  ApplicationDocumentRecord,
  ApplicationHistoryRecord,
  ApplicationSummary,
  BusinessRecord,
  InstitutionAdmin,
  IssuedDocumentRecord,
} from "./records.ts";
import { PlatformAccessError } from "./records.ts";
import { plain, plainAll } from "./rows.ts";

export function queryApplicationSummaryById(db: DatabaseSync, id: string): ApplicationSummary | undefined {
  return plain<ApplicationSummary>(
    db
      .prepare(
        `
        SELECT
          a.*,
          acc.name AS ownerName,
          b.name AS businessName,
          (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id AND d.status IN ('menunggu','perlu_revisi')) AS pendingDocsCount,
          (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id) AS totalDocsCount
        FROM applications a
        JOIN accounts acc ON acc.id = a.ownerId
        JOIN businesses b ON b.id = a.businessId
        WHERE a.id = ?
      `,
      )
      .get(id),
  );
}

export function listCitizenApplications(ownerId: string, serviceId?: ServiceId): ApplicationSummary[] {
  const sql = `
    SELECT
      a.*,
      acc.name AS ownerName,
      b.name AS businessName,
      (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id AND d.status IN ('menunggu','perlu_revisi')) AS pendingDocsCount,
      (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id) AS totalDocsCount
    FROM applications a
    JOIN accounts acc ON acc.id = a.ownerId
    JOIN businesses b ON b.id = a.businessId
    WHERE a.ownerId = ? ${serviceId ? "AND a.serviceId = ?" : ""}
    ORDER BY a.updatedAt DESC
  `;
  const rows = serviceId
    ? database().prepare(sql).all(ownerId, serviceId)
    : database().prepare(sql).all(ownerId);
  return plainAll<ApplicationSummary>(rows);
}

export function getCitizenApplicationDetail(ownerId: string, applicationId: string) {
  const db = database();
  const app = queryApplicationSummaryById(db, applicationId);
  if (!app || app.ownerId !== ownerId) return undefined;
  const business = plain<BusinessRecord>(
    db.prepare("SELECT * FROM businesses WHERE id = ?").get(app.businessId),
  )!;
  const documents = plainAll<ApplicationDocumentRecord>(
    db
      .prepare("SELECT * FROM application_documents WHERE applicationId = ? ORDER BY uploadedAt DESC")
      .all(applicationId),
  );
  const history = plainAll<ApplicationHistoryRecord>(
    db
      .prepare("SELECT * FROM application_history WHERE applicationId = ? ORDER BY id ASC")
      .all(applicationId),
  );
  const issued = plainAll<IssuedDocumentRecord>(
    db
      .prepare("SELECT * FROM issued_documents WHERE applicationId = ? ORDER BY issuedAt DESC")
      .all(applicationId),
  );
  const stages = resolveWorkflowStages(app.serviceId, app.riskLevel, app.kbliCode);
  return { application: app, business, documents, history, issued, stages };
}

export function getInstitutionApplicationDetail(
  admin: InstitutionAdmin,
  applicationId: string,
  isSuperAdmin = false,
) {
  const db = database();
  const app = queryApplicationSummaryById(db, applicationId);
  if (!app) return undefined;

  const hasHistory = db
    .prepare("SELECT 1 FROM application_history WHERE applicationId = ? AND institutionId = ? LIMIT 1")
    .get(applicationId, admin.institutionId);

  if (!isSuperAdmin && app.currentInstitutionId !== admin.institutionId && !hasHistory) {
    throw new PlatformAccessError("Permohonan ini tidak berada dalam kewenangan instansi Anda.");
  }

  const business = plain<BusinessRecord>(
    db.prepare("SELECT * FROM businesses WHERE id = ?").get(app.businessId),
  )!;
  const documents = plainAll<ApplicationDocumentRecord>(
    db
      .prepare("SELECT * FROM application_documents WHERE applicationId = ? ORDER BY uploadedAt DESC")
      .all(applicationId),
  );
  const history = plainAll<ApplicationHistoryRecord>(
    db
      .prepare("SELECT * FROM application_history WHERE applicationId = ? ORDER BY id ASC")
      .all(applicationId),
  );
  const issued = plainAll<IssuedDocumentRecord>(
    db
      .prepare("SELECT * FROM issued_documents WHERE applicationId = ? ORDER BY issuedAt DESC")
      .all(applicationId),
  );
  const stages = resolveWorkflowStages(app.serviceId, app.riskLevel, app.kbliCode);
  const canAct =
    (isSuperAdmin || app.currentInstitutionId === admin.institutionId) &&
    app.status !== "terbit" &&
    app.status !== "ditolak";

  return { application: app, business, documents, history, issued, stages, canAct };
}
