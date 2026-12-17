import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import QRCode from "qrcode";

export interface IssuedSheet {
  title: string;
  documentNumber: string;
  verificationCode: string;
  verificationUrl: string;
  institutionName: string;
  institutionContact: string;
  institutionShortName: string;
  rows: [label: string, value: string][];
  legalNote: string;
  issuedByName: string;
  issuedOn: string;
  disclaimer: string;
}

const ink = rgb(0.1, 0.21, 0.17);
const soft = rgb(0.36, 0.42, 0.38);
const line = rgb(0.82, 0.85, 0.8);

/** Font standar PDF hanya mengenal karakter Latin; karakter lain (misalnya emoji) diganti tanda tanya. */
function printable(value: string) {
  return value
    .normalize("NFC")
    .replace(/[\u2192]/g, "->")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/gu, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of printable(text).split(" ")) {
    let rest = word;
    const candidate = current ? `${current} ${rest}` : rest;
    if (font.widthOfTextAtSize(candidate, size) <= width) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    while (font.widthOfTextAtSize(rest, size) > width) {
      let cut = rest.length - 1;
      while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    current = rest;
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderIssuedPdf(sheet: IssuedSheet) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(printable(`${sheet.title} - ${sheet.documentNumber}`));
  pdf.setLanguage("id-ID");
  const [sans, bold, serif] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
    pdf.embedFont(StandardFonts.TimesRomanBold),
  ]);
  let page = pdf.addPage([595.28, 841.89]);
  const left = 56;
  const width = 595.28 - left * 2;
  let y = 782;

  const ensureRoom = (height: number) => {
    if (y - height > 60) return;
    page = pdf.addPage([595.28, 841.89]);
    y = 782;
  };
  const block = (
    text: string,
    { font = sans, size = 10.5, color = ink, x = left, max = width, leading = 1.42 } = {},
  ) => {
    for (const part of wrap(text, font, size, max)) {
      ensureRoom(size * leading);
      page.drawText(part, { x, y, size, font, color });
      y -= size * leading;
    }
  };
  const rule = () => {
    page.drawLine({ start: { x: left, y }, end: { x: left + width, y }, thickness: 0.8, color: line });
  };

  block(sheet.disclaimer, { font: bold, size: 9, color: rgb(0.55, 0.18, 0.11) });
  y -= 12;
  block(sheet.institutionName, { font: serif, size: 17, leading: 1.2 });
  block(sheet.institutionContact, { size: 9, color: soft });
  y -= 4;
  rule();
  y -= 30;
  block(sheet.title, { font: serif, size: 15, leading: 1.25 });
  block(`Nomor ${sheet.documentNumber}`, { size: 10.5, color: soft });
  y -= 12;

  for (const [label, value] of sheet.rows) {
    const labelWidth = 150;
    const lines = wrap(value || "-", bold, 10.5, width - labelWidth);
    ensureRoom(lines.length * 15 + 14);
    rule();
    y -= 16;
    page.drawText(printable(label), { x: left, y, size: 10.5, font: sans, color: soft });
    for (const part of lines) {
      page.drawText(part, { x: left + labelWidth, y, size: 10.5, font: bold, color: ink });
      y -= 15;
    }
    y += 5;
  }
  y -= 4;
  rule();
  y -= 22;
  block(sheet.legalNote, { size: 9.5, color: soft });
  y -= 16;

  const qrSize = 92;
  ensureRoom(qrSize + 10);
  const qr = QRCode.create(sheet.verificationUrl, { errorCorrectionLevel: "M" }).modules;
  const cell = qrSize / qr.size;
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (!qr.get(row, col)) continue;
      page.drawRectangle({
        x: left + col * cell,
        y: y - (row + 1) * cell,
        width: cell + 0.05,
        height: cell + 0.05,
        color: ink,
      });
    }
  }
  const top = y;
  const beside = left + qrSize + 18;
  y = top - 12;
  block("Periksa keaslian dengan memindai QR atau membuka:", { size: 9, color: soft, x: beside, max: 170 });
  block(sheet.verificationUrl, { size: 9, x: beside, max: 170 });
  block(sheet.verificationCode, { font: bold, size: 12, x: beside, max: 170 });
  y = top - 12;
  const signature = left + width - 160;
  block(`Ditetapkan ${sheet.issuedOn}`, { size: 9, color: soft, x: signature, max: 160 });
  block(sheet.institutionShortName, { size: 9, color: soft, x: signature, max: 160 });
  y -= 16;
  block(sheet.issuedByName, { font: bold, size: 10, x: signature, max: 160 });

  return pdf.save();
}

export function verificationQrSvg(url: string) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
  let path = "";
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) if (qr.get(row, col)) path += `M${col} ${row}h1v1h-1z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${qr.size + 4} ${qr.size + 4}" width="104" height="104" role="img" aria-label="QR menuju halaman pemeriksaan dokumen" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h${qr.size + 4}v${qr.size + 4}h-${qr.size + 4}z"/><path fill="#19372c" d="${path}"/></svg>`;
}
