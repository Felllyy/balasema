import platformStyles from "@/components/platform/platform.module.css";
import ServiceApplicationForm from "@/components/platform/ServiceApplicationForm";
import {
  ApplicationStatusBadge,
  formatDateTime,
  StageProgressTimeline,
} from "@/components/platform/SharedUI";
import { serviceIcons } from "@/components/services/service-icons";
import styles from "@/components/services/services.module.css";
import { loadGuide } from "@/controllers/Guide";
import { findService, formatVerificationDate, services } from "@/data/catalog";
import { homePathForAuth } from "@/lib/auth/types";
import { institutions } from "@/lib/platform/institutions";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  Info,
  Landmark,
  LifeBuoy,
  Lock,
  LogIn,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return services.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = findService((await params).id);
  return service
    ? { title: service.title, description: service.summary }
    : { title: "Panduan tidak ditemukan" };
}

export default async function GuidePage(props: Parameters<typeof loadGuide>[0]) {
  const model = await loadGuide(props);
  const {
    auth,
    service,
    institution,
    defaultStages,
    isCitizen,
    isAdmin,
    canManageThisService,
    businesses,
    existingApps,
    uploadedFiles,
    demo,
    loginReturn,
  } = model;
  const Icon = serviceIcons[service.buildingId];
  return (
    <main className={styles.page} id="main-content" data-service={service.id}>
      <nav aria-label="Jejak navigasi" className={styles.breadcrumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href="/layanan">Direktori layanan</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{service.title}</span>
      </nav>

      <header className={styles.guideHero} data-animate="card" data-delay="0">
        <div className={styles.guideHeading}>
          <div className={styles.guideKicker}>
            <Icon size={18} aria-hidden="true" />
            {service.category} · {institution.shortName}
          </div>
          <h1>{service.title}</h1>
          <p>{service.summary}</p>
          <div className={styles.guideHeroAction}>
            <a className={styles.portalButton} href="#ajukan">
              <FilePlus2 size={17} aria-hidden="true" />
              Ajukan layanan sekarang
            </a>
            <Link href={service.actions.village} className={styles.heroMap}>
              <MapPin size={15} aria-hidden="true" />
              {service.buildingName} di desa
            </Link>
          </div>
        </div>
        <div className={styles.guideBuilding}>
          <Image
            src={`/world/${service.buildingId}.webp`}
            alt={`Miniatur ${service.buildingName}`}
            width={420}
            height={300}
            data-parallax="12"
            sizes="(min-width: 740px) 320px, 160px"
          />
        </div>
      </header>

      <div className={styles.guideLayout}>
        <article className={styles.guideContent}>
          <section data-animate="rise">
            <div className={styles.sectionTitle}>
              <Info size={21} aria-hidden="true" />
              <h2>Untuk siapa & ruang lingkup</h2>
            </div>
            <p>{service.eligibility}</p>
          </section>

          <section data-animate="rise">
            <div className={styles.sectionTitle}>
              <ClipboardList size={21} aria-hidden="true" />
              <h2>{service.preparationTitle}</h2>
            </div>
            <ul className={styles.requirements}>
              {service.requirements.map((item) => (
                <li key={item}>
                  <Check size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section data-animate="rise">
            <div className={styles.sectionTitle}>
              <FileCheck2 size={21} aria-hidden="true" />
              <h2>Dokumen persyaratan</h2>
            </div>
            <ul className={styles.requirements}>
              {service.requiredDocuments.map((doc) => (
                <li key={doc.code}>
                  <Check size={16} strokeWidth={2} aria-hidden="true" />
                  <span>
                    <strong>{doc.label}</strong> ({doc.required ? "Wajib" : "Opsional"}) — {doc.description}{" "}
                    <em style={{ color: "#6b655a", fontSize: 13 }}>[{doc.acceptedFormats}]</em>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section data-animate="rise">
            <div className={styles.sectionTitle}>
              <BookOpenCheck size={21} aria-hidden="true" />
              <h2>Tahapan pemrosesan</h2>
            </div>
            <div style={{ marginTop: 16 }}>
              <StageProgressTimeline stages={defaultStages} currentStageOrder={1} status="diajukan" />
            </div>
          </section>

          <section id="ajukan" style={{ scrollMarginTop: 96 }} data-animate="rise">
            <div className={styles.sectionTitle}>
              <FilePlus2 size={21} aria-hidden="true" />
              <h2>Formulir pengajuan layanan</h2>
            </div>
            <p style={{ marginTop: 8, marginBottom: 16 }}>
              Pilih usaha, unggah berkasnya, lalu kirim. Tahap pemeriksaan mengikuti tingkat risiko dan KBLI
              usaha Anda.
            </p>
            {isCitizen ? (
              <div className={platformStyles.card}>
                <ServiceApplicationForm
                  serviceId={service.id}
                  serviceTitle={service.title}
                  requiredDocuments={service.requiredDocuments}
                  businesses={businesses}
                  initialFiles={uploadedFiles}
                  demo={demo}
                />
              </div>
            ) : isAdmin && auth ? (
              <div className={platformStyles.card}>
                {canManageThisService ? (
                  <>
                    <strong
                      style={{
                        fontSize: 16,
                        color: "#183e31",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <ShieldCheck size={18} /> Layanan Dalam Kewenangan {institution.shortName}
                    </strong>
                    <p style={{ fontSize: 14, color: "#52645a", margin: "8px 0 16px" }}>
                      Anda masuk sebagai {auth.name} ({auth.title}). Kelola dan verifikasi permohonan layanan
                      ini melalui dasbor administrasi {institution.shortName}.
                    </p>
                    <Link href={`/admin/${institution.id}`} className={platformStyles.primary}>
                      Kelola Antrean {institution.shortName} <ArrowRight size={15} />
                    </Link>
                  </>
                ) : (
                  <>
                    <strong
                      style={{
                        fontSize: 16,
                        color: "#5b4827",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <Lock size={17} /> Informasi publik, di luar kewenangan instansi Anda
                    </strong>
                    <p style={{ fontSize: 14, color: "#52645a", margin: "8px 0 16px" }}>
                      Layanan ini dikelola oleh <strong>{institution.shortName}</strong>, sedangkan Anda masuk
                      sebagai Admin <strong>{auth.institutionShortName}</strong>. Anda hanya dapat meninjau
                      panduan publik tanpa akses pengelolaan.
                    </p>
                    <Link href={homePathForAuth(auth)} className={platformStyles.secondary}>
                      Kembali ke Dasbor {auth.institutionShortName} <ArrowRight size={15} />
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className={platformStyles.card}>
                <strong style={{ fontSize: 16, color: "#183e31", display: "block" }}>
                  Masuk dengan akun UMKM untuk mengajukan layanan
                </strong>
                <p style={{ fontSize: 14, color: "#52645a", margin: "8px 0 16px" }}>
                  Setelah masuk, Anda dapat mendaftarkan profil UMKM, mengunggah berkas persyaratan, memantau
                  perkembangan verifikasi, dan mengunduh dokumen terbit di Dasbor UMKM.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <Link href={loginReturn} className={platformStyles.primary}>
                    <LogIn size={16} /> Masuk ke akun UMKM
                  </Link>
                  <Link href={`${loginReturn}&mode=daftar`} className={platformStyles.secondary}>
                    Buat akun UMKM baru <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            )}
          </section>

          {isCitizen && (
            <section>
              <div className={styles.sectionTitle}>
                <ClipboardList size={20} aria-hidden="true" />
                <h2>Status permohonan Anda ({existingApps.length})</h2>
              </div>
              {existingApps.length ? (
                <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
                  {existingApps.map((app) => (
                    <Link
                      key={app.id}
                      href={`/dasbor/permohonan/${app.id}`}
                      className={platformStyles.card}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 12,
                        padding: "14px 18px",
                      }}
                    >
                      <div>
                        <div className={platformStyles.mono} style={{ color: "#4c6455" }}>
                          {app.id} · {app.businessName}
                        </div>
                        <div style={{ fontSize: 13, color: "#52645a", marginTop: 3 }}>
                          Instansi aktif: <strong>{institutions[app.currentInstitutionId].shortName}</strong>{" "}
                          · Diperbarui {formatDateTime(app.updatedAt)}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <ApplicationStatusBadge status={app.status} />
                        <ArrowRight size={16} />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p style={{ marginTop: 10 }}>
                  Anda belum memiliki permohonan untuk layanan ini. Gunakan formulir di atas untuk memulai
                  pengajuan.
                </p>
              )}
            </section>
          )}

          <section>
            <div className={styles.sectionTitle}>
              <ExternalLink size={20} aria-hidden="true" />
              <h2>Rujukan & sumber resmi pemerintah</h2>
            </div>
            <p style={{ marginTop: 10 }}>{service.legalReferralNote}</p>
            <p className={styles.verified} style={{ marginTop: 10 }}>
              Terakhir diperiksa{" "}
              <time dateTime={service.verifiedAt}>{formatVerificationDate(service.verifiedAt)}</time>.
            </p>
            <ul className={styles.sources}>
              {service.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.label}
                    <ArrowUpRight size={16} aria-hidden="true" />
                    <span className={styles.srOnly}> (tab baru)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </article>

        <aside className={styles.aside}>
          <section className={styles.facts} data-animate="card" data-delay="60">
            <div className={styles.asideTitle}>
              <Landmark size={20} aria-hidden="true" />
              <h2>Instansi penanggung jawab</h2>
            </div>
            <dl>
              <dt>Instansi pengelola</dt>
              <dd>{institution.name}</dd>
              <dt>Estimasi verifikasi</dt>
              <dd>{service.processingEstimate}</dd>
              <dt>Hasil dokumen CIVITOWN</dt>
              <dd>{service.issuanceLabel}</dd>
              <dt>Wilayah layanan</dt>
              <dd>{service.jurisdiction}</dd>
              <dt>Kontak instansi</dt>
              <dd>
                {institution.phone} · {institution.email}
              </dd>
              <dt>Pihak terkait</dt>
              <dd>{service.relatedAuthorities.join(" · ")}</dd>
            </dl>
            <p className={styles.note}>{service.note}</p>
            {canManageThisService ? (
              <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Link
                  href={`/admin/${institution.id}`}
                  className={platformStyles.primary}
                  style={{ minHeight: 36, fontSize: 12 }}
                >
                  <ShieldCheck size={14} /> Dasbor {institution.shortName}
                </Link>
              </div>
            ) : !auth ? (
              <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Link
                  href={`/masuk?peran=admin&instansi=${institution.id}`}
                  className={platformStyles.secondary}
                  style={{ minHeight: 36, fontSize: 12 }}
                >
                  <ShieldCheck size={14} /> Masuk petugas {institution.shortName}
                </Link>
              </div>
            ) : null}
          </section>

          <section className={styles.facts} data-animate="card" data-delay="120">
            <div className={styles.asideTitle}>
              <ExternalLink size={18} aria-hidden="true" />
              <h2>Rujukan portal nasional</h2>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "#5b574e", margin: "10px 0 12px" }}>
              {service.legalReferralNote}
            </p>
            <a
              href={service.portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className={platformStyles.secondary}
              style={{ width: "100%" }}
            >
              Buka {service.portal.label} <ArrowUpRight size={15} />
            </a>
          </section>

          <section className={styles.assist} data-animate="card" data-delay="180">
            <LifeBuoy size={24} strokeWidth={1.6} aria-hidden="true" />
            <h2>Butuh pendampingan?</h2>
            <p>Sampaikan pertanyaan kepada tim CIVITOWN dan pantau jawabannya di akun Anda.</p>
            <Link href={service.actions.assistance}>
              Ajukan pendampingan <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>

      <Link href="/layanan" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke direktori layanan
      </Link>
    </main>
  );
}
