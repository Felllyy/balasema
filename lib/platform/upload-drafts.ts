import { randomBytes } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { findService, type DocumentSpec, type ServiceId } from "../../data/catalog.ts";
import { atomic, database } from "./database.ts";
import { PlatformInputError, type StoredFilePayload } from "./records.ts";
import { plain, plainAll } from "./rows.ts";
import type { UploadedFileInfo } from "./upload-rules.ts";
import { persistFileToDisk, removeStoredFile, sanitizeFileName, validateUploadedFile } from "./uploads.ts";

/**
 * Berkas yang sudah tersimpan di server tetapi permohonannya belum dikirim.
 * Cakupan (scope) menentukan tujuan berkas: pengajuan layanan baru atau revisi permohonan.
 */
export type UploadScope = `layanan:${string}` | `permohonan:${string}`;

type DraftRow = UploadedFileInfo & { ownerId: string; scope: string; storedName: string };

const DRAFT_LIFETIME = 7 * 24 * 60 * 60 * 1000;

export const serviceScope = (serviceId: string): UploadScope => `layanan:${serviceId}`;
export const applicationScope = (applicationId: string): UploadScope => `permohonan:${applicationId}`;

function scopeDocuments(ownerId: string, scope: string): DocumentSpec[] {
  const [kind, id = ""] = scope.split(":");
  if (kind === "layanan") {
    const service = findService(id);
    if (service) return service.requiredDocuments;
  }
  if (kind === "permohonan") {
    const app = database()
      .prepare("SELECT serviceId, status FROM applications WHERE id = ? AND ownerId = ?")
      .get(id, ownerId) as { serviceId: ServiceId; status: string } | undefined;
    if (app?.status === "perlu_revisi") return findService(app.serviceId)!.requiredDocuments;
    if (app) throw new PlatformInputError("Permohonan ini sedang tidak meminta perbaikan berkas.");
  }
  throw new PlatformInputError("Tujuan unggahan tidak ditemukan. Muat ulang halaman ini.");
}

function info(row: DraftRow): UploadedFileInfo {
  const { id, requirementCode, fileName, mimeType, sizeBytes, uploadedAt } = row;
  return { id, requirementCode, fileName, mimeType, sizeBytes, uploadedAt };
}

function draftRows(db: DatabaseSync, ownerId: string, scope: string) {
  return plainAll<DraftRow>(
    db
      .prepare("SELECT * FROM upload_drafts WHERE ownerId = ? AND scope = ? ORDER BY uploadedAt")
      .all(ownerId, scope),
  );
}

export function listUploadDrafts(ownerId: string, scope: UploadScope): UploadedFileInfo[] {
  return draftRows(database(), ownerId, scope).map(info);
}

export function saveUploadDraft(
  ownerId: string,
  input: { scope: string; requirementCode: string; fileName: string; buffer: Buffer },
): UploadedFileInfo {
  const spec = scopeDocuments(ownerId, input.scope).find((doc) => doc.code === input.requirementCode);
  if (!spec) throw new PlatformInputError("Jenis dokumen ini tidak termasuk persyaratan layanan.");

  const file = {
    requirementCode: spec.code,
    requirementLabel: spec.label,
    fileName: input.fileName,
    mimeType: "",
    buffer: input.buffer,
  };
  validateUploadedFile(file);

  const now = Date.now();
  const safeName = sanitizeFileName(input.fileName);
  const storedName = persistFileToDisk(input.buffer, safeName);
  const obsolete: string[] = [];
  const row: DraftRow = {
    id: `UNG-${randomBytes(6).toString("hex").toUpperCase()}`,
    ownerId,
    scope: input.scope,
    requirementCode: spec.code,
    fileName: safeName,
    storedName,
    mimeType: file.mimeType,
    sizeBytes: input.buffer.byteLength,
    uploadedAt: now,
  };

  try {
    atomic((db) => {
      const replaced = plainAll<{ id: string; storedName: string }>(
        db
          .prepare(
            `SELECT id, storedName FROM upload_drafts
             WHERE (ownerId = ? AND scope = ? AND requirementCode = ?) OR uploadedAt < ?`,
          )
          .all(ownerId, input.scope, spec.code, now - DRAFT_LIFETIME),
      );
      for (const old of replaced) {
        db.prepare("DELETE FROM upload_drafts WHERE id = ?").run(old.id);
        obsolete.push(old.storedName);
      }
      db.prepare(
        `INSERT INTO upload_drafts (id, ownerId, scope, requirementCode, fileName, storedName, mimeType, sizeBytes, uploadedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        row.id,
        ownerId,
        row.scope,
        row.requirementCode,
        row.fileName,
        storedName,
        row.mimeType,
        row.sizeBytes,
        now,
      );
    });
  } catch (error) {
    removeStoredFile(storedName);
    throw error;
  }
  obsolete.forEach(removeStoredFile);
  return info(row);
}

export function deleteUploadDraft(ownerId: string, id: string): boolean {
  const db = database();
  const row = plain<DraftRow>(
    db.prepare("SELECT * FROM upload_drafts WHERE id = ? AND ownerId = ?").get(id, ownerId),
  );
  if (!row) return false;
  db.prepare("DELETE FROM upload_drafts WHERE id = ?").run(id);
  removeStoredFile(row.storedName);
  return true;
}

/** Berkas draf dalam bentuk yang siap dilampirkan ke permohonan. */
export function readDraftFiles(ownerId: string, scope: UploadScope): StoredFilePayload[] {
  const labels = new Map(scopeDocuments(ownerId, scope).map((doc) => [doc.code, doc.label]));
  return draftRows(database(), ownerId, scope).map((row) => ({
    requirementCode: row.requirementCode,
    requirementLabel: labels.get(row.requirementCode) ?? row.requirementCode,
    fileName: row.fileName,
    mimeType: row.mimeType,
    storedName: row.storedName,
    sizeBytes: row.sizeBytes,
  }));
}

/** Dipanggil di dalam transaksi pengiriman: berkas di disk kini milik permohonan. */
export function releaseDrafts(db: DatabaseSync, ownerId: string, storedNames: string[]) {
  const remove = db.prepare("DELETE FROM upload_drafts WHERE ownerId = ? AND storedName = ?");
  for (const name of storedNames) remove.run(ownerId, name);
}
