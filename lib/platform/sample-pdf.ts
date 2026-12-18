/** PDF satu halaman yang jelas ditandai sebagai contoh, untuk data demo dan pengujian unggahan. */
export function samplePdf(title: string) {
  const text = (value: string) => value.replace(/[^\x20-\x7e]/g, "-").replace(/([\\()])/g, "\\$1");
  const stream = [
    "BT /F1 22 Tf 64 740 Td (BERKAS CONTOH) Tj ET",
    `BT /F1 14 Tf 64 706 Td (${text(title)}) Tj ET`,
    "BT /F1 11 Tf 64 676 Td (Dibuat untuk demonstrasi BALESEMA. Bukan dokumen asli.) Tj ET",
    "0.6 w 64 660 m 531 660 l S",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}
