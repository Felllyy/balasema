import { buildings } from "@/data/catalog";
import { institutions } from "@/lib/platform/institutions";
import { locations } from "@/components/world/locations";
import { ArrowRight, QrCode } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

const NIB_SOURCE =
  "https://rmol.id/bisnis/read/2026/02/24/698493/40-juta-umkm-belum-punya-nib-pemerintah-sederhanakan-izin-lokasi";

/** Trust & transparency: why the platform exists, how it keeps the process honest, and who takes part. */
export default function PurposeSection() {
  const connected = Object.values(institutions);
  return (
    <section className="home-trust" aria-labelledby="purpose-title">
      <div className="shell">
        <div className="trust-head" data-animate="mask">
          <p className="home-overline">Transparansi</p>
          <h2 id="purpose-title">
            Mengurus izin tanpa keliling dinas<span>.</span>
          </h2>
        </div>

        <div className="purpose-grid" data-animate="rise">
          <div>
            <p className="purpose-lead">
              Sekitar <strong>40 juta UMKM</strong> di Indonesia belum memiliki Nomor Induk Berusaha. Syarat dan
              pemeriksanya tersebar di beberapa instansi, sehingga pemilik usaha sulit tahu berkasnya sedang ada
              di mana.
            </p>
            <p className="purpose-source">
              Angka dari Kementerian Investasi dan Hilirisasi/BKPM,{" "}
              <a href={NIB_SOURCE} target="_blank" rel="noopener noreferrer">
                dikutip RMOL, 24 Februari 2026
              </a>
              .
            </p>
          </div>
          <dl className="purpose-list">
            <div>
              <dt>Sekali unggah</dt>
              <dd>Instansi yang memeriksa memakai berkas yang sama, jadi Anda tidak menyalinnya untuk tiap dinas.</dd>
            </div>
            <div>
              <dt>Tahap tidak dilompati</dt>
              <dd>Dokumen baru dapat terbit setelah instansi yang berwenang menyelesaikan pemeriksaannya.</dd>
            </div>
            <div>
              <dt>Dapat diperiksa publik</dt>
              <dd>Setiap dokumen memiliki kode dan QR yang menunjukkan penerbit serta tahap yang dilaluinya.</dd>
            </div>
          </dl>
        </div>

        <div className="trust-network" data-animate="rise">
          <div className="trust-network-head">
            <h3>Instansi yang terhubung</h3>
            <Link href="/verifikasi" className="trust-verify">
              <QrCode size={16} aria-hidden="true" />
              Periksa keaslian dokumen
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ul className="trust-institutions">
            {connected.map((inst) => (
              <li key={inst.id} style={{ "--site-ink": locations[inst.buildingId].ink } as CSSProperties}>
                <span className="trust-code">{inst.code}</span>
                <span className="trust-name">{inst.name}</span>
                <span className="trust-building">
                  Gedung {locations[inst.buildingId].number} · {buildings[inst.buildingId].name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
