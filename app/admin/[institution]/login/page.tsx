import { AdminLoginForm } from "@/components/platform/AdminForms";
import styles from "@/components/platform/platform.module.css";
import { loadInstitutionAdminLogin } from "@/controllers/InstitutionAdminLogin";
import { roleBadgeLabel } from "@/lib/auth/types";
import { institutions, isInstitutionId } from "@/lib/platform/institutions";
import { ChevronRight, Landmark, MapPin, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = { params: Promise<{ institution: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { institution } = await params;
  if (!isInstitutionId(institution)) return { title: "Instansi tidak ditemukan" };
  return {
    title: `Admin Login · ${institutions[institution].shortName}`,
    robots: { index: false, follow: false },
  };
}

export default async function InstitutionAdminLoginPage(
  props: Parameters<typeof loadInstitutionAdminLogin>[0],
) {
  const model = await loadInstitutionAdminLogin(props);
  const { institution, auth, inst } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href="/admin">Portal Instansi</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Login {inst.shortName}</span>
      </nav>

      <div
        style={{
          maxWidth: 940,
          margin: "28px auto 0",
          background: "#fffef9",
          border: "1px solid #d8ded1",
          borderRadius: 22,
          padding: 8,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 8,
        }}
      >
        <aside
          style={{
            background: "#1c4334",
            color: "#fffdf3",
            borderRadius: 16,
            padding: "28px 26px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          <div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "4px 10px",
                borderRadius: 99,
                background: inst.color,
                color: "#fff",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: ".06em",
              }}
            >
              <Landmark size={13} /> {inst.code} · PORTAL ADMINISTRATOR
            </span>
            <h2
              style={{
                fontFamily: "var(--font-display, Georgia, serif)",
                fontWeight: 400,
                fontSize: "clamp(30px, 3.3vw, 42px)",
                lineHeight: 1.04,
                color: "#fffdf3",
                marginTop: 16,
              }}
            >
              {inst.shortName}
            </h2>
            <p style={{ fontSize: 13.5, color: "#dce6d5", lineHeight: 1.55, marginTop: 10 }}>
              {inst.name}. {inst.description}
            </p>
          </div>

          <div style={{ display: "grid", placeItems: "center", padding: "6px 0" }}>
            <Image
              src={`/world/${inst.buildingId}.webp`}
              alt={`Gedung ${inst.shortName}`}
              width={210}
              height={150}
              style={{ objectFit: "contain", filter: "drop-shadow(0 12px 18px rgba(0,0,0,.28))" }}
            />
          </div>

          <div
            style={{
              fontSize: 12,
              color: "#cad8c5",
              lineHeight: 1.55,
              borderTop: "1px solid rgba(255,255,255,.14)",
              paddingTop: 14,
            }}
          >
            <div>{inst.address}</div>
            <div>
              {inst.phone} · {inst.email}
            </div>
            <div>{inst.serviceHours}</div>
          </div>
        </aside>

        <section style={{ padding: "clamp(22px, 3.8vw, 44px)", alignSelf: "center" }}>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} /> Autentikasi Instansi Terisolasi
          </span>
          <h1
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontWeight: 400,
              fontSize: "clamp(32px, 3.6vw, 46px)",
              lineHeight: 1.05,
              color: "#183e31",
              marginBottom: 10,
            }}
          >
            Login Admin {inst.shortName}
          </h1>
          <p className={styles.lead}>
            Masuk menggunakan akun administrator khusus <strong>{inst.shortName}</strong> untuk memverifikasi
            berkas dan memproses permohonan.
          </p>

          {auth && (
            <div className={styles.alertInfo}>
              <span>
                Anda sedang masuk sebagai <strong>{roleBadgeLabel(auth)}</strong> (@{auth.username}). Masuk di
                halaman ini akan mengganti sesi Anda ke <strong>{inst.shortName}</strong>.
              </span>
            </div>
          )}

          <AdminLoginForm institutionId={institution} placeholderUsername={inst.defaultAdminUsername} />

          <div
            style={{
              marginTop: 20,
              paddingTop: 14,
              borderTop: "1px solid #e2e8dd",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 12.5,
            }}
          >
            <Link
              href={`/masuk?peran=admin&instansi=${institution}`}
              style={{ color: "#214f3e", fontWeight: 650 }}
            >
              ← Portal Masuk Terpadu
            </Link>
            <Link
              href="/layanan"
              style={{ color: "#52645a", display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              <MapPin size={13} /> Direktori layanan
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
