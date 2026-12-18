"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#f4efe6",
          color: "#1c241f",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main style={{ maxWidth: 520, padding: 24 }}>
          <h1 style={{ font: "700 30px/1.15 system-ui, sans-serif", letterSpacing: "-0.02em", margin: 0 }}>BALESEMA sedang terganggu.</h1>
          <p style={{ fontSize: 16, lineHeight: 1.6 }}>Data Anda tetap tersimpan. Coba muat ulang halaman ini.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: 46,
              padding: "10px 22px",
              border: 0,
              borderRadius: 999,
              background: "#1d2721",
              color: "#fcfaf4",
              font: "600 15px system-ui, sans-serif",
              cursor: "pointer",
            }}
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
