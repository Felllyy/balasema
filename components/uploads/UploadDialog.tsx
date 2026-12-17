"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ArrowRight, CheckCircle2, FileText, FileUp, ImageIcon, X } from "lucide-react";
import type { DocumentSpec } from "@/data/catalog";
import {
  formatBytes,
  UPLOAD_ACCEPT,
  UPLOAD_RULE_TEXT,
  uploadProblem,
  type UploadedFileInfo,
} from "@/lib/platform/upload-rules";
import platform from "@/components/platform/platform.module.css";
import { fetchSampleFile, sendUpload, UploadFailure } from "./upload-client";
import styles from "./uploads.module.css";

type Phase = "choose" | "uploading" | "saved";

const CLOSE_MS = 180;

export default function UploadDialog({
  document: spec,
  position,
  total,
  scope,
  saved,
  nextDocument,
  officerNote,
  demo,
  onSaved,
  onAborted,
  onNext,
  onClosed,
}: {
  document: DocumentSpec;
  position: number;
  total: number;
  scope: string;
  saved?: UploadedFileInfo;
  nextDocument?: DocumentSpec;
  officerNote?: string;
  demo: boolean;
  onSaved: (file: UploadedFileInfo) => void;
  onAborted: () => void;
  onNext: () => void;
  onClosed: () => void;
}) {
  const ids = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const transfer = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("choose");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);
  const uploading = phase === "uploading";

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  useEffect(() => () => transfer.current?.abort(), []);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  // Fokus mengikuti langkah berikutnya agar pengguna papan ketik dan pembaca layar tidak kehilangan posisi.
  useEffect(() => {
    if (phase === "saved" || (phase === "choose" && file)) primary.current?.focus();
  }, [phase, file]);

  function close() {
    if (transfer.current || closing) return;
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      dialog.current?.close();
      onClosed();
    }, reduced ? 0 : CLOSE_MS);
  }

  async function choose(next: File | undefined) {
    if (!next || transfer.current) return;
    setProblem(null);
    const head = new Uint8Array(await next.slice(0, 16).arrayBuffer().catch(() => new ArrayBuffer(0)));
    const issue = uploadProblem({ name: next.name, size: next.size, head });
    setPhase("choose");
    if (issue) {
      setProblem(issue);
      setFile(null);
      setPreview(null);
      return;
    }
    setFile(next);
    setPreview(next.type.startsWith("image/") ? URL.createObjectURL(next) : null);
  }

  function clear() {
    setFile(null);
    setPreview(null);
    setProblem(null);
    input.current?.focus();
  }

  async function upload() {
    // Ref diperiksa secara langsung, sehingga klik ganda tidak sempat mengirim dua kali.
    if (!file || transfer.current) return;
    const controller = new AbortController();
    transfer.current = controller;
    setProblem(null);
    setProgress(0);
    setPhase("uploading");
    try {
      const result = await sendUpload({
        file,
        scope,
        requirementCode: spec.code,
        onProgress: setProgress,
        signal: controller.signal,
      });
      transfer.current = null;
      onSaved(result);
      setPhase("saved");
    } catch (error) {
      transfer.current = null;
      if (controller.signal.aborted) onAborted();
      else {
        setProblem(error instanceof UploadFailure ? error.message : "Berkas belum tersimpan. Coba lagi.");
      }
      setPhase("choose");
    }
  }

  async function chooseSample() {
    try {
      await choose(await fetchSampleFile(spec.code));
    } catch (error) {
      setProblem(error instanceof UploadFailure ? error.message : "Berkas contoh tidak dapat dimuat.");
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 1) {
      setProblem("Pilih satu berkas untuk dokumen ini.");
      return;
    }
    void choose(event.dataTransfer.files[0]);
  }

  const percent = Math.round(progress * 100);
  const shown = phase === "saved" && saved ? saved : file ? { fileName: file.name, sizeBytes: file.size } : null;

  // Portal ke body agar gaya teks halaman pemanggil tidak ikut memengaruhi isi modal.
  return createPortal(
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-closing={closing}
      aria-labelledby={`${ids}-title`}
      aria-describedby={`${ids}-description`}
      aria-busy={uploading}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        // Mencegah peramban menutup paksa dialog saat Escape ditekan berulang ketika berkas sedang dikirim.
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onPointerDown={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div
        className={styles.panel}
        onDragOver={(event) => {
          event.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={drop}
      >
        <header className={styles.head}>
          <div>
            <p className={styles.step}>
              Dokumen {position} dari {total} · {spec.required ? "Wajib" : "Opsional"}
            </p>
            <h2 id={`${ids}-title`}>{spec.label.replace(/ \(Opsional\)$/, "")}</h2>
            <p id={`${ids}-description`}>{spec.description}</p>
          </div>
          <button
            type="button"
            className={styles.close}
            onClick={close}
            disabled={uploading}
            aria-label="Tutup"
            title={uploading ? "Tunggu hingga unggahan selesai" : "Tutup"}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.body}>
          {officerNote && phase !== "saved" && (
            <p className={styles.note}>
              <strong>Catatan petugas:</strong> {officerNote}
            </p>
          )}

          {!shown && (
            <label className={styles.drop} data-dragging={dragging}>
              <input
                ref={input}
                type="file"
                accept={UPLOAD_ACCEPT}
                aria-describedby={`${ids}-rule`}
                onChange={(event) => {
                  void choose(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <FileUp size={26} strokeWidth={1.6} aria-hidden="true" />
              <span>
                <strong>Pilih berkas</strong> <span className={styles.dropHint}>atau seret ke sini</span>
              </span>
              <small id={`${ids}-rule`}>{UPLOAD_RULE_TEXT}</small>
            </label>
          )}

          {!shown && saved && (
            <p className={styles.current}>
              Tersimpan saat ini: <strong>{saved.fileName}</strong> ({formatBytes(saved.sizeBytes)}). Berkas baru
              akan menggantikannya.
            </p>
          )}

          {shown && (
            <div className={styles.file} data-phase={phase}>
              <span className={styles.thumb} aria-hidden="true">
                {preview ? (
                  // Pratinjau memakai blob lokal, sehingga tidak perlu melewati pengoptimal gambar.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="" />
                ) : /\.pdf$/i.test(shown.fileName) ? (
                  <FileText size={22} strokeWidth={1.6} />
                ) : (
                  <ImageIcon size={22} strokeWidth={1.6} />
                )}
              </span>
              <span className={styles.fileText}>
                <strong>{shown.fileName}</strong>
                <span>
                  {formatBytes(shown.sizeBytes)}
                  {uploading && (progress < 1 ? ` · ${percent}% terkirim` : " · Memeriksa dan menyimpan…")}
                </span>
              </span>
              {phase === "choose" && (
                <span className={styles.fileActions}>
                  <label className={styles.textButton}>
                    Ganti
                    <input
                      type="file"
                      accept={UPLOAD_ACCEPT}
                      onChange={(event) => {
                        void choose(event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </label>
                  <button type="button" className={styles.textButton} onClick={clear}>
                    Hapus
                  </button>
                </span>
              )}
              {uploading && (
                <span
                  className={styles.bar}
                  role="progressbar"
                  aria-label="Kemajuan unggahan"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  data-finishing={progress >= 1}
                >
                  <i style={{ transform: `scaleX(${Math.max(progress, 0.02)})` }} />
                </span>
              )}
            </div>
          )}

          {problem && (
            <div className={platform.alertError} role="alert" style={{ margin: 0 }}>
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{problem}</span>
            </div>
          )}

          <div role="status">
            {phase === "saved" && (
              <p className={styles.success}>
                <CheckCircle2 size={20} aria-hidden="true" />
                Berkas tersimpan. Anda masih bisa menggantinya sebelum permohonan dikirim.
              </p>
            )}
          </div>

          {demo && phase === "choose" && !file && (
            <p className={styles.demo}>
              Ini situs demonstrasi. Jangan unggah dokumen pribadi asli.{" "}
              <button type="button" className={styles.textButton} onClick={chooseSample}>
                Pakai berkas contoh
              </button>
            </p>
          )}
        </div>

        <footer className={styles.foot}>
          {phase === "saved" ? (
            <>
              <button
                type="button"
                ref={nextDocument ? undefined : primary}
                className={nextDocument ? platform.secondary : platform.primary}
                onClick={close}
              >
                Selesai
              </button>
              {nextDocument && (
                <button type="button" ref={primary} className={platform.primary} onClick={onNext}>
                  Dokumen berikutnya <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </>
          ) : uploading ? (
            <>
              <button type="button" className={platform.secondary} onClick={() => transfer.current?.abort()}>
                Batalkan unggahan
              </button>
              <button type="button" className={platform.primary} disabled>
                Mengunggah…
              </button>
            </>
          ) : (
            <>
              <button type="button" className={platform.secondary} onClick={close}>
                Batal
              </button>
              <button type="button" ref={primary} className={platform.primary} disabled={!file} onClick={upload}>
                {problem && file ? "Coba unggah lagi" : "Unggah berkas"}
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
