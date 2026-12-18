import { type InstitutionId, type ServiceId } from "../../data/catalog.ts";
import { listCitizenApplications } from "./applications.ts";
import { listBusinesses } from "./businesses.ts";
import { database } from "./database.ts";
import { getBuildingMapStats } from "./map-stats.ts";
import type {
  ApplicationDocumentRecord,
  ApplicationSummary,
  AuditLogRecord,
  IssuedDocumentRecord,
  NotificationRecord,
} from "./records.ts";
import { plainAll } from "./rows.ts";

export function getSuperAdminOverview() {
  const db = database();
  const applications = plainAll<ApplicationSummary>(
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
        ORDER BY a.updatedAt DESC
        LIMIT 50
      `,
      )
      .all(),
  );
  const auditLogs = plainAll<AuditLogRecord>(
    db.prepare("SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 30").all(),
  );
  const totalUsers = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM accounts WHERE role = 'warga'").get() as { c: number }).c,
  );
  const totalBusinesses = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM businesses").get() as { c: number }).c,
  );
  const totalIssued = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM issued_documents").get() as { c: number }).c,
  );
  const mapStats = getBuildingMapStats();
  const counts = {
    totalApplications: applications.length,
    pending: applications.filter((a) =>
      ["diajukan", "ditinjau", "diajukan_ulang", "diteruskan"].includes(a.status),
    ).length,
    revision: applications.filter((a) => a.status === "perlu_revisi").length,
    issued: totalIssued,
    rejected: applications.filter((a) => a.status === "ditolak").length,
    totalUsers,
    totalBusinesses,
  };
  return { counts, applications, auditLogs, mapStats };
}

export function getCitizenDashboardOverview(ownerId: string) {
  const db = database();
  const apps = listCitizenApplications(ownerId);
  const businesses = listBusinesses(ownerId);
  const documents = plainAll<ApplicationDocumentRecord & { applicationTitle: string; serviceId: ServiceId }>(
    db
      .prepare(
        `
        SELECT d.*, a.title AS applicationTitle, a.serviceId AS serviceId
        FROM application_documents d
        JOIN applications a ON a.id = d.applicationId
        WHERE d.ownerId = ?
        ORDER BY d.uploadedAt DESC
      `,
      )
      .all(ownerId),
  );
  const issuedDocuments = plainAll<IssuedDocumentRecord>(
    db.prepare("SELECT * FROM issued_documents WHERE ownerId = ? ORDER BY issuedAt DESC").all(ownerId),
  );
  const notifications = plainAll<NotificationRecord>(
    db
      .prepare(
        "SELECT * FROM notifications WHERE recipientType='warga' AND recipientId=? ORDER BY createdAt DESC LIMIT 30",
      )
      .all(ownerId),
  );

  const counts = {
    total: apps.length,
    pending: apps.filter((a) => a.status === "diajukan" || a.status === "diajukan_ulang").length,
    inProgress: apps.filter((a) => a.status === "ditinjau" || a.status === "diteruskan").length,
    approved: apps.filter((a) => a.status === "disetujui" || a.status === "terbit").length,
    revision: apps.filter((a) => a.status === "perlu_revisi").length,
    rejected: apps.filter((a) => a.status === "ditolak").length,
    unreadNotifications: notifications.filter((n) => n.isRead === 0).length,
  };

  return { counts, applications: apps, businesses, documents, issuedDocuments, notifications };
}

export function markCitizenNotificationsRead(ownerId: string) {
  database()
    .prepare("UPDATE notifications SET isRead = 1 WHERE recipientType = 'warga' AND recipientId = ?")
    .run(ownerId);
}

export function markInstitutionNotificationsRead(institutionId: InstitutionId) {
  database()
    .prepare("UPDATE notifications SET isRead = 1 WHERE recipientType = 'instansi' AND recipientId = ?")
    .run(institutionId);
}

export function markSingleNotificationRead(
  notificationId: number,
  recipientType: "warga" | "instansi",
  recipientId: string,
) {
  const result = database()
    .prepare(
      "UPDATE notifications SET isRead = 1 WHERE id = ? AND recipientType = ? AND recipientId = ? AND isRead = 0",
    )
    .run(notificationId, recipientType, recipientId);
  return Number(result.changes ?? 0) > 0;
}

export interface HeaderNotificationsPayload {
  items: NotificationRecord[];
  unreadCount: number;
  viewAllHref: string;
  itemBaseHref: string;
}

export function getHeaderNotifications(
  auth: { role: string; id: string; institutionId?: InstitutionId | null } | null,
): HeaderNotificationsPayload | null {
  if (!auth) return null;
  const db = database();
  if (auth.role === "warga") {
    const items = plainAll<NotificationRecord>(
      db
        .prepare(
          "SELECT * FROM notifications WHERE recipientType='warga' AND recipientId=? ORDER BY isRead ASC, createdAt DESC LIMIT 5",
        )
        .all(auth.id),
    );
    const unreadRow = db
      .prepare(
        "SELECT COUNT(*) AS c FROM notifications WHERE recipientType='warga' AND recipientId=? AND isRead=0",
      )
      .get(auth.id) as { c: number } | undefined;
    return {
      items,
      unreadCount: Number(unreadRow?.c ?? 0),
      viewAllHref: "/dasbor?tab=notifikasi",
      itemBaseHref: "/dasbor/permohonan",
    };
  }
  if (auth.role === "admin_instansi" && auth.institutionId) {
    const items = plainAll<NotificationRecord>(
      db
        .prepare(
          "SELECT * FROM notifications WHERE recipientType='instansi' AND recipientId=? ORDER BY isRead ASC, createdAt DESC LIMIT 5",
        )
        .all(auth.institutionId),
    );
    const unreadRow = db
      .prepare(
        "SELECT COUNT(*) AS c FROM notifications WHERE recipientType='instansi' AND recipientId=? AND isRead=0",
      )
      .get(auth.institutionId) as { c: number } | undefined;
    return {
      items,
      unreadCount: Number(unreadRow?.c ?? 0),
      viewAllHref: `/admin/${auth.institutionId}`,
      itemBaseHref: `/admin/${auth.institutionId}/permohonan`,
    };
  }
  return null;
}

export function getInstitutionDashboardData(institutionId: InstitutionId, statusFilter?: string) {
  const db = database();
  const allRows = plainAll<ApplicationSummary>(
    db
      .prepare(
        `
        SELECT DISTINCT
          a.*,
          acc.name AS ownerName,
          b.name AS businessName,
          (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id AND d.status IN ('menunggu','perlu_revisi')) AS pendingDocsCount,
          (SELECT COUNT(*) FROM application_documents d WHERE d.applicationId = a.id) AS totalDocsCount
        FROM applications a
        JOIN accounts acc ON acc.id = a.ownerId
        JOIN businesses b ON b.id = a.businessId
        LEFT JOIN application_history h ON h.applicationId = a.id AND h.institutionId = ?
        WHERE a.currentInstitutionId = ? OR h.institutionId = ?
        ORDER BY CASE WHEN a.currentInstitutionId = ? THEN 0 ELSE 1 END, a.updatedAt DESC
      `,
      )
      .all(institutionId, institutionId, institutionId, institutionId),
  );

  const assigned = allRows.filter((r) => r.currentInstitutionId === institutionId);
  const stats = {
    total: allRows.length,
    assignedCount: assigned.length,
    pendingVerification: assigned.filter((a) =>
      ["diajukan", "ditinjau", "diajukan_ulang", "diteruskan"].includes(a.status),
    ).length,
    approved: allRows.filter((a) => a.status === "disetujui" || a.status === "terbit").length,
    rejected: allRows.filter((a) => a.status === "ditolak").length,
    revision: assigned.filter((a) => a.status === "perlu_revisi").length,
    documentsToReview: assigned.reduce((acc, row) => acc + Number(row.pendingDocsCount || 0), 0),
  };

  const validStatuses = new Set([
    "diajukan",
    "ditinjau",
    "perlu_revisi",
    "diajukan_ulang",
    "diteruskan",
    "disetujui",
    "ditolak",
    "terbit",
  ]);
  const applications =
    statusFilter && validStatuses.has(statusFilter)
      ? allRows.filter((a) => a.status === statusFilter)
      : allRows;

  const auditLogs = plainAll<AuditLogRecord>(
    db
      .prepare("SELECT * FROM audit_logs WHERE institutionId = ? ORDER BY createdAt DESC LIMIT 25")
      .all(institutionId),
  );

  const notifications = plainAll<NotificationRecord>(
    db
      .prepare(
        "SELECT * FROM notifications WHERE recipientType = 'instansi' AND recipientId = ? ORDER BY createdAt DESC LIMIT 15",
      )
      .all(institutionId),
  );

  return { stats, applications, auditLogs, notifications };
}
