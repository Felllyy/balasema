import { randomBytes } from "node:crypto";
import { findService, type InstitutionId } from "../../data/catalog.ts";
import { applicationQueries } from "./application-queries.ts";
import { queryApplicationSummaryById } from "./applications.ts";
import { atomic } from "./database.ts";
import { pushNotification, recordAudit } from "./events.ts";
import { institutions, resolveWorkflowStages } from "./institutions.ts";
import type { AdminWorkflowAction, BusinessRecord, InstitutionAdmin, NotificationRecord } from "./records.ts";
import { PlatformAccessError, PlatformInputError } from "./records.ts";
import { cleanText } from "./validation.ts";
import { workflowOptions } from "./workflow-rules.ts";

const workflowActions: AdminWorkflowAction[] = [
  "ditinjau",
  "perlu_revisi",
  "diteruskan",
  "disetujui",
  "ditolak",
  "terbit",
];

export function processApplicationAction(
  admin: InstitutionAdmin,
  applicationId: string,
  action: AdminWorkflowAction,
  noteInput: unknown,
  targetInstitutionId?: InstitutionId,
  isSuperAdmin = false,
) {
  if (!workflowActions.includes(action)) throw new PlatformInputError("Pilih tindakan pemrosesan yang tersedia.");
  const note =
    action === "perlu_revisi" || action === "ditolak"
      ? cleanText(noteInput, 5, 1500, "Tuliskan alasan atau arahan petugas minimal 5 karakter.")
      : typeof noteInput === "string"
        ? noteInput.trim().slice(0, 1500)
        : "";

  return atomic((db) => {
    const app = queryApplicationSummaryById(db, applicationId);
    if (!app) throw new PlatformInputError("Permohonan tidak ditemukan.");
    if (!isSuperAdmin && app.currentInstitutionId !== admin.institutionId) {
      throw new PlatformAccessError(
        `Permohonan ini sedang berada di ${institutions[app.currentInstitutionId].shortName}, bukan di kewenangan instansi Anda.`,
      );
    }
    if (app.status === "terbit" || app.status === "ditolak") {
      throw new PlatformInputError("Permohonan sudah selesai diproses.");
    }

    const stages = resolveWorkflowStages(app.serviceId, app.riskLevel, app.kbliCode);
    const documents = db
      .prepare("SELECT status FROM application_documents WHERE applicationId = ?")
      .all(app.id) as { status: string }[];
    const { forwardStage, finalizeBlocker } = workflowOptions(
      stages,
      app,
      documents.map((doc) => doc.status),
    );
    if (action === "diteruskan" && targetInstitutionId !== forwardStage?.institutionId) {
      throw new PlatformInputError(
        forwardStage
          ? `Tahap berikutnya adalah ${forwardStage.stageName}. Teruskan ke ${institutions[forwardStage.institutionId].shortName}.`
          : "Tahap berikutnya masih ditangani instansi ini, jadi permohonan tidak perlu diteruskan.",
      );
    }
    if ((action === "disetujui" || action === "terbit") && finalizeBlocker) {
      throw new PlatformInputError(finalizeBlocker);
    }
    const svc = findService(app.serviceId)!;
    const now = Date.now();
    let nextInstitution = app.currentInstitutionId;
    let nextStageOrder = app.currentStageOrder;
    let actionLabel = "";
    let notifKind: NotificationRecord["kind"] = "status";
    let notifTitle = "";
    let notifMessage = "";

    if (action === "ditinjau") {
      actionLabel = `Peninjauan dimulai oleh ${institutions[admin.institutionId].shortName}`;
      notifTitle = `Permohonan ${app.id} Sedang Ditinjau`;
      notifMessage = `${institutions[admin.institutionId].shortName} sedang memeriksa dokumen ${app.title} Anda.`;
    } else if (action === "perlu_revisi") {
      actionLabel = `Permintaan revisi oleh ${institutions[admin.institutionId].shortName}`;
      notifKind = "revisi";
      notifTitle = `Perlu Revisi · ${app.id}`;
      notifMessage = `${institutions[admin.institutionId].shortName} meminta perbaikan: ${note}`;
    } else if (action === "diteruskan") {
      if (!targetInstitutionId || !Object.hasOwn(institutions, targetInstitutionId)) {
        throw new PlatformInputError("Pilih instansi tujuan penerusan.");
      }
      if (targetInstitutionId === admin.institutionId) {
        throw new PlatformInputError("Pilih instansi lain yang berbeda dari instansi Anda saat ini.");
      }
      nextInstitution = targetInstitutionId;
      nextStageOrder = Math.min(app.totalStages, app.currentStageOrder + 1);
      actionLabel = `Diteruskan ke ${institutions[targetInstitutionId].shortName}`;
      notifKind = "diteruskan";
      notifTitle = `Diteruskan ke ${institutions[targetInstitutionId].shortName}`;
      notifMessage = `Permohonan ${app.id} (${app.title}) diteruskan dari ${institutions[admin.institutionId].shortName} ke ${institutions[targetInstitutionId].shortName}.`;

      pushNotification(db, {
        recipientType: "instansi",
        recipientId: targetInstitutionId,
        applicationId: app.id,
        kind: "diteruskan",
        title: `Permohonan Terusan · ${app.id}`,
        message: `${institutions[admin.institutionId].shortName} meneruskan ${app.title} milik ${app.businessName} untuk verifikasi teknis.`,
      });
    } else if (action === "disetujui") {
      nextStageOrder = Math.min(app.totalStages, Math.max(app.currentStageOrder, app.totalStages - 1));
      actionLabel = `Disetujui oleh ${institutions[admin.institutionId].shortName}`;
      notifKind = "verifikasi";
      notifTitle = `Permohonan ${app.id} Disetujui`;
      notifMessage = `${institutions[admin.institutionId].shortName} telah menyetujui verifikasi ${app.title}. Menunggu penerbitan dokumen resmi.`;
    } else if (action === "ditolak") {
      actionLabel = `Ditolak oleh ${institutions[admin.institutionId].shortName}`;
      notifTitle = `Permohonan ${app.id} Ditolak`;
      notifMessage = `${institutions[admin.institutionId].shortName} menolak permohonan: ${note}`;
    } else if (action === "terbit") {
      nextStageOrder = app.totalStages;
      actionLabel = `Dokumen resmi diterbitkan oleh ${institutions[admin.institutionId].shortName}`;
      notifKind = "terbit";
      notifTitle = `Dokumen Resmi Terbit · ${app.id}`;
      notifMessage = `${svc.issuanceLabel} untuk ${app.businessName} telah terbit dan siap diunduh di Pusat Dokumen.`;

      // Automatically mark still-pending docs as verified when officially issuing
      applicationQueries.verifyPendingDocuments(db).run(isSuperAdmin ? null : admin.id, now, app.id);

      const year = new Date(now).getFullYear();
      const serial = randomBytes(3).toString("hex").toUpperCase();
      const docNumber = `${institutions[admin.institutionId].code}/${year}/${serial}`;
      const verificationCode = `CVT-${randomBytes(4).toString("hex").toUpperCase()}`;
      const validUntil = now + 1000 * 60 * 60 * 24 * 365 * 3; // 3 years validity

      const business = applicationQueries
        .applicationBusiness(db)
        .get(app.businessId) as unknown as BusinessRecord;
      const summaryPayload = {
        applicationId: app.id,
        businessName: business.name,
        category: business.category,
        kbliCode: business.kbliCode,
        kbliTitle: business.kbliTitle,
        riskLevel: business.riskLevel,
        address: business.address,
        ownerName: app.ownerName,
        institutionName: institutions[admin.institutionId].name,
        legalReferralNote: svc.legalReferralNote,
        officerNote: note,
      };

      applicationQueries
        .issueDocument(db)
        .run(
          `TERBIT-${serial}`,
          app.id,
          app.ownerId,
          admin.institutionId,
          docNumber,
          svc.id,
          svc.issuanceLabel,
          svc.issuanceMode,
          svc.portal.url,
          svc.portal.label,
          validUntil,
          verificationCode,
          `${admin.name} (${admin.title})`,
          now,
          JSON.stringify(summaryPayload),
        );

      applicationQueries.assignReference(db).run(docNumber, app.id);
    }

    applicationQueries.updateStage(db).run(nextInstitution, nextStageOrder, action, now, app.id);

    const stageMeta = stages[Math.min(stages.length - 1, Math.max(0, nextStageOrder - 1))];
    applicationQueries
      .recordStage(db)
      .run(
        app.id,
        nextStageOrder,
        stageMeta?.stageName || institutions[nextInstitution].shortName,
        admin.institutionId,
        admin.id,
        admin.name,
        actionLabel,
        app.status,
        action,
        note,
        now,
      );

    pushNotification(db, {
      recipientType: "warga",
      recipientId: app.ownerId,
      applicationId: app.id,
      kind: notifKind,
      title: notifTitle,
      message: notifMessage,
    });

    recordAudit(db, {
      actorType: "admin",
      actorId: admin.id,
      actorName: admin.name,
      institutionId: admin.institutionId,
      action: `application_${action}`,
      targetType: "application",
      targetId: app.id,
      metadata: {
        fromStatus: app.status,
        toStatus: action,
        targetInstitutionId: targetInstitutionId ?? null,
        note,
      },
    });
  });
}
