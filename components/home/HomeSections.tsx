import { ArrowRight, ArrowUpRight, ChevronRight, FileUp, MapPin, QrCode, Radar } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const steps = [
  {
    number: "01",
    variant: "art",
    image: "/world/perizinan.webp",
    icon: MapPin,
    title: "Pilih gedung layanan",
    body: "Jelajahi desa atau buka direktori untuk menemukan gedung dan instansi yang menangani kebutuhan usaha Anda.",
  },
  {
    number: "02",
    variant: "sage",
    image: "/world/informasi.webp",
    icon: FileUp,
    title: "Unggah berkas sekali",
    body: "Lengkapi profil usaha dan unggah dokumen persyaratan dari akun Anda. Instansi yang memeriksa memakai berkas yang sama.",
  },
  {
    number: "03",
    variant: "clay",
    image: "/world/pangan.webp",
    icon: Radar,
    title: "Pantau pemeriksaan",
    body: "Petugas instansi yang berwenang memeriksa setiap tahap. Status dan catatan revisi tampil di dasbor Anda.",
  },
  {
    number: "04",
    variant: "forest",
    image: "/world/halal.webp",
    icon: QrCode,
    title: "Unduh dokumen berkode QR",
    body: "Dokumen terbit di Pusat Dokumen akun Anda, dengan kode dan QR yang dapat diperiksa publik.",
  },
] as const;

/** S04 — four-card editorial process grid on crisp warm ivory. */
export function HowItWorks() {
  return (
    <section className="home-how" aria-labelledby="how-title">
      <div className="shell">
        <div className="how-meta" data-animate="mask">
          <span className="section-pill">Cara Kerja</span>
          <p className="how-tagline">Satu alur terpadu lintas lima instansi dalam satu akun.</p>
        </div>

        <h2 id="how-title" className="how-statement" data-animate="mask">
          Dari <span>memilih gedung</span> sampai dokumen usaha <span>resmi terbit</span>, semua
          terpantau di satu desa.
        </h2>

        <ol className="how-cards">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="how-card"
                data-variant={step.variant}
                data-animate="card"
                data-delay={String(index * 80)}
              >
                <span className="how-watermark" aria-hidden="true">
                  {step.number}
                </span>

                <div className="how-card-bar">
                  <span className="how-step-chip">{step.number}</span>
                  <span className="how-icon-badge" aria-hidden="true">
                    <Icon size={17} strokeWidth={1.9} />
                  </span>
                </div>

                <div className="how-card-stage" aria-hidden="true">
                  <Image
                    src={step.image}
                    alt=""
                    width={240}
                    height={172}
                    className="how-card-art"
                  />
                </div>

                <div className="how-card-foot">
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="how-actions" data-animate="rise">
          <Link href="/layanan" className="how-link-primary">
            Buka direktori layanan
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link href="/verifikasi" className="how-link-ghost">
            Periksa keaslian dokumen
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** S06 — warm sculpted architectural CTA card on linen ground, clearly distinct from the deep forest footer. */
export function ClosingCta({ signedIn }: { signedIn: boolean }) {
  const topics = [
    "Pemetaan KBLI & risiko OSS",
    "Kelayakan & label SPP-IRT",
    "Jalur sertifikasi halal SIHALAL",
    "Riwayat balasan tercatat di akun",
  ];
  return (
    <section className="home-final" aria-labelledby="final-title">
      <div className="shell">
        <div className="final-card" data-animate="rise">
          <div className="final-copy">
            <span className="final-pill">Pendampingan Personal</span>
            <h2 id="final-title">Perlu arahan personal untuk legalitas usaha Anda?</h2>
            <p>
              Konsultasikan kebutuhan KBLI, SPP-IRT, atau sertifikasi halal langsung dengan petugas
              BALESEMA sebelum mengajukan berkas.
            </p>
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

          <div className="final-visual">
            <div className="final-art-box" aria-hidden="true">
              <Image
                src="/world/umkm.webp"
                alt=""
                width={260}
                height={186}
                className="final-art-img"
              />
              <span className="final-art-tag">Sentra UMKM · Pendampingan</span>
            </div>
            <ul className="final-topics" aria-label="Topik yang dapat dikonsultasikan">
              {topics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
