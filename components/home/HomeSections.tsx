import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    title: "Pilih gedung layanan",
    body: "Jelajahi desa atau buka direktori untuk menemukan gedung dan instansi yang menangani kebutuhan usaha Anda.",
  },
  {
    title: "Unggah berkas sekali",
    body: "Lengkapi profil usaha dan unggah dokumen persyaratan dari akun Anda. Instansi yang memeriksa memakai berkas yang sama.",
  },
  {
    title: "Pantau pemeriksaan",
    body: "Petugas instansi yang berwenang memeriksa setiap tahap. Status dan catatan revisi tampil di dasbor Anda.",
  },
  {
    title: "Unduh dokumen ber-QR",
    body: "Dokumen terbit di Pusat Dokumen akun Anda, dengan kode dan QR yang dapat diperiksa publik.",
  },
] as const;

/** S04 — the four-step sequence, on a soft sage band. */
export function HowItWorks() {
  return (
    <section className="home-how" aria-labelledby="how-title">
      <div className="shell">
        <div className="how-head" data-animate="mask">
          <p className="home-overline">Cara kerja</p>
          <h2 id="how-title">
            Dari memilih gedung sampai dokumen terbit<span>.</span>
          </h2>
        </div>
        <ol className="how-steps">
          {steps.map((step, index) => (
            <li key={step.title} data-animate="rise" data-delay={String(index * 80)}>
              <span className="how-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="how-actions" data-animate="rise">
          <Link href="/layanan" className="how-link">
            Buka direktori layanan
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** S06 — closing call to action on deep forest, flowing into the footer. */
export function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="home-final" aria-labelledby="final-title">
      <div className="shell final-inner" data-animate="rise">
        <div>
          <p className="home-overline">Pendampingan</p>
          <h2 id="final-title">Perlu arahan personal untuk legalitas usaha Anda?</h2>
          <p>Konsultasikan kebutuhan KBLI, SPP-IRT, atau halal langsung dengan petugas CIVITOWN.</p>
        </div>
        <div className="final-actions">
          <Link href="/pendampingan" className="final-primary">
            Ajukan pendampingan
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
          {signedIn ? (
            <Link href="/dasbor" className="final-secondary">
              Buka dasbor
            </Link>
          ) : (
            <Link href="/masuk" className="final-secondary">
              Masuk atau daftar
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
