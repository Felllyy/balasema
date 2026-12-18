import { Check, Clock, ExternalLink } from "lucide-react";
import {
  applicationStatusLabels,
  documentStatusLabels,
  institutions,
  type ApplicationStatus,
  type DocumentStatus,
  type WorkflowStageTemplate,
} from "@/lib/platform/institutions";
import type { ApplicationHistoryRecord } from "@/lib/platform/store";
import styles from "./platform.module.css";

export function formatDateTime(ts: number) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(ts));
}

export function formatDateOnly(ts: number) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(ts));
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={styles.status} data-status={status}>
      <i aria-hidden="true" />
      {applicationStatusLabels[status]}
    </span>
  );
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return (
    <span className={styles.status} data-status={status}>
      <i aria-hidden="true" />
      {documentStatusLabels[status]}
    </span>
  );
}

export function StageProgressTimeline({
  stages,
  currentStageOrder,
  status,
}: {
  stages: WorkflowStageTemplate[];
  currentStageOrder: number;
  status: ApplicationStatus;
}) {
  const isFinished = status === "terbit";
  return (
    <ol className={styles.timeline} aria-label="Tahapan pemrosesan izin">
      {stages.map((stage) => {
        const done = isFinished || stage.stageOrder < currentStageOrder;
        const current = !isFinished && status !== "ditolak" && stage.stageOrder === currentStageOrder;
        const inst = institutions[stage.institutionId];
        return (
          <li key={stage.stageCode} className={styles.timelineItem}>
            <span className={styles.timelineDot} data-done={done} data-current={current} aria-hidden="true">
              {done ? <Check size={12} strokeWidth={2.6} /> : <Clock size={11} />}
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 14, color: "var(--ink)" }}>{stage.stageName}</strong>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>· {inst.shortName}</span>
              </div>
              <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 3, lineHeight: 1.5 }}>
                {stage.description}
              </p>
              {stage.isExternalOfficial && stage.externalPortalUrl && (
                <a
                  href={stage.externalPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.notifLink}
                  style={{ marginTop: 5 }}
                >
                  Lanjut ke portal resmi: {stage.externalPortalLabel} <ExternalLink size={12} />
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function HistoryTimeline({ history }: { history: ApplicationHistoryRecord[] }) {
  return (
    <ol className={styles.timeline} aria-label="Riwayat verifikasi dan catatan petugas">
      {history.map((entry, idx) => {
        const inst = entry.institutionId ? institutions[entry.institutionId] : null;
        return (
          <li key={entry.id} className={styles.timelineItem}>
            <span className={styles.timelineDot} data-done={idx < history.length - 1} data-current={idx === history.length - 1} aria-hidden="true">
              <Check size={11} strokeWidth={2.5} />
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <strong style={{ fontSize: 13.5, color: "var(--ink)" }}>{entry.action}</strong>
                <time style={{ fontSize: 12, color: "var(--muted)" }}>{formatDateTime(entry.createdAt)}</time>
              </div>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                <ApplicationStatusBadge status={entry.toStatus} />
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  {entry.actorName}
                  {inst ? ` · ${inst.shortName}` : ""}
                </span>
              </div>
              {entry.note && (
                <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 8, lineHeight: 1.55, background: "var(--surface-2)", border: "1px solid var(--border-subtle)", padding: "9px 12px", borderRadius: 8 }}>
                  {entry.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
