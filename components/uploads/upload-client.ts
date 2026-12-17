import type { UploadedFileInfo } from "@/lib/platform/upload-rules";

export class UploadFailure extends Error {}

interface UploadRequest {
  file: File;
  scope: string;
  requirementCode: string;
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}

/** XMLHttpRequest dipakai karena fetch belum melaporkan kemajuan kiriman. */
export function sendUpload({ file, scope, requirementCode, onProgress, signal }: UploadRequest) {
  return new Promise<UploadedFileInfo>((resolve, reject) => {
    const body = new FormData();
    body.set("scope", scope);
    body.set("requirementCode", requirementCode);
    body.set("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", "/api/uploads");
    request.responseType = "json";
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => {
      const reply = request.response as { file?: UploadedFileInfo; error?: string } | null;
      if (request.status === 201 && reply?.file) resolve(reply.file);
      else {
        reject(
          new UploadFailure(
            reply?.error ??
              (request.status === 413
                ? "Server menolak berkas karena terlalu besar. Perkecil berkasnya, lalu coba lagi."
                : "Berkas belum tersimpan. Coba lagi sebentar lagi."),
          ),
        );
      }
    };
    request.onerror = () =>
      reject(new UploadFailure("Koneksi terputus sebelum berkas tersimpan. Periksa internet Anda, lalu coba lagi."));
    request.onabort = () => reject(new DOMException("Unggahan dibatalkan", "AbortError"));
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(body);
  });
}

async function errorFrom(response: Response) {
  const reply = (await response.json().catch(() => null)) as { error?: string } | null;
  return new UploadFailure(reply?.error ?? "Permintaan belum berhasil. Coba lagi.");
}

export async function removeUpload(id: string) {
  const response = await fetch(`/api/uploads/${id}`, { method: "DELETE" });
  // 404 berarti berkas sudah terhapus, misalnya dari tab lain.
  if (!response.ok && response.status !== 404) throw await errorFrom(response);
}

export async function fetchUploads(scope: string) {
  const response = await fetch(`/api/uploads?scope=${encodeURIComponent(scope)}`, { cache: "no-store" });
  if (!response.ok) throw await errorFrom(response);
  return ((await response.json()) as { files: UploadedFileInfo[] }).files;
}

export async function fetchSampleFile(requirementCode: string) {
  const response = await fetch("/contoh/berkas-contoh.pdf");
  if (!response.ok) throw new UploadFailure("Berkas contoh tidak dapat dimuat.");
  return new File([await response.blob()], `contoh-${requirementCode.replace(/_/g, "-")}.pdf`, {
    type: "application/pdf",
  });
}
