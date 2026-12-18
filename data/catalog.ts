export const buildings = {
  perizinan: {
    name: "Pusat Perizinan",
    purpose: "Panduan OSS, Nomor Induk Berusaha, dan perizinan berbasis risiko.",
    agencyId: "dpmptsp",
    institutionId: "dpmptsp",
  },
  umkm: {
    name: "Sentra UMKM",
    purpose: "Konsultasi usaha, registrasi binaan, dan pendampingan bagi pelaku UMKM.",
    agencyId: "dinas-umkm",
    institutionId: "dinas-umkm",
  },
  pangan: {
    name: "Layanan Pangan",
    purpose: "Permohonan praverifikasi pangan rumah tangga dan pemenuhan komitmen SPP-IRT.",
    agencyId: "dinkes",
    institutionId: "dinkes",
  },
  halal: {
    name: "Paviliun Halal",
    purpose: "Panduan sertifikasi halal, persiapan dokumen, dan rujukan ke SIHALAL BPJPH.",
    agencyId: "bpjph",
    institutionId: "dinas-umkm",
  },
  informasi: {
    name: "Balai Informasi",
    purpose: "Informasi bidang usaha, klasifikasi KBLI, dan pemetaan kebutuhan perizinan UMKM.",
    agencyId: "oss",
    institutionId: "dpmptsp",
  },
  bangunan: {
    name: "Balai Tata Ruang",
    purpose: "Panduan persyaratan bangunan tempat usaha, PBG/SLF, dan kesesuaian tata ruang.",
    agencyId: "pupr",
    institutionId: "pupr",
  },
  lingkungan: {
    name: "Rumah Lingkungan",
    purpose: "Informasi SPPL dan pendampingan pengelolaan serta pemantauan lingkungan usaha.",
    agencyId: "dlh",
    institutionId: "dlh",
  },
} as const;

export type BuildingId = keyof typeof buildings;

export function isVillageLocationPath(path: string) {
  const prefix = "/?lokasi=";
  return path.startsWith(prefix) && Object.hasOwn(buildings, path.slice(prefix.length));
}

export type InstitutionId = "dpmptsp" | "dinas-umkm" | "dinkes" | "dlh" | "pupr";

export const agencies = {
  dpmptsp: "DPMPTSP",
  "dinas-umkm": "Dinas Koperasi & UMKM",
  dinkes: "Dinas Kesehatan",
  dlh: "Dinas Lingkungan Hidup",
  pupr: "Dinas PUPR",
  bpjph: "BPJPH",
  oss: "Kementerian Investasi dan Hilirisasi/BKPM",
} as const;

export type AgencyId = keyof typeof agencies;

export const categories = [
  "Perizinan usaha",
  "Pengembangan usaha",
  "Sertifikasi produk",
  "Lingkungan & bangunan",
  "Informasi publik",
] as const;

export type ServiceId =
  | "perizinan"
  | "umkm"
  | "pangan"
  | "halal"
  | "bangunan"
  | "lingkungan"
  | "informasi";

interface Source {
  label: string;
  url: string;
}

export interface DocumentSpec {
  code: string;
  label: string;
  description: string;
  required: boolean;
  acceptedFormats: string;
}

interface ServiceContent {
  buildingId: BuildingId;
  institutionId: InstitutionId;
  agencyId: AgencyId;
  title: string;
  category: (typeof categories)[number];
  summary: string;
  eligibility: string;
  audience: string;
  authority: string;
  relatedAuthorities: string[];
  jurisdiction: string;
  preparationTitle: string;
  requirements: string[];
  requiredDocuments: DocumentSpec[];
  steps: { title: string; description: string }[];
  note: string;
  issuanceMode: "internal_official" | "official_referral_letter";
  issuanceLabel: string;
  legalReferralNote: string;
  processingEstimate: string;
  portal: Source;
  sources: Source[];
  keywords: string[];
  verifiedAt: string;
}

export interface Service extends ServiceContent {
  id: ServiceId;
  buildingName: string;
  actions: { guide: string; apply: string; village: string; assistance: string };
}

const oss: Source = { label: "Portal OSS BKPM", url: "https://oss.go.id/id" };
const ossKbli: Source = { label: "Pencarian KBLI di OSS", url: "https://oss.go.id/id/kbli" };
const foodHelp: Source = { label: "Tanya jawab pangan industri rumah tangga · BPOM", url: "https://pmpupo.pom.go.id/layanan" };
const siBakul: Source = { label: "SiBakul Jogja · Dinas Koperasi dan UKM DIY", url: "https://sibakuljogja.jogjaprov.go.id/" };
const halalGuide: Source = { label: "Panduan sertifikasi halal · BPJPH", url: "https://bpjph.halal.go.id/read/sertifikasi-halal" };
const simbg: Source = { label: "SIMBG · Kementerian Pekerjaan Umum", url: "https://simbg.pu.go.id/" };
const amdalnet: Source = { label: "Amdalnet · Kementerian Lingkungan Hidup", url: "https://amdalnet.menlhk.go.id/" };

function service(id: ServiceId, content: ServiceContent): Service {
  return {
    ...content,
    id,
    buildingName: buildings[content.buildingId].name,
    actions: {
      guide: `/layanan/${id}`,
      apply: `/layanan/${id}#ajukan`,
      village: `/?lokasi=${content.buildingId}`,
      assistance: `/pendampingan?layanan=${id}`,
    },
  };
}

export const services: Service[] = [
  service("perizinan", {
    buildingId: "perizinan",
    institutionId: "dpmptsp",
    agencyId: "dpmptsp",
    title: "Nomor Induk Berusaha (NIB)",
    category: "Perizinan usaha",
    summary: "Ajukan praverifikasi berkas usaha, pemetaan KBLI/risiko, dan surat kesiapan pendaftaran NIB OSS melalui DPMPTSP.",
    eligibility: "Untuk pemilik usaha mikro atau kecil perseorangan dengan kegiatan berisiko rendah hingga menengah tinggi. DPMPTSP melakukan praverifikasi kelengkapan sebelum sinkronisasi NIB resmi di sistem OSS.",
    audience: "Usaha mikro dan kecil perseorangan",
    authority: "DPMPTSP daerah & Kementerian Investasi dan Hilirisasi/BKPM melalui OSS",
    relatedAuthorities: ["DPMPTSP sesuai lokasi usaha", "Dinas Lingkungan Hidup (risiko menengah)"],
    jurisdiction: "Nasional & Daerah",
    preparationTitle: "Data yang perlu disiapkan",
    requirements: [
      "Identitas pemilik usaha (KTP/NIK) yang aktif dan sesuai profil OSS.",
      "Data kegiatan usaha, meliputi alamat lokasi, bidang usaha (KBLI), dan perkiraan modal usaha.",
      "NPWP pribadi atau badan (bila tersedia) serta pernyataan kesesuaian kegiatan usaha.",
    ],
    requiredDocuments: [
      { code: "ktp_pemilik", label: "Salinan KTP Pemilik Usaha", description: "Foto atau pindaian KTP pemilik usaha yang jelas dan terbaca.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "foto_lokasi", label: "Foto Lokasi / Tempat Usaha", description: "Foto tampak depan tempat produksi atau usaha sesuai alamat terdaftar.", required: true, acceptedFormats: "JPG, PNG, PDF (maks. 5 MB)" },
      { code: "npwp_opsional", label: "NPWP / Surat Domisili Usaha (Opsional)", description: "Dokumen pendukung untuk mempercepat validasi profil risiko di OSS.", required: false, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
    ],
    steps: [
      { title: "Lengkapi profil usaha & unggah berkas di BALESEMA", description: "Isi profil UMKM, pilih kode KBLI dan tingkat risiko, lalu unggah dokumen persyaratan melalui formulir pengajuan di halaman ini." },
      { title: "Verifikasi awal oleh DPMPTSP", description: "Petugas DPMPTSP memeriksa kelengkapan dokumen, kesesuaian KBLI, dan menentukan apakah diperlukan tinjauan instansi teknis." },
      { title: "Terbit Surat Kesiapan & sinkronisasi ke Portal OSS", description: "Setelah disetujui, unduh Lembar Verifikasi Kesiapan NIB dari BALESEMA dan lanjutkan penerbitan NIB resmi melalui sistem OSS BKPM." },
    ],
    note: "BALESEMA membantu praverifikasi berkas dan menerbitkan Lembar Kesiapan Verifikasi DPMPTSP. Penerbitan nomor NIB yang sah secara hukum dilakukan melalui sistem resmi OSS BKPM.",
    issuanceMode: "official_referral_letter",
    issuanceLabel: "Lembar Verifikasi Kesiapan NIB & Rujukan Resmi OSS",
    legalReferralNote: "Nomor Induk Berusaha (NIB) resmi hanya diterbitkan oleh sistem Online Single Submission (OSS) Kementerian Investasi/BKPM. Gunakan nomor rujukan hasil verifikasi BALESEMA untuk mempercepat pendaftaran resmi di OSS.",
    processingEstimate: "1 sampai 2 hari kerja verifikasi DPMPTSP",
    portal: oss,
    sources: [
      { label: "Panduan OSS untuk UMK perseorangan risiko rendah dan menengah rendah (PDF)", url: "https://s3.oss.go.id/oss/cms/%28z%29-2025_Perizinan-Berusaha-UMK-Risiko-Rendah-dan-Menengah-Rendah---Orang-Perseorangan-9a47a94cdbba5065cde976891a2c90f5.pdf" },
      oss,
    ],
    keywords: ["legalitas", "izin", "NIB", "OSS", "daftar usaha", "registrasi", "perijinan", "DPMPTSP"],
    verifiedAt: "2026-11-22",
  }),
  service("umkm", {
    buildingId: "umkm",
    institutionId: "dinas-umkm",
    agencyId: "dinas-umkm",
    title: "Konsultasi dan pendampingan UMKM",
    category: "Pengembangan usaha",
    summary: "Daftarkan usaha untuk pembinaan resmi Dinas Koperasi & UMKM, kurasi kemasan, dan penerbitan Surat Keterangan Binaan UMKM.",
    eligibility: "Terbuka untuk seluruh pelaku usaha mikro dan kecil yang berdomisili di wilayah layanan untuk mendapatkan pendampingan legalitas, kemasan, pemasaran, dan kurasi PLUT.",
    audience: "Pelaku UMKM sesuai wilayah layanan",
    authority: "Dinas Koperasi dan UMKM daerah",
    relatedAuthorities: ["PLUT KUMKM daerah", "Dinas Koperasi dan UKM DIY untuk SiBakul Jogja"],
    jurisdiction: "Sesuai daerah usaha",
    preparationTitle: "Bekal untuk konsultasi",
    requirements: [
      "Profil singkat usaha beserta produk unggulan dan kendala utama yang ingin dibina.",
      "Foto produk atau kemasan saat ini untuk evaluasi pendamping usaha.",
      "Data identitas pemilik usaha dan lokasi operasional.",
    ],
    requiredDocuments: [
      { code: "ktp_pemilik", label: "Salinan KTP Pelaku UMKM", description: "Identitas pemilik atau penanggung jawab usaha.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "foto_produk", label: "Foto Produk & Kemasan", description: "Foto produk yang diproduksi atau dipasarkan saat ini.", required: true, acceptedFormats: "JPG, PNG, PDF (maks. 5 MB)" },
      { code: "profil_usaha", label: "Ringkasan Profil Usaha (Opsional)", description: "Katalog singkat atau uraian kapasitas produksi usaha.", required: false, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
    ],
    steps: [
      { title: "Ajukan permohonan binaan di BALESEMA", description: "Pilih profil UMKM Anda, tuliskan kebutuhan pembinaan (legalitas, kemasan, atau pemasaran), dan unggah foto produk." },
      { title: "Verifikasi oleh Dinas Koperasi & UMKM", description: "Petugas Dinas Koperasi & UMKM meninjau kelayakan profil usaha dan memverifikasi dokumen produk." },
      { title: "Penerbitan Surat Keterangan Binaan UMKM", description: "Setelah disetujui, unduh Surat Keterangan Registrasi & Pendampingan Binaan UMKM dari Pusat Dokumen akun Anda." },
    ],
    note: "Dinas Koperasi & UMKM menerbitkan Surat Keterangan Binaan UMKM secara langsung melalui BALESEMA dan dapat merujuk usaha ke program PLUT / SiBakul daerah.",
    issuanceMode: "internal_official",
    issuanceLabel: "Surat Keterangan Registrasi & Binaan UMKM",
    legalReferralNote: "Program pembiayaan atau kurasi khusus provinsi tertentu (seperti SiBakul Jogja untuk DIY) dapat diakses sebagai rujukan lanjutan setelah usaha terverifikasi.",
    processingEstimate: "1 sampai 3 hari kerja verifikasi Dinas Koperasi & UMKM",
    portal: { ...siBakul, label: "SiBakul Jogja (DIY)" },
    sources: [siBakul, { label: "Permenkop UKM Nomor 9 Tahun 2023 tentang PLUT KUMKM · JDIH BPK", url: "https://peraturan.bpk.go.id/Details/272245/permenkop-ukm-no-9-tahun-2023" }],
    keywords: ["pelatihan", "pendamping", "pemasaran", "kemasan", "koperasi", "PLUT", "SiBakul", "konsultasi", "bantuan", "UMKM"],
    verifiedAt: "2026-11-22",
  }),
  service("pangan", {
    buildingId: "pangan",
    institutionId: "dinkes",
    agencyId: "dinkes",
    title: "Perizinan pangan rumah tangga (SPP-IRT)",
    category: "Sertifikasi produk",
    summary: "Ajukan pemeriksaan kelayakan produk, rancangan label, dan surat rekomendasi teknis SPP-IRT bersama DPMPTSP dan Dinas Kesehatan.",
    eligibility: "Untuk produsen yang mengolah pangan kemasan di rumah tangga dengan peralatan manual hingga semiotomatis sesuai Lampiran I Peraturan BPOM Nomor 4 Tahun 2024.",
    audience: "Produsen pangan olahan rumah tangga",
    authority: "Dinas Kesehatan kabupaten/kota & BPOM melalui integrasi OSS PB-UMKU",
    relatedAuthorities: ["DPMPTSP (verifikasi awal NIB)", "Dinas Kesehatan kabupaten/kota", "BPOM"],
    jurisdiction: "Kabupaten/kota lokasi produksi",
    preparationTitle: "Persyaratan pengajuan",
    requirements: [
      "NIB aktif untuk identitas usaha pada sistem terintegrasi OSS.",
      "Daftar komposisi bahan, alur proses produksi, jenis kemasan, dan masa simpan produk.",
      "Rancangan label kemasan pangan yang memuat nama produk, komposisi, berat bersih, dan kode produksi.",
    ],
    requiredDocuments: [
      { code: "rancangan_label", label: "Rancangan Label Kemasan Produk", description: "Desain label depan & belakang memuat komposisi, berat bersih, dan nama produsen.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "alur_produksi", label: "Daftar Bahan & Alur Produksi", description: "Dokumen ringkas bahan baku, tahapan pengolahan, dan penyimpanan produk.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "foto_dapur", label: "Foto Ruang Produksi / Dapur", description: "Dokumentasi kebersihan area pengolahan pangan rumah tangga.", required: true, acceptedFormats: "JPG, PNG, PDF (maks. 5 MB)" },
    ],
    steps: [
      { title: "Unggah dokumen produk & label di BALESEMA", description: "Ajukan berkas rancangan label, komposisi bahan, dan foto area produksi melalui formulir layanan." },
      { title: "Verifikasi administrasi DPMPTSP & teknis Dinas Kesehatan", description: "DPMPTSP memeriksa kesesuaian NIB lalu meneruskan ke Dinas Kesehatan untuk peninjauan keamanan pangan dan label." },
      { title: "Terbit Rekomendasi Teknis & lanjut ke SPPIRT BPOM", description: "Unduh Surat Rekomendasi Kesiapan SPP-IRT dari Dinas Kesehatan, lalu selesaikan penerbitan nomor P-IRT melalui OSS PB-UMKU / SPPIRT BPOM." },
    ],
    note: "Dinas Kesehatan memverifikasi kelayakan label dan sanitasi di BALESEMA. Penerbitan sertifikat bernomor P-IRT resmi diproses melalui integrasi OSS PB-UMKU dan aplikasi SPPIRT BPOM.",
    issuanceMode: "official_referral_letter",
    issuanceLabel: "Surat Rekomendasi Teknis Kesiapan SPP-IRT (Dinkes)",
    legalReferralNote: "Sertifikat Produksi Pangan Industri Rumah Tangga (SPP-IRT) resmi diterbitkan melalui integrasi OSS PB-UMKU dan sistem SPPIRT BPOM setelah pemenuhan komitmen.",
    processingEstimate: "2 sampai 4 hari kerja (DPMPTSP → Dinas Kesehatan)",
    portal: { label: "Aplikasi SPPIRT BPOM", url: "https://sppirt.pom.go.id/" },
    sources: [foodHelp, { label: "Peraturan BPOM Nomor 4 Tahun 2024 (PDF)", url: "https://sppirt.pom.go.id/uploads/regulasi/d3d1e90656c16eeb17745d28f933ff3c.pdf" }, { label: "Aplikasi SPPIRT BPOM", url: "https://sppirt.pom.go.id/" }],
    keywords: ["makanan", "makanan ringan", "PIRT", "SPPIRT", "SPP-IRT", "izin edar", "pangan", "BPOM", "IRT", "Dinkes"],
    verifiedAt: "2026-11-22",
  }),
  service("halal", {
    buildingId: "halal",
    institutionId: "dinas-umkm",
    agencyId: "bpjph",
    title: "Sertifikasi halal",
    category: "Sertifikasi produk",
    summary: "Ajukan pemeriksaan kelayakan jalur pernyataan mandiri atau reguler, verifikasi daftar bahan, dan surat pengantar fasilitasi SIHALAL BPJPH.",
    eligibility: "UMK yang menggunakan bahan terjamin halal dan proses produksi sederhana dapat dipersiapkan untuk jalur pernyataan pelaku usaha (self declare) atau jalur reguler BPJPH.",
    audience: "Pelaku usaha yang mengajukan sertifikasi produk",
    authority: "Badan Penyelenggara Jaminan Produk Halal (BPJPH) melalui SIHALAL",
    relatedAuthorities: ["Dinas Koperasi & UMKM (kurasi UMK)", "Dinas Lingkungan Hidup (kebersihan produksi)", "Pendamping PPH / LPH"],
    jurisdiction: "Nasional",
    preparationTitle: "Persiapan awal",
    requirements: [
      "NIB dan profil usaha yang sesuai dengan jenis produk pangan/barang.",
      "Daftar lengkap seluruh bahan baku, bahan tambahan, pemasok, dan uraian proses produksi.",
      "Foto produk serta kesiapan sanitasi tempat pengolahan.",
    ],
    requiredDocuments: [
      { code: "daftar_bahan", label: "Daftar Bahan & Matriks Produk Halal", description: "Rincian seluruh bahan baku, merek, dan status kehalalan bahan.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "proses_produksi", label: "Uraian Proses Produksi & Foto Produk", description: "Penjelasan singkat tahapan pengolahan dari bahan mentah hingga pengemasan.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "dokumen_nib", label: "Salinan NIB / Profil Usaha (Opsional)", description: "Dokumen NIB jika usaha sudah terdaftar di sistem OSS.", required: false, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
    ],
    steps: [
      { title: "Siapkan berkas matriks bahan di BALESEMA", description: "Unggah daftar bahan baku dan alur produksi untuk dianalisis kelayakan jalur pernyataan mandiri atau reguler." },
      { title: "Praverifikasi Dinas Koperasi & UMKM serta DLH", description: "Petugas memeriksa kelengkapan dokumen usaha dan kepatuhan kebersihan proses produksi sebelum diteruskan ke pendamping PPH." },
      { title: "Terbit Surat Pengantar & ajukan resmi di SIHALAL BPJPH", description: "Unduh Surat Pengantar Fasilitasi Halal dari BALESEMA, lalu ajukan penerbitan Sertifikat Halal resmi pada portal SIHALAL BPJPH." },
    ],
    note: "BALESEMA menyediakan praverifikasi berkas dan fasilitasi pendampingan daerah. Sertifikat Halal yang sah secara hukum hanya diterbitkan oleh BPJPH melalui SIHALAL.",
    issuanceMode: "official_referral_letter",
    issuanceLabel: "Surat Pengantar Fasilitasi & Kelengkapan SIHALAL",
    legalReferralNote: "Sertifikat Halal resmi diterbitkan oleh Badan Penyelenggara Jaminan Produk Halal (BPJPH) melalui portal SIHALAL (ptsp.halal.go.id) setelah verifikasi Pendamping PPH atau LPH.",
    processingEstimate: "2 sampai 3 hari kerja praverifikasi daerah",
    portal: { label: "SIHALAL BPJPH", url: "https://ptsp.halal.go.id/" },
    sources: [halalGuide, { label: "Penjelasan BPJPH tentang jalur reguler dan self declare", url: "https://bpjph.halal.go.id/read/kepala-bpjph-urus-sertifikasi-halal-itu-mudah-begini-caranya" }, { label: "Kriteria peserta program SEHATI 2026 · BPJPH", url: "https://bpjph.halal.go.id/read/ini-kriteria-pelaku-umk-yang-dapat-mengajukan-sertifikat-halal-gratis-program-sehati-2026" }],
    keywords: ["halal", "BPJPH", "SIHALAL", "sertifikat", "SEHATI", "self declare", "reguler"],
    verifiedAt: "2026-11-22",
  }),
  service("bangunan", {
    buildingId: "bangunan",
    institutionId: "pupr",
    agencyId: "pupr",
    title: "Persyaratan Bangunan (PBG & Tata Ruang)",
    category: "Lingkungan & bangunan",
    summary: "Ajukan verifikasi kesesuaian tata ruang, kelayakan tempat usaha, dan rekomendasi teknis Persetujuan Bangunan Gedung (PBG/SLF) ke Dinas PUPR.",
    eligibility: "Untuk pelaku UMKM yang membangun, merenovasi, atau memanfaatkan bangunan ruko/bengkel/tempat produksi yang memerlukan verifikasi tata ruang dan Persetujuan Bangunan Gedung (PBG/SLF).",
    audience: "Pelaku UMKM dengan bangunan tempat usaha/produksi",
    authority: "Dinas Pekerjaan Umum dan Penataan Ruang (PUPR) & SIMBG Kementerian PU",
    relatedAuthorities: ["DPMPTSP (verifikasi administrasi lokasi)", "Dinas PUPR (verifikasi teknis bangunan)"],
    jurisdiction: "Kabupaten/kota lokasi bangunan",
    preparationTitle: "Dokumen teknis yang disiapkan",
    requirements: [
      "Bukti kepemilikan atau izin pemanfaatan lahan/bangunan tempat usaha.",
      "Denah sederhana lokasi serta foto tampak depan dan interior bangunan usaha.",
      "Keterangan luas lantai dan fungsi bangunan (produksi, gudang, atau gerai ritel).",
    ],
    requiredDocuments: [
      { code: "denah_bangunan", label: "Denah & Sketsa Bangunan Usaha", description: "Gambar denah ruang, ukuran luas bangunan, dan posisi akses jalan.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "bukti_lahan", label: "Bukti Penguasaan Lahan / Sewa", description: "Sertifikat, surat perjanjian sewa, atau surat keterangan pemanfaatan tempat.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "foto_bangunan", label: "Foto Eksisting Bangunan", description: "Foto tampak depan, samping, dan bagian dalam bangunan usaha.", required: true, acceptedFormats: "JPG, PNG, PDF (maks. 5 MB)" },
    ],
    steps: [
      { title: "Kirim data lokasi & denah bangunan di BALESEMA", description: "Lengkapi alamat bangunan, KBLI usaha, serta unggah denah dan bukti pemanfaatan lahan." },
      { title: "Verifikasi administrasi DPMPTSP & kajian teknis Dinas PUPR", description: "DPMPTSP memeriksa data pemohon lalu meneruskan ke Dinas PUPR untuk pemeriksaan kesesuaian tata ruang dan standar bangunan." },
      { title: "Terbit Rekomendasi Teknis PUPR & rujukan SIMBG", description: "Unduh Surat Rekomendasi Kesesuaian Teknis Bangunan dari Dinas PUPR, lalu lanjutkan penerbitan PBG/SLF resmi melalui sistem SIMBG." },
    ],
    note: "Dinas PUPR memberikan penilaian teknis dan rekomendasi tata ruang melalui BALESEMA. Penerbitan Persetujuan Bangunan Gedung (PBG) resmi dilakukan melalui sistem nasional SIMBG.",
    issuanceMode: "official_referral_letter",
    issuanceLabel: "Surat Rekomendasi Teknis Kesesuaian Bangunan & Tata Ruang (PUPR)",
    legalReferralNote: "Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF) resmi diproses melalui Sistem Informasi Manajemen Bangunan Gedung (SIMBG) Kementerian Pekerjaan Umum.",
    processingEstimate: "3 sampai 5 hari kerja (DPMPTSP → Dinas PUPR)",
    portal: simbg,
    sources: [simbg, oss],
    keywords: ["bangunan", "PBG", "IMB", "SLF", "PUPR", "tata ruang", "lokasi", "persyaratan bangunan"],
    verifiedAt: "2026-11-22",
  }),
  service("lingkungan", {
    buildingId: "lingkungan",
    institutionId: "dlh",
    agencyId: "dlh",
    title: "Persetujuan Lingkungan (SPPL UMKM)",
    category: "Lingkungan & bangunan",
    summary: "Ajukan Surat Pernyataan Kesanggupan Pengelolaan dan Pemantauan Lingkungan Hidup (SPPL) untuk operasional UMKM ramah lingkungan ke Dinas Lingkungan Hidup.",
    eligibility: "Untuk UMKM kegiatan berisiko rendah hingga menengah yang menghasilkan limbah rumah tangga/produksi skala kecil dan memerlukan verifikasi komitmen pengelolaan lingkungan (SPPL).",
    audience: "Pelaku UMKM pengolahan, bengkel, kuliner, dan jasa",
    authority: "Dinas Lingkungan Hidup (DLH) kabupaten/kota",
    relatedAuthorities: ["DPMPTSP (integrasi OSS)", "Dinas Lingkungan Hidup", "Kementerian Lingkungan Hidup (Amdalnet)"],
    jurisdiction: "Kabupaten/kota lokasi usaha",
    preparationTitle: "Informasi pengelolaan lingkungan",
    requirements: [
      "Uraian singkat jenis kegiatan produksi serta potensi limbah cair, padat, atau kebisingan.",
      "Rencana penanganan sampah, saluran pembuangan, atau pengolahan limbah sederhana.",
      "Foto area kerja dan sarana kebersihan di lokasi usaha.",
    ],
    requiredDocuments: [
      { code: "rencana_pengelolaan", label: "Uraian Pengelolaan Limbah & Lingkungan", description: "Penjelasan ringkas cara penanganan limbah produksi, sampah, dan sanitasi usaha.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
      { code: "foto_sanitasi", label: "Foto Area Produksi & Sarana Kebersihan", description: "Foto area kerja, saluran air, atau tempat penampungan sampah terpilah.", required: true, acceptedFormats: "JPG, PNG, PDF (maks. 5 MB)" },
    ],
    steps: [
      { title: "Ajukan komitmen SPPL di BALESEMA", description: "Lengkapi profil usaha dan unggah uraian pengelolaan lingkungan serta foto sarana kebersihan." },
      { title: "Verifikasi teknis oleh Dinas Lingkungan Hidup", description: "Petugas DLH meninjau kesesuaian rencana pengelolaan limbah dengan skala dan KBLI usaha." },
      { title: "Pengesahan Tanda Terima SPPL", description: "Setelah disetujui, unduh Tanda Terima & Pengesahan SPPL UMKM dari Pusat Dokumen Anda." },
    ],
    note: "Dinas Lingkungan Hidup menerbitkan Tanda Terima & Pengesahan SPPL UMKM skala mikro/kecil, serta merujuk ke Amdalnet/OSS apabila kegiatan memerlukan UKL-UPL.",
    issuanceMode: "internal_official",
    issuanceLabel: "Tanda Terima & Pengesahan SPPL UMKM (DLH)",
    legalReferralNote: "Untuk usaha risiko menengah tinggi atau tinggi yang memerlukan UKL-UPL / AMDAL, proses lanjutan terintegrasi melalui sistem resmi Amdalnet dan OSS.",
    processingEstimate: "2 sampai 3 hari kerja verifikasi Dinas Lingkungan Hidup",
    portal: amdalnet,
    sources: [amdalnet, oss],
    keywords: ["lingkungan", "SPPL", "DLH", "limbah", "UKL-UPL", "sanitasi", "persetujuan lingkungan"],
    verifiedAt: "2026-11-22",
  }),
  service("informasi", {
    buildingId: "informasi",
    institutionId: "dpmptsp",
    agencyId: "oss",
    title: "Informasi layanan dan bidang usaha",
    category: "Informasi publik",
    summary: "Ajukan verifikasi kode KBLI dan pemetaan kebutuhan perizinan berusaha sesuai bidang kegiatan UMKM Anda.",
    eligibility: "Terbuka untuk warga yang baru merencanakan usaha maupun pelaku usaha yang ingin memastikan kode KBLI dan daftar izin wajib sebelum mengajukan permohonan.",
    audience: "Seluruh warga dan pelaku usaha",
    authority: "DPMPTSP & OSS BKPM untuk informasi klasifikasi KBLI",
    relatedAuthorities: ["Kementerian Investasi dan Hilirisasi/BKPM", "Dinas PUPR", "BPOM", "BPJPH"],
    jurisdiction: "Nasional",
    preparationTitle: "Sebelum mengajukan",
    requirements: [
      "Siapkan uraian kegiatan utama usaha yang akan dijalankan (bahan, proses, dan cara penjualan).",
      "Tentukan rencana lokasi usaha agar pemetaan risiko dan izin daerah akurat.",
    ],
    requiredDocuments: [
      { code: "uraian_kegiatan", label: "Ringkasan Rencana Kegiatan Usaha", description: "Dokumen atau catatan singkat mengenai produk/jasa dan skala usaha.", required: true, acceptedFormats: "PDF, JPG, PNG (maks. 5 MB)" },
    ],
    steps: [
      { title: "Kirim rencana kegiatan usaha", description: "Ajukan uraian kegiatan usaha melalui BALESEMA untuk mendapatkan verifikasi kode KBLI." },
      { title: "Pemetaan KBLI & risiko oleh petugas DPMPTSP", description: "Petugas mencocokkan kegiatan dengan klasifikasi KBLI terbaru dan daftar perizinan terkait." },
      { title: "Unduh Lembar Pemetaan Perizinan UMKM", description: "Gunakan hasil pemetaan KBLI sebagai acuan langsung saat mengajukan NIB, SPP-IRT, SPPL, atau PBG." },
    ],
    note: "Pemilihan kode KBLI menentukan tingkat risiko dan kewajiban izin lanjutan. Referensi resmi KBLI tetap mengacu pada portal OSS BKPM.",
    issuanceMode: "internal_official",
    issuanceLabel: "Lembar Pemetaan KBLI & Kebutuhan Perizinan UMKM",
    legalReferralNote: "Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) resmi mengacu pada daftar OSS Kementerian Investasi/BKPM.",
    processingEstimate: "1 hari kerja pemetaan petugas",
    portal: ossKbli,
    sources: [ossKbli, { label: "Penjelasan transisi KBLI 2025 · OSS", url: "https://oss.go.id/id/berita/memahami-transisi-kbli-2025-dalam-ekosistem-perizinan-berusaha" }, foodHelp, halalGuide],
    keywords: ["kode", "KBLI", "bidang", "direktori", "informasi", "rujukan", "klasifikasi", "panduan umum"],
    verifiedAt: "2026-11-22",
  }),
];

export function findService(id: string): Service | undefined {
  return services.find((entry) => entry.id === id);
}

export function formatVerificationDate(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}
