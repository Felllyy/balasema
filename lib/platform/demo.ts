import { randomUUID } from "node:crypto";
import { provisionInstitutionAdmin } from "./admin-accounts.ts";
import { saveBusiness } from "./businesses.ts";
import { hashPassword } from "./credentials.ts";
import { database } from "./database.ts";
import { institutionList } from "./institutions.ts";
import type { InstitutionAdmin } from "./records.ts";
import { createLicensingApplication } from "./submission-service.ts";
import { provisionSuperAdmin } from "./super-accounts.ts";
import { processApplicationAction } from "./workflow-service.ts";

let localBootstrapDone = false;

export async function ensureLocalPlatformSeed() {
  const allowDemoSeed = process.env.NODE_ENV !== "production" || process.env.CIVITOWN_SEED_DEMO === "1";
  if (!allowDemoSeed || localBootstrapDone) return;

  const db = database();
  const superCount = (db.prepare("SELECT COUNT(*) AS c FROM super_admins").get() as { c: number }).c;
  if (superCount === 0) {
    await provisionSuperAdmin(
      "superadmin",
      process.env.CIVITOWN_SUPER_ADMIN_PASSWORD || "SuperAdminCivitown2026!",
      "Koordinator Utama CIVITOWN",
      "Super Administrator Lintas Instansi",
    );
  }

  const adminCount = (db.prepare("SELECT COUNT(*) AS c FROM institution_admins").get() as { c: number }).c;
  if (adminCount > 0) {
    localBootstrapDone = true;
    return;
  }

  const defaultPass = process.env.CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD || "CivitownAdmin2026!";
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
        process.env.CIVITOWN_DEMO_CITIZEN_PASSWORD || "WargaCivitown2026!",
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
      address: "Jl. Kenanga No. 14, Desa Civitown",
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
      address: "Jl. Melati No. 8, Desa Civitown",
      district: "Kecamatan Timur",
      description: "Produksi keripik pisang dan singkong aneka rasa skala pangan industri rumah tangga.",
      nibNumber: "8120114291099",
    });

    const samplePdf = Buffer.from(
      "%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Count 0 /Kids [] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n",
      "utf-8",
    );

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
          buffer: samplePdf,
        },
        {
          requirementCode: "foto_lokasi",
          requirementLabel: "Foto Lokasi / Tempat Usaha",
          fileName: "lokasi-sangrai-kopi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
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
          buffer: samplePdf,
        },
        {
          requirementCode: "foto_produk",
          requirementLabel: "Foto Produk & Kemasan",
          fileName: "kemasan-kopi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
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
          buffer: samplePdf,
        },
        {
          requirementCode: "alur_produksi",
          requirementLabel: "Daftar Bahan & Alur Produksi",
          fileName: "alur-produksi-keripik.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
        },
        {
          requirementCode: "foto_dapur",
          requirementLabel: "Foto Ruang Produksi / Dapur",
          fileName: "dapur-produksi.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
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
          buffer: samplePdf,
        },
        {
          requirementCode: "foto_sanitasi",
          requirementLabel: "Foto Area Produksi & Sarana Kebersihan",
          fileName: "sanitasi-sangrai.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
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
          buffer: samplePdf,
        },
        {
          requirementCode: "bukti_lahan",
          requirementLabel: "Bukti Penguasaan Lahan / Sewa",
          fileName: "surat-sewa-ruko.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
        },
        {
          requirementCode: "foto_bangunan",
          requirementLabel: "Foto Eksisting Bangunan",
          fileName: "tampak-depan-ruko.pdf",
          mimeType: "application/pdf",
          buffer: samplePdf,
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
  }

  localBootstrapDone = true;
}
