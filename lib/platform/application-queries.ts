import type { DatabaseSync } from "node:sqlite";
export const applicationQueries = {
  ownedBusiness: (db: DatabaseSync) => db.prepare("SELECT * FROM businesses WHERE id = ? AND ownerId = ?"),
  insertApplication: (db: DatabaseSync) =>
    db.prepare(`
      INSERT INTO applications (
        id, ownerId, businessId, serviceId, title, kbliCode, riskLevel,
        currentInstitutionId, currentStageOrder, totalStages, status, notes,
        externalRefUrl, externalRefCode, submittedAt, updatedAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'diajukan', ?, ?, '', ?, ?)
    `),
  insertDocument: (db: DatabaseSync) =>
    db.prepare(`
        INSERT INTO application_documents (
          id, applicationId, businessId, ownerId, requirementCode, requirementLabel,
          fileName, storedName, mimeType, sizeBytes, status, reviewNote, reviewedByAdminId, uploadedAt, reviewedAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu', '', NULL, ?, NULL)
      `),
  recordSubmission: (db: DatabaseSync) =>
    db.prepare(`
      INSERT INTO application_history (
        applicationId, stageOrder, stageName, institutionId, actorType, actorId, actorName, action, fromStatus, toStatus, note, createdAt
      )
      VALUES (?, 1, ?, ?, 'warga', ?, ?, 'Permohonan diajukan', NULL, 'diajukan', ?, ?)
    `),
  ownedApplication: (db: DatabaseSync) =>
    db.prepare("SELECT * FROM applications WHERE id = ? AND ownerId = ?"),
  latestDocument: (db: DatabaseSync) =>
    db.prepare(
      "SELECT id, storedName FROM application_documents WHERE applicationId = ? AND requirementCode = ? ORDER BY uploadedAt DESC LIMIT 1",
    ),
  replaceDocument: (db: DatabaseSync) =>
    db.prepare(`
          UPDATE application_documents
          SET fileName=?, storedName=?, mimeType=?, sizeBytes=?, status='menunggu', reviewNote='', reviewedByAdminId=NULL, uploadedAt=?, reviewedAt=NULL
          WHERE id=?
        `),
  reopenApplication: (db: DatabaseSync) =>
    db.prepare("UPDATE applications SET status='diajukan_ulang', updatedAt=? WHERE id=?"),
  recordRevision: (db: DatabaseSync) =>
    db.prepare(`
      INSERT INTO application_history (
        applicationId, stageOrder, stageName, institutionId, actorType, actorId, actorName, action, fromStatus, toStatus, note, createdAt
      )
      VALUES (?, ?, ?, ?, 'warga', ?, ?, 'Perbaikan diajukan ulang', 'perlu_revisi', 'diajukan_ulang', ?, ?)
    `),
  verifyPendingDocuments: (db: DatabaseSync) =>
    db.prepare(`
        UPDATE application_documents
        SET status = 'terverifikasi', reviewedByAdminId = COALESCE(reviewedByAdminId, ?), reviewedAt = COALESCE(reviewedAt, ?)
        WHERE applicationId = ? AND status = 'menunggu'
      `),
  applicationBusiness: (db: DatabaseSync) => db.prepare("SELECT * FROM businesses WHERE id = ?"),
  issueDocument: (db: DatabaseSync) =>
    db.prepare(`
        INSERT INTO issued_documents (
          id, applicationId, ownerId, institutionId, documentNumber, documentType, title,
          issuanceMode, externalPortalUrl, externalPortalLabel, validUntil, verificationCode,
          issuedByName, issuedAt, summaryJson
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `),
  assignReference: (db: DatabaseSync) =>
    db.prepare("UPDATE applications SET externalRefCode = ? WHERE id = ?"),
  updateStage: (db: DatabaseSync) =>
    db.prepare(`
      UPDATE applications
      SET currentInstitutionId = ?, currentStageOrder = ?, status = ?, updatedAt = ?
      WHERE id = ?
    `),
  recordStage: (db: DatabaseSync) =>
    db.prepare(`
      INSERT INTO application_history (
        applicationId, stageOrder, stageName, institutionId, actorType, actorId, actorName, action, fromStatus, toStatus, note, createdAt
      )
      VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?, ?, ?, ?)
    `),
  documentForReview: (db: DatabaseSync) =>
    db.prepare(`
        SELECT d.id, d.applicationId, d.requirementLabel, d.ownerId, a.currentInstitutionId, a.status AS appStatus, a.title AS appTitle
        FROM application_documents d
        JOIN applications a ON a.id = d.applicationId
        WHERE d.id = ?
      `),
  setDocumentReview: (db: DatabaseSync) =>
    db.prepare(`
      UPDATE application_documents
      SET status = ?, reviewNote = ?, reviewedByAdminId = ?, reviewedAt = ?
      WHERE id = ?
    `),
  startReview: (db: DatabaseSync) =>
    db.prepare("UPDATE applications SET status = 'ditinjau', updatedAt = ? WHERE id = ?"),
  touchApplication: (db: DatabaseSync) => db.prepare("UPDATE applications SET updatedAt = ? WHERE id = ?"),
  recordReview: (db: DatabaseSync) =>
    db.prepare(`
      INSERT INTO application_history (
        applicationId, stageOrder, stageName, institutionId, actorType, actorId, actorName, action, fromStatus, toStatus, note, createdAt
      )
      VALUES (?, (SELECT currentStageOrder FROM applications WHERE id=?), ?, ?, 'admin', ?, ?, ?, ?, (SELECT status FROM applications WHERE id=?), ?, ?)
    `),
};
