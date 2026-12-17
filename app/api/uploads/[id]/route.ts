import { getCurrentAuth } from "@/lib/auth/session";
import { deleteUploadDraft } from "@/lib/platform/store";
import { isSameOrigin } from "@/lib/utils/request-origin";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  const [{ id }, auth] = await Promise.all([context.params, getCurrentAuth()]);
  if (auth?.role !== "warga") {
    return NextResponse.json({ error: "Sesi Anda berakhir. Masuk kembali dengan akun UMKM." }, { status: 401 });
  }
  if (!/^UNG-[0-9A-F]{12}$/.test(id) || !deleteUploadDraft(auth.id, id)) {
    return NextResponse.json({ error: "Berkas sudah tidak ada." }, { status: 404 });
  }
  return new Response(null, { status: 204 });
}
