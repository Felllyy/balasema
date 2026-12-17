import type { BuildingId } from "@/data/catalog";
import type { BuildingMapStat } from "@/lib/platform/store";

export type Atmosphere = "siang" | "senja";

export const locations = {
  perizinan: { x: -10, z: -3.65, height: 4.3, number: "01", ink: "#36645b" },
  umkm: { x: -9.95, z: 3.9, height: 3.65, number: "02", ink: "#9c5639" },
  pangan: { x: 9.7, z: -3.85, height: 3.85, number: "03", ink: "#5a6f40" },
  halal: { x: 9.75, z: 3.9, height: 4.95, number: "04", ink: "#557069" },
  informasi: { x: 0, z: -4.1, height: 5.72, number: "05", ink: "#7d6536" },
  bangunan: { x: -6.5, z: -10.35, height: 4.65, number: "06", ink: "#8f5a28" },
  lingkungan: { x: 6.15, z: -10.35, height: 3.7, number: "07", ink: "#2f766b" },
} as const satisfies Record<BuildingId, { x: number; z: number; height: number; number: string; ink: string }>;

/** Footprint of each service building in world units (x = east, z = south). */
export const footprints: Record<BuildingId, { w: number; d: number; r: number; dz: number }> = {
  perizinan: { w: 7.3, d: 5.0, r: .7, dz: .2 },
  umkm: { w: 7.3, d: 4.9, r: .7, dz: .25 },
  pangan: { w: 6.9, d: 4.9, r: .7, dz: .2 },
  halal: { w: 5.5, d: 5.5, r: 2.75, dz: .05 },
  informasi: { w: 7.6, d: 5.4, r: .8, dz: .15 },
  bangunan: { w: 6.9, d: 4.4, r: .5, dz: .15 },
  lingkungan: { w: 7.0, d: 4.4, r: 1.0, dz: .15 },
};

export const locationIds = Object.keys(locations) as BuildingId[];

/** Dimensions of the plaza and the two northern lots in world units. */
export const mapBounds = { west: -17.64, north: -14.5, width: 35.28, depth: 24.01 };

/** Width of each authored orthographic poster and its original pixel dimensions. */
export const villageViews = {
  overview: { width: 45.8, pixels: [1440, 748] },
  compact: { width: 42.8, pixels: [892, 754] },
} as const;

export type VillageViewMode = "showcase" | "explore";

export interface VillageProps {
  selected: string | null;
  onSelect: (id: string) => void;
  command: { kind: "in" | "out" | "reset" | "north"; seq: number } | null;
  atmosphere?: Atmosphere;
  viewMode?: VillageViewMode;
  stats?: Record<BuildingId, BuildingMapStat>;
  managedBuildingIds: readonly BuildingId[];
  isAdminScoped?: boolean;
  isSuperAdmin?: boolean;
  onReady?: (mode?: "3d" | "2d") => void;
}

export type Pins = Partial<Record<BuildingId, HTMLButtonElement | null>>;
