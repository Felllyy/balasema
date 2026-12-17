import BusinessForm from "@/components/platform/BusinessForm";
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
import { formatBytes } from "@/lib/platform/upload-rules";
import {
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
  MapPin,
  Radar,
  ShieldAlert,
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

export default async function CitizenDashboardPage(props: Parameters<typeof loadCitizenDashboard>[0]) {
  const model = await loadCitizenDashboard(props);
  if (model.screen === "restricted") {
    const { auth } = model;
    return (
      <main className={styles.page}>
        <section className={styles.card} style={{ maxWidth: 640, margin: "40px auto", textAlign: "center" }}>
          <ShieldAlert size={42} color="#214f3e" style={{ margin: "0 auto 12px" }} />
          <h1
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: 36,
              color: "#183e31",
              fontWeight: 400,
            }}
          >
            Dasbor Khusus Pelaku UMKM
          </h1>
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
          <p>
            Kelola profil usaha, ajukan perizinan lintas instansi, pantau status verifikasi, dan unduh dokumen
            resmi Anda di satu tempat.
          </p>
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

      {/* Section A: Overview Metrics */}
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
        <div className={styles.grid2}>
          <div>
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
                        <th>
                          <span className={styles.srOnly}>Aksi</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.applications.slice(0, 6).map((app) => (
                        <tr key={app.id}>
                          <td>
                            <div className={styles.mono}>{app.id}</div>
                            <div style={{ fontWeight: 620, marginTop: 2 }}>{app.title}</div>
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
                    Daftarkan profil UMKM Anda lalu ajukan layanan NIB, SPP-IRT, SPPL, PBG, atau pendampingan.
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
                      <strong style={{ fontSize: 14.5, color: "#183e31" }}>{doc.title}</strong>
                      <div style={{ fontSize: 12.5, color: "#52645a", marginTop: 3 }}>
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
                  Dokumen resmi atau surat rekomendasi yang telah diterbitkan instansi akan muncul di sini dan
                  siap diunduh.
                </p>
              )}
            </section>
          </div>

          <aside>
            <section className={styles.cardMuted} data-animate="card" data-delay="50">
              <div className={styles.cardHeader}>
                <h2>
                  <BriefcaseBusiness size={18} /> Usaha Terdaftar ({data.businesses.length})
                </h2>
                <Link href="/dasbor?tab=usaha" style={{ fontSize: 12.5, fontWeight: 650, color: "#825b39" }}>
                  Kelola
                </Link>
              </div>
              {data.businesses.length ? (
                <div style={{ display: "grid", gap: 10 }}>
                  {data.businesses.map((biz) => (
                    <div
                      key={biz.id}
                      style={{
                        background: "#fcfaf4",
                        border: "1px solid rgba(128, 118, 100, 0.22)",
                        borderRadius: 14,
                        padding: 14,
                      }}
                    >
                      <strong style={{ fontSize: 14.5, color: "#1c241f" }}>{biz.name}</strong>
                      <div style={{ fontSize: 12, color: "#5b574e", marginTop: 3 }}>
                        {biz.category} · KBLI {biz.kbliCode} ({riskLevelLabels[biz.riskLevel]})
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#5b574e",
                          marginTop: 4,
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <MapPin size={12} /> {biz.address}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: 13.5, color: "#5b574e" }}>
                  <p style={{ marginBottom: 12 }}>
                    Belum ada usaha terdaftar. Daftarkan usaha Anda untuk mempercepat pengajuan izin.
                  </p>
                  <Link
                    href="/dasbor?tab=usaha"
                    className={styles.primary}
                    style={{ minHeight: 36, fontSize: 12.5 }}
                  >
                    Daftarkan Usaha UMKM
                  </Link>
                </div>
              )}
            </section>

            <section className={styles.card} data-animate="card" data-delay="110">
              <div className={styles.cardHeader}>
                <h2>
                  <Bell size={18} /> Notifikasi Terbaru
                </h2>
                <Link
                  href="/dasbor?tab=notifikasi"
                  style={{ fontSize: 12.5, fontWeight: 650, color: "#825b39" }}
                >
                  Semua
                </Link>
              </div>
              {data.notifications.length ? (
                <div className={styles.notifList}>
                  {data.notifications.slice(0, 4).map((n) => (
                    <div key={n.id} className={styles.notifItem} data-unread={n.isRead === 0}>
                      <strong style={{ fontSize: 13, color: "#1c241f" }}>{n.title}</strong>
                      <p style={{ fontSize: 12.5, color: "#5b574e", marginTop: 3 }}>{n.message}</p>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginTop: 6,
                          fontSize: 12,
                          color: "#6d685e",
                        }}
                      >
                        <span>{formatDateTime(n.createdAt)}</span>
                        {n.applicationId && (
                          <Link
                            href={`/dasbor/permohonan/${n.applicationId}`}
                            style={{ fontWeight: 650, color: "#825b39" }}
                          >
                            Buka detail →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.lead} style={{ marginBottom: 0 }}>
                  Belum ada notifikasi.
                </p>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* TAB: USAHA SAYA (MY BUSINESS) */}
      {activeTab === "usaha" && (
        <div className={styles.grid2}>
          <div>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>
                  <BriefcaseBusiness size={19} /> Daftar Usaha UMKM Anda ({data.businesses.length})
                </h2>
              </div>
              {data.businesses.length ? (
                <div style={{ display: "grid", gap: 14 }}>
                  {data.businesses.map((biz) => {
                    const bizDocs = data.documents.filter((d) => d.businessId === biz.id);
                    return (
                      <article
                        key={biz.id}
                        style={{
                          border: "1px solid #d7dfd1",
                          borderRadius: 14,
                          padding: 18,
                          background: "#fbfcf8",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 10,
                          }}
                        >
                          <div>
                            <span className={styles.mono} style={{ color: "#566b5e" }}>
                              {biz.id}
                            </span>
                            <h3 style={{ fontSize: 18, color: "#183e31", marginTop: 2 }}>{biz.name}</h3>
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
                              {biz.kbliCode} — {biz.kbliTitle}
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
                            <dd style={{ fontWeight: 450, color: "#44574d" }}>{biz.description}</dd>
                          </div>
                        </dl>
                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 10,
                            borderTop: "1px solid #e1e8db",
                            display: "flex",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 8,
                            fontSize: 12.5,
                          }}
                        >
                          <span style={{ color: "#52645a" }}>{bizDocs.length} dokumen usaha terunggah</span>
                          <Link href="/dasbor?tab=layanan" style={{ fontWeight: 650, color: "#214f3e" }}>
                            Ajukan izin untuk usaha ini →
                          </Link>
                        </div>
                        <details style={{ marginTop: 12 }}>
                          <summary
                            style={{ cursor: "pointer", fontSize: 12.5, fontWeight: 650, color: "#214f3e" }}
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
              ) : (
                <div className={styles.empty}>
                  <BriefcaseBusiness size={28} strokeWidth={1.5} />
                  <strong>Belum ada profil usaha UMKM</strong>
                  <p>
                    Tambahkan profil usaha Anda melalui formulir di samping agar siap mengajukan perizinan.
                  </p>
                </div>
              )}
            </section>
          </div>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Daftarkan Usaha Baru</h2>
            </div>
            <p className={styles.lead}>
              Data usaha dan KBLI digunakan untuk menentukan jalur verifikasi instansi secara otomatis.
            </p>
            <BusinessForm submitLabel="Daftarkan Usaha UMKM" />
          </section>
        </div>
      )}

      {/* TAB: LAYANAN PERIZINAN (LICENSING SERVICES) */}
      {activeTab === "layanan" && (
        <section>
          <div className={styles.gridCards}>
            {services.map((svc) => {
              const inst = institutions[svc.institutionId];
              return (
                <article key={svc.id} className={styles.instCard}>
                  <span className={styles.instChip} style={{ backgroundColor: inst.color }}>
                    {inst.shortName}
                  </span>
                  <h2 style={{ fontSize: 18, color: "#183e31", lineHeight: 1.25 }}>{svc.title}</h2>
                  <p style={{ fontSize: 13.5, color: "#52645a", lineHeight: 1.5 }}>{svc.summary}</p>
                  <div style={{ borderTop: "1px solid #e2e8dd", paddingTop: 10, marginTop: 4 }}>
                    <strong
                      style={{
                        fontSize: 12,
                        color: "#435c4e",
                        textTransform: "uppercase",
                        letterSpacing: ".05em",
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
                        color: "#3d5247",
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
                        <div style={{ fontWeight: 650, color: "#183e31" }}>{app.title}</div>
                        <div style={{ fontSize: 12, color: "#52645a" }}>
                          {app.businessName} · KBLI {app.kbliCode}
                        </div>
                      </td>
                      <td data-label="Diajukan" style={{ whiteSpace: "nowrap" }}>{formatDateTime(app.submittedAt)}</td>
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
              <p>Ajukan layanan perizinan UMKM Anda untuk melihat perjalanan verifikasi secara real-time.</p>
              <Link href="/dasbor?tab=layanan" className={styles.primary}>
                Lihat layanan perizinan
              </Link>
            </div>
          )}
        </section>
      )}

      {/* TAB: PUSAT DOKUMEN (DOCUMENT CENTER) */}
      {activeTab === "dokumen" && (
        <div className={styles.grid2}>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <FileBadge2 size={19} /> Dokumen Resmi Terbit ({data.issuedDocuments.length})
              </h2>
            </div>
            {data.issuedDocuments.length ? (
              data.issuedDocuments.map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong style={{ fontSize: 15, color: "#183e31" }}>{doc.title}</strong>
                    <div style={{ fontSize: 12.5, color: "#52645a", marginTop: 4 }}>
                      Nomor: <span className={styles.mono}>{doc.documentNumber}</span> · Validasi:{" "}
                      <Link href={`/verifikasi/${doc.verificationCode}`} className={styles.codeLink}>
                        {doc.verificationCode}
                      </Link>
                    </div>
                    <div style={{ fontSize: 12, color: "#52645a", marginTop: 3 }}>
                      Diterbitkan oleh <strong>{institutions[doc.institutionId].shortName}</strong> pada{" "}
                      {formatDateOnly(doc.issuedAt)} · Masa berlaku hingga{" "}
                      <strong>{formatDateOnly(doc.validUntil)}</strong>
                    </div>
                  </div>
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
              ))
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
              data.documents.map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong style={{ fontSize: 14, color: "#183e31" }}>{doc.requirementLabel}</strong>
                    <div style={{ fontSize: 12, color: "#52645a", marginTop: 2 }}>
                      {doc.fileName} · {formatBytes(doc.sizeBytes)} · {doc.applicationTitle}
                    </div>
                    {doc.reviewNote && (
                      <div style={{ fontSize: 12, color: "#8c4a1d", marginTop: 4 }}>
                        Catatan petugas: {doc.reviewNote}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <DocumentStatusBadge status={doc.status} />
                    <a
                      href={`/api/documents/${doc.id}`}
                      className={styles.secondary}
                      style={{ minHeight: 32, padding: "4px 10px", fontSize: 12 }}
                      aria-label={`Unduh ${doc.requirementLabel}`}
                    >
                      <Download size={13} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))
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
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>
              <Bell size={19} /> Notifikasi & Pembaruan ({data.notifications.length})
            </h2>
            {data.counts.unreadNotifications > 0 && (
              <form action={markNotificationsReadAction}>
                <button type="submit" className={styles.secondary} style={{ minHeight: 34, fontSize: 12 }}>
                  <CheckCheck size={14} /> Tandai semua dibaca
                </button>
              </form>
            )}
          </div>
          {data.notifications.length ? (
            <div className={styles.notifList}>
              {data.notifications.map((n) => (
                <article key={n.id} className={styles.notifItem} data-unread={n.isRead === 0}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}
                  >
                    <strong style={{ fontSize: 14, color: "#183e31" }}>{n.title}</strong>
                    <time style={{ fontSize: 12, color: "#5f7165" }}>{formatDateTime(n.createdAt)}</time>
                  </div>
                  <p style={{ fontSize: 13.5, color: "#44574d", marginTop: 4 }}>{n.message}</p>
                  {n.applicationId && (
                    <div style={{ marginTop: 8 }}>
                      <Link
                        href={`/dasbor/permohonan/${n.applicationId}`}
                        style={{ fontSize: 12.5, fontWeight: 650, color: "#214f3e" }}
                      >
                        Buka detail permohonan {n.applicationId} →
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <Bell size={26} strokeWidth={1.5} />
              <strong>Belum ada notifikasi</strong>
              <p>Setiap perubahan status, permintaan revisi, dan penerbitan dokumen akan tercatat di sini.</p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
