"use client";

import { locationIds, type Atmosphere, type VillageViewMode } from "@/components/world/locations";
import { buildings, findService, services, type BuildingId } from "@/data/catalog";
import { canManageBuilding, isBuildingLockedForAuth, type AuthIdentity } from "@/lib/auth/types";
import { institutionByBuilding, institutions } from "@/lib/platform/institutions";
import type { BuildingMapStat } from "@/lib/platform/store";
import { useCallback, useEffect, useRef, useState } from "react";

function isBuilding(id: string | null): id is BuildingId {
  return id !== null && Object.hasOwn(buildings, id);
}

export function useExplorer({
  auth,
  initialLocation,
  initialMode = "showcase",
  initialStats,
}: {
  auth: AuthIdentity | null;
  initialLocation: string | null;
  initialMode?: VillageViewMode;
  initialStats?: Record<BuildingId, BuildingMapStat>;
}) {
  const isAdminScoped = auth?.role === "admin_instansi";
  const isSuperAdmin = auth?.role === "super_admin";
  const authorizedBuildingId = auth?.role === "admin_instansi" ? auth.managedBuildingId : null;
  const managedBuildingIds: BuildingId[] = isAdminScoped
    ? locationIds.filter((id) => canManageBuilding(auth, id))
    : [];
  const ownInstitution = auth?.role === "admin_instansi" && auth.institutionId ? institutions[auth.institutionId] : null;

  // Automatically focus an institution admin's camera onto their own building on entry
  const defaultSelected: BuildingId | null = isBuilding(initialLocation)
    ? initialLocation
    : authorizedBuildingId;

  const [selected, setSelected] = useState<BuildingId | null>(defaultSelected);
  const [viewMode, setViewMode] = useState<VillageViewMode>(defaultSelected ? "explore" : initialMode);
  const [spotlightIndex, setSpotlightIndex] = useState<number>(() => {
    const startId = defaultSelected ?? "perizinan";
    const idx = locationIds.indexOf(startId);
    return idx >= 0 ? idx : 0;
  });
  const [stats, setStats] = useState<Record<BuildingId, BuildingMapStat> | undefined>(initialStats);
  const [showMap, setShowMap] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<"3d" | "2d" | null>(null);
  const [atmosphere, setAtmosphere] = useState<Atmosphere>("siang");
  const [command, setCommand] = useState<{
    kind: "in" | "out" | "reset" | "north";
    seq: number;
  } | null>(null);

  const hero = useRef<HTMLElement>(null);
  const denah = useRef<HTMLButtonElement>(null);
  const mapMenu = useRef<HTMLDivElement>(null);

  const item = services.find((s) => s.id === selected);
  const selectedInstitution = selected ? institutionByBuilding[selected] : null;
  const selectedStat = selected ? stats?.[selected] : undefined;
  const isSelectedLocked = Boolean(selected && isBuildingLockedForAuth(auth, selected));
  const canManageSelected = Boolean(selected && canManageBuilding(auth, selected));
  const institutionServices = selectedInstitution
    ? selectedInstitution.serviceIds
        .map((id) => findService(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : [];
  const selectedIndex = selected ? locationIds.indexOf(selected) : -1;
  const ready = useCallback((value?: "3d" | "2d") => setMode(value ?? "3d"), []);

  // Distinct Interaction States:
  // 1. "showcase" -> Cinematic Homepage State (editorial headline + asymmetrical 3D + 3 floating bento cards)
  // 2. "explore"  -> Village Exploration State (full-bleed 3D centered + exploration controls + minimap)
  // 3. "focus"    -> Building Focus State (camera focused right-center + floating institution detail card)
  const interactionState = selected ? "focus" : viewMode;

  const spotlightId = selected ?? locationIds[spotlightIndex] ?? "perizinan";
  const spotlightInst = institutionByBuilding[spotlightId];
  const spotlightOrder = locationIds.indexOf(spotlightId) + 1;
  const isSpotlightLocked = isBuildingLockedForAuth(auth, spotlightId);

  const seenInstitutions = new Set<string>();
  const totalScopedPending = locationIds.reduce((sum, id) => {
    const stat = stats?.[id];
    if (!stat || stat.locked || seenInstitutions.has(stat.institutionId)) return sum;
    seenInstitutions.add(stat.institutionId);
    return sum + (stat.pendingApplications ?? 0);
  }, 0);

  // Refresh role-scoped notification counters when returning to the tab
  const signedIn = Boolean(auth);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    async function refreshStats() {
      try {
        const res = await fetch("/api/map-stats", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { stats?: Record<BuildingId, BuildingMapStat> };
        if (active && data.stats) setStats(data.stats);
      } catch {
        // Keep last known counters silently on transient network issues
      }
    }
    const onFocus = () => {
      void refreshStats();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [signedIn]);

  const choose = useCallback((id: string | null) => {
    if (id !== null && !isBuilding(id)) return;
    setSelected(id);
    if (id) {
      const idx = locationIds.indexOf(id);
      if (idx >= 0) setSpotlightIndex(idx);
    }
    setShowMap(false);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("lokasi", id);
    else url.searchParams.delete("lokasi");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const enterExplore = useCallback(
    (openMinimap = true) => {
      choose(null);
      setViewMode("explore");
      if (openMinimap) setShowMap(true);
      if (window.matchMedia("(max-width: 900px)").matches) {
        denah.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    },
    [choose],
  );

  const returnToShowcase = useCallback(() => {
    choose(null);
    setShowMap(false);
    setViewMode("showcase");
  }, [choose]);

  // Listen to left utility dock mode events (Beranda <-> Jelajahi Desa)
  useEffect(() => {
    function onVillageMode(event: Event) {
      const detail = (event as CustomEvent<"showcase" | "explore">).detail;
      if (detail === "explore") enterExplore(true);
      else if (detail === "showcase") returnToShowcase();
    }
    window.addEventListener("civitown:village-mode", onVillageMode);
    return () => window.removeEventListener("civitown:village-mode", onVillageMode);
  }, [enterExplore, returnToShowcase]);

  // Broadcast live interaction state to SidebarRail active indicators
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("civitown:village-state", { detail: interactionState }));
  }, [interactionState]);

  const stepLocation = useCallback(
    (delta: number) => {
      if (!selected) return;
      const current = locationIds.indexOf(selected);
      const next = locationIds[(current + delta + locationIds.length) % locationIds.length];
      choose(next);
    },
    [selected, choose],
  );

  const stepSpotlight = useCallback(
    (delta: number) => {
      if (selected) {
        stepLocation(delta);
        return;
      }
      setSpotlightIndex((prev) => (prev + delta + locationIds.length) % locationIds.length);
    },
    [selected, stepLocation],
  );

  function camera(kind: "in" | "out" | "reset" | "north") {
    if (kind === "reset") {
      choose(null);
    }
    setCommand((previous) => ({ kind, seq: (previous?.seq ?? 0) + 1 }));
  }

  function openMap() {
    if (!showMap && !selected && viewMode === "showcase") {
      setViewMode("explore");
    }
    setShowMap((v) => !v);
  }

  useEffect(() => {
    if (!showMap) return;
    mapMenu.current?.querySelector<HTMLButtonElement>(".location-choice")?.focus({ preventScroll: true });
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (mapMenu.current?.contains(target) || denah.current?.contains(target)) return;
      setShowMap(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [showMap]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (event.key === "Escape") {
        if (showMap) {
          setShowMap(false);
          denah.current?.focus();
        } else if (expanded) setExpanded(false);
        else if (selected) choose(null);
        else if (viewMode === "explore") setViewMode("showcase");
      } else if (!typing && selected && !showMap) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          stepLocation(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepLocation(-1);
        }
      }
    }
    function onPop() {
      const value = new URLSearchParams(window.location.search).get("lokasi");
      setSelected(isBuilding(value) ? value : null);
      setShowMap(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPop);
    };
  }, [expanded, selected, showMap, viewMode, choose, stepLocation]);

  useEffect(() => {
    if (!expanded) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const siblingElements = [
      ...document.querySelectorAll<HTMLElement>(
        ".global-header,.sidebar-rail,.global-footer,.home-below,.skip-link",
      ),
    ];
    siblingElements.forEach((el) => {
      el.inert = true;
    });
    return () => {
      document.body.style.overflow = originalOverflow;
      siblingElements.forEach((el) => {
        el.inert = false;
      });
    };
  }, [expanded]);

  const statusText =
    mode === null
      ? "MEMUAT DESA"
      : isAdminScoped && ownInstitution
        ? `ADMIN ${ownInstitution.code} · ${mode === "2d" ? "PETA" : atmosphere === "senja" ? "SENJA" : "DESA 3D"}`
        : isSuperAdmin
          ? `SUPER ADMIN · ${mode === "2d" ? "PETA 5 INSTANSI" : atmosphere === "senja" ? "SENJA" : "5 INSTANSI"}`
          : mode === "2d"
            ? "PETA ILUSTRASI"
            : interactionState === "explore"
              ? atmosphere === "senja"
                ? "EKSPLORASI · SENJA"
                : "MODE EKSPLORASI · 7 GEDUNG"
              : atmosphere === "senja"
                ? "DESA · SENJA"
                : "DESA INTERAKTIF";

  const darkCardHref =
    isAdminScoped && ownInstitution
      ? `/admin/${ownInstitution.id}`
      : isSuperAdmin
        ? "/admin/super"
        : auth?.role === "petugas"
          ? "/pendampingan"
          : auth
            ? "/dasbor"
            : "/layanan";

  const darkCardTitle =
    isAdminScoped && ownInstitution
      ? `Kelola ${ownInstitution.shortName}`
      : isSuperAdmin
        ? "Kendali Super Admin"
        : auth?.role === "petugas"
          ? "Meja Petugas Aktif"
          : auth
            ? "Wujudkan Legalitas Usaha"
            : "Mulai Urus Izin Usaha";

  const darkCardSubtitle =
    isAdminScoped && ownInstitution
      ? "Verifikasi berkas masuk & proses antrean instansi Anda."
      : isSuperAdmin
        ? "Pantau seluruh 5 instansi, permohonan, dan audit sistem."
        : auth?.role === "petugas"
          ? "Tanggapi konsultasi & pertanyaan pelaku UMKM."
          : auth
            ? "Daftarkan UMKM, unggah berkas, dan lacak progres izin."
            : "Lihat syarat tiap layanan, lalu ajukan dari satu akun.";

  return {
    auth,
    isAdminScoped,
    isSuperAdmin,
    authorizedBuildingId,
    managedBuildingIds,
    ownInstitution,
    selected,
    viewMode,
    stats,
    showMap,
    setShowMap,
    expanded,
    setExpanded,
    mode,
    atmosphere,
    setAtmosphere,
    command,
    hero,
    denah,
    mapMenu,
    item,
    selectedInstitution,
    selectedStat,
    isSelectedLocked,
    canManageSelected,
    institutionServices,
    selectedIndex,
    ready,
    interactionState,
    spotlightId,
    spotlightInst,
    spotlightOrder,
    isSpotlightLocked,
    totalScopedPending,
    choose,
    enterExplore,
    returnToShowcase,
    stepLocation,
    stepSpotlight,
    camera,
    openMap,
    statusText,
    darkCardHref,
    darkCardTitle,
    darkCardSubtitle,
  } as const;
}
export type ExplorerState = ReturnType<typeof useExplorer>;
