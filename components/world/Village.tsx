"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Lock } from "lucide-react";
import { buildings } from "@/data/catalog";
import { locationIds, locations, type Pins, type VillageProps } from "./locations";
import poster from "./poster-pins.json";
import { hasHardwareWebGL2 } from "./webgl";
import styles from "./village.module.css";

const Interactive = dynamic(() => import("./Interactive"), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.error ? null : this.props.children; }
}

export default function Village(props: VillageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pins = useRef<Pins>({});
  const [mode, setMode] = useState<"loading" | "3d" | "2d">("loading");
  const [supported, setSupported] = useState(false);
  const zoom2dRef = useRef(1);
  const pan2dRef = useRef({ x: 0, y: 0 });
  const drag2dRef = useRef<{ active: boolean; id: number; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });
  const applyCamera2dRef = useRef<(() => void) | null>(null);
  const lastCommandId = useRef<number | null>(null);
  const { onReady, command, selected, viewMode } = props;

  const showLive = useCallback(() => { setMode("3d"); onReady?.("3d"); }, [onReady]);
  const fallback = useCallback(() => { setMode("2d"); onReady?.("2d"); }, [onReady]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hasHardwareWebGL2()) setSupported(true);
      else fallback();
    });
    return () => cancelAnimationFrame(frame);
  }, [fallback]);

  // Apply smooth 2D cinematic camera pan/zoom directly via CSS variables when WebGL is inactive.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    if (command && command.seq !== lastCommandId.current) {
      lastCommandId.current = command.seq;
      if (mode !== "3d") {
        if (command.kind === "reset" || command.kind === "north") {
          zoom2dRef.current = 1;
          pan2dRef.current = { x: 0, y: 0 };
        } else if (command.kind === "in") {
          zoom2dRef.current = Math.min(2.1, Number((zoom2dRef.current * 1.24).toFixed(3)));
        } else {
          zoom2dRef.current = Math.max(0.9, Number((zoom2dRef.current / 1.24).toFixed(3)));
        }
      }
    }

    if (selected) {
      pan2dRef.current = { x: 0, y: 0 };
    }

    const applyCamera2d = () => {
      if (mode === "3d") {
        el.style.removeProperty("--world-tx");
        el.style.removeProperty("--world-ty");
        el.style.removeProperty("--world-scale");
        el.style.removeProperty("--inv-scale");
        return;
      }
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w < 10 || h < 10) return;

      const isCompact = w / h <= 1.5;
      const mapW = isCompact ? Math.min(w, h * 1.183024) : Math.min(w, h * 1.925134);
      const mapH = isCompact ? Math.min(w * 0.845291, h) : Math.min(w * 0.519444, h);
      const z = zoom2dRef.current;

      let scale = z;
      let tx = 0;
      let ty = 0;

      if (selected && Object.hasOwn(poster.overview, selected)) {
        const key = selected as keyof typeof poster.overview;
        const [px, py] = isCompact ? poster.compact[key] : poster.overview[key];
        scale = Math.min(2.2, Math.max(1.1, 1.52 * z));
        const bx = (px - 0.5) * mapW;
        const by = (py - 0.5) * mapH;
        const targetX = w > 860 ? w * 0.13 : 0;
        const targetY = w > 860 ? 0 : -h * 0.08;
        const maxX = w * 0.36;
        const maxY = h * 0.32;
        tx = Math.max(-maxX, Math.min(maxX, targetX - bx * scale));
        ty = Math.max(-maxY, Math.min(maxY, targetY - by * scale));
      } else if (viewMode === "showcase") {
        scale = Math.min(2.0, Math.max(0.9, 1.03 * z));
        tx = (w > 960 ? w * 0.08 : 0) + pan2dRef.current.x;
        ty = pan2dRef.current.y;
      } else {
        scale = Math.min(2.0, Math.max(0.9, 1.06 * z));
        tx = pan2dRef.current.x;
        ty = pan2dRef.current.y;
      }

      const clampX = w * 0.38;
      const clampY = h * 0.32;
      tx = Math.max(-clampX, Math.min(clampX, tx));
      ty = Math.max(-clampY, Math.min(clampY, ty));

      el.style.setProperty("--world-tx", `${tx.toFixed(1)}px`);
      el.style.setProperty("--world-ty", `${ty.toFixed(1)}px`);
      el.style.setProperty("--world-scale", scale.toFixed(4));
      el.style.setProperty("--inv-scale", (1 / scale).toFixed(4));
    };

    applyCamera2dRef.current = applyCamera2d;
    applyCamera2d();
    const ro = new ResizeObserver(applyCamera2d);
    ro.observe(el);
    return () => {
      applyCamera2dRef.current = null;
      ro.disconnect();
    };
  }, [mode, command, selected, viewMode]);

  const onPosterPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "2d" || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button")) return;
    drag2dRef.current = {
      active: true,
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: pan2dRef.current.x,
      baseY: pan2dRef.current.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    stageRef.current?.setAttribute("data-dragging", "true");
  };

  const onPosterPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = drag2dRef.current;
    if (!drag.active || drag.id !== event.pointerId) return;
    pan2dRef.current = {
      x: drag.baseX + (event.clientX - drag.startX),
      y: drag.baseY + (event.clientY - drag.startY),
    };
    applyCamera2dRef.current?.();
  };

  const onPosterPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = drag2dRef.current;
    if (!drag.active || drag.id !== event.pointerId) return;
    drag2dRef.current.active = false;
    stageRef.current?.removeAttribute("data-dragging");
  };

  const onPosterWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (mode !== "2d") return;
    if (viewMode !== "explore" && !selected) return;
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
    zoom2dRef.current = Math.max(0.9, Math.min(2.1, Number((zoom2dRef.current * factor).toFixed(3))));
    applyCamera2dRef.current?.();
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-scene-state={mode}
      data-atmosphere={props.atmosphere ?? "siang"}
      data-admin-scoped={props.isAdminScoped ? "true" : "false"}
      aria-label="Peta desa layanan BALESEMA"
    >
      {supported && mode !== "2d" && (
        <div className={styles.live}>
          <SceneBoundary onError={fallback}>
            <Interactive {...props} pins={pins} onPaint={showLive} onFailure={fallback} />
          </SceneBoundary>
        </div>
      )}

      <div
        className={styles.posterWorld}
        onPointerDown={onPosterPointerDown}
        onPointerMove={onPosterPointerMove}
        onPointerUp={onPosterPointerUp}
        onPointerCancel={onPosterPointerUp}
        onWheel={onPosterWheel}
      >
        <div
          className={styles.poster}
          role="img"
          aria-label={`Miniatur desa dengan ${locationIds.length} gedung layanan, alun-alun dan kanal`}
        />
        <div className={styles.labels} role="group" aria-label="Pilih gedung layanan">
          {locationIds.map((id) => {
            const [x, y] = poster.overview[id];
            const [mx, my] = poster.compact[id];
            const stat = props.stats?.[id];
            const isOwnAdminBuilding = props.managedBuildingIds.includes(id);
            const isLocked = Boolean(props.isAdminScoped && !isOwnAdminBuilding);
            const isAuthorized = props.isSuperAdmin || isOwnAdminBuilding;
            const hasPending = Boolean(
              !isLocked && stat && (stat.pendingApplications > 0 || stat.documentsToReview > 0),
            );
            const badgeTitle = isLocked
              ? `${buildings[id].name} · Informasi Publik (Di luar kewenangan instansi Anda)`
              : stat && hasPending
                ? `${stat.shortName} · ${String(stat.pendingApplications).padStart(2, "0")} Permohonan Menunggu · ${String(stat.documentsToReview).padStart(2, "0")} Berkas Verifikasi`
                : isOwnAdminBuilding
                  ? `${buildings[id].name} · Gedung Kewenangan Instansi Anda`
                  : buildings[id].name;

            return (
              <button
                type="button"
                key={id}
                className={styles.pin}
                aria-label={isLocked ? `${buildings[id].name} (Terkunci)` : buildings[id].name}
                aria-pressed={props.selected === id}
                title={badgeTitle}
                data-building={id}
                data-locked={isLocked ? "true" : "false"}
                data-authorized={isAuthorized ? "true" : "false"}
                data-pending-count={isLocked ? 0 : (stat?.pendingApplications ?? 0)}
                ref={(node) => { pins.current[id] = node; }}
                style={{
                  "--pin-color": isLocked ? "#748279" : locations[id].ink,
                  "--poster-x": x - 0.5,
                  "--poster-y": y - 0.5,
                  "--compact-x": mx - 0.5,
                  "--compact-y": my - 0.5,
                } as CSSProperties}
                onClick={() => props.onSelect(id)}
              >
                {hasPending && stat ? (
                  <span className={styles.badge} aria-hidden="true">
                    <i />
                    <span className={styles.badgeText}>{stat.badgeText}</span>
                    <span className={styles.badgeCompact}>
                      {stat.pendingApplications || stat.documentsToReview}
                    </span>
                  </span>
                ) : isOwnAdminBuilding ? (
                  <span className={`${styles.badge} ${styles.badgeOwn}`} aria-hidden="true">
                    <i />
                    <span className={styles.badgeText}>Instansi Anda</span>
                    <span className={styles.badgeCompact}>★</span>
                  </span>
                ) : null}

                <span className={styles.number}>
                  {isLocked ? <Lock size={10} strokeWidth={2.3} aria-hidden="true" /> : locations[id].number}
                </span>
                <span className={styles.name}>{buildings[id].name}</span>
                {isLocked && (
                  <span className={styles.lockTag} aria-hidden="true">
                    Terkunci
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
