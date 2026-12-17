import { DocumentVerifyForm, WorkflowProcessForm } from "@/components/platform/AdminForms";
import {
  ApplicationStatusBadge,
  DocumentStatusBadge,
  formatDateOnly,
  formatDateTime,
  HistoryTimeline,
  StageProgressTimeline,
} from "@/components/platform/SharedUI";
import styles from "@/components/platform/platform.module.css";
import { loadAdminApplicationReview } from "@/controllers/AdminApplicationReview";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import { adminLogoutAction } from "@/lib/platform/actions";
import { institutions, riskLevelLabels } from "@/lib/platform/institutions";
import { formatBytes } from "@/lib/platform/upload-rules";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Download,
  FileBadge2,
  FileCheck2,
  History,
  Landmark,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Verifikasi Permohonan", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminApplicationReviewPage(
  props: Parameters<typeof loadAdminApplicationReview>[0],
) {
  const model = await loadAdminApplicationReview(props);
  if (model.screen === "restricted") {
    const { institution, auth, inst, ownInst } = model;
    return (
      <main className={styles.page}>
        <section className={styles.card} style={{ maxWidth: 640, margin: "40px auto", textAlign: "center" }}>
          <ShieldAlert size={42} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: 36,
              color: "#183e31",
              fontWeight: 400,
            }}
          >
            Akses Ditolak (RBAC)
          </h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            Akun <strong>{ownInst ? `admin ${ownInst.shortName}` : roleBadgeLabel(auth)}</strong> tidak
            berwenang memproses berkas pada instansi <strong>{inst.shortName}</strong>.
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
                Ganti akun instansi
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }
  if (model.screen === "unavailable") {
    const { institution, inst, error } = model;
    return (
      <main className={styles.page}>
        <section className={styles.card} style={{ maxWidth: 640, margin: "40px auto", textAlign: "center" }}>
          <ShieldAlert size={40} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: 34,
              color: "#183e31",
              fontWeight: 400,
            }}
          >
            Permohonan Di Luar Kewenangan
          </h1>
          <p className={styles.lead} style={{ marginTop: 10 }}>
            {error.message}
          </p>
          <Link href={`/admin/${institution}`} className={styles.primary}>
            Kembali ke Antrean {inst.shortName}
          </Link>
        </section>
      </main>
    );
  }
  const {
    institution,
    query,
    inst,
    application,
    business,
    documents,
    history,
    issued,
    stages,
    canAct,
    forwardTo,
    finalizeBlocker,
  } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href={`/admin/${institution}`}>Dasbor {inst.shortName}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{application.id}</span>
      </nav>

      {query.diproses === "1" && (
        <div className={styles.alertSuccess} role="status" style={{ marginTop: 18 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Keputusan tersimpan. Pemohon sudah diberi tahu dan riwayat permohonan diperbarui.
          </span>
        </div>
      )}

      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} /> Verifikasi {inst.shortName} · {application.id}
          </span>
          <h1>{application.title}</h1>
          <p>
            Pemohon: <strong>{application.ownerName}</strong> · Usaha: <strong>{business.name}</strong> (KBLI{" "}
            {business.kbliCode})
          </p>
        </div>
        <div className={styles.heroActions}>
          <ApplicationStatusBadge status={application.status} />
          <Link href={`/admin/${institution}`} className={styles.secondary}>
            <ArrowLeft size={15} /> Kembali ke Antrean
          </Link>
        </div>
      </header>

      <div className={styles.grid2}>
        <div>
          {/* Document Verification Section */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <FileCheck2 size={19} /> Verifikasi Dokumen Pemohon ({documents.length})
              </h2>
            </div>
            {documents.map((doc) => (
              <div
                key={doc.id}
                className={styles.docRow}
                style={{ flexDirection: "column", flexWrap: "nowrap", alignItems: "stretch", gap: 0 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14.5, color: "#183e31" }}>{doc.requirementLabel}</strong>
                    <div style={{ fontSize: 12, color: "#52645a", marginTop: 2 }}>
                      {doc.fileName} · {formatBytes(doc.sizeBytes)} · Diunggah{" "}
                      {formatDateTime(doc.uploadedAt)}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <DocumentStatusBadge status={doc.status} />
                    <a
                      href={`/api/documents/${doc.id}`}
                      className={styles.secondary}
                      style={{ minHeight: 32, padding: "4px 10px", fontSize: 12 }}
                    >
                      <Download size={13} /> Unduh Berkas
                    </a>
                  </div>
                </div>
                {canAct && (
                  <DocumentVerifyForm
                    institutionId={institution}
                    documentId={doc.id}
                    currentStatus={doc.status}
                    currentNote={doc.reviewNote}
                  />
                )}
              </div>
            ))}
          </section>

          {/* Workflow Decision Panel */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <ShieldCheck size={19} /> Keputusan & Alur Pemrosesan
              </h2>
            </div>
            {canAct ? (
              <WorkflowProcessForm
                key={`${application.status}-${forwardTo}-${finalizeBlocker}`}
                institutionId={institution}
                applicationId={application.id}
                currentStatus={application.status}
                forwardTo={forwardTo}
                finalizeBlocker={finalizeBlocker}
              />
            ) : (
              <div className={styles.alertInfo} style={{ marginBottom: 0 }}>
                <span>
                  {application.status === "terbit"
                    ? "Dokumen resmi telah diterbitkan untuk permohonan ini."
                    : application.status === "ditolak"
                      ? "Permohonan ini telah ditolak."
                      : `Permohonan ini saat ini diteruskan dan ditangani oleh ${institutions[application.currentInstitutionId].shortName}. Anda melihat tampilan riwayat saja.`}
                </span>
              </div>
            )}
          </section>

          {/* Issued Documents Preview */}
          {issued.length > 0 && (
            <section className={styles.card} style={{ background: "#f4faf5", borderColor: "#9ec4a9" }}>
              <div className={styles.cardHeader}>
                <h2>
                  <FileBadge2 size={18} /> Dokumen Resmi Diterbitkan
                </h2>
              </div>
              {issued.map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong>{doc.title}</strong>
                    <div style={{ fontSize: 12.5, color: "#4b6255", marginTop: 3 }}>
                      No. <span className={styles.mono}>{doc.documentNumber}</span> · Validasi{" "}
                      <span className={styles.mono}>{doc.verificationCode}</span> · Berlaku s.d.{" "}
                      {formatDateOnly(doc.validUntil)}
                    </div>
                  </div>
                  <a
                    href={`/api/issued/${doc.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondary}
                    style={{ minHeight: 34, fontSize: 12 }}
                  >
                    Pratinjau <ArrowUpRight size={13} />
                  </a>
                </div>
              ))}
            </section>
          )}

          {/* Complete History */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <History size={18} /> Riwayat Pemrosesan Lengkap
              </h2>
            </div>
            <HistoryTimeline history={history} />
          </section>
        </div>

        <aside>
          <section className={styles.cardMuted}>
            <div className={styles.cardHeader}>
              <h2>
                <Landmark size={18} /> Data Pemohon & UMKM
              </h2>
            </div>
            <dl className={styles.metaList}>
              <div>
                <dt>Pemohon</dt>
                <dd>{application.ownerName}</dd>
              </div>
              <div>
                <dt>Nama Usaha</dt>
                <dd>{business.name}</dd>
              </div>
              <div>
                <dt>Kategori</dt>
                <dd>{business.category}</dd>
              </div>
              <div>
                <dt>KBLI</dt>
                <dd>
                  {business.kbliCode} — {business.kbliTitle}
                </dd>
              </div>
              <div>
                <dt>Klasifikasi Risiko</dt>
                <dd>{riskLevelLabels[business.riskLevel]}</dd>
              </div>
              <div>
                <dt>NIB Tercatat</dt>
                <dd>{business.nibNumber || "Belum tercatat"}</dd>
              </div>
              <div>
                <dt>Lokasi Usaha</dt>
                <dd>{business.address}</dd>
              </div>
              <div>
                <dt>Deskripsi Usaha</dt>
                <dd style={{ fontWeight: 450, color: "#44574d" }}>{business.description}</dd>
              </div>
              {application.notes && (
                <div>
                  <dt>Catatan Pemohon</dt>
                  <dd style={{ fontWeight: 450, color: "#44574d" }}>{application.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Tahapan Alur Izin</h2>
            </div>
            <StageProgressTimeline
              stages={stages}
              currentStageOrder={application.currentStageOrder}
              status={application.status}
            />
          </section>
        </aside>
      </div>
    </main>
  );
}
