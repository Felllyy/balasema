import { auditActionLabel } from "@/lib/platform/audit-labels";
import { ApplicationStatusBadge, formatDateTime } from "@/components/platform/SharedUI";
import styles from "@/components/platform/platform.module.css";
import { loadInstitutionDashboard } from "@/controllers/InstitutionDashboard";
import { unifiedLogoutAction } from "@/lib/auth/actions";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import { adminLogoutAction } from "@/lib/platform/actions";
import {
  applicationStatusLabels,
  institutions,
  isInstitutionId,
  riskLevelLabels,
} from "@/lib/platform/institutions";
import {
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileCheck2,
  Landmark,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = {
  params: Promise<{ institution: string }>;
  searchParams: Promise<{ status?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { institution } = await params;
  if (!isInstitutionId(institution)) return { title: "Instansi tidak ditemukan" };
  return {
    title: `Dasbor Admin · ${institutions[institution].shortName}`,
    robots: { index: false, follow: false },
  };
}

export default async function InstitutionDashboardPage(
  props: Parameters<typeof loadInstitutionDashboard>[0],
) {
  const model = await loadInstitutionDashboard(props);
  if (model.screen === "restricted") {
    const { institution, auth, inst, ownInst } = model;
    return (
      <main className={styles.page}>
        <section className={`${styles.card} ${styles.statePanel}`}>
          <ShieldAlert size={42} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            className={styles.stateTitle}
          >
            Akses Instansi Ditolak
          </h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            Anda masuk sebagai{" "}
            <strong>{ownInst ? `administrator ${ownInst.shortName}` : roleBadgeLabel(auth)}</strong> (@
            {auth.username}). Berdasarkan kontrol akses berbasis kewenangan (RBAC), Anda tidak dapat mengakses
            dasbor internal <strong>{inst.shortName}</strong>.
          </p>
          <div
            style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", marginTop: 18 }}
          >
            <Link href={homePathForAuth(auth)} className={styles.primary}>
              {ownInst ? `Kembali ke Dasbor ${ownInst.shortName}` : "Kembali ke Workspace Anda"}
            </Link>
            <form action={adminLogoutAction}>
              <input type="hidden" name="switchInstitutionId" value={institution} />
              <button type="submit" className={styles.secondary}>
                Keluar & Login sebagai {inst.shortName}
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }
  const { institution, query, inst, actor, data } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        {actor.isSuperAdmin ? (
          <Link href="/admin/super">Super Admin</Link>
        ) : (
          <Link href="/admin">Portal Instansi</Link>
        )}
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{inst.shortName}</span>
      </nav>

      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} />{" "}
            {actor.isSuperAdmin
              ? `MODE SUPER ADMIN · ${inst.code}`
              : `${inst.code} · ${actor.admin.name} (${actor.admin.title})`}
          </span>
          <h1>Dasbor {inst.shortName}.</h1>
          <p>{inst.name}. Verifikasi berkas, tindak lanjut lintas instansi, dan penerbitan dokumen resmi.</p>
        </div>
        <div className={styles.heroActions}>
          <Link href={`/?lokasi=${inst.buildingId}`} className={styles.secondary}>
            <MapPin size={15} /> Jelajahi Desa 3D
          </Link>
          <form action={unifiedLogoutAction}>
            <button type="submit" className={styles.secondary}>
              <LogOut size={15} /> Keluar
            </button>
          </form>
        </div>
      </header>

      <section className={styles.statsGrid} aria-label="Statistik permohonan instansi">
        <div className={styles.statCard}>
          <small>Total Permohonan</small>
          <strong>{data.stats.total}</strong>
        </div>
        <div className={styles.statCard} data-tone={data.stats.pendingVerification > 0 ? "warn" : undefined}>
          <small>Menunggu Verifikasi</small>
          <strong>{data.stats.pendingVerification}</strong>
        </div>
        <div className={styles.statCard} data-tone="ok">
          <small>Disetujui / Terbit</small>
          <strong>{data.stats.approved}</strong>
        </div>
        <div className={styles.statCard} data-tone={data.stats.rejected > 0 ? "danger" : undefined}>
          <small>Ditolak</small>
          <strong>{data.stats.rejected}</strong>
        </div>
        <div className={styles.statCard} data-tone={data.stats.revision > 0 ? "warn" : undefined}>
          <small>Permintaan Revisi</small>
          <strong>{data.stats.revision}</strong>
        </div>
      </section>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>
              <ClipboardList size={19} /> Manajemen Permohonan ({data.applications.length})
            </h2>
            <span
              className={styles.queueBadge}
              data-urgent={data.stats.documentsToReview > 0}
            >
              <FileCheck2 size={13} aria-hidden="true" />
              {data.stats.documentsToReview} berkas menunggu verifikasi
            </span>
          </div>

          <div className={styles.filterBar} role="navigation" aria-label="Filter status permohonan">
            <Link href={`/admin/${institution}`} className={styles.filterChip} data-active={!query.status}>
              Semua
            </Link>
            {(
              [
                "diajukan",
                "ditinjau",
                "diteruskan",
                "perlu_revisi",
                "diajukan_ulang",
                "disetujui",
                "terbit",
                "ditolak",
              ] as const
            ).map((st) => (
              <Link
                key={st}
                href={`/admin/${institution}?status=${st}`}
                className={styles.filterChip}
                data-active={query.status === st}
              >
                {applicationStatusLabels[st]}
              </Link>
            ))}
          </div>

          {data.applications.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>ID & Tanggal</th>
                    <th>Pemohon & Usaha</th>
                    <th>Jenis Layanan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.applications.map((app) => {
                    const isAssignedHere = app.currentInstitutionId === institution;
                    return (
                      <tr key={app.id}>
                        <td>
                          <div className={styles.mono}>{app.id}</div>
                          <div className={styles.cellMeta} style={{ whiteSpace: "nowrap" }}>
                            {formatDateTime(app.submittedAt)}
                          </div>
                          {!isAssignedHere && (
                            <div className={styles.cellMeta}>
                              Di: {institutions[app.currentInstitutionId].shortName}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className={styles.cellTitle}>{app.ownerName}</div>
                          <div className={styles.cellMeta}>
                            {app.businessName} · KBLI {app.kbliCode} ({riskLevelLabels[app.riskLevel]})
                          </div>
                        </td>
                        <td>
                          <div className={styles.cellTitle}>{app.title}</div>
                          <div className={styles.cellMeta}>
                            {app.totalDocsCount} berkas ({app.pendingDocsCount} belum diverifikasi)
                          </div>
                        </td>
                        <td data-label="Status">
                          <ApplicationStatusBadge status={app.status} />
                        </td>
                        <td data-action>
                          <Link
                            href={`/admin/${institution}/permohonan/${app.id}`}
                            className={isAssignedHere ? styles.primary : styles.secondary}
                            style={{ minHeight: 32, padding: "5px 11px", fontSize: 12, whiteSpace: "nowrap" }}
                          >
                            {isAssignedHere ? "Proses" : "Riwayat"} <ArrowRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.empty}>
              <ClipboardList size={28} strokeWidth={1.5} />
              <strong>Tidak ada permohonan pada filter ini</strong>
              <p>
                Permohonan yang diajukan warga atau diteruskan dari instansi lain akan otomatis tampil di
                sini.
              </p>
            </div>
          )}
        </section>

        <aside>
          <section className={styles.cardMuted}>
            <div className={styles.cardHeader} style={{ marginBottom: 14 }}>
              <h2>
                <Landmark size={18} /> Profil Instansi
              </h2>
            </div>

            <div className={styles.asideProfileHead}>
              <span
                className={styles.asideAvatar}
                style={{ backgroundColor: inst.color, color: "#ffffff", borderColor: "transparent" }}
                aria-hidden="true"
              >
                <Landmark size={17} />
              </span>
              <div className={styles.asideProfileInfo}>
                <strong>{inst.shortName}</strong>
                <span>{inst.name}</span>
              </div>
            </div>

            <dl className={styles.metaGrid2}>
              <div>
                <dt>Administrator Aktif</dt>
                <dd>{actor.admin.name}</dd>
              </div>
              <div>
                <dt>Akun Petugas</dt>
                <dd className={styles.mono}>@{actor.admin.username}</dd>
              </div>
              <div className={styles.metaSpanFull}>
                <dt>Jam Layanan</dt>
                <dd style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Clock size={13} aria-hidden="true" style={{ color: "var(--muted)", flexShrink: 0 }} />
                  {inst.serviceHours}
                </dd>
              </div>
              <div className={styles.metaSpanFull}>
                <dt>Alamat & Kontak</dt>
                <dd>
                  {inst.address} · {inst.phone}
                </dd>
              </div>
            </dl>
          </section>

          <section className={`${styles.card} ${styles.notifWidget}`}>
            <div className={styles.notifWidgetHead}>
              <div className={styles.notifWidgetTitleWrap}>
                <h2>Riwayat Aktivitas Instansi</h2>
              </div>
            </div>
            {data.auditLogs.length ? (
              <ul className={`${styles.activityFeed} ${styles.scrollFeed}`}>
                {data.auditLogs.slice(0, 10).map((log) => (
                  <li key={log.id} className={styles.activityRow}>
                    <span className={styles.activityIcon} aria-hidden="true">
                      <ClipboardCheck size={15} />
                    </span>
                    <div className={styles.activityContent}>
                      <strong>{auditActionLabel(log.action)}</strong>
                      <span>
                        {log.actorName} · <code className={styles.mono}>{log.targetId}</code>
                      </span>
                      <time>{formatDateTime(log.createdAt)}</time>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.lead} style={{ padding: "8px 20px 18px", marginBottom: 0 }}>
                Belum ada catatan aktivitas.
              </p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
