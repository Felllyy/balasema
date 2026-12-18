"use client";

import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";

import type { ExplorerState } from "./useExplorer";
export default function VillageIntroduction({ state }: { state: ExplorerState }) {
  const {
    auth,
    isAdminScoped,
    isSuperAdmin,
    authorizedBuildingId,
    ownInstitution,
    interactionState,
    choose,
    enterExplore,
    totalScopedPending,
    darkCardHref,
    darkCardTitle,
  } = state;

  // Fakta singkat desa. Dulu berupa kartu statistik terpisah di dock; kini bagian dari blok judul
  // supaya peta tidak tertutup tiga kartu sekaligus. Angka dan labelnya sama persis.
  const facts = (
    <dl className="hero-facts" aria-label="Statistik layanan BALESEMA">
      <div>
        <dt>Instansi terpadu</dt>
        <dd>05</dd>
      </div>
      <div>
        <dt>Gedung &amp; layanan</dt>
        <dd>07</dd>
      </div>
      <div>
        <dt>
          {isAdminScoped && ownInstitution
            ? `Antrean ${ownInstitution.code}`
            : isSuperAdmin
              ? "Total antrean"
              : auth?.role === "warga"
                ? "Ajuan aktif Anda"
                : "Akun untuk semua"}
        </dt>
        <dd>{auth && auth.role !== "petugas" ? String(totalScopedPending).padStart(2, "0") : "01"}</dd>
      </div>
    </dl>
  );
  return (
    <div className="hero-copy" aria-hidden={interactionState !== "showcase" ? true : undefined}>
      {auth && isAdminScoped && ownInstitution ? (
        <>
          <div className="atlas-kicker">
            DESA 3D <span /> {ownInstitution.code} <span /> PETUGAS
          </div>
          <h1>
            Gedung
            <br />
            <em>{ownInstitution.shortName}.</em>
          </h1>
          <p>
            Aktif sebagai <strong>{auth.name}</strong> ({auth.title}). Gedung instansi Anda disorot;
            gedung lain hanya menampilkan informasi publik.
          </p>
          <div className="hero-actions">
            <Link className="primary-action" href={`/admin/${ownInstitution.id}`}>
              Dasbor {ownInstitution.shortName}
              <ArrowRight size={15} />
            </Link>
            {authorizedBuildingId && (
              <button
                type="button"
                className="hero-secondary-orb"
                onClick={() => choose(authorizedBuildingId)}
              >
                <span className="orb-circle" aria-hidden="true">
                  <MapPin size={14} />
                </span>
                <span>Fokus Gedung Anda</span>
              </button>
            )}
          </div>
          {facts}
        </>
      ) : isSuperAdmin ? (
        <>
          <div className="atlas-kicker">
            SUPER ADMIN <span /> LINTAS INSTANSI <span /> AUDIT
          </div>
          <h1>
            Satu Desa.
            <br />
            <em>Kendali 5 Instansi.</em>
          </h1>
          <p>
            Pantau antrean permohonan di kelima instansi, buka dasbor masing-masing, dan lakukan
            pemeriksaan jejak audit.
          </p>
          <div className="hero-actions">
            <button type="button" className="primary-action" onClick={() => enterExplore(true)}>
              Jelajahi Desa
              <ArrowRight size={16} />
            </button>
            <Link className="hero-secondary-orb" href="/admin/super">
              <span className="orb-circle" aria-hidden="true">
                <ShieldCheck size={14} />
              </span>
              <span>Dasbor Super Admin</span>
            </Link>
          </div>
          {facts}
        </>
      ) : (
        <>
          <div className="atlas-kicker">
            LAYANAN PUBLIK <span /> LEGALITAS <span /> UMKM
          </div>
          <h1>
            Satu Desa.
            <br />
            <em>Beragam Layanan.</em>
          </h1>
          <p>
            Pilih gedung untuk melihat syarat izinnya, ajukan dari satu akun, lalu pantau siapa yang sedang
            memeriksa berkas Anda.
          </p>
          <div className="hero-actions">
            <button type="button" className="primary-action" onClick={() => enterExplore(true)}>
              Jelajahi Desa
              <ArrowRight size={16} />
            </button>
            <Link className="hero-text-link" href={darkCardHref}>
              {darkCardTitle}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {facts}
        </>
      )}
    </div>
  );
}
