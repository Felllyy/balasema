import { getCurrentAuth } from "@/lib/auth/session";
import { institutions, riskLevelLabels, type RiskLevel } from "@/lib/platform/institutions";
import { renderIssuedPdf, verificationQrSvg } from "@/lib/platform/issued-pdf";
import { readAuthorizedIssuedDocument } from "@/lib/platform/store";
import { publicOrigin } from "@/lib/utils/request-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DISCLAIMER = "Dokumen simulasi untuk demonstrasi BALESEMA. Tidak memiliki kekuatan hukum.";

function esc(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(ts: number) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(ts));
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const [{ id }, auth] = await Promise.all([context.params, getCurrentAuth()]);
  if (!auth) {
    return new Response("Autentikasi diperlukan.", { status: 401 });
  }
  if (!/^TERBIT-[A-F0-9]{6}$/.test(id)) {
    return new Response("Dokumen tidak valid.", { status: 404 });
  }

  const doc = readAuthorizedIssuedDocument(
    {
      citizenId: auth.role === "warga" ? auth.id : undefined,
      admin:
        auth.role === "admin_instansi" && auth.institutionId
          ? {
              id: auth.id,
              institutionId: auth.institutionId,
              username: auth.username,
              name: auth.name,
              title: auth.title,
            }
          : undefined,
      isSuperAdmin: auth.role === "super_admin",
    },
    id,
  );
  if (!doc) {
    return new Response("Dokumen tidak ditemukan atau Anda tidak berwenang mengaksesnya.", { status: 403 });
  }

  const inst = institutions[doc.institutionId];
  const summary = JSON.parse(doc.summaryJson || "{}") as Record<string, string>;
  const download = new URL(request.url).searchParams.get("download") === "1";
  const riskLabel = riskLevelLabels[(summary.riskLevel as RiskLevel) || "rendah"] || summary.riskLevel || "-";

  const verificationUrl = `${publicOrigin(request)}/verifikasi/${doc.verificationCode}`;
  const rows: [string, string][] = [
    ["ID permohonan", doc.applicationId],
    ["Nama pelaku usaha", summary.ownerName],
    ["Nama usaha", summary.businessName],
    ["Kategori usaha", summary.category],
    ["KBLI", `${summary.kbliCode} · ${summary.kbliTitle}`],
    ["Klasifikasi risiko", riskLabel],
    ["Lokasi usaha", summary.address],
    ["Tanggal terbit", fmtDate(doc.issuedAt)],
    ["Berlaku hingga", fmtDate(doc.validUntil)],
    ...(summary.officerNote ? [["Catatan petugas", summary.officerNote] as [string, string]] : []),
  ];

  if (download) {
    const pdf = await renderIssuedPdf({
      title: doc.title,
      documentNumber: doc.documentNumber,
      verificationCode: doc.verificationCode,
      verificationUrl,
      institutionName: inst.name,
      institutionShortName: inst.shortName,
      institutionContact: `${inst.address} · ${inst.phone} · ${inst.email}`,
      rows,
      legalNote: summary.legalReferralNote ?? "",
      issuedByName: doc.issuedByName,
      issuedOn: fmtDate(doc.issuedAt),
      disclaimer: DISCLAIMER,
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${doc.id}-${doc.documentType}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(doc.title)} · ${esc(doc.documentNumber)}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; background: #f5f5ef; color: #19372c; margin: 0; padding: 32px 16px; }
  .sheet { max-width: 780px; margin: 0 auto; background: #fffef9; border: 2px solid #214f3e; border-radius: 12px; padding: 40px 44px; box-shadow: 0 12px 32px rgba(25,55,44,.08); }
  .header { border-bottom: 2px double #214f3e; padding-bottom: 18px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .simulation { margin: 0 0 22px; padding: 9px 12px; background: #fbe9e2; color: #832f1d; font: 600 13px/1.45 system-ui, sans-serif; border-radius: 6px; }
  h1 { margin: 6px 0 4px; font-size: 26px; color: #183f31; line-height: 1.15; }
  .sub { font-family: system-ui, sans-serif; font-size: 12.5px; color: #52665c; margin: 0; }
  .doc-title { text-align: center; margin: 22px 0 24px; }
  .doc-title h2 { font-size: 22px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: .04em; }
  .doc-title p { font-family: ui-monospace, monospace; font-size: 13px; color: #476253; margin: 0; }
  table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 14px; margin: 20px 0; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #dde4d8; vertical-align: top; }
  th { width: 34%; color: #4f6458; font-weight: 600; }
  .legal { background: #f2f6ed; border-left: 4px solid #214f3e; padding: 14px 16px; border-radius: 6px; font-family: system-ui, sans-serif; font-size: 13px; line-height: 1.55; margin: 24px 0; }
  .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 32px; gap: 20px; font-family: system-ui, sans-serif; font-size: 13px; }
  .verify { display: flex; align-items: center; gap: 14px; max-width: 390px; font-size: 13px; line-height: 1.45; }
  .verify svg { flex: none; }
  .verify code { display: block; margin-top: 4px; font-size: 14px; font-weight: 700; color: #193f31; }
  .sign { text-align: right; }
  .sign strong { display: block; margin-top: 28px; font-size: 14px; }
  .actions { text-align: center; margin-top: 24px; font-family: system-ui, sans-serif; }
  .actions button { background: #214f3e; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; }
  @media (max-width: 640px) { body { padding: 12px; } .sheet { padding: 24px 18px; } .footer { flex-direction: column; align-items: flex-start; } .sign { text-align: left; } }
  @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; border-radius: 0; } .actions { display: none; } }
</style>
</head>
<body>
  <main class="sheet">
    <p class="simulation">${esc(DISCLAIMER)}</p>
    <header class="header">
      <div>
        <h1>${esc(inst.name)}</h1>
        <p class="sub">${esc(inst.address)} · ${esc(inst.phone)} · ${esc(inst.email)}</p>
      </div>
    </header>

    <section class="doc-title">
      <h2>${esc(doc.title)}</h2>
      <p>Nomor Dokumen: ${esc(doc.documentNumber)}</p>
    </section>

    <table>
      ${rows.map(([label, value]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(value)}</td></tr>`).join("\n      ")}
    </table>

    <section class="legal">
      <strong>Tindak lanjut resmi</strong><br />
      ${esc(summary.legalReferralNote)}
      ${doc.issuanceMode === "official_referral_letter" && doc.externalPortalUrl ? `<br />Portal resmi: <a href="${esc(doc.externalPortalUrl)}" target="_blank" rel="noopener noreferrer">${esc(doc.externalPortalLabel)} (${esc(doc.externalPortalUrl)})</a>` : ""}
    </section>

    <footer class="footer">
      <div class="verify">
        ${verificationQrSvg(verificationUrl)}
        <div>
          Pindai QR atau buka <a href="${esc(verificationUrl)}">halaman pemeriksaan</a> untuk memastikan keasliannya.
          <code>Kode Validasi: ${esc(doc.verificationCode)}</code>
        </div>
      </div>
      <div class="sign">
        Ditetapkan pada ${esc(fmtDate(doc.issuedAt))}<br />
        ${esc(inst.shortName)}
        <strong>${esc(doc.issuedByName)}</strong>
      </div>
    </footer>
  </main>
  <div class="actions"><button onclick="window.print()">Cetak / Simpan sebagai PDF</button></div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="${doc.id}.html"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
