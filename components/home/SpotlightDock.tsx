"use client";

import { locationIds } from "@/components/world/locations";
import { buildings } from "@/data/catalog";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";

import type { ExplorerState } from "./useExplorer";
export default function SpotlightDock({ state }: { state: ExplorerState }) {
  const {
    isAdminScoped,
    authorizedBuildingId,
    interactionState,
    spotlightId,
    spotlightInst,
    spotlightOrder,
    isSpotlightLocked,
    choose,
    stepSpotlight,
  } = state;
  return (
    <div
      className="hero-dock"
      aria-label="Sorotan gedung desa"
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

    </div>
  );
}
