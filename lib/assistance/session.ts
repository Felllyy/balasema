import "server-only";
import { cookies } from "next/headers";
import { isVillageLocationPath } from "@/data/catalog";
import { readSession } from "./store";

const cookieName = "civitown_sid";

export async function currentAccount() {
  const jar = await cookies();
  return readSession(jar.get(cookieName)?.value);
}

export function returnPath(value: unknown) {
  if (typeof value !== "string") return "/pendampingan";
  if (value === "/" || isVillageLocationPath(value)) return value;
  if (/^\/pendampingan(?:\?layanan=[a-z0-9-]{1,80}|\/[0-9A-F]{16})?$/.test(value)) return value;
  if (/^\/dasbor(?:\/permohonan\/[A-Z0-9-]{6,32})?(?:\?tab=[a-z-]+)?$/.test(value)) return value;
  if (/^\/layanan\/[a-z-]{2,32}(?:#ajukan)?$/.test(value)) return value;
  return "/pendampingan";
}
