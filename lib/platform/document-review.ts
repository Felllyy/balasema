import { type InstitutionId } from "../../data/catalog.ts";
import { applicationQueries } from "./application-queries.ts";
import { atomic } from "./database.ts";
import { pushNotification, recordAudit } from "./events.ts";
import { institutions, type ApplicationStatus, type DocumentStatus } from "./institutions.ts";
import type { InstitutionAdmin } from "./records.ts";
import { PlatformAccessError, PlatformInputError } from "./records.ts";

export function verifyApplicationDocument(
  admin: InstitutionAdmin,
  documentId: string,
  decision: DocumentStatus,
  reviewNoteInput: unknown,
  isSuperAdmin = false,
) {
  if (!["terverifikasi", "perlu_revisi", "ditolak"].includes(decision)) {
    throw new PlatformInputError("Pilih status verifikasi dokumen yang valid.");
  }
  const reviewNote = typeof reviewNoteInput === "string" ? reviewNoteInput.trim().slice(0, 500) : "";

  return atomic((db) => {
    const doc = applicationQueries.documentForReview(db).get(documentId) as
      | {
          id: string;
          applicationId: string;
          requirementLabel: string;
          ownerId: string;
          currentInstitutionId: InstitutionId;
          appStatus: ApplicationStatus;
          appTitle: string;
        }
      | undefined;

    if (!doc) throw new PlatformInputError("Dokumen tidak ditemukan.");
    if (!isSuperAdmin && doc.currentInstitutionId !== admin.institutionId) {
      throw new PlatformAccessError("Anda tidak berwenang memverifikasi dokumen untuk instansi lain.");
    }

    const now = Date.now();
    applicationQueries
      .setDocumentReview(db)
      .run(decision, reviewNote, isSuperAdmin ? null : admin.id, now, documentId);

    // Move application from diajukan/diajukan_ulang to ditinjau automatically when admin starts verifying
    if (doc.appStatus === "diajukan" || doc.appStatus === "diajukan_ulang") {
      applicationQueries.startReview(db).run(now, doc.applicationId);
    } else {
      applicationQueries.touchApplication(db).run(now, doc.applicationId);
    }

    applicationQueries
      .recordReview(db)
      .run(
        doc.applicationId,
        doc.applicationId,
        `Verifikasi Berkas · ${institutions[admin.institutionId].shortName}`,
        admin.institutionId,
        admin.id,
        admin.name,
        `Berkas "${doc.requirementLabel}" ditandai ${decision === "terverifikasi" ? "Terverifikasi" : decision === "perlu_revisi" ? "Perlu Revisi" : "Ditolak"}`,
        doc.appStatus,
        doc.applicationId,
        reviewNote,
        now,
      );

    if (decision === "perlu_revisi") {
      pushNotification(db, {
        recipientType: "warga",
        recipientId: doc.ownerId,
        applicationId: doc.applicationId,
        kind: "revisi",
        title: `Catatan Berkas · ${doc.applicationId}`,
        message: `Berkas "${doc.requirementLabel}" pada ${doc.appTitle} perlu perbaikan: ${reviewNote || "Periksa catatan petugas."}`,
      });
    }

    recordAudit(db, {
      actorType: "admin",
      actorId: admin.id,
      actorName: admin.name,
      institutionId: admin.institutionId,
      action: `document_${decision}`,
      targetType: "application_document",
      targetId: documentId,
      metadata: { applicationId: doc.applicationId, reviewNote },
    });

    return doc.applicationId;
  });
}
