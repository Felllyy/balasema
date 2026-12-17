"use client";

import { locationIds } from "@/components/world/locations";
import { buildings } from "@/data/catalog";
import { ArrowLeft, ArrowRight, ArrowUpRight, FileCheck2, Landmark, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { ExplorerState } from "./useExplorer";
export default function SpotlightDock({ state }: { state: ExplorerState }) {
  const {
    auth,
    isAdminScoped,
    isSuperAdmin,
    authorizedBuildingId,
    ownInstitution,
    interactionState,
    spotlightId,
    spotlightInst,
    spotlightOrder,
    isSpotlightLocked,
    totalScopedPending,
    choose,
    stepSpotlight,
    darkCardHref,
    darkCardTitle,
    darkCardSubtitle,
  } = state;
  return (
    <div
      className="hero-dock"
      aria-label="Ringkasan interaktif CIVITOWN"
      aria-hidden={interactionState !== "showcase" ? true : undefined}
    >
      <div className="dock-card dock-feature">
        <div className="dock-thumb">
          <span className="dock-pill">
            {isAdminScoped && spotlightId === authorizedBuildingId
              ? "Gedung Anda"
              : isSpotlightLocked
                ? "Info publik"
                : "Gedung desa"}
          </span>
          <Image
            src={`/world/${spotlightId}.webp`}
            alt=""
            width={180}
            height={120}
            className="dock-thumb-img"
          />
        </div>
        <div className="dock-feature-body">
          <div className="dock-feature-head">
            <strong className="dock-feature-title">{buildings[spotlightId].name}</strong>
            <span className="dock-counter">
              {String(spotlightOrder).padStart(2, "0")} / 0{locationIds.length}
            </span>
          </div>
          <p>{spotlightInst.description}</p>
          <div className="dock-feature-foot">
            <button type="button" className="dock-focus-link" onClick={() => choose(spotlightId)}>
              Fokus di peta 3D
              <ArrowRight size={13} />
            </button>
            <div className="dock-nav-group">
              <div className="dock-bars" aria-hidden="true">
                {locationIds.map((id) => (
                  <span key={id} data-active={id === spotlightId ? "true" : "false"} />
                ))}
              </div>
              <button
                type="button"
                className="dock-circle-btn"
                aria-label="Sorotan gedung sebelumnya"
                onClick={() => stepSpotlight(-1)}
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                className="dock-circle-btn is-dark"
                aria-label="Sorotan gedung berikutnya"
                onClick={() => stepSpotlight(1)}
              >
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="dock-card dock-metrics" aria-label="Statistik layanan CIVITOWN">
        <div className="dock-metric-item">
          <Landmark size={18} strokeWidth={1.6} aria-hidden="true" />
          <strong>05</strong>
          <span>Instansi Terpadu</span>
        </div>
        <div className="dock-metric-item">
          <FileCheck2 size={18} strokeWidth={1.6} aria-hidden="true" />
          <strong>07</strong>
          <span>Gedung & Layanan</span>
        </div>
        <div className="dock-metric-item">
          <ShieldCheck size={18} strokeWidth={1.6} aria-hidden="true" />
          <strong>{auth && auth.role !== "petugas" ? String(totalScopedPending).padStart(2, "0") : "01"}</strong>
          <span>
            {isAdminScoped && ownInstitution
              ? `Antrean ${ownInstitution.code}`
              : isSuperAdmin
                ? "Total Antrean"
                : auth?.role === "warga"
                  ? "Ajuan Aktif Anda"
                  : "Akun untuk Semua"}
          </span>
        </div>
      </div>

      <Link href={darkCardHref} className="dock-card dock-cta">
        <div className="dock-cta-top">
          <span className="dock-cta-orb">
            <Image
              src={
                isAdminScoped && authorizedBuildingId
                  ? `/world/${authorizedBuildingId}.webp`
                  : "/world/overview.webp"
              }
              alt=""
              width={38}
              height={38}
            />
          </span>
          <span className="dock-cta-arrow" aria-hidden="true">
            <ArrowUpRight size={16} />
          </span>
        </div>
        <div className="dock-cta-copy">
          <strong>{darkCardTitle}</strong>
          <span>{darkCardSubtitle}</span>
        </div>
      </Link>
    </div>
  );
}
