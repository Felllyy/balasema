import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { UploadedFilePayload } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { uploadsDir } from "./storage.ts";
// 12 hours

const ALLOWED_MIME = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

const ALLOWED_EXT = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp"]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function validateUploadedFile(file: UploadedFilePayload) {
  if (!file.buffer || file.buffer.byteLength === 0) {
    throw new PlatformInputError(`Berkas "${file.requirementLabel}" kosong.`);
  }
  if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new PlatformInputError(`Ukuran berkas "${file.requirementLabel}" melebihi batas 5 MB.`);
  }
  const ext = extname(file.fileName).toLowerCase();
  if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.mimeType)) {
    throw new PlatformInputError(`Format berkas "${file.requirementLabel}" harus PDF, JPG, PNG, atau WebP.`);
  }
}

export function sanitizeFileName(raw: string) {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "dokumen.pdf";
}

export function persistFileToDisk(buffer: Buffer, fileName: string) {
  const ext = extname(fileName).toLowerCase() || ".bin";
  const storedName = `${Date.now()}-${randomUUID()}${ext}`;
  const fullPath = join(uploadsDir(), storedName);
  writeFileSync(fullPath, buffer, { mode: 0o600 });
  return storedName;
}
