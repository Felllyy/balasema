import { auditActionLabel, auditActorLabel } from "@/lib/platform/audit-labels";
import { ApplicationStatusBadge, formatDateTime } from "@/components/platform/SharedUI";
import styles from "@/components/platform/platform.module.css";
import { loadSuperAdminDashboard } from "@/controllers/SuperAdminDashboard";
import { unifiedLogoutAction } from "@/lib/auth/actions";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import { institutionList, institutions, riskLevelLabels } from "@/lib/platform/institutions";
import { getInstitutionMapTotals } from "@/lib/platform/store";
import {
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Compass,
  History,
  Landmark,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dasbor Super Admin",
  description:
    "Pusat kendali lintas 5 instansi pemerintah, pemantauan antrean perizinan, dan audit sistem CIVITOWN.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function SuperAdminDashboardPage() {
  const model = await loadSuperAdminDashboard();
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
            Akses Ditolak
          </h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            Anda saat ini masuk sebagai <strong>{roleBadgeLabel(auth)}</strong> (@{auth.username}). Dasbor
            Super Admin hanya dapat diakses oleh akun dengan kewenangan Super Admin CIVITOWN.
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
  const { auth, data } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Dasbor Super Admin</span>
      </nav>

      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} /> SUPER ADMIN · {auth.name} (@{auth.username})
          </span>
          <h1>Kendali Lintas Instansi.</h1>
          <p>
            Pengawasan terpadu 5 instansi pemerintah CIVITOWN, pemantauan antrean perizinan UMKM, dan jejak
            audit keamanan sistem.
          </p>
        </div>
        <div className={styles.heroActions}>
          <Link href="/" className={styles.primary}>
            <Compass size={15} /> Jelajahi Desa 3D
          </Link>
          <form action={unifiedLogoutAction}>
            <button type="submit" className={styles.secondary}>
              <LogOut size={15} /> Keluar
            </button>
          </form>
        </div>
      </header>

      <section className={styles.statsGrid} aria-label="Ringkasan global platform CIVITOWN">
        <div className={styles.statCard}>
          <small>Total Permohonan</small>
          <strong>{data.counts.totalApplications}</strong>
        </div>
        <div className={styles.statCard} data-tone={data.counts.pending > 0 ? "warn" : undefined}>
          <small>Sedang Diproses</small>
          <strong>{data.counts.pending}</strong>
        </div>
        <div className={styles.statCard} data-tone={data.counts.revision > 0 ? "warn" : undefined}>
          <small>Perlu Revisi</small>
          <strong>{data.counts.revision}</strong>
        </div>
        <div className={styles.statCard} data-tone="ok">
          <small>Dokumen Terbit</small>
          <strong>{data.counts.issued}</strong>
        </div>
        <div className={styles.statCard}>
          <small>Pelaku UMKM / Usaha</small>
          <strong>
            {data.counts.totalUsers} / {data.counts.totalBusinesses}
          </strong>
        </div>
      </section>

      <section style={{ marginBottom: 26 }} aria-label="Ringkasan lima instansi pemerintah">
        <div className={styles.cardHeader} style={{ marginBottom: 14 }}>
          <h2
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: 30,
              fontWeight: 400,
              color: "#183e31",
            }}
          >
            Lima Instansi Aktif
          </h2>
          <Link href="/admin" className={styles.secondary} style={{ minHeight: 34, fontSize: 12 }}>
            Portal Instansi <ArrowRight size={14} />
          </Link>
        </div>
        <div className={styles.gridCards}>
          {institutionList.map((inst) => {
            const stat = getInstitutionMapTotals(data.mapStats, inst.id);
            return (
              <article key={inst.id} className={styles.instCard}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}
                >
                  <span className={styles.instChip} style={{ backgroundColor: inst.color }}>
                    <Landmark size={12} /> {inst.code}
                  </span>
                  <Image
                    src={`/world/${inst.buildingId}.webp`}
                    alt=""
                    width={72}
                    height={50}
                    style={{ objectFit: "contain" }}
                  />
                </div>
                <h3 style={{ fontSize: 18, color: "#183e31", lineHeight: 1.2 }}>{inst.shortName}</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
                  <div
                    style={{
                      background: "#f2f6eb",
                      border: "1px solid #d5e0cd",
                      borderRadius: 9,
                      padding: "7px 10px",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: 17,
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
                      padding: "7px 10px",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: 17,
                        fontFamily: "ui-monospace, monospace",
                        color: "#183e31",
                      }}
                    >
                      {String(stat?.documentsToReview ?? 0).padStart(2, "0")}
                    </strong>
                    <span style={{ fontSize: 12, color: "#52645a" }}>Berkas</span>
                  </div>
                </div>
                <div style={{ marginTop: "auto", paddingTop: 10, display: "flex", gap: 8 }}>
                  <Link
                    href={`/admin/${inst.id}`}
                    className={styles.primary}
                    style={{ flex: 1, minHeight: 36, fontSize: 12.5 }}
                  >
                    Kelola Dasbor <ArrowRight size={14} />
                  </Link>
                  <Link
                    href={`/?lokasi=${inst.buildingId}`}
                    className={styles.secondary}
                    aria-label={`Fokus ${inst.shortName} di peta 3D`}
                    title="Lihat di desa 3D"
                    style={{ minHeight: 36, paddingInline: 10 }}
                  >
                    <MapPin size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>
              <ClipboardList size={19} /> Permohonan Lintas Instansi ({data.applications.length})
            </h2>
          </div>
          {data.applications.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>ID & Layanan</th>
                    <th>Pemohon & Usaha</th>
                    <th>Instansi Aktif</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.applications.slice(0, 20).map((app) => (
                    <tr key={app.id}>
                      <td>
                        <div className={styles.mono}>{app.id}</div>
                        <div style={{ fontWeight: 620, marginTop: 2 }}>{app.title}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 620, color: "#183e31" }}>{app.ownerName}</div>
                        <div style={{ fontSize: 12, color: "#52645a" }}>
                          {app.businessName} · KBLI {app.kbliCode} ({riskLevelLabels[app.riskLevel]})
                        </div>
                      </td>
                      <td data-label="Instansi">{institutions[app.currentInstitutionId].shortName}</td>
                      <td data-label="Status">
                        <ApplicationStatusBadge status={app.status} />
                      </td>
                      <td data-action>
                        <Link
                          href={`/admin/${app.currentInstitutionId}/permohonan/${app.id}`}
                          className={styles.secondary}
                          style={{ minHeight: 32, padding: "5px 10px", fontSize: 12, whiteSpace: "nowrap" }}
                        >
                          Tinjau <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.empty}>
              <ClipboardList size={28} strokeWidth={1.5} />
              <strong>Belum ada permohonan</strong>
              <p>Permohonan yang diajukan pelaku UMKM akan terpantau otomatis di sini.</p>
            </div>
          )}
        </section>

        <aside>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <History size={18} /> Riwayat Audit
              </h2>
            </div>
            {data.auditLogs.length ? (
              <div className={styles.notifList}>
                {data.auditLogs.slice(0, 12).map((log) => (
                  <div key={log.id} className={styles.notifItem} style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}>
                      <strong style={{ color: "#183e31" }}>{auditActionLabel(log.action)}</strong>
                      <span style={{ color: "#607367" }}>{formatDateTime(log.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#52645a", marginTop: 3 }}>
                      {log.actorName} ({auditActorLabel(log.actorType)})
                      {log.institutionId ? ` · ${institutions[log.institutionId].shortName}` : ""} ·{" "}
                      <span className={styles.mono}>{log.targetId}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.lead} style={{ marginBottom: 0 }}>
                Belum ada catatan audit.
              </p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
