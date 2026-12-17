import styles from "./platform.module.css";

/** Penjelasan singkat tentang siapa yang dapat membuka berkas, ditampilkan di dekat tombol unggah. */
export default function PrivacyNotice() {
  return (
    <details className={styles.privacy}>
      <summary>Siapa yang dapat membuka berkas saya?</summary>
      <p>
        Berkas hanya dipakai untuk memeriksa permohonan ini. Yang dapat membukanya adalah Anda, instansi yang
        memeriksa permohonan, dan koordinator CIVITOWN. Berkas tidak ditampilkan di halaman publik, termasuk
        halaman pemeriksaan dokumen. Berkas yang belum dikirim dapat Anda hapus kapan saja.
      </p>
    </details>
  );
}
