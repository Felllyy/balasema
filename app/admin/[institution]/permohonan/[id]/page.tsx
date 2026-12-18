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
  Building2,
  CheckCircle2,
  ChevronRight,
  Download,
  FileBadge2,
  FileCheck2,
  FileText,
  History,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  UserRound,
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
        <section className={`${styles.card} ${styles.statePanel}`}>
          <ShieldAlert size={42} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            className={styles.stateTitle}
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
        <section className={`${styles.card} ${styles.statePanel}`}>
          <ShieldAlert size={40} color="#9c3824" style={{ margin: "0 auto 12px" }} />
          <h1
            className={styles.stateTitle}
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
  const verifiedCount = documents.filter((doc) => doc.status === "terverifikasi").length;
  const allDocsVerified = documents.length > 0 && verifiedCount === documents.length;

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
          <div className={styles.heroMetaStrip}>
            <span className={styles.heroMetaPill}>
              <UserRound size={13} aria-hidden="true" />
              Pemohon: <strong>{application.ownerName}</strong>
            </span>
            <span className={styles.heroMetaPill}>
              <Building2 size={13} aria-hidden="true" />
              Usaha: <strong>{business.name}</strong>
            </span>
            <span className={styles.heroMetaPill}>
              KBLI <strong>{business.kbliCode}</strong>
            </span>
            <span className={styles.heroMetaPill}>
              Tahap <strong>{application.currentStageOrder}/{application.totalStages}</strong>
            </span>
          </div>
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
              <span className={styles.progressPill} data-complete={allDocsVerified}>
                {verifiedCount}/{documents.length} terverifikasi
              </span>
            </div>
            <div className={styles.docVerifyList}>
              {documents.map((doc) => (
                <article key={doc.id} className={styles.docVerifyCard}>
                  <div className={styles.docVerifyHead}>
                    <div className={styles.docVerifyMeta}>
                      <span className={styles.docVerifyIcon} aria-hidden="true">
                        <FileText size={17} />
                      </span>
                      <div>
                        <strong className={styles.cellTitle} style={{ fontSize: 14.5 }}>
                          {doc.requirementLabel}
                        </strong>
                        <div className={styles.cellMeta}>
                          {doc.fileName} · {formatBytes(doc.sizeBytes)} · Diunggah{" "}
                          {formatDateTime(doc.uploadedAt)}
                        </div>
                      </div>
                    </div>
                    <div className={styles.docVerifyTools}>
                      <DocumentStatusBadge status={doc.status} />
                      <a
                        href={`/api/documents/${doc.id}`}
                        className={styles.secondary}
                        style={{ minHeight: 34, padding: "5px 12px", fontSize: 12.5 }}
                      >
                        <Download size={13} /> Unduh Berkas
                      </a>
                    </div>
                  </div>
                  {canAct && (
                    <div className={styles.docVerifyFormWrap}>
                      <DocumentVerifyForm
                        institutionId={institution}
                        documentId={doc.id}
                        currentStatus={doc.status}
                        currentNote={doc.reviewNote}
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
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
            <section className={styles.card} style={{ background: "#f4f7f1", borderColor: "#b7cbb9" }}>
              <div className={styles.cardHeader}>
                <h2>
                  <FileBadge2 size={18} /> Dokumen Resmi Diterbitkan
                </h2>
              </div>
              {issued.map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong className={styles.cellTitle}>{doc.title}</strong>
                    <div className={styles.cellMeta} style={{ fontSize: 12.5, marginTop: 3 }}>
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
            <div className={styles.cardHeader} style={{ marginBottom: 14 }}>
              <h2>
                <Landmark size={18} /> Data Pemohon & UMKM
              </h2>
            </div>

            <div className={styles.asideProfileHead}>
              <span className={styles.asideAvatar} aria-hidden="true">
                <Building2 size={18} />
              </span>
              <div className={styles.asideProfileInfo}>
                <strong>{business.name}</strong>
                <span>Pemohon: {application.ownerName}</span>
                <span className={styles.asideRiskChip}>{riskLevelLabels[business.riskLevel]}</span>
              </div>
            </div>

            <dl className={styles.metaGrid2}>
              <div>
                <dt>Kategori</dt>
                <dd>{business.category}</dd>
              </div>
              <div>
                <dt>NIB Tercatat</dt>
                <dd className={styles.mono}>{business.nibNumber || "Belum tercatat"}</dd>
              </div>
              <div className={styles.metaSpanFull}>
                <dt>KBLI</dt>
                <dd>
                  <span className={styles.mono}>{business.kbliCode}</span> · {business.kbliTitle}
                </dd>
              </div>
              <div className={styles.metaSpanFull}>
                <dt>Lokasi Usaha</dt>
                <dd>{business.address}</dd>
              </div>
            </dl>

            <div className={styles.asideBioBox}>
              <span>Deskripsi Usaha</span>
              <p>{business.description}</p>
            </div>

            {application.notes && (
              <div className={`${styles.asideBioBox} ${styles.asideBioNote}`}>
                <span>Catatan Pemohon</span>
                <p>{application.notes}</p>
              </div>
            )}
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
