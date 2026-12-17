import styles from "@/components/platform/platform.module.css";
import { loadAdminPortalIndex } from "@/controllers/AdminPortalIndex";
import { canManageInstitution, homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import { institutionList } from "@/lib/platform/institutions";
import { getInstitutionMapTotals } from "@/lib/platform/store";
import { ArrowRight, ChevronRight, Landmark, Lock, MapPin, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Portal Admin Instansi",
  description:
    "Pilih instansi pemerintah CIVITOWN untuk masuk ke dasbor verifikasi dan pemrosesan perizinan sesuai kewenangan.",
};
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminPortalIndexPage() {
  const model = await loadAdminPortalIndex();
  if (model.screen === "restricted") {
    const { auth } = model;
    return (
      <main className={styles.page}>
        <section className={styles.card} style={{ maxWidth: 640, margin: "40px auto", textAlign: "center" }}>
          <ShieldAlert size={42} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: 38,
              color: "#183e31",
              fontWeight: 400,
            }}
          >
            Akses Portal Instansi Ditolak
          </h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            Anda masuk sebagai <strong>{roleBadgeLabel(auth)}</strong> (@{auth.username}). Portal administrasi
            instansi hanya diperuntukkan bagi Admin Instansi dan Super Admin CIVITOWN.
          </p>
          <div
            style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", marginTop: 18 }}
          >
            <Link href={homePathForAuth(auth)} className={styles.primary}>
              Kembali ke Workspace Anda
            </Link>
            <Link href="/" className={styles.secondary}>
              Jelajahi Desa 3D
            </Link>
          </div>
        </section>
      </main>
    );
  }
  const { auth, mapStats } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Portal Admin Instansi</span>
      </nav>

      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} /> {roleBadgeLabel(auth)} · Kontrol Akses Berbasis Instansi (RBAC)
          </span>
          <h1>Portal Instansi Pemerintah.</h1>
          <p>
            {auth.role === "super_admin"
              ? "Anda masuk sebagai Super Admin dengan kewenangan penuh untuk memantau dan mengelola seluruh 5 instansi."
              : `Anda masuk sebagai Admin ${auth.institutionShortName}. Hanya instansi dalam kewenangan Anda yang terbuka untuk pengelolaan.`}
          </p>
        </div>
        <Link href={homePathForAuth(auth)} className={styles.primary}>
          {auth.role === "super_admin" ? "Dasbor Super Admin" : `Dasbor ${auth.institutionShortName}`}{" "}
          <ArrowRight size={15} />
        </Link>
      </header>

      <section className={styles.gridCards} aria-label="Daftar instansi pemerintah">
        {institutionList.map((inst) => {
          const stat = getInstitutionMapTotals(mapStats, inst.id);
          const allowed = canManageInstitution(auth, inst.id);
          return (
            <article
              key={inst.id}
              className={styles.instCard}
              style={!allowed ? { opacity: 0.78, background: "#f5f7f3" } : undefined}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}
              >
                <span
                  className={styles.instChip}
                  style={{ backgroundColor: allowed ? inst.color : "#73827a" }}
                >
                  {allowed ? <Landmark size={12} /> : <Lock size={12} />} {inst.code}
                </span>
                <Image
                  src={`/world/${inst.buildingId}.webp`}
                  alt=""
                  width={76}
                  height={54}
                  style={{ objectFit: "contain", filter: allowed ? undefined : "grayscale(65%)" }}
                />
              </div>
              <h2 style={{ fontSize: 19, color: "#183e31", lineHeight: 1.2 }}>{inst.shortName}</h2>
              <p style={{ fontSize: 12.5, fontWeight: 600, color: "#4b6254" }}>{inst.name}</p>
              <p style={{ fontSize: 13, color: "#52645a", lineHeight: 1.5 }}>{inst.description}</p>

              {allowed ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
                  <div
                    style={{
                      background: "#f2f6eb",
                      border: "1px solid #d5e0cd",
                      borderRadius: 9,
                      padding: "8px 10px",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: 18,
                        fontFamily: "ui-monospace, monospace",
                        color: "#183e31",
                      }}
                    >
                      {String(stat?.pendingApplications ?? 0).padStart(2, "0")}
                    </strong>
                    <span style={{ fontSize: 12, color: "#52645a" }}>Menunggu</span>
                  </div>
                  <div
                    style={{
                      background: "#f2f6eb",
                      border: "1px solid #d5e0cd",
                      borderRadius: 9,
                      padding: "8px 10px",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: 18,
                        fontFamily: "ui-monospace, monospace",
                        color: "#183e31",
                      }}
                    >
                      {String(stat?.documentsToReview ?? 0).padStart(2, "0")}
                    </strong>
                    <span style={{ fontSize: 12, color: "#52645a" }}>Berkas verifikasi</span>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: "#f3efe4",
                    border: "1px solid #d9ceb5",
                    borderRadius: 9,
                    padding: "8px 10px",
                    fontSize: 12,
                    color: "#5b4a28",
                    marginTop: 4,
                  }}
                >
                  Terkunci — berada di luar kewenangan {auth.institutionShortName}.
                </div>
              )}

              <div style={{ fontSize: 12, color: "#566a5e", marginTop: 2 }}>
                {inst.phone} · {inst.serviceHours}
              </div>

              <div style={{ marginTop: "auto", paddingTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {allowed ? (
                  <Link href={`/admin/${inst.id}`} className={styles.primary} style={{ flex: 1 }}>
                    Buka Dasbor <ArrowRight size={14} />
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className={styles.secondary}
                    style={{ flex: 1, opacity: 0.7, cursor: "not-allowed" }}
                  >
                    <Lock size={14} /> Akses Terkunci
                  </button>
                )}
                <Link
                  href={`/?lokasi=${inst.buildingId}`}
                  className={styles.secondary}
                  aria-label={`Lihat ${inst.shortName} di peta desa`}
                  title="Lihat di peta desa"
                  style={{ paddingInline: 11 }}
                >
                  <MapPin size={15} />
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
