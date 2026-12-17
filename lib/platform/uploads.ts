import { randomUUID } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { UploadedFilePayload } from "./records.ts";
import { PlatformInputError } from "./records.ts";
import { uploadsDir } from "./storage.ts";
import { mimeFromContent, uploadProblem } from "./upload-rules.ts";

export function validateUploadedFile(file: UploadedFilePayload) {
  const problem = uploadProblem({
    name: file.fileName,
    size: file.buffer?.byteLength ?? 0,
    head: file.buffer?.subarray(0, 16) ?? new Uint8Array(),
  });
  if (problem) throw new PlatformInputError(`${file.requirementLabel}: ${problem}`);
  // Simpan tipe hasil pemeriksaan isi, bukan tipe yang dikirim browser.
  file.mimeType = mimeFromContent(file.buffer)!;
}

export function sanitizeFileName(raw: string) {
  const extension = extname(raw).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const base = raw
    .slice(0, raw.length - extname(raw).length)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 110);
  return `${base || "dokumen"}${extension || ".pdf"}`;
}

export function persistFileToDisk(buffer: Buffer, fileName: string) {
  const ext = extname(fileName).toLowerCase() || ".bin";
  const storedName = `${Date.now()}-${randomUUID()}${ext}`;
  const fullPath = join(uploadsDir(), storedName);
  writeFileSync(fullPath, buffer, { mode: 0o600 });
  return storedName;
}

export function removeStoredFile(storedName: string) {
  rmSync(join(uploadsDir(), storedName), { force: true });
}
