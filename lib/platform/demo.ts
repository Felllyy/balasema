import { randomUUID } from "node:crypto";
import { createRequest, listRequests, provisionStaff, updateRequest } from "../assistance/store.ts";
import { provisionInstitutionAdmin } from "./admin-accounts.ts";
import { saveBusiness } from "./businesses.ts";
import { hashPassword } from "./credentials.ts";
import { database } from "./database.ts";
import { demoPassword, isDemoMode } from "./demo-mode.ts";
import { verifyApplicationDocument } from "./document-review.ts";
import { institutionList } from "./institutions.ts";
import type { InstitutionAdmin } from "./records.ts";
import { samplePdf } from "./sample-pdf.ts";
import { createLicensingApplication } from "./submission-service.ts";
import { provisionSuperAdmin } from "./super-accounts.ts";
import { processApplicationAction } from "./workflow-service.ts";

let localBootstrapDone = false;
let seeding: Promise<void> | undefined;

// Layout dan page memanggil fungsi ini bersamaan; keduanya harus menunggu satu proses seed yang sama.
export function ensureLocalPlatformSeed(): Promise<void> {
  if (localBootstrapDone) return Promise.resolve();
  seeding ??= seedLocalPlatform().finally(() => {
    seeding = undefined;
  });
  return seeding;
}

async function seedLocalPlatform() {
  if (!isDemoMode() || localBootstrapDone) return;

  const db = database();
  const superCount = (db.prepare("SELECT COUNT(*) AS c FROM super_admins").get() as { c: number }).c;
  if (superCount === 0) {
    await provisionSuperAdmin(
      "superadmin",
      demoPassword("CIVITOWN_SUPER_ADMIN_PASSWORD", "SuperAdminCivitown2026!"),
      "Koordinator Utama BALESEMA",
      "Super Administrator Lintas Instansi",
    );
  }

  const adminCount = (db.prepare("SELECT COUNT(*) AS c FROM institution_admins").get() as { c: number }).c;
  if (adminCount > 0) {
    // Basis data demo dari versi sebelumnya belum memiliki petugas pendampingan.
    const citizen = db.prepare("SELECT id FROM accounts WHERE username = 'warga.demo'").get() as
      { id: string } | undefined;
    const staff = db.prepare("SELECT 1 FROM accounts WHERE username = 'petugas.demo'").get();
    if (citizen && !staff) await seedAssistanceExample(citizen.id);
    localBootstrapDone = true;
    return;
  }

  const defaultPass = demoPassword("CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD", "CivitownAdmin2026!");
  for (const inst of institutionList) {
    await provisionInstitutionAdmin(
      inst.id,
      inst.defaultAdminUsername,
      defaultPass,
      inst.defaultAdminName,
      inst.defaultAdminTitle,
    );
  }

  // Seed one demo citizen + realistic UMKM applications if no applications exist yet
  const appCount = (db.prepare("SELECT COUNT(*) AS c FROM applications").get() as { c: number }).c;
  if (appCount === 0) {
    let citizen = db.prepare("SELECT id, name FROM accounts WHERE username = 'warga.demo'").get() as
      { id: string; name: string } | undefined;
    if (!citizen) {
      const citizenId = randomUUID();
      const citizenHash = await hashPassword(
        demoPassword("CIVITOWN_DEMO_CITIZEN_PASSWORD", "WargaCivitown2026!"),
      );
      db.prepare(
        "INSERT OR IGNORE INTO accounts (id, username, name, passhash, role) VALUES (?, ?, ?, ?, 'warga')",
      ).run(citizenId, "warga.demo", "Dewi Lestari", citizenHash);
      citizen = { id: citizenId, name: "Dewi Lestari" };
    }

    const bizKopi = saveBusiness(citizen.id, citizen.name, {
      name: "Kopi Sangrai Nusantara",
      category: "Kopi & Minuman Kemasan",
      kbliCode: "10761",
      kbliTitle: "Industri Pengolahan Kopi & Teh",
      riskLevel: "menengah_rendah",
      scale: "mikro",
      address: "Jl. Kenanga No. 14, Desa Balesema, Semarang",
      district: "Kecamatan Tengah",
      description:
        "Usaha sangrai biji kopi robusta dan arabika kemasan rumah tangga untuk pasar lokal dan daring.",
      nibNumber: "8120114291042",
    });

    const bizKeripik = saveBusiness(citizen.id, citizen.name, {
      name: "Dapur Keripik Sari",
      category: "Kuliner & Pangan Olahan",
      kbliCode: "10792",
      kbliTitle: "Industri Kue Basah & Makanan Ringan",
      riskLevel: "rendah",
      scale: "mikro",
      address: "Jl. Melati No. 8, Desa Balesema, Semarang",
      district: "Kecamatan Timur",
      description: "Produksi keripik pisang dan singkong aneka rasa skala pangan industri rumah tangga.",
      nibNumber: "8120114291099",
    });

    // 1. DPMPTSP — Pending NIB verification
    createLicensingApplication(citizen, {
      businessId: bizKopi.id,
      serviceId: "perizinan",
      notes: "Mohon pra-verifikasi KBLI 10761 dan kesiapan berkas untuk pembaruan NIB OSS.",
      files: [
        {
          requirementCode: "ktp_pemilik",
          requirementLabel: "Salinan KTP Pemilik Usaha",
          fileName: "ktp-dewi-lestari.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Salinan KTP Pemilik Usaha"),
        },
        {
          requirementCode: "foto_lokasi",
          requirementLabel: "Foto Lokasi / Tempat Usaha",
          fileName: "lokasi-sangrai-kopi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Foto Lokasi / Tempat Usaha"),
        },
      ],
    });

    // 2. Dinas Koperasi & UMKM — Pending UMKM coaching
    createLicensingApplication(citizen, {
      businessId: bizKopi.id,
      serviceId: "umkm",
      notes: "Mengajukan registrasi binaan UMKM serta pendampingan peningkatan desain kemasan ekspor.",
      files: [
        {
          requirementCode: "ktp_pemilik",
          requirementLabel: "Salinan KTP Pelaku UMKM",
          fileName: "ktp-dewi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Salinan KTP Pelaku UMKM"),
        },
        {
          requirementCode: "foto_produk",
          requirementLabel: "Foto Produk & Kemasan",
          fileName: "kemasan-kopi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Foto Produk & Kemasan"),
        },
      ],
    });

    // 3. Dinas Kesehatan — Forwarded from DPMPTSP to Dinkes for SPP-IRT technical review
    const sppirtApp = createLicensingApplication(citizen, {
      businessId: bizKeripik.id,
      serviceId: "pangan",
      notes: "Pengajuan verifikasi rancangan label dan sanitasi dapur untuk SPP-IRT keripik pisang.",
      files: [
        {
          requirementCode: "rancangan_label",
          requirementLabel: "Rancangan Label Kemasan Produk",
          fileName: "label-keripik-sari.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Rancangan Label Kemasan Produk"),
        },
        {
          requirementCode: "alur_produksi",
          requirementLabel: "Daftar Bahan & Alur Produksi",
          fileName: "alur-produksi-keripik.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Daftar Bahan & Alur Produksi"),
        },
        {
          requirementCode: "foto_dapur",
          requirementLabel: "Foto Ruang Produksi / Dapur",
          fileName: "dapur-produksi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Foto Ruang Produksi / Dapur"),
        },
      ],
    });
    const dpmptspAdmin = db
      .prepare(
        "SELECT id, institutionId, username, name, title FROM institution_admins WHERE institutionId = 'dpmptsp' LIMIT 1",
      )
      .get() as unknown as InstitutionAdmin;
    if (dpmptspAdmin) {
      processApplicationAction(
        dpmptspAdmin,
        sppirtApp.id,
        "diteruskan",
        "Kelengkapan NIB terkonfirmasi. Diteruskan ke Dinas Kesehatan untuk peninjauan teknis label dan keamanan pangan.",
        "dinkes",
      );
    }

    // 4. Dinas Lingkungan Hidup — Pending SPPL
    createLicensingApplication(citizen, {
      businessId: bizKopi.id,
      serviceId: "lingkungan",
      notes: "Pengajuan komitmen pengelolaan kulit kopi dan saluran kebersihan rumah sangrai.",
      files: [
        {
          requirementCode: "rencana_pengelolaan",
          requirementLabel: "Uraian Pengelolaan Limbah & Lingkungan",
          fileName: "sppl-kopi-nusantara.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Uraian Pengelolaan Limbah & Lingkungan"),
        },
        {
          requirementCode: "foto_sanitasi",
          requirementLabel: "Foto Area Produksi & Sarana Kebersihan",
          fileName: "sanitasi-sangrai.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Foto Area Produksi & Sarana Kebersihan"),
        },
      ],
    });

    // 5. Dinas PUPR — Forwarded to PUPR for building & spatial compliance
    const pbgApp = createLicensingApplication(citizen, {
      businessId: bizKopi.id,
      serviceId: "bangunan",
      notes: "Verifikasi kesesuaian tata ruang ruko produksi Kopi Sangrai Nusantara seluas 72 m2.",
      files: [
        {
          requirementCode: "denah_bangunan",
          requirementLabel: "Denah & Sketsa Bangunan Usaha",
          fileName: "denah-ruko-kopi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Denah & Sketsa Bangunan Usaha"),
        },
        {
          requirementCode: "bukti_lahan",
          requirementLabel: "Bukti Penguasaan Lahan / Sewa",
          fileName: "surat-sewa-ruko.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Bukti Penguasaan Lahan / Sewa"),
        },
        {
          requirementCode: "foto_bangunan",
          requirementLabel: "Foto Eksisting Bangunan",
          fileName: "tampak-depan-ruko.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf("Foto Eksisting Bangunan"),
        },
      ],
    });
    if (dpmptspAdmin) {
      processApplicationAction(
        dpmptspAdmin,
        pbgApp.id,
        "diteruskan",
        "Berkas administrasi pemohon lengkap. Diteruskan ke Dinas PUPR untuk evaluasi tata ruang dan denah bangunan.",
        "pupr",
      );
    }

    seedFinishedAndRevisionExamples(citizen, bizKeripik.id);
    await seedAssistanceExample(citizen.id);
  }

  localBootstrapDone = true;
}

function demoAdmin(institutionId: InstitutionAdmin["institutionId"]) {
  return database()
    .prepare("SELECT id, institutionId, username, name, title FROM institution_admins WHERE institutionId = ? LIMIT 1")
    .get(institutionId) as unknown as InstitutionAdmin;
}

/** Satu permohonan selesai dan satu yang perlu revisi, agar kedua alur itu langsung dapat dicoba. */
function seedFinishedAndRevisionExamples(citizen: { id: string; name: string }, businessId: string) {
  const attach = (requirementCode: string, requirementLabel: string, fileName: string) => ({
    requirementCode,
    requirementLabel,
    fileName,
    mimeType: "application/pdf",
    buffer: samplePdf(requirementLabel),
  });

  const finished = createLicensingApplication(citizen, {
    businessId,
    serviceId: "lingkungan",
    notes: "Sisa kulit pisang dan singkong dikumpulkan untuk kompos.",
    files: [
      attach("rencana_pengelolaan", "Uraian Pengelolaan Limbah & Lingkungan", "sppl-keripik-sari.pdf"),
      attach("foto_sanitasi", "Foto Area Produksi & Sarana Kebersihan", "sanitasi-keripik.pdf"),
    ],
  });
  processApplicationAction(demoAdmin("dlh"), finished.id, "ditinjau", "");
  processApplicationAction(
    demoAdmin("dlh"),
    finished.id,
    "terbit",
    "Rencana pengelolaan limbah sesuai dengan skala usaha.",
  );

  const revision = createLicensingApplication(citizen, {
    businessId,
    serviceId: "halal",
    notes: "Pengajuan fasilitasi halal untuk keripik pisang original dan balado.",
    files: [
      attach("daftar_bahan", "Daftar Bahan & Matriks Produk Halal", "bahan-keripik.pdf"),
      attach("proses_produksi", "Uraian Proses Produksi & Foto Produk", "proses-keripik.pdf"),
    ],
  });
  const ingredients = database()
    .prepare("SELECT id FROM application_documents WHERE applicationId = ? AND requirementCode = 'daftar_bahan'")
    .get(revision.id) as { id: string };
  const note = "Cantumkan merek dan status halal bumbu balado pada daftar bahan.";
  verifyApplicationDocument(demoAdmin("dinas-umkm"), ingredients.id, "perlu_revisi", note);
  processApplicationAction(demoAdmin("dinas-umkm"), revision.id, "perlu_revisi", note);
}

async function seedAssistanceExample(citizenId: string) {
  await provisionStaff(
    "petugas.demo",
    demoPassword("CIVITOWN_DEMO_STAFF_PASSWORD", "PetugasCivitown2026!"),
    "Rani Wulandari",
  );
  const db = database();
  const citizen = { id: citizenId, username: "warga.demo", name: "Dewi Lestari", role: "warga" as const };
  if (listRequests(citizen).length) return;
  const staff = db.prepare("SELECT id, username, name FROM accounts WHERE username = 'petugas.demo'").get() as {
    id: string;
    username: string;
    name: string;
  };
  const id = createRequest(
    citizen,
    "pangan",
    "Keterangan wajib pada label keripik",
    "Saya membuat keripik pisang kemasan 150 gram. Apa saja yang harus ada di label sebelum mengajukan SPP-IRT?",
    randomUUID(),
  );
  updateRequest(
    { ...staff, role: "petugas" },
    id,
    "balas",
    "Cantumkan nama produk, daftar bahan, berat bersih, nama dan alamat produsen, serta kode produksi. Unggah rancangannya di halaman layanan SPP-IRT agar dapat diperiksa.",
    "diajukan",
    randomUUID(),
  );
}
