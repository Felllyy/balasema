import BusinessOverview from "@/components/platform/BusinessOverview";
import BusinessForm from "@/components/platform/BusinessForm";
import BusinessRegistryCard from "@/components/platform/BusinessRegistryCard";
import NotificationRowLink from "@/components/platform/NotificationRowLink";
import {
  ApplicationStatusBadge,
  DocumentStatusBadge,
  formatDateOnly,
  formatDateTime,
} from "@/components/platform/SharedUI";
import styles from "@/components/platform/platform.module.css";
import { loadCitizenDashboard } from "@/controllers/CitizenDashboard";
import { services } from "@/data/catalog";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import { markNotificationsReadAction } from "@/lib/platform/actions";
import { businessScaleLabels, institutions, riskLevelLabels } from "@/lib/platform/institutions";
import type { NotificationRecord } from "@/lib/platform/records";
import { formatBytes } from "@/lib/platform/upload-rules";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  Check,
  CheckCheck,
  ChevronRight,
  Download,
  ExternalLink,
  FileBadge2,
  FileCheck2,
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  Radar,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dasbor UMKM",
  description:
    "Kelola profil UMKM, ajukan perizinan berusaha, lacak progres verifikasi instansi, dan unduh dokumen terbit.",
};
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function renderNotifIcon(kind: NotificationRecord["kind"]) {
  switch (kind) {
    case "revisi":
      return <AlertCircle size={16} strokeWidth={2} />;
    case "diteruskan":
      return <Send size={15} strokeWidth={2} />;
    case "terbit":
      return <FileCheck2 size={16} strokeWidth={2} />;
    case "verifikasi":
      return <ShieldCheck size={16} strokeWidth={2} />;
    case "baru":
      return <FilePlus2 size={15} strokeWidth={2} />;
    default:
      return <Bell size={15} strokeWidth={2} />;
  }
}

export default async function CitizenDashboardPage(props: Parameters<typeof loadCitizenDashboard>[0]) {
  const model = await loadCitizenDashboard(props);
  if (model.screen === "restricted") {
    const { auth } = model;
    return (
      <main className={styles.page}>
        <section className={`${styles.card} ${styles.statePanel}`}>
          <ShieldAlert size={42} color="#214f3e" style={{ margin: "0 auto 12px" }} />
          <h1 className={styles.stateTitle}>Dasbor Khusus Pelaku UMKM</h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            Anda sedang masuk sebagai <strong>{roleBadgeLabel(auth)}</strong> (@{auth.username}). Dasbor UMKM
            diperuntukkan bagi masyarakat/pelaku usaha. Gunakan workspace instansi Anda untuk memproses
            permohonan.
          </p>
          <div
            style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", marginTop: 18 }}
          >
            <Link href={homePathForAuth(auth)} className={styles.primary}>
              Kembali ke Dasbor Anda
            </Link>
            <Link href="/" className={styles.secondary}>
              Jelajahi Desa 3D
            </Link>
          </div>
        </section>
      </main>
    );
  }
  const { account, activeTab, data } = model;
  const businessNames = new Map(data.applications.map((app) => [app.id, app.businessName]));
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Dasbor UMKM</span>
      </nav>

      <header className={styles.hero} data-animate="mask" data-delay="0">
        <div>
          <span className={styles.eyebrow}>
            <LayoutDashboard size={14} /> Dasbor Pelaku UMKM · @{account.username}
          </span>
          <h1>Halo, {account.name}.</h1>
          <p>Kelola usaha, pantau permohonan, dan unduh dokumen Anda.</p>
        </div>
        <div className={styles.heroActions}>
          <Link href="/layanan" className={styles.primary}>
            <FilePlus2 size={16} /> Ajukan izin baru
          </Link>
          <Link href="/pendampingan" className={styles.secondary}>
            Ruang pendampingan
          </Link>
        </div>
      </header>

      {/* Section Navigation Tabs */}
      <nav className={styles.tabs} aria-label="Menu Dasbor UMKM">
        <Link href="/dasbor?tab=ringkasan" className={styles.tab} data-active={activeTab === "ringkasan"}>
          <LayoutDashboard size={15} /> Ringkasan
        </Link>
        <Link href="/dasbor?tab=usaha" className={styles.tab} data-active={activeTab === "usaha"}>
          <BriefcaseBusiness size={15} /> Usaha Saya
          <span className={styles.tabCount}>{data.businesses.length}</span>
        </Link>
        <Link href="/dasbor?tab=layanan" className={styles.tab} data-active={activeTab === "layanan"}>
          <FileCheck2 size={15} /> Layanan Perizinan
        </Link>
        <Link href="/dasbor?tab=pelacakan" className={styles.tab} data-active={activeTab === "pelacakan"}>
          <Radar size={15} /> Pelacakan Permohonan
          <span className={styles.tabCount}>{data.applications.length}</span>
        </Link>
        <Link href="/dasbor?tab=dokumen" className={styles.tab} data-active={activeTab === "dokumen"}>
          <FolderOpen size={15} /> Pusat Dokumen
          <span className={styles.tabCount}>{data.issuedDocuments.length + data.documents.length}</span>
        </Link>
        <Link href="/dasbor?tab=notifikasi" className={styles.tab} data-active={activeTab === "notifikasi"}>
          <Bell size={15} /> Notifikasi
          {data.counts.unreadNotifications > 0 && (
            <span className={`${styles.tabCount} ${styles.tabCountAlert}`}>
              {data.counts.unreadNotifications}
            </span>
          )}
        </Link>
      </nav>

      {/* TAB: RINGKASAN (OVERVIEW) */}
      {activeTab === "ringkasan" && (
        <>
          <BusinessOverview
            businesses={data.businesses}
            applications={data.applications.map(({ businessId, id, title, status }) => ({
              businessId,
              id,
              title,
              status,
            }))}
          />
          <h2 className={styles.summaryTitle}>Aktivitas semua usaha</h2>
          <section className={styles.statsGrid} aria-label="Ringkasan status permohonan">
            <div className={styles.statCard} data-animate="card" data-delay="0">
              <small>Total Permohonan</small>
              <strong>{data.counts.total}</strong>
            </div>
            <div className={styles.statCard} data-animate="card" data-delay="45">
              <small>Menunggu Verifikasi</small>
              <strong>{data.counts.pending}</strong>
            </div>
            <div className={styles.statCard} data-animate="card" data-delay="90">
              <small>Dalam Proses</small>
              <strong>{data.counts.inProgress}</strong>
            </div>
            <div className={styles.statCard} data-tone="ok" data-animate="card" data-delay="135">
              <small>Disetujui / Terbit</small>
              <strong>{data.counts.approved}</strong>
            </div>
            <div
              className={styles.statCard}
              data-tone={data.counts.revision > 0 ? "warn" : undefined}
              data-animate="card"
              data-delay="180"
            >
              <small>Perlu Revisi</small>
              <strong>{data.counts.revision}</strong>
            </div>
          </section>
          <section className={styles.card} data-animate="rise">
            <div className={styles.cardHeader}>
              <h2>
                <Radar size={19} /> Permohonan Terbaru
              </h2>
              <Link
                href="/dasbor?tab=pelacakan"
                className={styles.secondary}
                style={{ minHeight: 34, fontSize: 12 }}
              >
                Lihat semua <ArrowRight size={14} />
              </Link>
            </div>
            {data.applications.length ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID & Layanan</th>
                      <th>Usaha</th>
                      <th>Instansi Aktif</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.applications.slice(0, 4).map((app) => (
                      <tr key={app.id}>
                        <td>
                          <div className={styles.mono}>{app.id}</div>
                          <div style={{ fontWeight: 620, marginTop: 2 }}>{app.title}</div>
                          <small>{formatDateTime(app.updatedAt)}</small>
                        </td>
                        <td data-label="Usaha">{app.businessName}</td>
                        <td data-label="Instansi">{institutions[app.currentInstitutionId].shortName}</td>
                        <td data-label="Status">
                          <ApplicationStatusBadge status={app.status} />
                        </td>
                        <td data-action>
                          <Link
                            href={`/dasbor/permohonan/${app.id}`}
                            className={styles.secondary}
                            style={{ minHeight: 32, padding: "5px 10px", fontSize: 12 }}
                          >
                            Lacak <ArrowRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.empty}>
                <FilePlus2 size={28} strokeWidth={1.5} />
                <strong>Belum ada permohonan izin</strong>
                <p>
                  Daftarkan profil UMKM Anda lalu ajukan layanan NIB, SPP-IRT, SPPL, PBG, atau
                  pendampingan.
                </p>
                <Link href="/dasbor?tab=layanan" className={styles.primary}>
                  Mulai ajukan layanan
                </Link>
              </div>
            )}
          </section>

          <section className={styles.card} data-animate="rise" data-delay="70">
            <div className={styles.cardHeader}>
              <h2>
                <FileBadge2 size={19} /> Dokumen Resmi Terbit ({data.issuedDocuments.length})
              </h2>
              <Link
                href="/dasbor?tab=dokumen"
                className={styles.secondary}
                style={{ minHeight: 34, fontSize: 12 }}
              >
                Pusat dokumen <ArrowRight size={14} />
              </Link>
            </div>
            {data.issuedDocuments.length ? (
              data.issuedDocuments.slice(0, 4).map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong className={styles.cellTitle} style={{ fontSize: 14.5 }}>{doc.title}</strong>
                    <div>{businessNames.get(doc.applicationId)}</div>
                    <div className={styles.cellMeta} style={{ fontSize: 12.5, marginTop: 3 }}>
                      No. <span className={styles.mono}>{doc.documentNumber}</span> ·{" "}
                      {institutions[doc.institutionId].shortName} · Berlaku s.d.{" "}
                      {formatDateOnly(doc.validUntil)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <a
                      href={`/api/issued/${doc.id}?download=1`}
                      className={styles.primary}
                      style={{ minHeight: 34, fontSize: 12 }}
                    >
                      <Download size={14} /> Unduh
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <p className={styles.lead} style={{ marginBottom: 0 }}>
                Dokumen resmi atau surat rekomendasi yang telah diterbitkan instansi akan muncul di sini
                dan siap diunduh.
              </p>
            )}
          </section>
        </>
      )}

      {/* TAB: USAHA SAYA (MY BUSINESS) */}
      {activeTab === "usaha" && (
        <BusinessRegistryCard businessCount={data.businesses.length}>
          <div className={styles.bizGrid}>
            {data.businesses.map((biz) => {
              const bizDocs = data.documents.filter((d) => d.businessId === biz.id);
              return (
                <article key={biz.id} id={biz.id} className={styles.bizCard}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <span className={styles.mono} style={{ color: "var(--muted)" }}>
                        {biz.id}
                      </span>
                      <h3 className={styles.instCardTitle} style={{ marginTop: 2 }}>{biz.name}</h3>
                    </div>
                    <span className={styles.status}>{riskLevelLabels[biz.riskLevel]}</span>
                  </div>
                  <dl
                    className={styles.metaList}
                    style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", marginTop: 12 }}
                  >
                    <div>
                      <dt>Kategori</dt>
                      <dd>{biz.category}</dd>
                    </div>
                    <div>
                      <dt>Skala Usaha</dt>
                      <dd>{businessScaleLabels[biz.scale]}</dd>
                    </div>
                    <div>
                      <dt>KBLI</dt>
                      <dd>
                        {biz.kbliCode} · {biz.kbliTitle}
                      </dd>
                    </div>
                    <div>
                      <dt>Nomor NIB</dt>
                      <dd>{biz.nibNumber || "Belum tercatat"}</dd>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <dt>Lokasi Usaha</dt>
                      <dd>
                        {biz.address}
                        {biz.district ? `, ${biz.district}` : ""}
                      </dd>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <dt>Deskripsi Usaha</dt>
                      <dd style={{ fontWeight: 450, color: "var(--text-2)" }}>{biz.description}</dd>
                    </div>
                  </dl>
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: "1px solid var(--border-subtle)",
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ color: "var(--muted)" }}>{bizDocs.length} dokumen usaha terunggah</span>
                    <Link href="/dasbor?tab=layanan" className={styles.textLink}>
                      Ajukan izin untuk usaha ini →
                    </Link>
                  </div>
                  <details style={{ marginTop: 12 }}>
                    <summary
                      style={{ cursor: "pointer", fontSize: 12.5, fontWeight: 650, color: "var(--action)" }}
                    >
                      Ubah profil usaha ini
                    </summary>
                    <div style={{ marginTop: 12 }}>
                      <BusinessForm business={biz} submitLabel="Perbarui profil usaha" />
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        </BusinessRegistryCard>
      )}

      {/* TAB: LAYANAN PERIZINAN (LICENSING SERVICES) */}
      {activeTab === "layanan" && (
        <section>
          <div className={styles.gridCards7}>
            {services.map((svc) => {
              const inst = institutions[svc.institutionId];
              return (
                <article key={svc.id} className={styles.instCard}>
                  <span className={styles.instChip} style={{ backgroundColor: inst.color }}>
                    {inst.shortName}
                  </span>
                  <h2 className={styles.instCardTitle}>{svc.title}</h2>
                  <p className={styles.instCardDesc}>{svc.summary}</p>
                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10, marginTop: 4 }}>
                    <strong
                      style={{
                        fontSize: 11.5,
                        color: "var(--muted)",
                        textTransform: "uppercase",
                        letterSpacing: ".06em",
                      }}
                    >
                      Daftar Dokumen Wajib
                    </strong>
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: "7px 0 0",
                        display: "grid",
                        gap: 5,
                        fontSize: 12.5,
                        color: "var(--text-2)",
                      }}
                    >
                      {svc.requiredDocuments.map((d) => (
                        <li key={d.code} style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                          <Check size={14} style={{ flexShrink: 0, marginTop: 2, color: inst.color }} />
                          <span>
                            {d.label}
                            {d.required ? "" : " (Opsional)"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div
                    style={{ marginTop: "auto", paddingTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}
                  >
                    <Link href={svc.actions.apply} className={styles.primary} style={{ flex: 1 }}>
                      Mulai pengajuan <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: PELACAKAN PERMOHONAN (APPLICATION TRACKING) */}
      {activeTab === "pelacakan" && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>
              <Radar size={19} /> Pelacakan Permohonan ({data.applications.length})
            </h2>
            <Link
              href="/dasbor?tab=layanan"
              className={styles.primary}
              style={{ minHeight: 36, fontSize: 12.5 }}
            >
              <FilePlus2 size={15} /> Permohonan baru
            </Link>
          </div>
          {data.applications.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>ID Permohonan</th>
                    <th>Layanan & Usaha</th>
                    <th>Tanggal Ajuan</th>
                    <th>Instansi Penanggung Jawab</th>
                    <th>Tahap</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.applications.map((app) => (
                    <tr key={app.id}>
                      <td className={styles.mono}>{app.id}</td>
                      <td>
                        <div className={styles.cellTitle}>{app.title}</div>
                        <div className={styles.cellMeta}>
                          {app.businessName} · KBLI {app.kbliCode}
                        </div>
                      </td>
                      <td data-label="Diajukan" style={{ whiteSpace: "nowrap" }}>
                        {formatDateTime(app.submittedAt)}
                      </td>
                      <td data-label="Instansi">{institutions[app.currentInstitutionId].shortName}</td>
                      <td data-label="Tahap" className={styles.mono}>
                        {app.currentStageOrder}/{app.totalStages}
                      </td>
                      <td data-label="Status">
                        <ApplicationStatusBadge status={app.status} />
                      </td>
                      <td data-action>
                        <Link
                          href={`/dasbor/permohonan/${app.id}`}
                          className={styles.secondary}
                          style={{ minHeight: 32, padding: "5px 11px", fontSize: 12 }}
                        >
                          Lihat progres <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.empty}>
              <Radar size={28} strokeWidth={1.5} />
              <strong>Belum ada permohonan yang dilacak</strong>
              <p>Ajukan layanan perizinan UMKM Anda untuk melihat perjalanan verifikasi secara langsung.</p>
              <Link href="/dasbor?tab=layanan" className={styles.primary}>
                Lihat layanan perizinan
              </Link>
            </div>
          )}
        </section>
      )}

      {/* TAB: PUSAT DOKUMEN (DOCUMENT CENTER) */}
      {activeTab === "dokumen" && (
        <div className={styles.docStack}>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <FileBadge2 size={19} /> Dokumen Resmi Terbit ({data.issuedDocuments.length})
              </h2>
            </div>
            {data.issuedDocuments.length ? (
              <div className={data.issuedDocuments.length > 1 ? styles.docGrid : undefined}>
                {data.issuedDocuments.map((doc) => (
                  <article key={doc.id} className={styles.docCard}>
                    <div>
                      <strong className={styles.cellTitle} style={{ fontSize: 15 }}>
                        {doc.title}
                      </strong>
                      <div style={{ fontSize: 13.5, color: "var(--text-2)", marginTop: 3 }}>
                        {businessNames.get(doc.applicationId)}
                      </div>
                      <div className={styles.cellMeta} style={{ fontSize: 12.5, marginTop: 6 }}>
                        Nomor: <span className={styles.mono}>{doc.documentNumber}</span> · Validasi:{" "}
                        <Link href={`/verifikasi/${doc.verificationCode}`} className={styles.codeLink}>
                          {doc.verificationCode}
                        </Link>
                      </div>
                      <div className={styles.cellMeta} style={{ marginTop: 3 }}>
                        Diterbitkan oleh <strong>{institutions[doc.institutionId].shortName}</strong> pada{" "}
                        {formatDateOnly(doc.issuedAt)} · Masa berlaku hingga{" "}
                        <strong>{formatDateOnly(doc.validUntil)}</strong>
                      </div>
                    </div>
                    <div className={styles.docCardFooter}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <a
                          href={`/api/issued/${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.secondary}
                          style={{ minHeight: 34, fontSize: 12 }}
                        >
                          <ExternalLink size={13} /> Pratinjau
                        </a>
                        <a
                          href={`/api/issued/${doc.id}?download=1`}
                          className={styles.primary}
                          style={{ minHeight: 34, fontSize: 12 }}
                        >
                          <Download size={13} /> Unduh
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className={styles.empty}>
                <FileBadge2 size={26} strokeWidth={1.5} />
                <strong>Belum ada dokumen terbit</strong>
                <p>
                  Dokumen atau surat rekomendasi resmi yang diterbitkan instansi akan tersedia untuk diunduh
                  di sini.
                </p>
              </div>
            )}
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <FolderOpen size={19} /> Berkas Terunggah ({data.documents.length})
              </h2>
            </div>
            {data.documents.length ? (
              <div className={styles.docGrid}>
                {data.documents.map((doc) => (
                  <article key={doc.id} className={styles.docCard}>
                    <div>
                      <strong className={styles.cellTitle} style={{ fontSize: 14 }}>
                        {doc.requirementLabel}
                      </strong>
                      <div className={styles.cellMeta} style={{ marginTop: 4 }}>
                        {doc.fileName} · {formatBytes(doc.sizeBytes)}
                      </div>
                      <div className={styles.cellMeta}>{doc.applicationTitle}</div>
                      {doc.reviewNote && (
                        <div style={{ fontSize: 12, color: "#8c4a1d", marginTop: 6 }}>
                          Catatan petugas: {doc.reviewNote}
                        </div>
                      )}
                    </div>
                    <div className={styles.docCardFooter}>
                      <DocumentStatusBadge status={doc.status} />
                      <a
                        href={`/api/documents/${doc.id}`}
                        className={styles.secondary}
                        style={{ minHeight: 32, padding: "4px 12px", fontSize: 12 }}
                        aria-label={`Unduh ${doc.requirementLabel}`}
                      >
                        <Download size={13} aria-hidden="true" /> Unduh
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className={styles.lead} style={{ marginBottom: 0 }}>
                Belum ada berkas yang diunggah.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB: NOTIFIKASI */}
      {activeTab === "notifikasi" && (
        <section className={`${styles.card} ${styles.notifWidget}`}>
          <div className={styles.notifWidgetHead}>
            <div className={styles.notifWidgetTitleWrap}>
              <h2>Notifikasi & Pembaruan ({data.notifications.length})</h2>
              {data.counts.unreadNotifications > 0 && (
                <span className={styles.notifWidgetCount}>
                  {data.counts.unreadNotifications} belum dibaca
                </span>
              )}
            </div>
            {data.counts.unreadNotifications > 0 && (
              <form action={markNotificationsReadAction}>
                <button type="submit" className={styles.secondary} style={{ minHeight: 34, fontSize: 12 }}>
                  <CheckCheck size={14} /> Tandai semua dibaca
                </button>
              </form>
            )}
          </div>
          {data.notifications.length ? (
            <ul className={styles.notifFeed}>
              {data.notifications.map((n) => {
                const rowInner = (
                  <>
                    <span className={styles.notifAvatar} data-kind={n.kind} aria-hidden="true">
                      {renderNotifIcon(n.kind)}
                    </span>
                    <span className={styles.notifContent}>
                      <span className={styles.notifHeadRow}>
                        <strong className={styles.notifTitle}>
                          {n.isRead === 0 && <span className="sr-only">Belum dibaca: </span>}
                          {n.title}
                        </strong>
                        <time className={styles.notifTime}>{formatDateTime(n.createdAt)}</time>
                      </span>
                      <span className={styles.notifBody}>{n.message}</span>
                      {n.applicationId && (
                        <span className={styles.notifInlineCta}>
                          Permohonan {n.applicationId} <ArrowRight size={12} aria-hidden="true" />
                        </span>
                      )}
                    </span>
                    <span className={styles.notifTrailing} aria-hidden="true">
                      {n.isRead === 0 && <span className={styles.notifUnreadDot} />}
                      <ChevronRight size={15} />
                    </span>
                  </>
                );
                return (
                  <li key={n.id}>
                    <NotificationRowLink
                      notificationId={n.id}
                      unread={n.isRead === 0}
                      href={n.applicationId ? `/dasbor/permohonan/${n.applicationId}` : undefined}
                      className={styles.notifRow}
                    >
                      {rowInner}
                    </NotificationRowLink>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div style={{ padding: "8px 20px 20px" }}>
              <div className={styles.empty}>
                <Bell size={26} strokeWidth={1.5} />
                <strong>Belum ada notifikasi</strong>
                <p>Setiap perubahan status, permintaan revisi, dan penerbitan dokumen akan tercatat di sini.</p>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
