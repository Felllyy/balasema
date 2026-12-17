import platform from "@/components/platform/platform.module.css";
import { formatDateOnly, formatDateTime } from "@/components/platform/SharedUI";
import VerifyForm from "@/components/verification/VerifyForm";
import styles from "@/components/verification/verification.module.css";
import { loadVerification } from "@/controllers/Verification";
import { institutions } from "@/lib/platform/institutions";
import { BadgeCheck, ChevronRight, CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Hasil pemeriksaan dokumen", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function VerificationResultPage(props: Parameters<typeof loadVerification>[0]) {
  const { code, document, expired } = await loadVerification(props);
  return (
    <main className={platform.page}>
      <nav aria-label="Jejak navigasi" className={platform.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href="/verifikasi">Periksa dokumen</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{code}</span>
      </nav>
      <header className={platform.hero}>
        <div>
          <h1>Hasil pemeriksaan</h1>
        </div>
      </header>

      <section className={platform.card} aria-label={`Hasil untuk kode ${code}`}>
        {document ? (
          <div className={styles.result}>
            <div>
              <div className={styles.verdict} data-state={expired ? "expired" : "valid"}>
                {expired ? <CircleAlert size={26} aria-hidden="true" /> : <BadgeCheck size={26} aria-hidden="true" />}
                <div>
                  <h2>{expired ? "Dokumen sudah tidak berlaku" : "Dokumen tercatat dan masih berlaku"}</h2>
                  <p>Cocokkan data di bawah dengan dokumen yang Anda terima.</p>
                </div>
              </div>
              <dl className={styles.facts}>
                <div>
                  <dt>Dokumen</dt>
                  <dd>{document.title}</dd>
                </div>
                <div>
                  <dt>Nomor</dt>
                  <dd>{document.documentNumber}</dd>
                </div>
                <div>
                  <dt>Nama usaha</dt>
                  <dd>{document.businessName}</dd>
                </div>
                <div>
                  <dt>Penerbit</dt>
                  <dd>{institutions[document.institutionId].name}</dd>
                </div>
                <div>
                  <dt>Tanggal terbit</dt>
                  <dd>{formatDateOnly(document.issuedAt)}</dd>
                </div>
                <div>
                  <dt>Berlaku hingga</dt>
                  <dd>{formatDateOnly(document.validUntil)}</dd>
                </div>
              </dl>
            </div>
            <div className={styles.steps}>
              <h3>Tahap yang dilalui</h3>
              <ol>
                {document.steps.map((step, index) => (
                  <li key={index}>
                    <strong>{step.action}</strong>
                    <span>{formatDateTime(step.createdAt)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <div className={styles.verdict} data-state="missing">
            <CircleAlert size={26} aria-hidden="true" />
            <div>
              <h2>Kode {code} tidak ditemukan</h2>
              <p>
                Periksa kembali penulisannya. Kode diawali CVT dan diikuti 8 karakter. Bila kode sudah benar,
                dokumen tersebut tidak terbit dari CIVITOWN.
              </p>
            </div>
          </div>
        )}
        <div className={styles.again}>
          <VerifyForm defaultValue={document ? "" : code} />
        </div>
      </section>
    </main>
  );
}
