"use client";

import { MotionConfig, motion, type Variants } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { BuildingId } from "@/data/catalog";
import { locationIds, locations } from "@/components/world/locations";
import posterPins from "@/components/world/poster-pins.json";
import type { StoryPose } from "@/components/world/StoryCanvas";
import { hasHardwareWebGL2 } from "@/components/world/webgl";
import styles from "./story.module.css";

const StoryCanvas = dynamic(() => import("@/components/world/StoryCanvas"), {
  ssr: false,
});

export interface StoryStop {
  id: BuildingId;
  number: string;
  building: string;
  purpose: string;
  institution: string;
  institutionCode: string;
  service: string;
  estimate: string;
  steps: string[];
  guide: string;
  village: string;
}

interface PosterPose {
  fx: number;
  fy: number;
  zoom: number;
  shiftX: number;
}

/** Camera for each stop in 3D mode. Angles differ per building so every arrival reads as a new view. */
const stopPoses: Partial<Record<BuildingId, StoryPose>> = {
  perizinan: {
    target: [-10, 1.7, -3.65],
    azimuth: 32,
    elevation: 31,
    zoom: 1.75,
    shift: 0.3,
  },
  pangan: {
    target: [9.7, 1.6, -3.85],
    azimuth: 14,
    elevation: 42,
    zoom: 1.75,
    shift: 0.3,
  },
  halal: {
    target: [9.75, 2, 3.9],
    azimuth: -14,
    elevation: 30,
    zoom: 1.75,
    shift: 0.3,
  },
};
const preRoll: StoryPose = {
  target: [0, 0.9, -3],
  azimuth: 4,
  elevation: 60,
  zoom: 0.56,
  shift: 0.36,
};
const overview: StoryPose = {
  target: [0, 0.9, -2.6],
  azimuth: 18,
  elevation: 38,
  zoom: 0.68,
  shift: 0.38,
};
const closing: StoryPose = {
  target: [0, 0.9, -2.6],
  azimuth: 26,
  elevation: 42,
  zoom: 0.66,
  shift: 0.38,
};

function poseFor(id: BuildingId): StoryPose {
  const site = locations[id];
  return (
    stopPoses[id] ?? {
      target: [site.x, 1.7, site.z],
      azimuth: 20,
      elevation: 31,
      zoom: 1.75,
      shift: 0.3,
    }
  );
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function samplePosterPose(poses: readonly PosterPose[], p: number): PosterPose {
  const last = poses.length - 1;
  const clamped = clamp(p, 0, last);
  const i = Math.min(Math.floor(clamped), last - 1);
  const f = clamped - i;
  const a = poses[i];
  const b = poses[i + 1];
  const t = i === 0 ? easeInOutCubic(f) : easeInOutCubic(clamp((f - 0.16) / 0.68, 0, 1));
  return {
    fx: lerp(a.fx, b.fx, t),
    fy: lerp(a.fy, b.fy, t),
    zoom: lerp(a.zoom, b.zoom, t),
    shiftX: lerp(a.shiftX, b.shiftX, t),
  };
}

const ease = [0.22, 1, 0.36, 1] as const;
const panelMotion: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.62,
      ease,
      staggerChildren: 0.06,
      delayChildren: 0.08,
    },
  },
};
const itemMotion: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
};

/** Any failure inside the 3D stage leaves the animated 2D cinematic stage active. */
class StageBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function VillageStory({ stops }: { stops: StoryStop[] }) {
  const sceneCount = stops.length + 2;
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const markers = useRef<Partial<Record<BuildingId, HTMLElement | null>>>({});
  const leader = useRef<SVGSVGElement>(null);
  const leaderStart = useRef({ x: -1, y: 0 });
  const progress = useRef(0);
  const focusRef = useRef<BuildingId | null>(null);
  const bridge = useRef<(() => void) | null>(null);
  const posterKickRef = useRef<(() => void) | null>(null);

  const [poses] = useState<StoryPose[]>(() => [
    preRoll,
    overview,
    ...stops.map((stop) => poseFor(stop.id)),
    closing,
  ]);
  const posterPoses = useMemo<PosterPose[]>(() => [
    { fx: 0.5, fy: 0.5, zoom: 0.9, shiftX: 0.08 },
    { fx: 0.5, fy: 0.5, zoom: 1.0, shiftX: 0.11 },
    ...stops.map((stop) => {
      const [px, py] = posterPins.overview[stop.id];
      return {
        fx: px,
        fy: py,
        zoom: stop.id === "perizinan" ? 2.08 : 2.22,
        shiftX: 0.16,
      };
    }),
    { fx: 0.5, fy: 0.5, zoom: 1.04, shiftX: 0.1 },
  ], [stops]);

  const [active, setActive] = useState(0);
  const [stage, setStage] = useState<"poster" | "loading" | "3d">("poster");
  const [markersReady, setMarkersReady] = useState(false);

  const focus =
    active >= 1 && active <= stops.length ? stops[active - 1].id : null;

  useEffect(() => {
    focusRef.current = focus;
    posterKickRef.current?.();
  }, [focus]);

  // Mount the 3D stage on viewports >= 768px only AFTER the user scrolls toward #cerita-desa
  // and after verifying genuine hardware WebGL2 (avoids dual WebGL2 GPU contention at y=0 in Chrome).
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !hasHardwareWebGL2()) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const checkNear = () => {
      if (window.scrollY < 80) return false;
      const rect = section.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.92 && rect.bottom > -200;
    };
    const decide = () => {
      if (checkNear() && wide.matches) {
        setStage((current) => (current === "poster" ? "loading" : current));
      }
    };
    decide();
    window.addEventListener("scroll", decide, { passive: true });
    wide.addEventListener("change", decide);
    return () => {
      window.removeEventListener("scroll", decide);
      wide.removeEventListener("change", decide);
    };
  }, []);

  // 60fps Damped 2D Cinematic Camera Loop when WebGL 3D is inactive (e.g. Chrome without WebGL2,
  // or while the 3D model is still loading). Drives exact zoom/pan, roof markers, spotlight,
  // and the live curved white SVG leader line from the left story card to each focused building.
  useEffect(() => {
    if (stage === "3d") {
      posterKickRef.current = null;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;
    let lastTime = 0;
    let current: PosterPose | null = null;
    let readySent = false;
    const markerBoundsCache: Record<string, string> = {};
    let lastLeaderVisible = "";
    let lastSpotOpacity = "";

    const drawFrame = (now: number) => {
      rafId = 0;
      const sectionEl = sectionRef.current;
      const stageEl = stageRef.current;
      const posterEl = posterRef.current;
      if (!stageEl || !posterEl) return;
      // Skip 2D rAF work completely when #cerita-desa is far off-screen
      if (sectionEl) {
        const sr = sectionEl.getBoundingClientRect();
        if (sr.bottom < -360 || sr.top > window.innerHeight + 360) {
          lastTime = 0;
          return;
        }
      }

      const stageW = stageEl.clientWidth;
      const stageH = stageEl.clientHeight;
      if (stageW < 10 || stageH < 10) return;

      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.06) : 0.016;
      lastTime = now;

      const desired = samplePosterPose(posterPoses, progress.current ?? 0);
      let settling = false;

      if (!current || reduced.matches) {
        current = { ...desired };
      } else {
        const mix = 1 - Math.exp(-7.8 * dt);
        current.fx = lerp(current.fx, desired.fx, mix);
        current.fy = lerp(current.fy, desired.fy, mix);
        current.zoom = lerp(current.zoom, desired.zoom, mix);
        current.shiftX = lerp(current.shiftX, desired.shiftX, mix);
        settling =
          Math.abs(current.zoom - desired.zoom) > 0.0008 ||
          Math.abs(current.fx - desired.fx) > 0.0005 ||
          Math.abs(current.fy - desired.fy) > 0.0005 ||
          Math.abs(current.shiftX - desired.shiftX) > 0.0005;
      }

      const imgW = posterEl.offsetWidth || Math.min(stageW * 0.74, 1160);
      const imgH = posterEl.offsetHeight || imgW * (748 / 1440);

      const tx = stageW * current.shiftX - (current.fx - 0.5) * imgW * current.zoom;
      const ty = stageH * 0.01 - (current.fy - 0.5) * imgH * current.zoom;

      stageEl.style.setProperty("--p-tx", `${tx.toFixed(2)}px`);
      stageEl.style.setProperty("--p-ty", `${ty.toFixed(2)}px`);
      stageEl.style.setProperty("--p-scale", current.zoom.toFixed(4));

      // Project all 7 building pins onto exact zoomed/panned poster coordinates
      const list = markers.current;
      let focusX = -1;
      let focusY = -1;
      const activeFocus = focusRef.current;

      for (const id of locationIds) {
        const [px, py] = posterPins.overview[id];
        const x = stageW * 0.5 + tx + (px - 0.5) * imgW * current.zoom;
        const y = stageH * 0.5 + ty + (py - 0.5) * imgH * current.zoom;
        const node = list[id];
        if (node) {
          node.style.setProperty("--mx", `${x.toFixed(1)}px`);
          node.style.setProperty("--my", `${y.toFixed(1)}px`);
          const inBoundsStr = String(x > 24 && x < stageW - 24 && y > 72 && y < stageH - 24);
          if (markerBoundsCache[id] !== inBoundsStr) {
            markerBoundsCache[id] = inBoundsStr;
            node.setAttribute("data-inbounds", inBoundsStr);
          }
        }
        if (id === activeFocus) {
          focusX = x;
          focusY = y;
        }
      }

      if (!readySent) {
        readySent = true;
        setMarkersReady(true);
      }

      // GPU-composited radial spotlight moved via transform (zero full-screen gradient repaint)
      if (focusX >= 0 && focusY >= 0) {
        stageEl.style.setProperty("--spot-x", `${focusX.toFixed(1)}px`);
        stageEl.style.setProperty("--spot-y", `${focusY.toFixed(1)}px`);
        if (lastSpotOpacity !== "1") {
          lastSpotOpacity = "1";
          stageEl.style.setProperty("--spot-opacity", "1");
        }
      } else if (lastSpotOpacity !== "0") {
        lastSpotOpacity = "0";
        stageEl.style.setProperty("--spot-opacity", "0");
      }

      // Draw live curved SVG leader line from the left story panel to the focused building
      const svg = leader.current;
      if (svg) {
        const paths = svg.querySelectorAll("path");
        const dot = svg.querySelector("circle");
        const start = leaderStart.current;
        const show = focusX >= 0 && start && start.x > 0 && focusX > start.x + 48;
        if (show && dot) {
          const endY = focusY + 10;
          const bend = Math.max(36, (focusX - start.x) * 0.42);
          const d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} C ${(start.x + bend).toFixed(1)} ${start.y.toFixed(1)}, ${(focusX - bend * 0.35).toFixed(1)} ${endY.toFixed(1)}, ${focusX.toFixed(1)} ${endY.toFixed(1)}`;
          for (const path of paths) path.setAttribute("d", d);
          dot.setAttribute("cx", focusX.toFixed(1));
          dot.setAttribute("cy", endY.toFixed(1));
        }
        const showStr = String(Boolean(show));
        if (lastLeaderVisible !== showStr) {
          lastLeaderVisible = showStr;
          svg.setAttribute("data-visible", showStr);
        }
      }

      if (settling) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        lastTime = 0;
      }
    };

    const kick = () => {
      if (!rafId) rafId = requestAnimationFrame(drawFrame);
    };
    posterKickRef.current = kick;
    kick();

    const posterEl = posterRef.current;
    const onLoad = () => kick();
    posterEl?.addEventListener("load", onLoad);
    window.addEventListener("resize", kick, { passive: true });
    reduced.addEventListener("change", kick);

    return () => {
      posterKickRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      posterEl?.removeEventListener("load", onLoad);
      window.removeEventListener("resize", kick);
      reduced.removeEventListener("change", kick);
    };
  }, [stage, posterPoses]);

  // Scroll → fractional scene position. Direct bounding-rect check avoids Chrome IO stalls on tall sections.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      const sectionBox = section.getBoundingClientRect();
      if (sectionBox.bottom < -320 || sectionBox.top > window.innerHeight + 320) return;

      const stageEl = stageRef.current;
      const stageBox = stageEl?.getBoundingClientRect();
      const viewportCentre = window.innerHeight / 2;
      const centres = sceneRefs.current.map((node) => {
        if (!node) return 0;
        const box = node.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      let position: number;
      if (centres[0] >= viewportCentre) {
        position = Math.max(
          0,
          1 - (centres[0] - viewportCentre) / window.innerHeight,
        );
      } else {
        let i = 0;
        while (i < centres.length - 1 && centres[i + 1] <= viewportCentre) i++;
        position =
          i === centres.length - 1
            ? centres.length
            : 1 +
              i +
              (viewportCentre - centres[i]) /
                Math.max(1, centres[i + 1] - centres[i]);
      }
      // Reduced motion: the camera cuts between scenes instead of travelling.
      progress.current = reduced.matches ? Math.round(position) : position;
      const scene = Math.min(
        sceneCount - 1,
        Math.max(0, Math.round(position) - 1),
      );
      setActive(scene);

      // Prevent any story card or lede from sliding behind or clipping under the floating top navbar.
      // Applied on the plain <article> wrapper (sceneRefs) so Framer Motion on inner cards never overrides it.
      const desktopStory = window.innerWidth >= 768;
      for (let idx = 0; idx < sceneCount; idx++) {
        const sceneEl = sceneRefs.current[idx];
        if (!sceneEl) continue;
        const inner = (panelRefs.current[idx] ?? sceneEl.querySelector(`.${styles.lede}`)) as HTMLElement | null;
        if (!desktopStory || !inner) {
          sceneEl.style.removeProperty("opacity");
          continue;
        }
        const rect = inner.getBoundingClientRect();
        // Start dissolving smoothly well below the 78px navbar so cards never cut off at the top,
        // while staying crisp when entering naturally from the bottom of the viewport.
        const topFade = Math.min(1, Math.max(0, (rect.top - 80) / 48));
        if (topFade < 0.999) {
          sceneEl.style.opacity = topFade.toFixed(3);
        } else {
          sceneEl.style.removeProperty("opacity");
        }
      }

      const panel = panelRefs.current[scene];
      if (panel && stageBox && scene >= 1 && scene <= stops.length) {
        const box = panel.getBoundingClientRect();
        const visible = box.top >= 86 && box.top < window.innerHeight - 100 && box.bottom > 140;
        leaderStart.current = visible
          ? {
              x: box.right - stageBox.left,
              y: box.top - stageBox.top + Math.min(box.height * 0.3, 120),
            }
          : { x: -1, y: 0 };
      } else {
        leaderStart.current = { x: -1, y: 0 };
      }
      bridge.current?.();
      posterKickRef.current?.();
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    reduced.addEventListener("change", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      reduced.removeEventListener("change", request);
    };
  }, [sceneCount, stops.length]);

  const onReady = useCallback(() => {
    setStage("3d");
    setMarkersReady(true);
    requestAnimationFrame(() => bridge.current?.());
  }, []);
  const onFailure = useCallback(() => setStage("poster"), []);
  const setInvalidator = useCallback((invalidate: (() => void) | null) => {
    bridge.current = invalidate;
  }, []);

  const goToScene = (index: number) => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    sceneRefs.current[index]?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "center",
    });
  };

  // "Jelajahi Desa": back to the live map at the top of the page, already in explore mode.
  const exploreVillage = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (!document.querySelector(".home-hero-frame")) return;
    event.preventDefault();
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    window.dispatchEvent(
      new CustomEvent("civitown:village-mode", { detail: "explore" }),
    );
  };

  const labels = ["Desa", ...stops.map((stop) => stop.building), "Ekosistem"];

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        id="cerita-desa"
        className={styles.story}
        aria-labelledby="story-title"
        data-stage={stage}
        data-markers-ready={markersReady ? "true" : "false"}
      >
        <div className={styles.stageLayer}>
          <div ref={stageRef} className={styles.stage} aria-hidden="true">
            <div className={styles.backdrop} />
            <Image
              ref={posterRef}
              className={styles.poster}
              src="/world/overview.webp"
              alt=""
              width={1440}
              height={748}
              sizes="(max-width: 767px) 1px, 74vw"
            />
            <div className={styles.posterSpotlight} />
            {stage !== "poster" && (
              <div className={styles.canvas}>
                <StageBoundary onError={onFailure}>
                  <StoryCanvas
                    poses={poses}
                    progress={progress}
                    focus={focus}
                    onInvalidator={setInvalidator}
                    markers={markers}
                    leader={leader}
                    leaderStart={leaderStart}
                    onReady={onReady}
                    onFailure={onFailure}
                  />
                </StageBoundary>
              </div>
            )}
            <div className={styles.scrim} />
            <svg ref={leader} className={styles.leader} data-visible="false">
              <path className={styles.leaderHalo} />
              <path />
              <circle r="4.5" />
            </svg>
            <div className={styles.markers}>
              {locationIds.map((id) => (
                <span
                  key={id}
                  ref={(node) => {
                    markers.current[id] = node;
                  }}
                  className={styles.marker}
                  data-active={focus === id}
                  style={{ "--site-ink": locations[id].ink } as CSSProperties}
                >
                  {locations[id].number}
                  {focus === id && (
                    <b>{stops.find((stop) => stop.id === id)?.building}</b>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.railLayer}>
          <div className={styles.rail}>
            <nav aria-label="Bagian cerita desa">
              <p className={styles.railLabel}>
                <span>{String(active + 1).padStart(2, "0")}</span> /{" "}
                {String(sceneCount).padStart(2, "0")} · {labels[active]}
              </p>
              <ol>
                {labels.map((label, index) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => goToScene(index)}
                      aria-current={index === active ? "step" : undefined}
                      aria-label={`Ke bagian ${index + 1}: ${label}`}
                    >
                      <span />
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>

        <div className={styles.scenes}>
          <article
            ref={(node) => {
              sceneRefs.current[0] = node;
            }}
            className={styles.scene}
            data-kind="lede"
          >
            <motion.div
              className={styles.lede}
              variants={panelMotion}
              initial="hidden"
              animate={active === 0 ? "shown" : undefined}
              whileInView="shown"
              viewport={{ amount: 0.08 }}
            >
              <motion.p className={styles.overline} variants={itemMotion}>
                Desa BALESEMA
              </motion.p>
              <motion.h2 id="story-title" variants={itemMotion}>
                Desa yang hidup, tempat layanan berkumpul.
              </motion.h2>
              <motion.p className={styles.ledeText} variants={itemMotion}>
                Tujuh gedung layanan dari lima instansi berdiri di satu desa.
                Gulir untuk mengunjungi tiga di antaranya, mengikuti jalur usaha
                pangan rumahan dari izin berusaha sampai sertifikasi halal.
              </motion.p>
              <motion.a
                className={styles.skip}
                href="#layanan-desa"
                variants={itemMotion}
              >
                Lewati ke daftar layanan
              </motion.a>
            </motion.div>
            <figure className={styles.sceneArt}>
              <Image
                src="/world/overview.webp"
                alt=""
                width={1440}
                height={748}
                sizes="92vw"
              />
            </figure>
          </article>

          {stops.map((stop, index) => (
            <article
              key={stop.id}
              ref={(node) => {
                sceneRefs.current[index + 1] = node;
              }}
              className={styles.scene}
              data-kind="stop"
              aria-labelledby={`cerita-${stop.id}`}
            >
              <figure className={styles.sceneArt}>
                <Image
                  src={`/world/${stop.id}.webp`}
                  alt=""
                  width={420}
                  height={300}
                  sizes="80vw"
                />
              </figure>
              <motion.div
                ref={(node: HTMLDivElement | null) => {
                  panelRefs.current[index + 1] = node;
                }}
                className={styles.panel}
                style={
                  { "--site-ink": locations[stop.id].ink } as CSSProperties
                }
                variants={panelMotion}
                initial="hidden"
                animate={active === index + 1 ? "shown" : undefined}
                whileInView="shown"
                viewport={{ amount: 0.08 }}
              >
                <motion.p className={styles.panelKicker} variants={itemMotion}>
                  <span className={styles.panelNumber}>{stop.number}</span>
                  Gedung {stop.number} · {stop.institutionCode}
                </motion.p>
                <motion.h3 id={`cerita-${stop.id}`} variants={itemMotion}>
                  {stop.building}
                </motion.h3>
                <motion.p className={styles.panelPurpose} variants={itemMotion}>
                  {stop.purpose}
                </motion.p>
                <motion.dl className={styles.panelFacts} variants={itemMotion}>
                  <div>
                    <dt>Instansi</dt>
                    <dd>{stop.institution}</dd>
                  </div>
                  <div>
                    <dt>Layanan</dt>
                    <dd>{stop.service}</dd>
                  </div>
                  <div>
                    <dt>Estimasi</dt>
                    <dd>{stop.estimate}</dd>
                  </div>
                </motion.dl>
                <motion.ol
                  className={styles.panelSteps}
                  aria-label={`Alur ${stop.service}`}
                  variants={itemMotion}
                >
                  {stop.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </motion.ol>
                <motion.div
                  className={styles.panelActions}
                  variants={itemMotion}
                >
                  <Link
                    href={stop.guide}
                    className={styles.panelPrimary}
                    aria-label={`Buka layanan ${stop.service}`}
                  >
                    Buka layanan
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link
                    href={stop.village}
                    className={styles.panelLink}
                    aria-label={`Lihat ${stop.building} di peta desa`}
                  >
                    <MapPin size={14} aria-hidden="true" />
                    Lihat di peta
                  </Link>
                </motion.div>
              </motion.div>
            </article>
          ))}

          <article
            ref={(node) => {
              sceneRefs.current[sceneCount - 1] = node;
            }}
            className={styles.scene}
            data-kind="lede"
            aria-labelledby="story-closing"
          >
            <motion.div
              className={styles.lede}
              variants={panelMotion}
              initial="hidden"
              animate={active === sceneCount - 1 ? "shown" : undefined}
              whileInView="shown"
              viewport={{ amount: 0.08 }}
            >
              <motion.p className={styles.overline} variants={itemMotion}>
                Satu ekosistem
              </motion.p>
              <motion.h3
                id="story-closing"
                className={styles.closingTitle}
                variants={itemMotion}
              >
                Satu akun untuk seluruh gedung layanan.
              </motion.h3>
              <motion.p className={styles.ledeText} variants={itemMotion}>
                Berkas yang Anda unggah dipakai bersama oleh instansi yang
                memeriksa, dan setiap tahap pemeriksaannya dapat Anda pantau
                dari dasbor.
              </motion.p>
              <motion.div className={styles.ctaRow} variants={itemMotion}>
                <Link className={styles.ctaPrimary} href="/?mode=eksplorasi" onClick={exploreVillage}>
                  Jelajahi Desa
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link className={styles.ctaSecondary} href="/layanan">
                  Lihat semua layanan
                </Link>
              </motion.div>
            </motion.div>
          </article>
        </div>
      </section>
    </MotionConfig>
  );
}
