"use client";

import { ArrowLeft } from "lucide-react";

import type { ExplorerState } from "./useExplorer";
export default function MapToolbar({ state }: { state: ExplorerState }) {
  const { isAdminScoped, isSuperAdmin, mode, interactionState, returnToShowcase, camera, statusText } = state;
  return (
    <div className="stage-hud-top">
      <div className="hud-left-cluster">
        <div
          className={
            "map-status" +
            (mode === null ? " is-loading" : mode === "3d" ? " is-live" : "") +
            (isAdminScoped || isSuperAdmin ? " is-admin-badge" : "")
          }
        >
          <i />
          {statusText}
        </div>
        {interactionState === "explore" && (
          <button type="button" className="mode-return-pill" onClick={returnToShowcase}>
            <ArrowLeft size={13} />
            Ringkasan Beranda
          </button>
        )}
      </div>

      <div className="hud-right-cluster">
        <div className="hero-pillars" aria-hidden="true">
          <span>TERPADU</span>
          <span>TRANSPARAN</span>
          <span>7 GEDUNG</span>
          <span>UMKM DIGITAL</span>
        </div>
        {mode === "3d" ? (
          <button
            type="button"
            className="map-north"
            onClick={() => camera("north")}
            aria-label="Luruskan arah utara"
            title="Luruskan arah utara"
          >
            <span>U</span>
            <svg width="20" height="23" viewBox="0 0 23 27" aria-hidden="true">
              <path d="m11.5 1 6.8 22-6.8-5.3Z" fill="#23332b" />
              <path d="m11.5 1-6.8 22 6.8-5.3Z" fill="#cbbda7" stroke="#23332b" strokeWidth=".7" />
            </svg>
          </button>
        ) : (
          <div className="map-north" aria-hidden="true">
            <span>U</span>
            <svg width="20" height="23" viewBox="0 0 23 27">
              <path d="m11.5 1 6.8 22-6.8-5.3Z" fill="#23332b" />
              <path d="m11.5 1-6.8 22 6.8-5.3Z" fill="#cbbda7" stroke="#23332b" strokeWidth=".7" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
