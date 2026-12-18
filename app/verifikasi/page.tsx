import platform from "@/components/platform/platform.module.css";
import VerifyForm from "@/components/verification/VerifyForm";
import styles from "@/components/verification/verification.module.css";
import { ChevronRight, EyeOff, FileText, Landmark, ListChecks, QrCode } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Periksa dokumen",
  description: "Masukkan kode validasi untuk melihat penerbit, masa berlaku, dan tahap yang dilalui dokumen BALESEMA.",
};

export default function VerifyPage() {
  return (
    <main className={platform.page}>
      <nav aria-label="Jejak navigasi" className={platform.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Periksa dokumen</span>
      </nav>
      <header className={platform.hero}>
        <div>
          <span className={platform.eyebrow}>
            <QrCode size={14} aria-hidden="true" /> Validasi Publik Dokumen
          </span>
          <h1>Periksa dokumen</h1>
          <p>
            Pastikan sebuah dokumen BALESEMA memang terbit dari instansinya dan sudah melewati tahap
            pemeriksaan. Tidak perlu masuk akun.
          </p>
        </div>
      </header>
      <section className={`${platform.card} ${styles.lookup}`} aria-label="Periksa kode validasi">
        <VerifyForm />
        <aside className={styles.preview} aria-labelledby="verifikasi-isi">
          <h2 id="verifikasi-isi">Yang akan Anda lihat</h2>
          <ul>
            <li>
              <FileText size={17} aria-hidden="true" />
              <span>
                <strong>Jenis &amp; nomor dokumen</strong>
                beserta nama usaha yang tercantum
              </span>
            </li>
            <li>
              <Landmark size={17} aria-hidden="true" />
              <span>
                <strong>Instansi penerbit</strong>
                tanggal terbit dan masa berlaku
              </span>
            </li>
            <li>
              <ListChecks size={17} aria-hidden="true" />
              <span>
                <strong>Tahap pemeriksaan</strong>
                instansi yang sudah memeriksa, berurutan
              </span>
            </li>
          </ul>
          <p>
            <EyeOff size={14} aria-hidden="true" />
            Nama pemilik dan berkas pendukung tidak ditampilkan.
          </p>
        </aside>
      </section>
    </main>
  );
}
