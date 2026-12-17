import SystemAccessForm from "@/components/auth/SystemAccessForm";
import { getCurrentAuth } from "@/lib/auth/session";
import { homePathForAuth } from "@/lib/auth/types";
import { ensureLocalPlatformSeed } from "@/lib/platform/store";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Akses Sistem",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function SystemAccessPage() {
  await ensureLocalPlatformSeed();
  const auth = await getCurrentAuth();
  // Sesi yang sudah aktif (peran apa pun) diarahkan ke ruang kerjanya sendiri, seperti di /masuk.
  if (auth) redirect(homePathForAuth(auth));
  return <SystemAccessForm />;
}
