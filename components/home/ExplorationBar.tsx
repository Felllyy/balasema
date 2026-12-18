"use client";

import { locationIds, locations } from "@/components/world/locations";
import {
  Check,
  ChevronDown,
  Expand,
  Hand,
  Landmark,
  Map,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Shrink,
  Sun,
  Sunset,
} from "lucide-react";

import type { ExplorerState } from "./useExplorer";
export default function ExplorationBar({ state }: { state: ExplorerState }) {
  const {
    isAdminScoped,
    authorizedBuildingId,
    ownInstitution,
    selected,
    showMap,
    expanded,
    setExpanded,
    mode,
    atmosphere,
    setAtmosphere,
    denah,
    item,
    isSelectedLocked,
    choose,
    camera,
    openMap,
  } = state;
  return (
    <div className="explore-bar">
      <div className="map-address">
        <MapPin size={14} />
        <strong>Desa Balesema</strong>
        <span className="tiny-divider" />
        {item ? (
          <span className="map-active-loc">
            <i
              style={{
                backgroundColor: isSelectedLocked ? "#6c675e" : locations[item.buildingId].ink,
              }}
            />
            {item.buildingName}
            {isSelectedLocked ? " (Terkunci)" : ""}
          </span>
        ) : isAdminScoped && ownInstitution ? (
          <span className="map-active-loc">
            <i style={{ backgroundColor: ownInstitution.color }} />
            Workspace {ownInstitution.shortName}
          </span>
        ) : (
          <span>{locationIds.length} lokasi layanan</span>
        )}
      </div>

      <div className="explore-bar-right">
        {isAdminScoped && ownInstitution && authorizedBuildingId && selected !== authorizedBuildingId && (
          <button
            type="button"
            className="own-building-shortcut"
            onClick={() => choose(authorizedBuildingId)}
          >
            <Landmark size={13} />
            Fokus {ownInstitution.shortName}
          </button>
        )}
        <span className="interaction-tip">
          {mode === "3d" ? <Hand size={13} /> : <Check size={13} />}{" "}
          {isAdminScoped
            ? mode === "2d"
              ? "Mode 2D (WebGL nonaktif) · Seret untuk geser"
              : "Seret untuk memutar · Gedung Anda disorot"
            : mode === "3d"
              ? "Seret untuk memutar · Klik bangunan"
              : "Mode 2D (WebGL nonaktif) · Seret untuk geser · Klik bangunan"}
        </span>

        <div className="map-tools">
          {mode !== null && (
            <>
              <button
                type="button"
                className={"atmosphere-toggle" + (atmosphere === "senja" ? " is-dusk" : "")}
                aria-label={atmosphere === "siang" ? "Ubah suasana ke senja" : "Ubah suasana ke siang"}
                aria-pressed={atmosphere === "senja"}
                title={atmosphere === "siang" ? "Suasana senja" : "Suasana siang"}
                onClick={() => setAtmosphere((v) => (v === "siang" ? "senja" : "siang"))}
              >
                {atmosphere === "siang" ? <Sunset /> : <Sun />}
              </button>
              <div className="zoom-tools">
                <button aria-label="Perbesar desa" title="Perbesar" onClick={() => camera("in")}>
                  <Plus />
                </button>
                <button aria-label="Perkecil desa" title="Perkecil" onClick={() => camera("out")}>
                  <Minus />
                </button>
                <button aria-label="Atur ulang kamera" title="Tampilan awal" onClick={() => camera("reset")}>
                  <RotateCcw />
                </button>
              </div>
            </>
          )}
          <button
            aria-label={expanded ? "Tutup layar penuh" : "Layar penuh desa"}
            aria-pressed={expanded}
            title="Layar penuh"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <Shrink /> : <Expand />}
          </button>
        </div>

        <button className="plan-trigger" ref={denah} aria-expanded={showMap} onClick={openMap}>
          <Map size={14} />
          Denah desa
          <ChevronDown size={13} className={showMap ? "is-open" : undefined} />
        </button>
      </div>
    </div>
  );
}
