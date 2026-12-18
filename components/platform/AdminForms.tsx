"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Send,
} from "lucide-react";
import type { InstitutionId } from "@/data/catalog";
import {
  processApplicationActionHandler,
  verifyDocumentAction,
  type PlatformFormState,
} from "@/lib/platform/actions";
import { institutions, type ApplicationStatus, type DocumentStatus } from "@/lib/platform/institutions";
import styles from "./platform.module.css";
import { useSubmitKeepingValues } from "./useSubmitKeepingValues";

const initialState: PlatformFormState = {};

const decisionLabels: Record<DocumentStatus, string> = {
  menunggu: "Terverifikasi",
  terverifikasi: "Terverifikasi",
  perlu_revisi: "Perlu Revisi",
  ditolak: "Ditolak",
};

export function DocumentVerifyForm({
  institutionId,
  documentId,
  currentStatus,
  currentNote,
}: {
  institutionId: InstitutionId;
  documentId: string;
  currentStatus: DocumentStatus;
  currentNote: string;
}) {
  const [state, action, pending] = useActionState(verifyDocumentAction, initialState);
  const submit = useSubmitKeepingValues(action);
  const [decision, setDecision] = useState<DocumentStatus>(
    currentStatus === "menunggu" ? "terverifikasi" : currentStatus,
  );

  return (
    <form action={action} onSubmit={submit} className={styles.review}>
      <input type="hidden" name="institutionId" value={institutionId} />
      <input type="hidden" name="documentId" value={documentId} />
      <div className={styles.reviewRow}>
        <div className={styles.selectBox}>
          <span className={styles.selectValue} aria-hidden="true">
            {decisionLabels[decision]}
          </span>
          <select
            name="decision"
            aria-label="Keputusan verifikasi dokumen"
            value={decision}
            onChange={(e) => setDecision(e.target.value as DocumentStatus)}
          >
            <option value="terverifikasi">Terverifikasi</option>
            <option value="perlu_revisi">Perlu Revisi</option>
            <option value="ditolak">Ditolak</option>
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </div>
        <input
          name="reviewNote"
          aria-label="Catatan verifikasi dokumen"
          defaultValue={currentNote}
          maxLength={500}
          placeholder="Catatan untuk pemohon (opsional)"
        />
        <button type="submit" className={styles.secondary} disabled={pending}>
          <Check size={15} aria-hidden="true" /> {pending ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
      {state.message && (
        <p className={styles.reviewError} role="alert">
          {state.message}
        </p>
      )}
      {state.success && (
        <p className={styles.reviewSaved} role="status">
          <CheckCircle2 size={14} aria-hidden="true" /> {state.success}
        </p>
      )}
    </form>
  );
}

export function WorkflowProcessForm({
  institutionId,
  applicationId,
  currentStatus,
  forwardTo,
  finalizeBlocker,
}: {
  institutionId: InstitutionId;
  applicationId: string;
  currentStatus: ApplicationStatus;
  /** Instansi tahap berikutnya, atau undefined bila tahap itu masih ditangani instansi ini. */
  forwardTo?: InstitutionId;
  /** Alasan dokumen belum boleh disetujui atau diterbitkan. */
  finalizeBlocker?: string;
}) {
  const [state, action, pending] = useActionState(processApplicationActionHandler, initialState);
  const submit = useSubmitKeepingValues(action);
  const [selectedAction, setSelectedAction] = useState<string>(
    currentStatus === "disetujui" ? "terbit" : currentStatus === "ditinjau" ? "perlu_revisi" : "ditinjau",
  );

  const needsNote = selectedAction === "perlu_revisi" || selectedAction === "ditolak";
  const selectedActionLabel =
    selectedAction === "ditinjau"
      ? "Mulai peninjauan"
      : selectedAction === "perlu_revisi"
        ? "Minta perbaikan dari pemohon"
        : selectedAction === "diteruskan" && forwardTo
          ? `Teruskan ke ${institutions[forwardTo].shortName}`
          : selectedAction === "disetujui"
            ? "Setujui hasil verifikasi"
            : selectedAction === "terbit"
              ? "Terbitkan dokumen"
              : "Tolak permohonan";

  return (
    <form action={action} onSubmit={submit} className={styles.form}>
      <input type="hidden" name="institutionId" value={institutionId} />
      <input type="hidden" name="applicationId" value={applicationId} />

      <div className={styles.field}>
        <label htmlFor="wf-action">Tindakan Pemrosesan</label>
        <div className={`${styles.selectBox} ${styles.selectBoxLg}`}>
          <span className={styles.selectValue} aria-hidden="true">
            {selectedActionLabel}
          </span>
          <select
            id="wf-action"
            name="action"
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
          >
            {currentStatus !== "ditinjau" && <option value="ditinjau">Mulai peninjauan</option>}
            <option value="perlu_revisi">Minta perbaikan dari pemohon</option>
            {forwardTo && <option value="diteruskan">Teruskan ke {institutions[forwardTo].shortName}</option>}
            {!finalizeBlocker && currentStatus !== "disetujui" && (
              <option value="disetujui">Setujui hasil verifikasi</option>
            )}
            {!finalizeBlocker && <option value="terbit">Terbitkan dokumen</option>}
            <option value="ditolak">Tolak permohonan</option>
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      </div>

      {selectedAction === "diteruskan" && forwardTo && (
        <input type="hidden" name="targetInstitutionId" value={forwardTo} />
      )}
      {finalizeBlocker && (
        <div className={styles.workflowNotice} role="note">
          <Info size={16} aria-hidden="true" />
          <span>{finalizeBlocker}</span>
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor="wf-note">
          {needsNote ? "Alasan / Catatan Wajib untuk Pemohon" : "Catatan Verifikasi / Penerusan (Opsional)"}
        </label>
        <textarea
          id="wf-note"
          name="note"
          rows={3}
          required={needsNote}
          minLength={needsNote ? 5 : undefined}
          maxLength={1500}
          placeholder={
            selectedAction === "perlu_revisi"
              ? "Sebutkan dokumen atau informasi spesifik yang perlu diperbaiki pemohon…"
              : selectedAction === "diteruskan"
                ? "Tuliskan ringkasan hasil verifikasi awal untuk instansi tujuan…"
                : selectedAction === "terbit"
                  ? "Catatan pengesahan atau arahan tindak lanjut di portal resmi…"
                  : "Tuliskan catatan petugas (tercatat di riwayat permohonan)…"
          }
        />
      </div>

      {state.message && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.message}</span>
        </div>
      )}

      <div className={styles.workflowSubmitRow}>
        <button
          type="submit"
          className={selectedAction === "ditolak" ? styles.danger : styles.primary}
          disabled={pending}
        >
          <Send size={15} />
          {pending
            ? "Memproses tindakan…"
            : selectedAction === "terbit"
              ? "Terbitkan Dokumen Resmi"
              : selectedAction === "diteruskan"
                ? "Teruskan ke Instansi Tujuan"
                : selectedAction === "perlu_revisi"
                  ? "Kirim Permintaan Revisi"
                  : selectedAction === "ditolak"
                    ? "Tolak Permohonan"
                    : selectedAction === "disetujui"
                      ? "Setujui Permohonan"
                      : "Simpan Status Peninjauan"}
        </button>
      </div>
    </form>
  );
}
