import { getCurrentAuth } from "@/lib/auth/session";
import { ensureLocalPlatformSeed, getCitizenDashboardOverview } from "@/lib/platform/store";
import { redirect } from "next/navigation";
import "server-only";
type TabId = "ringkasan" | "usaha" | "layanan" | "pelacakan" | "dokumen" | "notifikasi";
const validTabs: TabId[] = ["ringkasan", "usaha", "layanan", "pelacakan", "dokumen", "notifikasi"];
export async function loadCitizenDashboard({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await ensureLocalPlatformSeed();
  const [auth, query] = await Promise.all([getCurrentAuth(), searchParams]);
  if (!auth) {
    redirect("/masuk?kembali=%2Fdasbor");
  }
  if (auth.role === "petugas") {
    redirect("/pendampingan");
  }
  if (auth.role !== "warga") {
    return { screen: "restricted" as const, auth };
  }

  const account = auth;

  const activeTab: TabId = validTabs.includes(query.tab as TabId) ? (query.tab as TabId) : "ringkasan";

  const data = getCitizenDashboardOverview(account.id);

  return { screen: "ready" as const, account, activeTab, data };
}
