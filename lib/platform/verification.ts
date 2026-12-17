import type { InstitutionId } from "../../data/catalog.ts";
import { database } from "./database.ts";
import { plain, plainAll } from "./rows.ts";

export interface PublicVerification {
  verificationCode: string;
  documentNumber: string;
  title: string;
  institutionId: InstitutionId;
  businessName: string;
  issuedAt: number;
  validUntil: number;
  steps: { action: string; institutionId: InstitutionId | null; createdAt: number }[];
}

/** Hanya data yang perlu untuk memeriksa keaslian. Nama pemilik, alamat, dan berkas tidak disertakan. */
export function findIssuedByCode(rawCode: string): PublicVerification | undefined {
  const code = rawCode.trim().toUpperCase();
  if (!/^CVT-[0-9A-F]{8}$/.test(code)) return undefined;
  const db = database();
  const doc = plain<Omit<PublicVerification, "steps"> & { applicationId: string }>(
    db
      .prepare(
        `SELECT i.verificationCode, i.documentNumber, i.title, i.institutionId, i.issuedAt, i.validUntil,
                i.applicationId, b.name AS businessName
         FROM issued_documents i
         JOIN applications a ON a.id = i.applicationId
         JOIN businesses b ON b.id = a.businessId
         WHERE i.verificationCode = ?`,
      )
      .get(code),
  );
  if (!doc) return undefined;
  const steps = plainAll<PublicVerification["steps"][number]>(
    db
      .prepare(
        `SELECT action, institutionId, createdAt FROM application_history
         WHERE applicationId = ? AND action NOT LIKE 'Berkas "%' ORDER BY id`,
      )
      .all(doc.applicationId),
  );
  const { applicationId: _applicationId, ...publicDoc } = doc;
  void _applicationId;
  return { ...publicDoc, steps };
}
