import { randomBytes } from "node:crypto";
import { findService, type InstitutionId, type ServiceId } from "../../data/catalog.ts";
import { applicationQueries } from "./application-queries.ts";
import { queryApplicationSummaryById } from "./applications.ts";
import { atomic } from "./database.ts";
import { pushNotification, recordAudit } from "./events.ts";
import { institutions, resolveWorkflowStages, type ApplicationStatus } from "./institutions.ts";
import type { ApplicationSummary, BusinessRecord, SubmittedFile } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { releaseDrafts } from "./upload-drafts.ts";
import { persistFileToDisk, removeStoredFile, sanitizeFileName, validateUploadedFile } from "./uploads.ts";
import { cleanText } from "./validation.ts";

/** Berkas unggahan terpisah sudah ada di disk; berkas yang ikut formulir disimpan sekarang. */
function storeFile(file: SubmittedFile) {
  if ("storedName" in file) return { ...file, released: true };
  const fileName = sanitizeFileName(file.fileName);
  return {
    ...file,
    fileName,
    storedName: persistFileToDisk(file.buffer, fileName),
    sizeBytes: file.buffer.byteLength,
    released: false,
  };
}

function validateFiles(files: SubmittedFile[]) {
  for (const file of files) if (!("storedName" in file)) validateUploadedFile(file);
}

export function assertRequiredFiles(serviceId: ServiceId, files: SubmittedFile[]) {
  const missing = findService(serviceId)!.requiredDocuments.filter(
    (doc) => doc.required && !files.some((file) => file.requirementCode === doc.code),
  );
  if (missing.length) {
    throw new PlatformInputError(
      `Unggah dulu berkas wajib: ${missing.map((doc) => doc.label).join(", ")}.`,
    );
  }
  validateFiles(files);
}

export function createLicensingApplication(
  owner: { id: string; name: string },
  input: {
    businessId: string;
    serviceId: ServiceId;
    notes: unknown;
    files: SubmittedFile[];
  },
): ApplicationSummary {
  const svc = findService(input.serviceId);
  if (!svc) throw new PlatformInputError("Layanan perizinan tidak ditemukan.");

  const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 2000) : "";
  assertRequiredFiles(svc.id, input.files);

  return atomic((db) => {
    const business = applicationQueries.ownedBusiness(db).get(input.businessId, owner.id) as unknown as
      BusinessRecord | undefined;
    if (!business) {
      throw new PlatformInputError("Pilih atau daftarkan profil usaha UMKM Anda terlebih dahulu.");
    }

    const stages = resolveWorkflowStages(svc.id, business.riskLevel, business.kbliCode);
    const firstStage = stages[0];
    const now = Date.now();
    const id = `IZN-${new Date(now).getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    applicationQueries
      .insertApplication(db)
      .run(
        id,
        owner.id,
        business.id,
        svc.id,
        svc.title,
        business.kbliCode,
        business.riskLevel,
        firstStage.institutionId,
        stages.length,
        notes,
        svc.portal.url,
        now,
        now,
      );

    for (const file of input.files) {
      const stored = storeFile(file);
      applicationQueries
        .insertDocument(db)
        .run(
          `DOC-${randomBytes(5).toString("hex").toUpperCase()}`,
          id,
          business.id,
          owner.id,
          file.requirementCode,
          file.requirementLabel,
          stored.fileName,
          stored.storedName,
          stored.mimeType,
          stored.sizeBytes,
          now,
        );
      if (stored.released) releaseDrafts(db, owner.id, [stored.storedName]);
    }

    applicationQueries
      .recordSubmission(db)
      .run(
        id,
        firstStage.stageName,
        firstStage.institutionId,
        owner.id,
        owner.name,
        notes ||
          `Permohonan ${svc.title} untuk ${business.name} dikirim dengan ${input.files.length} berkas pendukung.`,
        now,
      );

    pushNotification(db, {
      recipientType: "instansi",
      recipientId: firstStage.institutionId,
      applicationId: id,
      kind: "baru",
      title: `Permohonan Baru · ${svc.title}`,
      message: `${business.name} (${owner.name}) mengajukan ${svc.title} dengan ${input.files.length} berkas menunggu verifikasi.`,
    });

    pushNotification(db, {
      recipientType: "warga",
      recipientId: owner.id,
      applicationId: id,
      kind: "status",
      title: `Permohonan ${id} Terkirim`,
      message: `Permohonan ${svc.title} Anda telah diterima dan diarahkan ke ${institutions[firstStage.institutionId].shortName}.`,
    });

    recordAudit(db, {
      actorType: "warga",
      actorId: owner.id,
      actorName: owner.name,
      institutionId: firstStage.institutionId,
      action: "application_submitted",
      targetType: "application",
      targetId: id,
      metadata: { serviceId: svc.id, businessId: business.id, docsCount: input.files.length },
    });

    return queryApplicationSummaryById(db, id)!;
  });
}

export function resubmitCitizenApplication(
  owner: { id: string; name: string },
  applicationId: string,
  noteInput: unknown,
  files: SubmittedFile[],
) {
  const note = cleanText(noteInput, 5, 2000, "Tuliskan penjelasan perbaikan revisi (5 sampai 2.000 karakter).");
  validateFiles(files);
  const obsolete: string[] = [];

  atomic((db) => {
    const app = applicationQueries.ownedApplication(db).get(applicationId, owner.id) as unknown as
      | {
          id: string;
          businessId: string;
          serviceId: ServiceId;
          title: string;
          currentInstitutionId: InstitutionId;
          currentStageOrder: number;
          status: ApplicationStatus;
        }
      | undefined;
    if (!app) throw new PlatformInputError("Permohonan tidak ditemukan.");
    if (app.status !== "perlu_revisi") {
      throw new PlatformInputError("Pengajuan ulang hanya tersedia saat permohonan berstatus Perlu Revisi.");
    }

    const now = Date.now();
    for (const file of files) {
      const stored = storeFile(file);
      // Supersede prior revision-needed document for the same requirement code or insert a new one
      const existingDoc = applicationQueries.latestDocument(db).get(applicationId, file.requirementCode) as
        { id: string; storedName: string } | undefined;
      if (existingDoc) {
        obsolete.push(existingDoc.storedName);
        applicationQueries
          .replaceDocument(db)
          .run(stored.fileName, stored.storedName, stored.mimeType, stored.sizeBytes, now, existingDoc.id);
      } else {
        applicationQueries
          .insertDocument(db)
          .run(
            `DOC-${randomBytes(5).toString("hex").toUpperCase()}`,
            applicationId,
            app.businessId,
            owner.id,
            file.requirementCode,
            file.requirementLabel,
            stored.fileName,
            stored.storedName,
            stored.mimeType,
            stored.sizeBytes,
            now,
          );
      }
      if (stored.released) releaseDrafts(db, owner.id, [stored.storedName]);
    }

    applicationQueries.reopenApplication(db).run(now, applicationId);
    applicationQueries
      .recordRevision(db)
      .run(
        applicationId,
        app.currentStageOrder,
        `Pengajuan Ulang · ${institutions[app.currentInstitutionId].shortName}`,
        app.currentInstitutionId,
        owner.id,
        owner.name,
        note,
        now,
      );

    pushNotification(db, {
      recipientType: "instansi",
      recipientId: app.currentInstitutionId,
      applicationId,
      kind: "baru",
      title: `Revisi Diajukan Ulang · ${applicationId}`,
      message: `${owner.name} mengirim perbaikan untuk ${app.title}.`,
    });

    recordAudit(db, {
      actorType: "warga",
      actorId: owner.id,
      actorName: owner.name,
      institutionId: app.currentInstitutionId,
      action: "application_resubmitted",
      targetType: "application",
      targetId: applicationId,
      metadata: { uploadedFiles: files.length },
    });
  });
  obsolete.forEach(removeStoredFile);
}
