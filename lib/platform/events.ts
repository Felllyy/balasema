import { DatabaseSync } from "node:sqlite";
import { type InstitutionId } from "../../data/catalog.ts";
import type { NotificationRecord } from "./records.ts";

export function recordAudit(
  db: DatabaseSync,
  entry: {
    actorType: string;
    actorId: string;
    actorName: string;
    institutionId: InstitutionId | null;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
  },
) {
  db.prepare(
    `
    INSERT INTO audit_logs (actorType, actorId, actorName, institutionId, action, targetType, targetId, metadataJson, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    entry.actorType,
    entry.actorId,
    entry.actorName,
    entry.institutionId,
    entry.action,
    entry.targetType,
    entry.targetId,
    JSON.stringify(entry.metadata ?? {}),
    Date.now(),
  );
}

export function pushNotification(
  db: DatabaseSync,
  entry: {
    recipientType: "warga" | "instansi";
    recipientId: string;
    applicationId: string | null;
    kind: NotificationRecord["kind"];
    title: string;
    message: string;
  },
) {
  db.prepare(
    `
    INSERT INTO notifications (recipientType, recipientId, applicationId, kind, title, message, isRead, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `,
  ).run(
    entry.recipientType,
    entry.recipientId,
    entry.applicationId,
    entry.kind,
    entry.title,
    entry.message,
    Date.now(),
  );
}
