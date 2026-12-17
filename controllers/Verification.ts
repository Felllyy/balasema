import { ensureLocalPlatformSeed, findIssuedByCode } from "@/lib/platform/store";
import "server-only";

export async function loadVerification({ params }: { params: Promise<{ kode: string }> }) {
  await ensureLocalPlatformSeed();
  const code = decodeURIComponent((await params).kode)
    .trim()
    .toUpperCase()
    .slice(0, 40);
  const document = findIssuedByCode(code);
  return { code, document, expired: Boolean(document && document.validUntil < Date.now()) };
}
