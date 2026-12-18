import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import Header from "@/components/navigation/Header";
import SidebarRail from "@/components/navigation/SidebarRail";
import Brand from "@/components/navigation/Brand";
import ScrollChoreography from "@/components/motion/ScrollChoreography";
import { AuthProvider } from "@/lib/auth/context";
import { getCurrentAuth } from "@/lib/auth/session";
import { ensureLocalPlatformSeed, getHeaderNotifications } from "@/lib/platform/store";
import "./globals.css";
import "./editorial.css";

// Variable font (200–800), self-hosted by Next at build time; no request goes to Google from the browser.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export const viewport: Viewport = {
  themeColor: "#f3efe5",
};

export const metadata: Metadata = {
  title: { default: "Balesema · Desa Layanan UMKM Semarang", template: "%s · Balesema" },
  description:
    "Jelajahi Desa Balesema untuk menemukan panduan perizinan, sertifikasi, dan pendampingan usaha UMKM di Semarang.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureLocalPlatformSeed();
  const auth = await getCurrentAuth();
  const headerNotifications = getHeaderNotifications(auth);

  return (
    <html lang="id" data-scroll-behavior="smooth" className={jakarta.variable}>
      <body data-auth-role={auth?.role ?? "guest"} data-auth-institution={auth?.institutionId ?? ""}>
        <AuthProvider initialAuth={auth}>
          <a className="skip-link" href="#konten">
            Langsung ke konten
          </a>
          <ScrollChoreography />
          <Header auth={auth} notifications={headerNotifications} />
          <SidebarRail auth={auth} />
          <div className="app-workspace">
            <div id="konten" tabIndex={-1}>
              {children}
            </div>
            <footer className="global-footer">
              <div className="shell footer-inner">
                <div className="footer-brand">
                  <Brand />
                  <p>Purwarupa layanan perizinan UMKM untuk tata kelola yang transparan (SDG 16).</p>
                </div>
                <nav className="footer-links" aria-labelledby="footer-links-title">
                  <p className="footer-heading" id="footer-links-title">
                    Jelajahi
                  </p>
                  <Link href="/layanan">Direktori layanan</Link>
                  <Link href="/verifikasi">Periksa dokumen</Link>
                  <Link href="/pendampingan">Pendampingan</Link>
                </nav>
                <div className="footer-note">
                  <p className="footer-heading">Catatan</p>
                  <p>Izin dan sertifikat resmi tetap diterbitkan oleh instansi berwenang.</p>
                </div>
              </div>
              <div className="shell footer-bottom">
                <p>© {new Date().getFullYear()} Balesema · Desa layanan UMKM Semarang</p>
                <p>5 Instansi Pemerintah · 7 Gedung Layanan</p>
              </div>
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
