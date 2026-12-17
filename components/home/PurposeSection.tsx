import Link from "next/link";

const NIB_SOURCE =
  "https://rmol.id/bisnis/read/2026/02/24/698493/40-juta-umkm-belum-punya-nib-pemerintah-sederhanakan-izin-lokasi";

export default function PurposeSection() {
  return (
    <section className="featured-section" aria-labelledby="purpose-title">
      <div className="section-intro" data-animate="mask">
        <h2 id="purpose-title">
          Mengurus izin tanpa keliling dinas<span>.</span>
        </h2>
      </div>
      <div className="section-rule" data-animate="line" aria-hidden="true" />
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
            <dd>
              Setiap dokumen memiliki kode dan QR yang menunjukkan penerbit serta tahap yang dilaluinya.{" "}
              <Link href="/verifikasi">Periksa dokumen</Link>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
