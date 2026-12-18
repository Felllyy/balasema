import { buildings, type InstitutionId } from "@/data/catalog";
import { institutions } from "@/lib/platform/institutions";
import { locations } from "@/components/world/locations";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  FileStack,
  Landmark,
  MapPin,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

const NIB_SOURCE =
  "https://rmol.id/bisnis/read/2026/02/24/698493/40-juta-umkm-belum-punya-nib-pemerintah-sederhanakan-izin-lokasi";

const pillars = [
  {
    number: "01",
    icon: FileStack,
    title: "Sekali unggah",
    body: "Instansi yang memeriksa memakai berkas yang sama, jadi Anda tidak perlu menyalinnya untuk tiap dinas.",
  },
  {
    number: "02",
    icon: ShieldCheck,
    title: "Tahap tidak dilompati",
    body: "Dokumen baru dapat terbit setelah seluruh instansi yang berwenang menyelesaikan pemeriksaannya.",
  },
  {
    number: "03",
    icon: QrCode,
    title: "Dapat diperiksa publik",
    body: "Setiap dokumen memiliki kode dan QR yang menunjukkan penerbit serta riwayat tahap yang dilaluinya.",
  },
] as const;

const institutionScopes: Record<InstitutionId, string> = {
  dpmptsp: "Kesiapan NIB, pemetaan KBLI, dan koordinasi OSS",
  "dinas-umkm": "Pembinaan UMKM, kurasi kemasan, dan fasilitasi halal",
  dinkes: "Kelayakan label produk dan rekomendasi SPP-IRT",
  dlh: "Verifikasi dampak usaha dan persetujuan SPPL",
  pupr: "Kesesuaian tata ruang dan rekomendasi PBG",
};

/** Trust & transparency: precision equal-height split + 3D architectural agency lineup. */
export default function PurposeSection() {
  const connected = Object.values(institutions);
  return (
    <section className="home-trust" aria-labelledby="purpose-title">
      <div className="trust-showcase">
        <div className="trust-village-backdrop" aria-hidden="true">
          <Image
            src="/world/overview.webp"
            alt=""
            width={1440}
            height={748}
            sizes="100vw"
            className="trust-village-img"
          />
        </div>

        <div className="shell trust-shell">
          <header className="trust-header" data-animate="mask">
            <div className="trust-header-main">
              <span className="section-pill">Transparansi</span>
              <h2 id="purpose-title">
                Mengurus izin tanpa keliling dinas<span>.</span>
              </h2>
            </div>
            <p className="trust-header-lead">
              Seluruh tahapan pemeriksaan lintas instansi tercatat rapi dalam satu alur terbuka,
              sehingga pelaku usaha selalu tahu posisi berkasnya.
            </p>
          </header>

          <div className="trust-split">
            <aside className="trust-panel" data-animate="card" aria-label="Ringkasan data legalitas UMKM">
              <div className="trust-panel-head">
                <span className="trust-panel-badge">Data BKPM · 2026</span>
                <span className="trust-panel-emblem" aria-hidden="true">
                  <ShieldCheck size={18} strokeWidth={1.85} />
                </span>
              </div>

              <div className="trust-panel-metric">
                <span className="trust-panel-caption">UMKM di Indonesia belum memiliki NIB</span>
                <strong>± 40 Juta</strong>
                <p>
                  Syarat dan pemeriksanya tersebar di beberapa instansi, sehingga pemilik usaha
                  sering kesulitan mengetahui berkasnya sedang ditangani di mana.
                </p>
                <a
                  href={NIB_SOURCE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trust-panel-source"
                >
                  Kementerian Investasi &amp; Hilirisasi/BKPM · RMOL, 24 Feb 2026
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </div>

              <div className="trust-panel-actions">
                <span className="trust-panel-chip">
                  <Landmark size={13} aria-hidden="true" />
                  5 Instansi
                </span>
                <span className="trust-panel-chip">
                  <Building2 size={13} aria-hidden="true" />
                  7 Gedung
                </span>
                <Link href="/verifikasi" className="trust-panel-cta">
                  <QrCode size={14} aria-hidden="true" />
                  Periksa QR
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </aside>

            <dl className="trust-pillar-list" data-animate="rise">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="trust-pillar-row">
                    <span className="trust-pillar-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.85} />
                    </span>
                    <div className="trust-pillar-copy">
                      <dt>{pillar.title}</dt>
                      <dd>{pillar.body}</dd>
                    </div>
                    <span className="trust-pillar-num" aria-hidden="true">
                      {pillar.number}
                    </span>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </div>

      <div className="trust-partners">
        <div className="shell">
          <div className="trust-network-head" data-animate="rise">
            <div className="trust-network-copy">
              <span className="section-pill">Ekosistem Terhubung</span>
              <h3>Lima instansi resmi dalam satu desa</h3>
              <p>
                Pilih gedung instansi untuk melihat layanan, antrean pemeriksaan, dan jalur koordinasi
                langsung di peta desa.
              </p>
            </div>
            <Link href="/verifikasi" className="trust-verify">
              <QrCode size={16} aria-hidden="true" />
              Periksa keaslian dokumen
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <ul className="trust-institutions">
            {connected.map((inst, index) => (
              <li
                key={inst.id}
                style={{ "--site-ink": locations[inst.buildingId].ink } as CSSProperties}
                data-animate="card"
                data-delay={String(index * 60)}
              >
                <Link href={`/?lokasi=${inst.buildingId}`} className="trust-inst-link">
                  <div className="trust-inst-stage">
                    <div className="trust-inst-stage-top">
                      <span className="trust-code-pill">{inst.code}</span>
                      <span className="trust-building-num">
                        {locations[inst.buildingId].number}
                      </span>
                    </div>
                    <div className="trust-inst-art-wrap" aria-hidden="true">
                      <Image
                        src={`/world/${inst.buildingId}.webp`}
                        alt=""
                        width={220}
                        height={156}
                        className="trust-inst-art"
                      />
                    </div>
                  </div>

                  <div className="trust-inst-body">
                    <strong className="trust-name">{inst.name}</strong>
                    <p className="trust-scope">{institutionScopes[inst.id]}</p>
                    <div className="trust-inst-foot">
                      <span className="trust-building">
                        <MapPin size={12} aria-hidden="true" />
                        {buildings[inst.buildingId].name}
                      </span>
                      <span className="trust-inst-orb" aria-hidden="true">
                        <ArrowUpRight size={14} />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
