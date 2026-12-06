import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type InstitutionId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import type { ApplicationDocumentRecord, InstitutionAdmin, IssuedDocumentRecord } from "./records.ts";
import { plain } from "./rows.ts";
import { uploadsDir } from "./storage.ts";

export function readAuthorizedDocument(
  actor: { citizenId?: string; admin?: InstitutionAdmin; isSuperAdmin?: boolean },
  documentId: string,
): { fileName: string; mimeType: string; buffer: Buffer } | undefined {
  const db = database();
  const doc = db
    .prepare(
      `
      SELECT d.*, a.currentInstitutionId
      FROM application_documents d
      JOIN applications a ON a.id = d.applicationId
      WHERE d.id = ?
    `,
    )
    .get(documentId) as unknown as
    (ApplicationDocumentRecord & { currentInstitutionId: InstitutionId }) | undefined;
  if (!doc) return undefined;

  const isOwner = Boolean(actor.citizenId && doc.ownerId === actor.citizenId);
  const isAuthorizedAdmin = Boolean(
    actor.isSuperAdmin ||
    (actor.admin &&
      (doc.currentInstitutionId === actor.admin.institutionId ||
        db
          .prepare("SELECT 1 FROM application_history WHERE applicationId = ? AND institutionId = ? LIMIT 1")
          .get(doc.applicationId, actor.admin.institutionId))),
  );
  if (!isOwner && !isAuthorizedAdmin) return undefined;

  const filePath = join(uploadsDir(), doc.storedName);
  if (!existsSync(filePath)) return undefined;
  return { fileName: doc.fileName, mimeType: doc.mimeType, buffer: readFileSync(filePath) };
}

export function readAuthorizedIssuedDocument(
  actor: { citizenId?: string; admin?: InstitutionAdmin; isSuperAdmin?: boolean },
  issuedId: string,
): IssuedDocumentRecord | undefined {
  const db = database();
  const doc = plain<IssuedDocumentRecord>(
    db.prepare("SELECT * FROM issued_documents WHERE id = ?").get(issuedId),
  );
  if (!doc) return undefined;
  const isOwner = Boolean(actor.citizenId && doc.ownerId === actor.citizenId);
  const isAdmin = Boolean(
    actor.isSuperAdmin || (actor.admin && doc.institutionId === actor.admin.institutionId),
  );
  if (!isOwner && !isAdmin) return undefined;
  return doc;
}
