"use client";

import { useState } from "react";
import { Check, FileUp, RefreshCw, Trash2 } from "lucide-react";
import type { DocumentSpec } from "@/data/catalog";
import { formatBytes, UPLOAD_ACCEPT, type UploadedFileInfo } from "@/lib/platform/upload-rules";
import platform from "@/components/platform/platform.module.css";
import { fetchUploads, removeUpload, UploadFailure } from "./upload-client";
import UploadDialog from "./UploadDialog";
import styles from "./uploads.module.css";

export interface PreviousDocument {
  requirementCode: string;
  fileName: string;
  needsRevision: boolean;
  reviewNote: string;
}

/** Daftar persyaratan dengan status tiap berkas. Unggahan dilakukan lewat modal dan langsung tersimpan. */
export default function DocumentUploads({
  scope,
  documents,
  files,
  onFilesChange,
  previous,
  compact = false,
  demo,
  disabled,
  missing = [],
}: {
  scope: string;
  documents: DocumentSpec[];
  files: UploadedFileInfo[];
  onFilesChange: (files: UploadedFileInfo[]) => void;
  /** Diisi saat revisi: berkas yang sudah ada di permohonan. */
  previous?: PreviousDocument[];
  compact?: boolean;
  demo: boolean;
  disabled?: boolean;
  missing?: string[];
}) {
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const fileFor = (code: string) => files.find((file) => file.requirementCode === code);
  const previousFor = (code: string) => previous?.find((doc) => doc.requirementCode === code);
  const isPending = (doc: DocumentSpec) =>
    !fileFor(doc.code) && (previous ? Boolean(previousFor(doc.code)?.needsRevision) : true);

  const openIndex = documents.findIndex((doc) => doc.code === openCode);
  const openDocument = documents[openIndex];
  const nextDocument = documents.find((doc) => doc.code !== openCode && isPending(doc));

  async function remove(file: UploadedFileInfo) {
    setProblem(null);
    setRemoving(file.id);
    try {
      await removeUpload(file.id);
      onFilesChange(files.filter((item) => item.id !== file.id));
      document.getElementById(`doc_${file.requirementCode}`)?.focus();
    } catch (error) {
      setProblem(error instanceof UploadFailure ? error.message : "Berkas belum terhapus. Coba lagi.");
    } finally {
      setRemoving(null);
    }
  }

  async function resync() {
    // Unggahan yang dibatalkan bisa saja sudah sampai di server, jadi daftar dicocokkan kembali.
    try {
      onFilesChange(await fetchUploads(scope));
    } catch {
      // Daftar terakhir tetap dipakai; server memeriksa ulang saat permohonan dikirim.
    }
  }

  return (
    <>
      <ul className={styles.list}>
        {documents.map((doc) => {
          const file = fileFor(doc.code);
          const old = previousFor(doc.code);
          const label = doc.label.replace(/ \(Opsional\)$/, "");
          const isMissing = missing.includes(doc.code) && !file;
          return (
            <li key={doc.code} className={styles.item} data-missing={isMissing} data-uploaded={Boolean(file)}>
              <div className={styles.itemText}>
                <strong>
                  {label}
                  {!previous && <span>{doc.required ? "Wajib" : "Opsional"}</span>}
                  {previous && old?.needsRevision && !file && <span data-tone="warn">Perlu diperbaiki</span>}
                </strong>
                {file ? (
                  <span className={styles.uploaded}>
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                    <span>
                      {file.fileName} ({formatBytes(file.sizeBytes)})
                    </span>
                  </span>
                ) : old ? (
                  <span>
                    Berkas sebelumnya: {old.fileName}
                    {old.reviewNote && <em>Catatan petugas: {old.reviewNote}</em>}
                  </span>
                ) : compact ? null : (
                  <span>{doc.description}</span>
                )}
                {isMissing && <span className={styles.missing}>Berkas ini belum diunggah.</span>}
              </div>
              <div className={styles.itemActions}>
                <button
                  type="button"
                  id={`doc_${doc.code}`}
                  className={platform.secondary}
                  disabled={disabled}
                  aria-haspopup="dialog"
                  aria-label={`${file || old ? "Ganti" : "Unggah"} berkas ${label}`}
                  onClick={() => setOpenCode(doc.code)}
                >
                  {file || old ? (
                    <RefreshCw size={15} aria-hidden="true" />
                  ) : (
                    <FileUp size={15} aria-hidden="true" />
                  )}
                  {file || old ? "Ganti" : "Unggah berkas"}
                </button>
                {file && (
                  <button
                    type="button"
                    className={styles.remove}
                    disabled={disabled || removing === file.id}
                    aria-label={`Hapus berkas ${label}`}
                    title="Hapus berkas"
                    onClick={() => remove(file)}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
              <noscript>
                <input type="file" name={`doc_${doc.code}`} accept={UPLOAD_ACCEPT} aria-label={label} />
              </noscript>
            </li>
          );
        })}
      </ul>
      {problem && (
        <div className={platform.alertError} role="alert">
          {problem}
        </div>
      )}

      {openDocument && (
        <UploadDialog
          key={openDocument.code}
          document={openDocument}
          position={openIndex + 1}
          total={documents.length}
          scope={scope}
          saved={fileFor(openDocument.code)}
          nextDocument={nextDocument}
          officerNote={previousFor(openDocument.code)?.reviewNote}
          demo={demo}
          onSaved={(file) =>
            onFilesChange([...files.filter((item) => item.requirementCode !== file.requirementCode), file])
          }
          onAborted={resync}
          onNext={() => nextDocument && setOpenCode(nextDocument.code)}
          onClosed={() => {
            const code = openDocument.code;
            setOpenCode(null);
            requestAnimationFrame(() => document.getElementById(`doc_${code}`)?.focus());
          }}
        />
      )}
    </>
  );
}
