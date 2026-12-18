import Explorer from "@/components/home/Explorer";
import { ClosingCta, HowItWorks } from "@/components/home/HomeSections";
import PurposeSection from "@/components/home/PurposeSection";
import VillageStory from "@/components/home/VillageStory";
import { locations } from "@/components/world/locations";
import { loadHome } from "@/controllers/Home";
import { institutions } from "@/lib/platform/institutions";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  FileBadge,
  HandHelping,
  Landmark,
  MapPin,
  ShieldCheck,
  Sprout,
  Store,
  Wheat,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import "./home.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function Home(props: Parameters<typeof loadHome>[0]) {
  const model = await loadHome(props);
  const {
    auth,
    initialLocation,
    initialMode,
    initialStats,
    adminInst,
    adminServices,
    nibService,
    umkmService,
    panganService,
    directoryIndexServices,
    storyStops,
  } = model;
  // Guests and citizens get the full story; staff and Super Admin keep their working home.
  const isPublic = !auth || auth.role === "warga";
  return (
    <main className="home-canvas-root">
      {/* FULL-VIEWPORT ARCHITECTURAL 3D CANVAS */}
      <div className="home-hero-band">
        <div className="home-hero-frame">
          <Explorer
            key={`${auth?.role ?? "guest"}-${auth?.institutionId ?? "all"}-${initialLocation ?? "default"}-${initialMode}`}
            auth={auth}
            initialLocation={initialLocation}
            initialMode={initialMode}
            initialStats={initialStats}
          />
        </div>
      </div>

      {isPublic && <VillageStory stops={storyStops} />}

      {/* ASYMMETRICAL EDITORIAL CONTENT BELOW THE FOLD */}
      <div className="home-services-band">
        <div className="home-below shell" data-public={isPublic}>
        {auth && adminInst ? (
          <>
            <section className="featured-section" aria-labelledby="featured-title">
              <div className="section-intro" data-animate="mask">
                <div>
                  <div className="section-tag">
                    <Landmark size={13} />
                    KEWENANGAN INSTANSI · {adminInst.code}
                  </div>
                  <h2 id="featured-title">
                    Layanan {adminInst.shortName}
                    <span>.</span>
                  </h2>
                </div>
                <Link href={`/admin/${adminInst.id}`} className="all-services">
                  Buka dasbor antrean
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="section-rule" data-animate="line" aria-hidden="true" />
              <div className="admin-service-grid">
                {adminServices.map((service, index) => {
                  const hasIllustration =
                    service.buildingId === "perizinan" ||
                    service.buildingId === "umkm" ||
                    service.buildingId === "pangan";
                  const cardImage = hasIllustration
                    ? `/illustrations/${service.buildingId}.webp`
                    : `/world/${service.buildingId}.webp`;
                  return (
                    <Link
                      className={"feature-card feature-" + service.buildingId}
                      href={service.actions.guide}
                      key={service.id}
                      data-animate="card"
                      data-delay={String(index * 80)}
                    >
                      <div className="card-art">
                        <div className="atlas-grid" />
                        <Image
                          alt=""
                          src={cardImage}
                          width={580}
                          height={580}
                          sizes="(max-width: 560px) 85vw, 42vw"
                        />
                        <span className="art-label">
                          <Landmark size={13} />
                          {adminInst.shortName}
                        </span>
                      </div>
                      <div className="card-body">
                        <div>
                          <span className="card-locale">{service.buildingName}</span>
                          <h3>{service.title}</h3>
                          <p className="card-summary">{service.summary}</p>
                        </div>
                        <span className="card-arrow">
                          <ArrowUpRight size={19} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="help-band" data-animate="rise">
              <span className="help-symbol">
                <ShieldCheck size={24} />
              </span>
              <div>
                <h2>Kembali ke antrean verifikasi {adminInst.shortName}</h2>
                <p>
                  Masuk sebagai {auth.name} ({auth.title}). Proses berkas masuk, kirim catatan revisi, atau
                  terbitkan rekomendasi resmi.
                </p>
              </div>
              <Link href={`/admin/${adminInst.id}`}>
                Buka Dasbor {adminInst.shortName}
                <ChevronRight size={16} />
              </Link>
              <Sprout className="help-plant" size={62} aria-hidden="true" />
            </section>
          </>
        ) : (
          <>
            {/* ASYMMETRICAL EDITORIAL SHOWCASE: 1 Featured Lead + 2 Stacked Duo */}
            <section className="featured-section" id="layanan-desa" aria-labelledby="featured-title">
              <div className="section-intro" data-animate="mask">
                <div>
                  <div className="section-tag">
                    <BookOpen size={13} />
                    KURASI LAYANAN UMKM
                  </div>
                  <h2 id="featured-title">
                    Mulai dari fondasi usaha<span>.</span>
                  </h2>
                </div>
                <Link href="/layanan" className="all-services">
                  Semua 7 layanan
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="section-rule" data-animate="line" aria-hidden="true" />

              <div className="editorial-bento">
                {/* Large Lead Editorial Card */}
                <article className="editorial-lead feature-perizinan" data-animate="card" data-delay="0">
                  <div className="lead-art">
                    <div className="atlas-grid" />
                    <Image
                      alt=""
                      src="/illustrations/perizinan.webp"
                      width={620}
                      height={460}
                      data-parallax="14"
                      sizes="(max-width: 900px) 92vw, 48vw"
                    />
                    <span className="art-label">
                      <FileBadge size={13} />
                      01 · Perizinan Berusaha
                    </span>
                  </div>
                  <div className="lead-body">
                    <span className="card-locale">{nibService.buildingName} · DPMPTSP</span>
                    <h3>Pendaftaran NIB & Pemetaan Risiko OSS</h3>
                    <p>{nibService.summary}</p>
                    <ul className="lead-checklist">
                      {nibService.requirements.slice(0, 2).map((req) => (
                        <li key={req}>
                          <Check size={14} aria-hidden="true" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="lead-actions">
                      <Link href={nibService.actions.guide} className="lead-primary">
                        Buka panduan NIB
                        <ArrowRight size={15} />
                      </Link>
                      <Link href={nibService.actions.village} className="lead-ghost">
                        <MapPin size={14} />
                        Lihat di peta 3D
                      </Link>
                    </div>
                  </div>
                </article>

                {/* Right Stacked Editorial Duo */}
                <div className="editorial-duo">
                  <Link
                    href={umkmService.actions.guide}
                    className="duo-card feature-umkm"
                    data-animate="card"
                    data-delay="90"
                  >
                    <div className="duo-art">
                      <Image alt="" src="/world/umkm.webp" width={220} height={160} data-parallax="10" />
                    </div>
                    <div className="duo-body">
                      <span className="art-label-inline">
                        <Store size={12} /> Pengembangan Usaha
                      </span>
                      <h3>Pendampingan UMKM</h3>
                      <p>{umkmService.summary}</p>
                      <span className="duo-meta">{umkmService.buildingName} · Dinas Koperasi & UMKM</span>
                    </div>
                    <span className="card-arrow">
                      <ArrowUpRight size={18} />
                    </span>
                  </Link>

                  <Link
                    href={panganService.actions.guide}
                    className="duo-card feature-pangan"
                    data-animate="card"
                    data-delay="170"
                  >
                    <div className="duo-art">
                      <Image alt="" src="/world/pangan.webp" width={220} height={160} data-parallax="10" />
                    </div>
                    <div className="duo-body">
                      <span className="art-label-inline">
                        <Wheat size={12} /> Keamanan Pangan
                      </span>
                      <h3>Panduan SPP-IRT</h3>
                      <p>{panganService.summary}</p>
                      <span className="duo-meta">{panganService.buildingName} · Dinas Kesehatan</span>
                    </div>
                    <span className="card-arrow">
                      <ArrowUpRight size={18} />
                    </span>
                  </Link>
                </div>
              </div>

              {/* ARCHITECTURAL INDEX ROWS (Buildings 04–07) */}
              <div
                className="village-index"
                aria-label="Gedung layanan lainnya di Desa Balesema"
                data-animate="rise"
              >
                {directoryIndexServices.map((svc, idx) => {
                  const site = locations[svc.buildingId];
                  const inst = institutions[svc.institutionId];
                  return (
                    <div key={svc.id} className="index-row" data-animate="row" data-delay={String(idx * 65)}>
                      <span className="index-num" style={{ backgroundColor: site.ink }}>
                        {site.number}
                      </span>
                      <div className="index-main">
                        <div className="index-eyebrow">
                          {svc.buildingName} · {inst.shortName}
                        </div>
                        <h3>{svc.title}</h3>
                      </div>
                      <p className="index-desc">{svc.summary}</p>
                      <div className="index-actions">
                        <Link
                          href={svc.actions.village}
                          className="index-map-btn"
                          title={`Fokus ${svc.buildingName} di peta 3D`}
                        >
                          <MapPin size={14} />
                          Peta 3D
                        </Link>
                        <Link href={svc.actions.guide} className="index-guide-btn">
                          Panduan
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {auth?.role === "super_admin" ? (
              <section className="help-band" data-animate="rise">
                <span className="help-symbol">
                  <ShieldCheck size={24} />
                </span>
                <div>
                  <h2>Pusat kendali Super Admin lintas 5 instansi</h2>
                  <p>Pantau seluruh antrean permohonan, kinerja instansi, dan jejak audit sistem BALESEMA.</p>
                </div>
                <Link href="/admin/super">
                  Buka Dasbor Super Admin
                  <ChevronRight size={16} />
                </Link>
                <Sprout className="help-plant" size={62} aria-hidden="true" />
              </section>
            ) : isPublic ? null : (
              <section className="help-band" data-animate="rise">
                <span className="help-symbol">
                  <HandHelping size={26} />
                </span>
                <div>
                  <h2>Perlu arahan personal untuk legalitas usaha Anda?</h2>
                  <p>Konsultasikan kebutuhan KBLI, SPP-IRT, atau halal langsung dengan petugas BALESEMA.</p>
                </div>
                <Link href="/pendampingan">
                  Ajukan pendampingan
                  <ChevronRight size={16} />
                </Link>
                <Sprout className="help-plant" size={62} aria-hidden="true" />
              </section>
            )}
          </>
        )}
        </div>
      </div>

      {isPublic && (
        <>
          <HowItWorks />
          <PurposeSection />
          <ClosingCta signedIn={Boolean(auth)} />
        </>
      )}
    </main>
  );
}
