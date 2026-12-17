import { services } from "@/data/catalog";
import { statusLabels } from "@/lib/assistance/display";
import { listRequests } from "@/lib/assistance/store";
import { getCurrentAuth } from "@/lib/auth/session";
import { isAdminRole } from "@/lib/auth/types";
import "server-only";

export async function loadAssistance({
  searchParams,
}: {
  searchParams: Promise<{ layanan?: string; status?: string }>;
}) {
  const [auth, query] = await Promise.all([getCurrentAuth(), searchParams]);
  if (isAdminRole(auth) && auth) {
    return { screen: "restricted" as const, auth };
  }
  const account =
    auth && (auth.role === "warga" || auth.role === "petugas")
      ? { id: auth.id, username: auth.username, name: auth.name, role: auth.role }
      : undefined;
  const preset = services.find((item) => item.id === query.layanan);
  const back = "/pendampingan" + (preset ? "?layanan=" + preset.id : "");
  const login = "/masuk?kembali=" + encodeURIComponent(back);
  const staff = account?.role === "petugas";
  const entries = account ? listRequests(account) : [];
  const statusFilter = Object.hasOwn(statusLabels, query.status || "") ? query.status : undefined;
  const visible = staff && statusFilter ? entries.filter((entry) => entry.status === statusFilter) : entries;
  return { screen: "ready" as const, account, preset, login, staff, entries, statusFilter, visible };
}
