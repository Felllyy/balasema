import { returnPath } from "@/lib/assistance/session";
import { listRequests } from "@/lib/assistance/store";
import { getCurrentAuth } from "@/lib/auth/session";
import "server-only";

export async function loadAccount({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; kembali?: string }>;
}) {
  const [auth, query] = await Promise.all([getCurrentAuth(), searchParams]);
  const back = returnPath(query.kembali);
  const register = query.mode === "daftar";

  if (auth && (auth.role === "admin_instansi" || auth.role === "super_admin")) {
    return { screen: "administrator" as const, auth };
  }

  if (auth && (auth.role === "warga" || auth.role === "petugas")) {
    const requests = listRequests({
      id: auth.id,
      username: auth.username,
      name: auth.name,
      role: auth.role,
    });
    return { screen: "member" as const, auth, requests };
  }

  const switchUrl = "/akun?" + new URLSearchParams({ mode: register ? "masuk" : "daftar", kembali: back });
  return { screen: "guest" as const, back, register, switchUrl };
}
