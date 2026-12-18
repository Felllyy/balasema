import StageViewer from "@/components/platform/StageViewer";
import ResubmitForm from "@/components/platform/ResubmitForm";
import {
  ApplicationStatusBadge,
  DocumentStatusBadge,
  formatDateOnly,
  formatDateTime,
  HistoryTimeline,
} from "@/components/platform/SharedUI";
import styles from "@/components/platform/platform.module.css";
import { loadCitizenApplicationDetail } from "@/controllers/CitizenApplicationDetail";
import { riskLevelLabels } from "@/lib/platform/institutions";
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
  Radar,
  RefreshCw,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pelacakan Permohonan", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function CitizenApplicationDetailPage(
  props: Parameters<typeof loadCitizenApplicationDetail>[0],
) {
  const model = await loadCitizenApplicationDetail(props);
  const {
    query,
    application,
    business,
    documents,
    history,
    issued,
    stages,
    service,
    currentInst,
    uploadedFiles,
    demo,
  } = model;
  return (
    <main className={styles.page}>
      <nav aria-label="Jejak navigasi" className={styles.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href="/dasbor">Dasbor UMKM</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{application.id}</span>
      </nav>

      {query.terkirim === "1" && (
        <div className={styles.alertSuccess} role="status" style={{ marginTop: 18 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Permohonan berhasil dikirim ({application.id}).</strong> Berkas Anda telah diteruskan ke{" "}
            {currentInst.shortName} dan dapat dilacak kapan saja di halaman ini.
          </div>
        </div>
      )}
      {query.diperbarui === "1" && (
        <div className={styles.alertSuccess} role="status" style={{ marginTop: 18 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Perbaikan revisi berhasil diajukan ulang.</strong> {currentInst.shortName} telah menerima
            notifikasi untuk meninjau ulang berkas Anda.
          </div>
        </div>
      )}

      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>
            <Radar size={14} /> Pelacakan Permohonan · {application.id}
          </span>
          <h1>{application.title}</h1>
          <p>
            {business.name} · KBLI {business.kbliCode} ({riskLevelLabels[application.riskLevel]})
          </p>
        </div>
        <div className={styles.heroActions}>
          <ApplicationStatusBadge status={application.status} />
          <Link href="/dasbor?tab=pelacakan" className={styles.secondary}>
            <ArrowLeft size={15} /> Kembali ke Dasbor
          </Link>
        </div>
      </header>

      <div className={styles.grid2}>
        <div>
          {/* Visual Stage Timeline */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <Radar size={18} /> Perjalanan Tahapan Izin
              </h2>
              <span className={styles.mono}>
                Tahap {application.currentStageOrder} / {application.totalStages}
              </span>
            </div>
            <StageViewer
              key={application.currentStageOrder}
              stages={stages}
              currentStageOrder={application.currentStageOrder}
              status={application.status}
            />
          </section>

          {/* Issued Documents (when issued) */}
          {issued.length > 0 && (
            <section className={styles.card} style={{ borderColor: "#b7cbb9", background: "#f4f7f1" }}>
              <div className={styles.cardHeader}>
                <h2>
                  <FileBadge2 size={19} /> Dokumen Resmi Diterbitkan
                </h2>
              </div>
              {issued.map((doc) => (
                <div key={doc.id} className={styles.docRow}>
                  <div>
                    <strong className={styles.cellTitle} style={{ fontSize: 15 }}>{doc.title}</strong>
                    <div className={styles.cellMeta} style={{ fontSize: 12.5, marginTop: 4 }}>
                      Nomor: <span className={styles.mono}>{doc.documentNumber}</span> · Kode Validasi:{" "}
                      <Link href={`/verifikasi/${doc.verificationCode}`} className={styles.codeLink}>
                        {doc.verificationCode}
                      </Link>
                    </div>
                    <div className={styles.cellMeta} style={{ marginTop: 3 }}>
                      Berlaku hingga <strong>{formatDateOnly(doc.validUntil)}</strong> · Ditetapkan oleh{" "}
                      {doc.issuedByName}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <a
                      href={`/api/issued/${doc.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.secondary}
                      style={{ minHeight: 36, fontSize: 12.5 }}
                    >
                      Pratinjau / Cetak <ArrowUpRight size={14} />
                    </a>
                    <a
                      href={`/api/issued/${doc.id}?download=1`}
                      className={styles.primary}
                      style={{ minHeight: 36, fontSize: 12.5 }}
                    >
                      <Download size={14} /> Unduh Dokumen (PDF)
                    </a>
                  </div>
                </div>
              ))}
              {service?.issuanceMode === "official_referral_letter" && (
                <div className={styles.alertInfo} style={{ marginTop: 14, marginBottom: 0 }}>
                  <div>
                    <strong>Tindak lanjut resmi:</strong> {service.legalReferralNote}{" "}
                    <a
                      href={service.portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontWeight: 700, textDecoration: "underline" }}
                    >
                      Buka {service.portal.label} ↗
                    </a>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Revision Resubmission Form */}
          {application.status === "perlu_revisi" && service && (
            <section
              id="revisi"
              className={styles.card}
              style={{ scrollMarginTop: 100, borderColor: "#e2bf87", background: "#fffbf3" }}
            >
              <div className={styles.cardHeader}>
                <h2>
                  <RefreshCw size={18} /> Perbaiki & Ajukan Ulang Revisi
                </h2>
              </div>
              <p className={styles.lead}>
                {currentInst.shortName} meminta perbaikan:{" "}
                <strong>{history.findLast((entry) => entry.toStatus === "perlu_revisi")?.note}</strong>
              </p>
              <ResubmitForm
                applicationId={application.id}
                serviceId={application.serviceId}
                requiredDocuments={service.requiredDocuments}
                previousDocuments={documents.map((doc) => ({
                  requirementCode: doc.requirementCode,
                  fileName: doc.fileName,
                  needsRevision: doc.status === "perlu_revisi" || doc.status === "ditolak",
                  reviewNote: doc.reviewNote,
                }))}
                initialFiles={uploadedFiles}
                demo={demo}
              />
            </section>
          )}

          {/* Uploaded Documents & Verification Results */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <FileCheck2 size={18} /> Dokumen Pendukung ({documents.length})
              </h2>
            </div>
            {documents.map((doc) => (
              <div key={doc.id} className={styles.docRow}>
                <div>
                  <strong className={styles.cellTitle} style={{ fontSize: 14 }}>{doc.requirementLabel}</strong>
                  <div className={styles.cellMeta}>
                    {doc.fileName} · {formatBytes(doc.sizeBytes)} · Diunggah {formatDateTime(doc.uploadedAt)}
                  </div>
                  {doc.reviewNote && (
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#86471a",
                        marginTop: 6,
                        background: "#fdf3e3",
                        border: "1px solid #efd5ad",
                        padding: "7px 11px",
                        borderRadius: 8,
                      }}
                    >
                      Catatan petugas: {doc.reviewNote}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <DocumentStatusBadge status={doc.status} />
                  <a
                    href={`/api/documents/${doc.id}`}
                    className={styles.secondary}
                    style={{ minHeight: 32, padding: "5px 10px", fontSize: 12 }}
                  >
                    <Download size={13} /> Unduh
                  </a>
                </div>
              </div>
            ))}
          </section>

          {/* Verification History & Officer Comments */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>
                <History size={18} /> Riwayat Verifikasi & Catatan Petugas
              </h2>
            </div>
            <HistoryTimeline history={history} />
          </section>
        </div>

        <aside>
          <section className={styles.cardMuted}>
            <div className={styles.cardHeader}>
              <h2>
                <Landmark size={18} /> Ringkasan Permohonan
              </h2>
            </div>
            <dl className={styles.metaList}>
              <div>
                <dt>ID Permohonan</dt>
                <dd className={styles.mono}>{application.id}</dd>
              </div>
              <div>
                <dt>Tanggal Pengajuan</dt>
                <dd>{formatDateTime(application.submittedAt)}</dd>
              </div>
              <div>
                <dt>Instansi Penanggung Jawab Saat Ini</dt>
                <dd>{currentInst.name}</dd>
              </div>
              <div>
                <dt>Kontak Instansi</dt>
                <dd>
                  {currentInst.phone} · {currentInst.email}
                </dd>
              </div>
              <div>
                <dt>Nama Usaha</dt>
                <dd>{business.name}</dd>
              </div>
              <div>
                <dt>KBLI & Risiko</dt>
                <dd>
                  {business.kbliCode} · {business.kbliTitle} ({riskLevelLabels[business.riskLevel]})
                </dd>
              </div>
              <div>
                <dt>Alamat Usaha</dt>
                <dd>{business.address}</dd>
              </div>
              {application.externalRefCode && (
                <div>
                  <dt>Nomor Referensi / Dokumen</dt>
                  <dd className={styles.mono}>{application.externalRefCode}</dd>
                </div>
              )}
            </dl>
          </section>
        </aside>
      </div>
    </main>
  );
}
