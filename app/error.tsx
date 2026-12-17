"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import styles from "@/components/platform/platform.module.css";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className={styles.page}>
      <section className={styles.card} style={{ maxWidth: 620, margin: "48px auto" }}>
        <h1 style={{ font: "400 40px/1.05 var(--font-display)", letterSpacing: "-.03em" }}>
          Halaman ini belum bisa dibuka.
        </h1>
        <p className={styles.lead} style={{ marginTop: 12 }}>
          Ada gangguan di server kami. Permohonan yang sudah dikirim dan berkas yang sudah terunggah tetap
          tersimpan. Coba muat ulang halaman ini.
        </p>
        <div className={styles.heroActions}>
          <button type="button" className={styles.primary} onClick={reset}>
            <RotateCcw size={16} aria-hidden="true" /> Muat ulang
          </button>
          <Link href="/" className={styles.secondary}>
            Kembali ke desa
          </Link>
        </div>
      </section>
    </main>
  );
}
