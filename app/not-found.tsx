import Link from "next/link";
import { ArrowRight, BookOpen, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main
      style={{
        width: "min(760px, calc(100% - 32px))",
        margin: "48px auto 72px",
        padding: "clamp(28px, 4vw, 48px)",
        borderRadius: "30px",
        background: "rgba(253, 250, 244, 0.9)",
        border: "1px solid rgba(255, 255, 255, 0.92)",
        boxShadow: "0 24px 60px rgba(28, 24, 17, 0.09)",
      }}
    >
      <div
        style={{
          fontSize: "12px",
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "#825b39",
          marginBottom: "10px",
        }}
      >
        404 · HALAMAN TIDAK DITEMUKAN
      </div>
      <h1
        style={{
          font: "400 clamp(38px, 5vw, 58px) / 0.98 var(--font-display, Georgia, serif)",
          letterSpacing: "-0.03em",
          color: "#1c241f",
          marginBottom: "14px",
        }}
      >
        Lokasi layanan ini tidak tersedia.
      </h1>
      <p
        style={{
          fontSize: "15px",
          lineHeight: 1.62,
          color: "#5b574e",
          maxWidth: "52ch",
          marginBottom: "24px",
        }}
      >
        Tautan yang Anda buka mungkin telah berpindah atau tidak termasuk dalam tujuh gedung
        layanan aktif Desa CIVITOWN.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "11px 20px",
            borderRadius: "999px",
            background: "#1d2721",
            color: "#fcfaf4",
            fontSize: "13px",
            fontWeight: 620,
            boxShadow: "0 10px 24px rgba(24, 34, 28, 0.2)",
          }}
        >
          <Compass size={15} />
          Kembali ke Desa 3D
          <ArrowRight size={14} />
        </Link>
        <Link
          href="/layanan"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "11px 18px",
            borderRadius: "999px",
            background: "#f3ede0",
            border: "1px solid rgba(128, 118, 100, 0.28)",
            color: "#1c241f",
            fontSize: "13px",
            fontWeight: 620,
          }}
        >
          <BookOpen size={15} />
          Direktori Layanan
        </Link>
      </div>
    </main>
  );
}
