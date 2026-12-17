/** Menolak permintaan tulis yang dikirim dari situs lain (Server Actions sudah memeriksanya sendiri). */
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Alamat publik situs untuk tautan verifikasi pada dokumen. */
export function publicOrigin(request: Request) {
  if (process.env.CIVITOWN_PUBLIC_URL) return process.env.CIVITOWN_PUBLIC_URL.replace(/\/+$/, "");
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0] ?? url.protocol.replace(":", "");
  return `${protocol}://${host}`;
}
