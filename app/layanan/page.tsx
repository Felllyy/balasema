import Directory from "@/components/services/Directory";
import styles from "@/components/services/services.module.css";
import { loadDirectory } from "@/controllers/Directory";
import { ChevronRight, Compass, Map } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Direktori Layanan",
  description:
    "Temukan panduan NIB, pendampingan UMKM, SPP-IRT, sertifikasi halal, dan rujukan resmi untuk usaha Anda.",
};

export default async function DirectoryPage(props: Parameters<typeof loadDirectory>[0]) {
  const model = await loadDirectory(props);
  const { initial } = model;
  return (
    <main className={styles.page} id="main-content">
      <nav aria-label="Jejak navigasi" className={styles.breadcrumb} data-animate="rise" data-delay="0">
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Direktori layanan</span>
      </nav>
      <header className={styles.directoryIntro}>
        <div data-animate="mask" data-delay="40">
          <div className={styles.directoryEyebrow}>
            <Compass size={13} aria-hidden="true" />
            KATALOG TERPADU · 07 GEDUNG · 05 INSTANSI
          </div>
          <h1>
            Direktori layanan<span>.</span>
          </h1>
          <p>
            Pilih panduan sesuai kebutuhan usaha Anda, dari mengurus NIB hingga menyiapkan sertifikasi produk
            dan perizinan teknis lintas instansi.
          </p>
        </div>
        <Link href="/" className={styles.mapLink} data-animate="rise" data-delay="120">
          <Map size={16} aria-hidden="true" />
          Lihat peta desa
        </Link>
      </header>
      <div className={styles.editorialRule} data-animate="line" data-delay="90" aria-hidden="true" />
      <Directory initialSearch={initial.toString()} />
    </main>
  );
}
