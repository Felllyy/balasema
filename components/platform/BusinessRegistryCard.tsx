"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { BriefcaseBusiness, Building2, CheckCircle2, Plus, X } from "lucide-react";
import BusinessForm from "./BusinessForm";
import styles from "./platform.module.css";

export default function BusinessRegistryCard({
  businessCount,
  children,
}: {
  businessCount: number;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [formKey, setFormKey] = useState(0);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const openModal = useCallback(() => {
    setFormKey((k) => k + 1);
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
  }, []);

  const closeModal = useCallback(() => {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      dlg.close();
    }
  }, []);

  const handleSaved = useCallback((message: string) => {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      dlg.close();
    }
    setSavedMessage(message);
  }, []);

  return (
    <>
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2>
              <BriefcaseBusiness size={19} /> Daftar Usaha UMKM Anda ({businessCount})
            </h2>
            <p className={styles.lead} style={{ marginTop: 4, marginBottom: 0 }}>
              Data usaha dan kode KBLI digunakan untuk memetakan jalur verifikasi instansi secara otomatis.
            </p>
          </div>
          <button type="button" className={styles.primary} onClick={openModal}>
            <Plus size={16} aria-hidden="true" /> Daftarkan Usaha Baru
          </button>
        </div>

        {savedMessage && (
          <div className={styles.alertSuccess} role="status">
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{savedMessage}</span>
          </div>
        )}

        {businessCount > 0 ? (
          children
        ) : (
          <div className={styles.empty}>
            <BriefcaseBusiness size={28} strokeWidth={1.5} />
            <strong>Belum ada profil usaha UMKM</strong>
            <p>
              Tambahkan profil usaha pertama Anda agar siap mengajukan perizinan NIB, SPP-IRT, halal,
              bangunan, atau persetujuan lingkungan.
            </p>
            <button type="button" className={styles.primary} onClick={openModal} style={{ marginTop: 6 }}>
              <Building2 size={15} aria-hidden="true" /> Tambah Profil Usaha Pertama
            </button>
          </div>
        )}
      </section>

      <dialog
        ref={dialogRef}
        className={styles.modalDialog}
        aria-labelledby="business-modal-title"
        aria-describedby="business-modal-desc"
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            closeModal();
          }
        }}
      >
        <div className={styles.modalCard}>
          <header className={styles.modalHeader}>
            <div className={styles.modalTitleGroup}>
              <span className={styles.modalIconBadge} aria-hidden="true">
                <Building2 size={18} />
              </span>
              <div>
                <h2 id="business-modal-title" className={styles.modalTitle}>
                  Daftarkan Usaha Baru
                </h2>
                <p id="business-modal-desc" className={styles.modalSub}>
                  Lengkapi data usaha dan KBLI untuk menentukan jalur verifikasi instansi secara otomatis.
                </p>
              </div>
            </div>
            <button
              type="button"
              className={styles.modalClose}
              onClick={closeModal}
              aria-label="Tutup formulir pendaftaran usaha"
            >
              <X size={18} />
            </button>
          </header>

          <div className={styles.modalBody}>
            <BusinessForm
              key={formKey}
              submitLabel="Daftarkan Usaha UMKM"
              onSaved={handleSaved}
              onCancel={closeModal}
            />
          </div>
        </div>
      </dialog>
    </>
  );
}
