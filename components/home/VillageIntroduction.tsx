"use client";

import { ArrowRight, MapPin, Search, ShieldCheck } from "lucide-react";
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
  } = state;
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
            <button
              type="button"
              className="hero-secondary-orb"
              onClick={() => window.dispatchEvent(new CustomEvent("civitown:open-search"))}
            >
              <span className="orb-circle" aria-hidden="true">
                <Search size={14} />
              </span>
              <span>Cari Layanan</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
