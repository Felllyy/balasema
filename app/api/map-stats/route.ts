import { loadMapStats } from "@/controllers/mapStats";
import { getCurrentAuth } from "@/lib/auth/session";
import { ensureLocalPlatformSeed } from "@/lib/platform/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await ensureLocalPlatformSeed();
  const auth = await getCurrentAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const stats = loadMapStats(auth);

  return NextResponse.json(
    {
      role: auth.role,
      institutionId: auth.institutionId,
      stats,
      updatedAt: Date.now(),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
