import { currentAccount } from "@/lib/assistance/session";
import { readRequest } from "@/lib/assistance/store";
import { getCurrentAuth } from "@/lib/auth/session";
import { homePathForAuth, isAdminRole } from "@/lib/auth/types";
import { notFound, redirect } from "next/navigation";
import "server-only";

export async function loadRequest({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dikirim?: string }>;
}) {
  const [auth, account, { id }, query] = await Promise.all([
    getCurrentAuth(),
    currentAccount(),
    params,
    searchParams,
  ]);
  if (!/^[A-F0-9]{16}$/.test(id)) notFound();
  if (isAdminRole(auth) && auth) redirect(homePathForAuth(auth));
  if (!account) redirect("/masuk?kembali=" + encodeURIComponent("/pendampingan/" + id));
  const result = readRequest(account, id);
  if (!result) notFound();
  const { request, events } = result;
  return { account, id, query, request, events };
}
