"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, FilePlus2, Lock, LogIn, X } from "lucide-react";
import styles from "./services.module.css";

export function GuestApplyDialog({
  open,
  serviceTitle,
  loginReturn,
  onClose,
}: {
  open: boolean;
  serviceTitle: string;
  loginReturn: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.appleAlert}
      aria-labelledby="guest-apply-title"
      aria-describedby="guest-apply-desc"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className={styles.appleAlertInner}>
        <button
          type="button"
          className={styles.appleAlertClose}
          onClick={onClose}
          aria-label="Tutup pemberitahuan"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className={styles.appleAlertBadge} aria-hidden="true">
          <Lock size={22} strokeWidth={1.85} />
        </div>

        <span className={styles.appleAlertEyebrow}>Akun UMKM Diperlukan</span>
        <h2 id="guest-apply-title">Masuk dengan akun UMKM untuk mengajukan layanan</h2>
        <p id="guest-apply-desc">
          Untuk mengajukan <strong>{serviceTitle}</strong>, mengunggah berkas persyaratan, dan memantau
          verifikasi instansi secara langsung, silakan masuk atau buat akun UMKM terlebih dahulu.
        </p>

        <div className={styles.appleAlertActions}>
          <Link href={loginReturn} className={styles.appleAlertPrimary} onClick={onClose}>
            <LogIn size={16} aria-hidden="true" />
            Masuk ke akun UMKM
          </Link>
          <Link href={`${loginReturn}&mode=daftar`} className={styles.appleAlertSecondary} onClick={onClose}>
            Buat akun UMKM baru
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <button type="button" className={styles.appleAlertDismiss} onClick={onClose}>
          Nanti saja, lanjutkan membaca panduan
        </button>
      </div>
    </dialog>
  );
}

export default function GuestApplyAlert({
  serviceTitle,
  loginReturn,
}: {
  serviceTitle: string;
  loginReturn: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function openModal() {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeModal() {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  // If the guest clicked "Ajukan" from the directory (/layanan/[id]#ajukan), open the alert automatically.
  useEffect(() => {
    if (window.location.hash === "#ajukan") {
      openModal();
    }
    const onHash = () => {
      if (window.location.hash === "#ajukan") openModal();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <>
      <button type="button" className={styles.portalButton} onClick={openModal}>
        <FilePlus2 size={17} aria-hidden="true" />
        Ajukan layanan sekarang
      </button>

      <dialog
        ref={dialogRef}
        className={styles.appleAlert}
        aria-labelledby="guest-apply-title"
        aria-describedby="guest-apply-desc"
        onClick={(event) => {
          if (event.target === dialogRef.current) closeModal();
        }}
      >
        <div className={styles.appleAlertInner}>
          <button
            type="button"
            className={styles.appleAlertClose}
            onClick={closeModal}
            aria-label="Tutup pemberitahuan"
          >
            <X size={18} aria-hidden="true" />
          </button>

          <div className={styles.appleAlertBadge} aria-hidden="true">
            <Lock size={22} strokeWidth={1.85} />
          </div>

          <span className={styles.appleAlertEyebrow}>Akun UMKM Diperlukan</span>
          <h2 id="guest-apply-title">Masuk dengan akun UMKM untuk mengajukan layanan</h2>
          <p id="guest-apply-desc">
            Untuk mengajukan <strong>{serviceTitle}</strong>, mengunggah berkas persyaratan, dan memantau
            verifikasi instansi secara langsung, silakan masuk atau buat akun UMKM terlebih dahulu.
          </p>

          <div className={styles.appleAlertActions}>
            <Link href={loginReturn} className={styles.appleAlertPrimary}>
              <LogIn size={16} aria-hidden="true" />
              Masuk ke akun UMKM
            </Link>
            <Link href={`${loginReturn}&mode=daftar`} className={styles.appleAlertSecondary}>
              Buat akun UMKM baru
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <button type="button" className={styles.appleAlertDismiss} onClick={closeModal}>
            Nanti saja, lanjutkan membaca panduan
          </button>
        </div>
      </dialog>
    </>
  );
}
