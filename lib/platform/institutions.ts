import { buildings, type BuildingId, type InstitutionId, type ServiceId } from "../../data/catalog.ts";

export interface InstitutionDefinition {
  id: InstitutionId;
  code: string;
  name: string;
  shortName: string;
  buildingId: BuildingId;
  color: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  serviceHours: string;
  serviceIds: ServiceId[];
  officialPortalLabel: string;
  officialPortalUrl: string;
  defaultAdminUsername: string;
  defaultAdminName: string;
  defaultAdminTitle: string;
}

export const institutions: Record<InstitutionId, InstitutionDefinition> = {
  dpmptsp: {
    id: "dpmptsp",
    code: "DPMPTSP",
    name: "Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu",
    shortName: "DPMPTSP",
    buildingId: "perizinan",
    color: "#36645b",
    description:
      "Koordinator pelayanan perizinan berusaha terpadu, verifikasi awal NIB/OSS, pemetaan KBLI, dan penerusan lintas instansi teknis.",
    address: "Jl. Balai Desa No. 01, Kawasan Pusat Perizinan BALESEMA, Semarang",
    phone: "(024) 841-0101",
    email: "layanan@dpmptsp.balesema.id",
    serviceHours: "Senin sampai Jumat, 08.00 s.d. 16.00 WIB",
    serviceIds: ["perizinan", "informasi"],
    officialPortalLabel: "Portal OSS BKPM",
    officialPortalUrl: "https://oss.go.id/id",
    defaultAdminUsername: "admin.dpmptsp",
    defaultAdminName: "Budi Santoso",
    defaultAdminTitle: "Verifikator Perizinan DPMPTSP",
  },
  "dinas-umkm": {
    id: "dinas-umkm",
    code: "KOPUKM",
    name: "Dinas Koperasi & UMKM",
    shortName: "Dinas Koperasi & UMKM",
    buildingId: "umkm",
    color: "#a75e3f",
    description:
      "Pembinaan pelaku UMKM, registrasi binaan usaha, konsultasi kemasan & pemasaran, serta kurasi pendampingan sertifikasi produk.",
    address: "Jl. Sentra Niaga No. 02, Sentra UMKM BALESEMA, Semarang",
    phone: "(024) 841-0202",
    email: "binaan@kopukm.balesema.id",
    serviceHours: "Senin sampai Jumat, 08.00 s.d. 16.00 WIB",
    serviceIds: ["umkm", "halal"],
    officialPortalLabel: "SiBakul / PLUT KUMKM",
    officialPortalUrl: "https://sibakuljogja.jogjaprov.go.id/",
    defaultAdminUsername: "admin.umkm",
    defaultAdminName: "Siti Rahmawati",
    defaultAdminTitle: "Analis Pembinaan UMKM",
  },
  dinkes: {
    id: "dinkes",
    code: "DINKES",
    name: "Dinas Kesehatan",
    shortName: "Dinas Kesehatan",
    buildingId: "pangan",
    color: "#617645",
    description:
      "Verifikasi teknis keamanan pangan rumah tangga (SPP-IRT), pemeriksaan sanitasi produksi, dan peninjauan rancangan label kemasan.",
    address: "Jl. Kesehatan Pangan No. 03, Layanan Pangan BALESEMA, Semarang",
    phone: "(024) 841-0303",
    email: "pangan@dinkes.balesema.id",
    serviceHours: "Senin sampai Jumat, 08.00 s.d. 15.30 WIB",
    serviceIds: ["pangan"],
    officialPortalLabel: "SPPIRT BPOM",
    officialPortalUrl: "https://sppirt.pom.go.id/",
    defaultAdminUsername: "admin.dinkes",
    defaultAdminName: "dr. Ratna Kusuma",
    defaultAdminTitle: "Verifikator Keamanan Pangan",
  },
  dlh: {
    id: "dlh",
    code: "DLH",
    name: "Dinas Lingkungan Hidup",
    shortName: "Dinas Lingkungan Hidup",
    buildingId: "lingkungan",
    color: "#5a7870",
    description:
      "Penilaian pengelolaan lingkungan UMKM (SPPL), pemeriksaan sanitasi limbah produksi, dan fasilitasi kepatuhan produksi halal.",
    address: "Rumah Lingkungan, Desa BALESEMA, Semarang",
    phone: "(024) 841-0404",
    email: "sppl@dlh.balesema.id",
    serviceHours: "Senin sampai Jumat, 08.00 s.d. 15.30 WIB",
    serviceIds: ["lingkungan", "halal"],
    officialPortalLabel: "Amdalnet",
    officialPortalUrl: "https://amdalnet.menlhk.go.id/",
    defaultAdminUsername: "admin.dlh",
    defaultAdminName: "Hendra Wijaya",
    defaultAdminTitle: "Pengawas Lingkungan & SPPL",
  },
  pupr: {
    id: "pupr",
    code: "PUPR",
    name: "Dinas Pekerjaan Umum dan Penataan Ruang",
    shortName: "Dinas PUPR",
    buildingId: "bangunan",
    color: "#8b713c",
    description:
      "Verifikasi teknis tata ruang usaha, kelayakan bangunan tempat produksi, dan rekomendasi Persetujuan Bangunan Gedung (PBG/SLF).",
    address: "Balai Tata Ruang, Desa BALESEMA, Semarang",
    phone: "(024) 841-0505",
    email: "pbg@pupr.balesema.id",
    serviceHours: "Senin sampai Jumat, 08.00 s.d. 15.30 WIB",
    serviceIds: ["bangunan", "informasi"],
    officialPortalLabel: "SIMBG Kementerian PU",
    officialPortalUrl: "https://simbg.pu.go.id/",
    defaultAdminUsername: "admin.pupr",
    defaultAdminName: "Ir. Agus Pratama",
    defaultAdminTitle: "Penilai Teknis Tata Ruang & PBG",
  },
};

export const institutionList: InstitutionDefinition[] = [
  institutions.dpmptsp,
  institutions["dinas-umkm"],
  institutions.dinkes,
  institutions.dlh,
  institutions.pupr,
];

export const institutionByBuilding = Object.fromEntries(
  Object.entries(buildings).map(([id, building]) => [id, institutions[building.institutionId]]),
) as Record<BuildingId, InstitutionDefinition>;

export function isInstitutionId(value: string): value is InstitutionId {
  return Object.hasOwn(institutions, value);
}

export type RiskLevel = "rendah" | "menengah_rendah" | "menengah_tinggi" | "tinggi";
export type BusinessScale = "mikro" | "kecil" | "menengah";

export const riskLevelLabels: Record<RiskLevel, string> = {
  rendah: "Risiko Rendah",
  menengah_rendah: "Risiko Menengah Rendah",
  menengah_tinggi: "Risiko Menengah Tinggi",
  tinggi: "Risiko Tinggi",
};

export const businessScaleLabels: Record<BusinessScale, string> = {
  mikro: "Usaha Mikro",
  kecil: "Usaha Kecil",
  menengah: "Usaha Menengah",
};

export const businessCategories = [
  "Kuliner & Pangan Olahan",
  "Kerajinan & Batik",
  "Kopi & Minuman Kemasan",
  "Perdagangan & Ritel",
  "Jasa & Bengkel",
  "Pertanian & Olahan Hasil Bumi",
  "Konveksi & Fesyen",
] as const;

export interface KbliPreset {
  code: string;
  title: string;
  defaultRisk: RiskLevel;
  recommendedServices: ServiceId[];
}

export const kbliPresets: KbliPreset[] = [
  { code: "10792", title: "Industri Kue Basah & Makanan Ringan", defaultRisk: "rendah", recommendedServices: ["perizinan", "pangan", "halal"] },
  { code: "10761", title: "Industri Pengolahan Kopi & Teh", defaultRisk: "menengah_rendah", recommendedServices: ["perizinan", "pangan", "halal", "lingkungan"] },
  { code: "13134", title: "Industri Batik & Kerajinan Tekstil", defaultRisk: "menengah_rendah", recommendedServices: ["perizinan", "umkm", "lingkungan"] },
  { code: "56102", title: "Rumah / Warung Makan & Katering UMKM", defaultRisk: "rendah", recommendedServices: ["perizinan", "umkm", "halal", "lingkungan"] },
  { code: "47241", title: "Perdagangan Eceran Bahan Pangan & Kemasan", defaultRisk: "rendah", recommendedServices: ["perizinan", "umkm", "bangunan"] },
  { code: "10750", title: "Industri Makanan dan Masakan Olahan", defaultRisk: "menengah_tinggi", recommendedServices: ["perizinan", "pangan", "halal", "lingkungan", "bangunan"] },
  { code: "45201", title: "Reparasi & Bengkel Kendaraan Skala Mikro/Kecil", defaultRisk: "menengah_rendah", recommendedServices: ["perizinan", "lingkungan", "bangunan"] },
];

export type ApplicationStatus =
  | "diajukan"
  | "ditinjau"
  | "perlu_revisi"
  | "diajukan_ulang"
  | "diteruskan"
  | "disetujui"
  | "ditolak"
  | "terbit";

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  diajukan: "Diajukan",
  ditinjau: "Dalam Peninjauan",
  perlu_revisi: "Perlu Revisi",
  diajukan_ulang: "Diajukan Ulang",
  diteruskan: "Diteruskan ke Instansi",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  terbit: "Dokumen Terbit",
};

export type DocumentStatus = "menunggu" | "terverifikasi" | "perlu_revisi" | "ditolak";

export const documentStatusLabels: Record<DocumentStatus, string> = {
  menunggu: "Menunggu Verifikasi",
  terverifikasi: "Terverifikasi",
  perlu_revisi: "Perlu Revisi",
  ditolak: "Ditolak",
};

export interface WorkflowStageTemplate {
  stageOrder: number;
  stageCode: string;
  stageName: string;
  institutionId: InstitutionId;
  description: string;
  isExternalOfficial?: boolean;
  externalPortalLabel?: string;
  externalPortalUrl?: string;
}

/**
 * Configurable licensing workflow router based on service type, business risk, and KBLI.
 * Ensures applications only traverse institutions relevant to their legal authority.
 */
export function resolveWorkflowStages(
  serviceId: ServiceId,
  riskLevel: RiskLevel,
  kbliCode?: string,
): WorkflowStageTemplate[] {
  const highImpact = riskLevel === "menengah_tinggi" || riskLevel === "tinggi";
  const mediumOrHigher = riskLevel !== "rendah";
  const isFoodOrCraft = Boolean(kbliCode && (/^10|^11|^13|^45/.test(kbliCode)));

  switch (serviceId) {
    case "perizinan": {
      const stages: WorkflowStageTemplate[] = [
        {
          stageOrder: 1,
          stageCode: "dpmptsp_initial",
          stageName: "Verifikasi Awal & Validasi KBLI (DPMPTSP)",
          institutionId: "dpmptsp",
          description: "Pemeriksaan identitas pemilik, KBLI, dan klasifikasi risiko usaha.",
        },
      ];
      if (mediumOrHigher || isFoodOrCraft) {
        stages.push({
          stageOrder: stages.length + 1,
          stageCode: "dlh_screening",
          stageName: "Verifikasi Komitmen Lingkungan (Dinas Lingkungan Hidup)",
          institutionId: "dlh",
          description: "Peninjauan kesesuaian pengelolaan lingkungan (SPPL) untuk klasifikasi risiko usaha.",
        });
      }
      if (highImpact) {
        stages.push({
          stageOrder: stages.length + 1,
          stageCode: "pupr_spatial",
          stageName: "Peninjauan Kesesuaian Tata Ruang (Dinas PUPR)",
          institutionId: "pupr",
          description: "Verifikasi kesesuaian lokasi dan persyaratan bangunan usaha berisiko menengah tinggi/tinggi.",
        });
      }
      stages.push({
        stageOrder: stages.length + 1,
        stageCode: "dpmptsp_oss_issue",
        stageName: "Penerbitan Lembar Kesiapan & Rujukan Resmi OSS",
        institutionId: "dpmptsp",
        description: "DPMPTSP menerbitkan lembar verifikasi berkas untuk sinkronisasi NIB resmi di Portal OSS BKPM.",
        isExternalOfficial: true,
        externalPortalLabel: "Portal OSS BKPM",
        externalPortalUrl: "https://oss.go.id/id",
      });
      return stages;
    }
    case "umkm":
      return [
        {
          stageOrder: 1,
          stageCode: "umkm_review",
          stageName: "Verifikasi Profil & Produk (Dinas Koperasi & UMKM)",
          institutionId: "dinas-umkm",
          description: "Pemeriksaan kelayakan usaha, foto produk, dan pemetaan kebutuhan pendampingan.",
        },
        {
          stageOrder: 2,
          stageCode: "umkm_issue",
          stageName: "Penetapan Binaan & Penerbitan Surat Keterangan UMKM",
          institutionId: "dinas-umkm",
          description: "Penerbitan Surat Keterangan Registrasi & Pendampingan Binaan UMKM.",
        },
      ];
    case "pangan": {
      const stages: WorkflowStageTemplate[] = [
        {
          stageOrder: 1,
          stageCode: "dpmptsp_admin",
          stageName: "Verifikasi Administrasi & NIB (DPMPTSP)",
          institutionId: "dpmptsp",
          description: "Pemeriksaan kelengkapan administrasi awal sebelum diteruskan ke tim keamanan pangan.",
        },
        {
          stageOrder: 2,
          stageCode: "dinkes_tech",
          stageName: "Verifikasi Teknis Keamanan Pangan & Label (Dinas Kesehatan)",
          institutionId: "dinkes",
          description: "Penilaian komposisi bahan, sanitasi ruang produksi, dan kelayakan rancangan label kemasan.",
        },
      ];
      if (highImpact) {
        stages.push({
          stageOrder: 3,
          stageCode: "dlh_waste",
          stageName: "Peninjauan Sanitasi Limbah Produksi (DLH)",
          institutionId: "dlh",
          description: "Evaluasi pengelolaan limbah dapur pengolahan skala menengah tinggi.",
        });
      }
      stages.push({
        stageOrder: stages.length + 1,
        stageCode: "dinkes_spirt_issue",
        stageName: "Rekomendasi Teknis SPP-IRT & Rujukan OSS / BPOM",
        institutionId: "dinkes",
        description: "Penerbitan rekomendasi teknis Dinas Kesehatan sebagai pengantar pengajuan resmi di SPPIRT BPOM / OSS PB-UMKU.",
        isExternalOfficial: true,
        externalPortalLabel: "SPPIRT BPOM",
        externalPortalUrl: "https://sppirt.pom.go.id/",
      });
      return stages;
    }
    case "halal":
      return [
        {
          stageOrder: 1,
          stageCode: "umkm_halal_prep",
          stageName: "Kurasi Kelayakan UMK & Matriks Bahan (Dinas Koperasi & UMKM)",
          institutionId: "dinas-umkm",
          description: "Pemeriksaan kesesuaian jalur pernyataan mandiri atau reguler serta kelengkapan daftar bahan.",
        },
        {
          stageOrder: 2,
          stageCode: "dlh_hygiene",
          stageName: "Verifikasi Kebersihan & Kepatuhan Produksi (DLH)",
          institutionId: "dlh",
          description: "Peninjauan sanitasi area kerja dan penanganan sisa bahan produksi.",
        },
        {
          stageOrder: 3,
          stageCode: "sihalal_referral",
          stageName: "Terbit Surat Pengantar & Rujukan Resmi SIHALAL BPJPH",
          institutionId: "dinas-umkm",
          description: "Penerbitan surat pengantar kelengkapan dokumen untuk pendaftaran resmi sertifikasi halal di SIHALAL BPJPH.",
          isExternalOfficial: true,
          externalPortalLabel: "SIHALAL BPJPH",
          externalPortalUrl: "https://ptsp.halal.go.id/",
        },
      ];
    case "bangunan": {
      const stages: WorkflowStageTemplate[] = [
        {
          stageOrder: 1,
          stageCode: "dpmptsp_loc",
          stageName: "Verifikasi Administrasi Pemohon (DPMPTSP)",
          institutionId: "dpmptsp",
          description: "Pemeriksaan identitas usaha dan dokumen bukti penguasaan lahan/bangunan.",
        },
        {
          stageOrder: 2,
          stageCode: "pupr_tech",
          stageName: "Verifikasi Teknis Bangunan & Tata Ruang (Dinas PUPR)",
          institutionId: "pupr",
          description: "Kajian denah, koefisien bangunan, dan kesesuaian zonasi usaha.",
        },
      ];
      if (mediumOrHigher) {
        stages.push({
          stageOrder: 3,
          stageCode: "dlh_env_check",
          stageName: "Kesesuaian Lingkungan Tapak Bangunan (DLH)",
          institutionId: "dlh",
          description: "Konfirmasi drainase dan dampak lingkungan sekitar bangunan usaha.",
        });
      }
      stages.push({
        stageOrder: stages.length + 1,
        stageCode: "pupr_simbg_issue",
        stageName: "Rekomendasi Teknis PBG & Rujukan Resmi SIMBG",
        institutionId: "pupr",
        description: "Penerbitan rekomendasi teknis Dinas PUPR untuk proses lanjutan PBG/SLF resmi pada SIMBG Kementerian PU.",
        isExternalOfficial: true,
        externalPortalLabel: "SIMBG Kementerian PU",
        externalPortalUrl: "https://simbg.pu.go.id/",
      });
      return stages;
    }
    case "lingkungan":
      return [
        {
          stageOrder: 1,
          stageCode: "dlh_sppl_verify",
          stageName: "Verifikasi Teknis Pengelolaan Lingkungan (DLH)",
          institutionId: "dlh",
          description: "Pemeriksaan rencana penanganan limbah cair/padat dan foto sarana kebersihan usaha.",
        },
        {
          stageOrder: 2,
          stageCode: "dlh_sppl_issue",
          stageName: "Pengesahan Tanda Terima SPPL UMKM",
          institutionId: "dlh",
          description: "Penerbitan Tanda Terima & Pengesahan SPPL UMKM oleh Dinas Lingkungan Hidup.",
        },
      ];
    case "informasi":
    default:
      return [
        {
          stageOrder: 1,
          stageCode: "dpmptsp_kbli",
          stageName: "Analisis KBLI & Risiko Usaha (DPMPTSP)",
          institutionId: "dpmptsp",
          description: "Pencocokan deskripsi usaha terhadap kode KBLI resmi dan daftar izin wajib.",
        },
        {
          stageOrder: 2,
          stageCode: "dpmptsp_map_issue",
          stageName: "Penerbitan Lembar Pemetaan Perizinan UMKM",
          institutionId: "dpmptsp",
          description: "Penerbitan rekomendasi jalur perizinan serta rujukan kode KBLI resmi OSS.",
        },
      ];
  }
}
