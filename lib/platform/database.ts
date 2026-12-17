import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dbLocation } from "../config/storage.ts";
import { transaction } from "../utils/transaction.ts";
import { seedReferenceCatalog } from "./reference-data.ts";

let connection: DatabaseSync | undefined;

let connectionPath: string | undefined;

export function database(): DatabaseSync {
  const location = dbLocation();
  if (connection && connectionPath === location) return connection;
  if (connection) {
    try {
      connection.close();
    } catch {
      // ignore close errors during switch
    }
    connection = undefined;
  }
  mkdirSync(dirname(location), { recursive: true, mode: 0o700 });
  closeSync(openSync(/* turbopackIgnore: true */ location, "a", 0o600));
  const db = new DatabaseSync(location);
  try {
    db.exec(`
      PRAGMA busy_timeout=5000;
      PRAGMA journal_mode=WAL;
      PRAGMA foreign_keys=ON;

      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        passhash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('warga','petugas'))
      );

      CREATE TABLE IF NOT EXISTS user_profiles (
        accountId TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
        phone TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '',
        updatedAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS institutions (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        shortName TEXT NOT NULL,
        buildingId TEXT NOT NULL,
        description TEXT NOT NULL,
        address TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        serviceHours TEXT NOT NULL,
        officialPortalUrl TEXT NOT NULL,
        officialPortalLabel TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS institution_admins (
        id TEXT PRIMARY KEY,
        institutionId TEXT NOT NULL REFERENCES institutions(id),
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        title TEXT NOT NULL,
        passhash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        createdAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_sessions (
        token TEXT PRIMARY KEY,
        adminId TEXT NOT NULL REFERENCES institution_admins(id) ON DELETE CASCADE,
        institutionId TEXT NOT NULL REFERENCES institutions(id),
        expiresAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS admin_sessions_admin ON admin_sessions(adminId);

      CREATE TABLE IF NOT EXISTS admin_login_attempts (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        until INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS super_admins (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        title TEXT NOT NULL,
        passhash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        createdAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS super_admin_sessions (
        token TEXT PRIMARY KEY,
        superAdminId TEXT NOT NULL REFERENCES super_admins(id) ON DELETE CASCADE,
        expiresAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS super_admin_sessions_admin ON super_admin_sessions(superAdminId);

      CREATE TABLE IF NOT EXISTS businesses (
        id TEXT PRIMARY KEY,
        ownerId TEXT NOT NULL REFERENCES accounts(id),
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        kbliCode TEXT NOT NULL,
        kbliTitle TEXT NOT NULL,
        riskLevel TEXT NOT NULL CHECK(riskLevel IN ('rendah','menengah_rendah','menengah_tinggi','tinggi')),
        scale TEXT NOT NULL CHECK(scale IN ('mikro','kecil','menengah')),
        address TEXT NOT NULL,
        district TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL,
        nibNumber TEXT NOT NULL DEFAULT '',
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS businesses_owner ON businesses(ownerId, updatedAt DESC);

      CREATE TABLE IF NOT EXISTS licensing_requirements (
        id TEXT PRIMARY KEY,
        serviceId TEXT NOT NULL,
        code TEXT NOT NULL,
        label TEXT NOT NULL,
        description TEXT NOT NULL,
        required INTEGER NOT NULL DEFAULT 1,
        acceptedFormats TEXT NOT NULL,
        sortOrder INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS workflow_stages (
        id TEXT PRIMARY KEY,
        serviceId TEXT NOT NULL,
        riskLevel TEXT NOT NULL,
        stageOrder INTEGER NOT NULL,
        stageCode TEXT NOT NULL,
        stageName TEXT NOT NULL,
        institutionId TEXT NOT NULL REFERENCES institutions(id),
        isExternalOfficial INTEGER NOT NULL DEFAULT 0,
        externalPortalUrl TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS applications (
        id TEXT PRIMARY KEY,
        ownerId TEXT NOT NULL REFERENCES accounts(id),
        businessId TEXT NOT NULL REFERENCES businesses(id),
        serviceId TEXT NOT NULL,
        title TEXT NOT NULL,
        kbliCode TEXT NOT NULL,
        riskLevel TEXT NOT NULL CHECK(riskLevel IN ('rendah','menengah_rendah','menengah_tinggi','tinggi')),
        currentInstitutionId TEXT NOT NULL REFERENCES institutions(id),
        currentStageOrder INTEGER NOT NULL DEFAULT 1,
        totalStages INTEGER NOT NULL DEFAULT 2,
        status TEXT NOT NULL CHECK(status IN ('diajukan','ditinjau','perlu_revisi','diajukan_ulang','diteruskan','disetujui','ditolak','terbit')),
        notes TEXT NOT NULL DEFAULT '',
        externalRefUrl TEXT NOT NULL DEFAULT '',
        externalRefCode TEXT NOT NULL DEFAULT '',
        submittedAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS applications_owner ON applications(ownerId, updatedAt DESC);
      CREATE INDEX IF NOT EXISTS applications_inst ON applications(currentInstitutionId, status, updatedAt DESC);

      CREATE TABLE IF NOT EXISTS application_documents (
        id TEXT PRIMARY KEY,
        applicationId TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        businessId TEXT NOT NULL REFERENCES businesses(id),
        ownerId TEXT NOT NULL REFERENCES accounts(id),
        requirementCode TEXT NOT NULL,
        requirementLabel TEXT NOT NULL,
        fileName TEXT NOT NULL,
        storedName TEXT NOT NULL,
        mimeType TEXT NOT NULL,
        sizeBytes INTEGER NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('menunggu','terverifikasi','perlu_revisi','ditolak')),
        reviewNote TEXT NOT NULL DEFAULT '',
        reviewedByAdminId TEXT REFERENCES institution_admins(id),
        uploadedAt INTEGER NOT NULL,
        reviewedAt INTEGER
      );
      CREATE INDEX IF NOT EXISTS app_docs_app ON application_documents(applicationId, uploadedAt DESC);
      CREATE INDEX IF NOT EXISTS app_docs_owner ON application_documents(ownerId, uploadedAt DESC);

      CREATE TABLE IF NOT EXISTS upload_drafts (
        id TEXT PRIMARY KEY,
        ownerId TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
        scope TEXT NOT NULL,
        requirementCode TEXT NOT NULL,
        fileName TEXT NOT NULL,
        storedName TEXT NOT NULL,
        mimeType TEXT NOT NULL,
        sizeBytes INTEGER NOT NULL,
        uploadedAt INTEGER NOT NULL,
        UNIQUE(ownerId, scope, requirementCode)
      );

      CREATE TABLE IF NOT EXISTS application_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        applicationId TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        stageOrder INTEGER NOT NULL DEFAULT 1,
        stageName TEXT NOT NULL,
        institutionId TEXT REFERENCES institutions(id),
        actorType TEXT NOT NULL CHECK(actorType IN ('warga','admin','sistem')),
        actorId TEXT NOT NULL,
        actorName TEXT NOT NULL,
        action TEXT NOT NULL,
        fromStatus TEXT,
        toStatus TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        createdAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS app_history_app ON application_history(applicationId, id ASC);

      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recipientType TEXT NOT NULL CHECK(recipientType IN ('warga','instansi')),
        recipientId TEXT NOT NULL,
        applicationId TEXT REFERENCES applications(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK(kind IN ('status','revisi','verifikasi','terbit','diteruskan','baru')),
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        isRead INTEGER NOT NULL DEFAULT 0,
        createdAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS notif_recipient ON notifications(recipientType, recipientId, createdAt DESC);

      CREATE TABLE IF NOT EXISTS issued_documents (
        id TEXT PRIMARY KEY,
        applicationId TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        ownerId TEXT NOT NULL REFERENCES accounts(id),
        institutionId TEXT NOT NULL REFERENCES institutions(id),
        documentNumber TEXT UNIQUE NOT NULL,
        documentType TEXT NOT NULL,
        title TEXT NOT NULL,
        issuanceMode TEXT NOT NULL CHECK(issuanceMode IN ('internal_official','official_referral_letter')),
        externalPortalUrl TEXT NOT NULL DEFAULT '',
        externalPortalLabel TEXT NOT NULL DEFAULT '',
        validUntil INTEGER NOT NULL,
        verificationCode TEXT UNIQUE NOT NULL,
        issuedByName TEXT NOT NULL,
        issuedAt INTEGER NOT NULL,
        summaryJson TEXT NOT NULL DEFAULT '{}'
      );
      CREATE INDEX IF NOT EXISTS issued_owner ON issued_documents(ownerId, issuedAt DESC);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actorType TEXT NOT NULL,
        actorId TEXT NOT NULL,
        actorName TEXT NOT NULL,
        institutionId TEXT REFERENCES institutions(id),
        action TEXT NOT NULL,
        targetType TEXT NOT NULL,
        targetId TEXT NOT NULL,
        metadataJson TEXT NOT NULL DEFAULT '{}',
        createdAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS audit_inst ON audit_logs(institutionId, createdAt DESC);
    `);

    seedReferenceCatalog(db);
  } catch (error) {
    db.close();
    throw error;
  }

  connection = db;
  connectionPath = location;
  return db;
}

export function atomic<T>(run: (db: DatabaseSync) => T) {
  return transaction(database(), run);
}
