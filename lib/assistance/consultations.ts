import { randomBytes } from "node:crypto";
import { atomic, database } from "./database.ts";
import type { Account, CaseEvent, CaseRow, CaseSummary, Status } from "./records.ts";
import { InputError } from "./records.ts";
import { cleanText } from "./validation.ts";

function actionKey(value: unknown) {
  if (typeof value !== "string" || !/^[a-f0-9-]{36}$/.test(value))
    throw new InputError("Muat ulang halaman untuk mengirim kembali.");
  return value;
}

export function createRequest(
  account: Account,
  service: string,
  subjectInput: unknown,
  bodyInput: unknown,
  keyInput: unknown,
) {
  if (account.role !== "warga") throw new InputError("Pengajuan permohonan memerlukan akun warga.");
  const subject = cleanText(subjectInput, 5, 120, "Tuliskan topik sepanjang 5 sampai 120 karakter.");
  const body = cleanText(bodyInput, 15, 3000, "Ceritakan kebutuhan Anda dalam 15 sampai 3.000 karakter.");
  const submitKey = actionKey(keyInput);
  return atomic((db) => {
    const existing = db
      .prepare("SELECT id FROM requests WHERE ownerId=? AND submitKey=?")
      .get(account.id, submitKey);
    if (existing) return String(existing.id);
    const id = randomBytes(8).toString("hex").toUpperCase();
    const now = Date.now();
    db.prepare(
      `INSERT INTO requests(id,ownerId,submitKey,subject,service,body,status,createdAt,updatedAt)
      VALUES(?,?,?,?,?,?,'diajukan',?,?)`,
    ).run(id, account.id, submitKey, subject, service, body, now, now);
    db.prepare(
      "INSERT INTO events(caseId,actorId,eventKey,status,body,createdAt) VALUES(?,?,?,'diajukan','',?)",
    ).run(id, account.id, submitKey, now);
    return id;
  });
}

const caseColumns = "r.id,r.subject,r.service,r.status,a.name AS ownerName,r.createdAt,r.updatedAt";

export function listRequests(account: Account) {
  const rows =
    account.role === "petugas"
      ? database()
          .prepare(
            `SELECT ${caseColumns} FROM requests r JOIN accounts a ON a.id=r.ownerId ORDER BY r.updatedAt DESC,r.rowid DESC`,
          )
          .all()
      : database()
          .prepare(
            `SELECT ${caseColumns} FROM requests r JOIN accounts a ON a.id=r.ownerId WHERE r.ownerId=? ORDER BY r.updatedAt DESC,r.rowid DESC`,
          )
          .all(account.id);
  return rows as CaseSummary[];
}

export function readRequest(account: Account, id: string) {
  const request = database()
    .prepare(
      `SELECT ${caseColumns},r.ownerId,r.body FROM requests r JOIN accounts a ON a.id=r.ownerId
    WHERE r.id=? AND (r.ownerId=? OR ?='petugas')`,
    )
    .get(id, account.id, account.role) as CaseRow | undefined;
  if (!request) return;
  const events = database()
    .prepare(
      `SELECT e.id,e.body,e.status,e.createdAt,a.name,a.role FROM events e
    JOIN accounts a ON a.id=e.actorId WHERE e.caseId=? ORDER BY e.id`,
    )
    .all(id) as CaseEvent[];
  return { request, events };
}

export function updateRequest(
  account: Account,
  id: string,
  desired: string,
  bodyInput: unknown,
  currentStatus: string,
  keyInput: unknown,
) {
  const body = cleanText(
    bodyInput,
    desired === "ditinjau" || desired === "selesai" ? 0 : 2,
    3000,
    "Tulis pesan untuk warga atau petugas (2 sampai 3.000 karakter).",
  );
  const eventKey = actionKey(keyInput);
  atomic((db) => {
    const row = db
      .prepare("SELECT ownerId,status FROM requests WHERE id=? AND (ownerId=? OR ?='petugas')")
      .get(id, account.id, account.role);
    if (!row) throw new InputError("Permohonan tidak tersedia untuk akun ini.");
    const previous = db
      .prepare("SELECT id FROM events WHERE caseId=? AND actorId=? AND eventKey=?")
      .get(id, account.id, eventKey);
    if (previous) return;
    if (row.status === "selesai")
      throw new InputError("Permohonan sudah selesai. Silakan ajukan permohonan baru.");
    if (row.status !== currentStatus)
      throw new InputError("Status telah berubah. Muat ulang halaman untuk melihat pembaruan.");
    let next: Status | null = null;
    if (desired === "balas") {
      if (account.role === "warga" && row.status === "perlu_info") next = "ditinjau";
    } else if (desired === "selesai") {
      next = "selesai";
    } else if (account.role === "petugas" && (desired === "ditinjau" || desired === "perlu_info")) {
      if (desired === row.status) throw new InputError("Pilih status baru atau kirim balasan.");
      next = desired;
    } else {
      throw new InputError("Tindakan ini tidak tersedia bagi akun Anda.");
    }
    const now = Date.now();
    db.prepare("UPDATE requests SET status=?,updatedAt=? WHERE id=?").run(next || row.status, now, id);
    db.prepare("INSERT INTO events(caseId,actorId,eventKey,status,body,createdAt) VALUES(?,?,?,?,?,?)").run(
      id,
      account.id,
      eventKey,
      next,
      body,
      now,
    );
  });
}
