import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dbLocation } from "../config/storage.ts";
import { transaction } from "../utils/transaction.ts";

let connection: DatabaseSync | undefined;

export function database() {
  if (connection) return connection;
  // The operator mounts this database at runtime, outside the build output.
  const location = dbLocation();
  mkdirSync(dirname(location), { recursive: true, mode: 0o700 });
  closeSync(openSync(/* turbopackIgnore: true */ location, "a", 0o600));
  const db = new DatabaseSync(location);
  try {
    db.exec(`
      PRAGMA busy_timeout=5000;
      PRAGMA journal_mode=WAL;
      PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
        passhash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('warga','petugas'))
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY, accountId TEXT NOT NULL REFERENCES accounts(id), expiresAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sessions_account ON sessions(accountId);
      CREATE TABLE IF NOT EXISTS login_attempts (
        key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY, ownerId TEXT NOT NULL REFERENCES accounts(id), submitKey TEXT NOT NULL,
        subject TEXT NOT NULL, service TEXT NOT NULL, body TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('diajukan','ditinjau','perlu_info','selesai')),
        createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL, UNIQUE(ownerId,submitKey)
      );
      CREATE INDEX IF NOT EXISTS requests_owner ON requests(ownerId,updatedAt DESC);
      CREATE INDEX IF NOT EXISTS requests_updated ON requests(updatedAt DESC);
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY, caseId TEXT NOT NULL REFERENCES requests(id), actorId TEXT NOT NULL REFERENCES accounts(id),
        eventKey TEXT NOT NULL, status TEXT CHECK(status IN ('diajukan','ditinjau','perlu_info','selesai')),
        body TEXT NOT NULL, createdAt INTEGER NOT NULL, UNIQUE(caseId,actorId,eventKey)
      );
      CREATE INDEX IF NOT EXISTS events_case ON events(caseId,id);
    `);
  } catch (error) {
    db.close();
    throw error;
  }
  connection = db;
  return db;
}

export function atomic<T>(run: (db: DatabaseSync) => T) {
  return transaction(database(), run);
}
