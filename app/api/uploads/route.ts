import { getCurrentAuth } from "@/lib/auth/session";
import { listUploadDrafts, PlatformInputError, saveUploadDraft } from "@/lib/platform/store";
import { MAX_UPLOAD_BYTES } from "@/lib/platform/upload-rules";
import { isSameOrigin } from "@/lib/utils/request-origin";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store" };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers });

async function citizen() {
  const auth = await getCurrentAuth();
  return auth?.role === "warga" ? auth : null;
}

export async function GET(request: Request) {
  const auth = await citizen();
  if (!auth) return fail(401, "Masuk dengan akun UMKM untuk melihat berkas.");
  const scope = new URL(request.url).searchParams.get("scope") ?? "";
  if (!/^(layanan|permohonan):[A-Za-z0-9-]{2,40}$/.test(scope)) return fail(400, "Tujuan unggahan tidak dikenali.");
  return NextResponse.json({ files: listUploadDrafts(auth.id, scope as `layanan:${string}`) }, { headers });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "Permintaan ditolak.");
  const auth = await citizen();
  if (!auth) return fail(401, "Sesi Anda berakhir. Masuk kembali dengan akun UMKM, lalu ulangi unggahan.");
  // Tolak kiriman besar sebelum isinya dibaca ke memori. Sisa 64 KB untuk pembungkus formulir.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) {
    return fail(413, "Ukuran berkas melebihi batas 5 MB.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Berkas tidak terbaca utuh. Periksa koneksi, lalu coba lagi.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail(400, "Pilih berkas terlebih dahulu.");

  try {
    const saved = saveUploadDraft(auth.id, {
      scope: String(form.get("scope") ?? ""),
      requirementCode: String(form.get("requirementCode") ?? ""),
      fileName: file.name,
      buffer: Buffer.from(await file.arrayBuffer()),
    });
    return NextResponse.json({ file: saved }, { status: 201, headers });
  } catch (error) {
    if (error instanceof PlatformInputError) return fail(422, error.message);
    console.error("Unggahan gagal disimpan", error);
    return fail(500, "Berkas belum tersimpan karena gangguan server. Coba lagi sebentar lagi.");
  }
}
