import { listRequests } from "@/lib/assistance/store";
import { getCurrentAuth, safeReturnPath } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import "server-only";

export async function loadAccount({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; kembali?: string }>;
}) {
  const [auth, query] = await Promise.all([getCurrentAuth(), searchParams]);

  if (!auth) {
    const login = new URLSearchParams({ kembali: safeReturnPath(query.kembali, "/akun") });
    if (query.mode === "daftar") login.set("mode", "daftar");
    redirect(`/masuk?${login}`);
  }
  if (auth.role === "admin_instansi" || auth.role === "super_admin") {
    return { screen: "administrator" as const, auth };
  }

  const requests = listRequests({
    id: auth.id,
    username: auth.username,
    name: auth.name,
    role: auth.role,
  });
  return { screen: "member" as const, auth, requests };
}
