/** Aturan berkas yang dipakai bersama oleh browser dan server. Jangan impor modul Node di sini. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const UPLOAD_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

export const UPLOAD_RULE_TEXT = "PDF, JPG, PNG, atau WebP. Maksimal 5 MB per berkas.";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface UploadedFileInfo {
  id: string;
  requirementCode: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: number;
}

export function mimeFromFileName(fileName: string): string | undefined {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return Object.hasOwn(MIME_BY_EXTENSION, extension) ? MIME_BY_EXTENSION[extension] : undefined;
}

/** Mengenali jenis berkas dari beberapa byte pertamanya, bukan dari nama atau tipe kiriman browser. */
export function mimeFromContent(head: Uint8Array): string | undefined {
  const startsWith = (bytes: number[], offset = 0) => bytes.every((byte, i) => head[offset + i] === byte);
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return undefined;
}

/** Mengembalikan pesan kesalahan untuk pengguna, atau undefined bila berkas dapat diterima. */
export function uploadProblem(file: { name: string; size: number; head: Uint8Array }): string | undefined {
  if (file.size === 0) return "Berkas ini kosong. Pilih berkas lain.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `Ukuran berkas ${formatBytes(file.size)}, melebihi batas 5 MB. Perkecil berkas atau pilih berkas lain.`;
  }
  const expected = mimeFromFileName(file.name);
  if (!expected) return "Format berkas belum didukung. Gunakan PDF, JPG, PNG, atau WebP.";
  if (mimeFromContent(file.head) !== expected) {
    return "Isi berkas tidak sesuai dengan jenisnya. Buka berkasnya untuk memastikan tidak rusak, lalu simpan ulang.";
  }
  return undefined;
}

export function formatBytes(bytes: number) {
  const number = (value: number) =>
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value);
  if (bytes >= 1024 * 1024) return `${number(bytes / (1024 * 1024))} MB`;
  if (bytes >= 1024) return `${number(bytes / 1024)} KB`;
  return `${bytes} B`;
}
