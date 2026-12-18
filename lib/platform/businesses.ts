import { randomBytes } from "node:crypto";
import { atomic, database } from "./database.ts";
import { recordAudit } from "./events.ts";
import { type BusinessScale, type RiskLevel } from "./institutions.ts";
import type { BusinessRecord } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { plain, plainAll } from "./rows.ts";
import { cleanText } from "./validation.ts";

export function listBusinesses(ownerId: string): BusinessRecord[] {
  return plainAll<BusinessRecord>(
    database().prepare("SELECT * FROM businesses WHERE ownerId = ? ORDER BY updatedAt DESC").all(ownerId),
  );
}

export function getBusiness(ownerId: string, businessId: string): BusinessRecord | undefined {
  return plain<BusinessRecord>(
    database().prepare("SELECT * FROM businesses WHERE id = ? AND ownerId = ?").get(businessId, ownerId),
  );
}

export function saveBusiness(
  ownerId: string,
  ownerName: string,
  input: {
    id?: string;
    name: unknown;
    category: unknown;
    kbliCode: unknown;
    kbliTitle: unknown;
    riskLevel: unknown;
    scale: unknown;
    address: unknown;
    district?: unknown;
    description: unknown;
    nibNumber?: unknown;
  },
): BusinessRecord {
  const name = cleanText(input.name, 2, 100, "Nama usaha wajib diisi (2 sampai 100 karakter).");
  const category = cleanText(input.category, 2, 80, "Pilih kategori bidang usaha.");
  const kbliCode = cleanText(input.kbliCode, 1, 20, "Masukkan kode KBLI 5 angka, contoh: 10792.");
  if (!/^\d{5}$/.test(kbliCode)) {
    throw new PlatformInputError("Kode KBLI terdiri dari 5 angka, contoh: 10792.");
  }
  const kbliTitle = cleanText(input.kbliTitle, 3, 140, "Masukkan uraian bidang KBLI (3 sampai 140 karakter).");
  const risk = String(input.riskLevel || "rendah") as RiskLevel;
  if (!["rendah", "menengah_rendah", "menengah_tinggi", "tinggi"].includes(risk)) {
    throw new PlatformInputError("Pilih klasifikasi risiko usaha yang valid.");
  }
  const scale = String(input.scale || "mikro") as BusinessScale;
  if (!["mikro", "kecil", "menengah"].includes(scale)) {
    throw new PlatformInputError("Pilih skala usaha yang valid.");
  }
  const address = cleanText(input.address, 5, 220, "Masukkan alamat lokasi usaha (5 sampai 220 karakter).");
  const district = typeof input.district === "string" ? input.district.trim().slice(0, 80) : "";
  const description = cleanText(
    input.description,
    10,
    1200,
    "Tuliskan deskripsi kegiatan usaha (10 sampai 1.200 karakter).",
  );
  const nibNumber = typeof input.nibNumber === "string" ? input.nibNumber.replace(/[\s.-]/g, "") : "";
  if (nibNumber && !/^\d{13}$/.test(nibNumber)) {
    throw new PlatformInputError("NIB terdiri dari 13 angka. Kosongkan bila belum memiliki NIB.");
  }
  const now = Date.now();

  return atomic((db) => {
    if (input.id) {
      const existing = db
        .prepare("SELECT id FROM businesses WHERE id = ? AND ownerId = ?")
        .get(input.id, ownerId);
      if (!existing) throw new PlatformInputError("Profil usaha tidak ditemukan untuk akun ini.");
      db.prepare(
        `
        UPDATE businesses
        SET name=?, category=?, kbliCode=?, kbliTitle=?, riskLevel=?, scale=?, address=?, district=?, description=?, nibNumber=?, updatedAt=?
        WHERE id=? AND ownerId=?
      `,
      ).run(
        name,
        category,
        kbliCode,
        kbliTitle,
        risk,
        scale,
        address,
        district,
        description,
        nibNumber,
        now,
        input.id,
        ownerId,
      );
      recordAudit(db, {
        actorType: "warga",
        actorId: ownerId,
        actorName: ownerName,
        institutionId: null,
        action: "business_updated",
        targetType: "business",
        targetId: input.id,
        metadata: { name, kbliCode, risk },
      });
      return plain<BusinessRecord>(db.prepare("SELECT * FROM businesses WHERE id = ?").get(input.id))!;
    }

    const id = `UMKM-${randomBytes(4).toString("hex").toUpperCase()}`;
    db.prepare(
      `
      INSERT INTO businesses (id, ownerId, name, category, kbliCode, kbliTitle, riskLevel, scale, address, district, description, nibNumber, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      id,
      ownerId,
      name,
      category,
      kbliCode,
      kbliTitle,
      risk,
      scale,
      address,
      district,
      description,
      nibNumber,
      now,
      now,
    );
    recordAudit(db, {
      actorType: "warga",
      actorId: ownerId,
      actorName: ownerName,
      institutionId: null,
      action: "business_created",
      targetType: "business",
      targetId: id,
      metadata: { name, kbliCode, risk },
    });
    return plain<BusinessRecord>(db.prepare("SELECT * FROM businesses WHERE id = ?").get(id))!;
  });
}
