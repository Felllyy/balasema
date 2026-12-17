"use client";

import Village from "@/components/world/Village";
import LocationMenu from "./LocationMenu";

import BuildingPanel from "./BuildingPanel";
import ExplorationBar from "./ExplorationBar";
import MapToolbar from "./MapToolbar";
import SpotlightDock from "./SpotlightDock";
import { useExplorer } from "./useExplorer";
import VillageIntroduction from "./VillageIntroduction";
export default function Explorer(props: Parameters<typeof useExplorer>[0]) {
  const state = useExplorer(props);
  const {
    auth,
    isAdminScoped,
    isSuperAdmin,
    managedBuildingIds,
    selected,
    viewMode,
    stats,
    showMap,
    setShowMap,
    expanded,
    mode,
    atmosphere,
    command,
    hero,
    denah,
    mapMenu,
    item,
    ready,
    interactionState,
    choose,
  } = state;
  return (
    <section
      className={"explorer" + (expanded ? " is-expanded" : "") + (item ? " has-selection" : "")}
      data-state={interactionState}
      data-atmosphere={mode === "3d" ? atmosphere : "siang"}
      data-user-role={auth?.role ?? "guest"}
      data-user-institution={auth?.institutionId ?? ""}
      ref={hero}
      aria-label="Jelajahi desa Civitown"
      id="desa"
    >
      <div className="explorer-stage">
        <div className="contours" aria-hidden="true" />
        <div className="world-frame">
          <Village
            selected={selected}
            onSelect={choose}
            command={command}
            atmosphere={atmosphere}
            viewMode={viewMode}
            stats={stats}
            managedBuildingIds={managedBuildingIds}
            isAdminScoped={isAdminScoped}
            isSuperAdmin={isSuperAdmin}
            onReady={ready}
          />
        </div>
        <div className="stage-veil" aria-hidden="true" />

        <MapToolbar state={state} />

        <VillageIntroduction state={state} />

        <BuildingPanel state={state} />

        {showMap && (
          <div ref={mapMenu} className="map-menu-wrap">
            <LocationMenu
              selected={selected}
              managedBuildingIds={managedBuildingIds}
              isAdminScoped={isAdminScoped}
              onSelect={choose}
              onClose={() => {
                setShowMap(false);
                denah.current?.focus();
              }}
            />
          </div>
        )}

        <SpotlightDock state={state} />

        <ExplorationBar state={state} />
      </div>
    </section>
  );
}
