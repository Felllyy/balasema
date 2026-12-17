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
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { BuildingId } from "@/data/catalog";
import { locationIds, locations } from "@/components/world/locations";
import type { StoryPose } from "@/components/world/StoryCanvas";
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

/** Camera for each stop. Angles differ per building so every arrival reads as a new view. */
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
      delayChildren: 0.12,
    },
  },
};
const itemMotion: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
};

/** Any failure inside the 3D stage leaves the poster image in place. */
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
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);
  const markers = useRef<Partial<Record<BuildingId, HTMLElement | null>>>({});
  const leader = useRef<SVGSVGElement>(null);
  const leaderStart = useRef({ x: -1, y: 0 });
  const progress = useRef(0);
  const bridge = useRef<(() => void) | null>(null);
  const [poses] = useState<StoryPose[]>(() => [
    preRoll,
    overview,
    ...stops.map((stop) => poseFor(stop.id)),
    closing,
  ]);
  const [active, setActive] = useState(0);
  const [stage, setStage] = useState<"poster" | "loading" | "3d">("poster");

  const focus =
    active >= 1 && active <= stops.length ? stops[active - 1].id : null;

  // Mount the 3D stage only on wide screens with WebGL, once the story is near the viewport.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof WebGL2RenderingContext === "undefined") return;
    const wide = window.matchMedia("(min-width: 901px)");
    let near = false;
    const decide = () => {
      if (near && wide.matches)
        setStage((current) => (current === "poster" ? "loading" : current));
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        decide();
      },
      { rootMargin: "120% 0px 120% 0px" },
    );
    observer.observe(section);
    wide.addEventListener("change", decide);
    return () => {
      observer.disconnect();
      wide.removeEventListener("change", decide);
    };
  }, []);

  // Scroll → fractional scene position. Read-only work in one rAF per scroll burst.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let watching = false;

    const update = () => {
      frame = 0;
      const stageBox = stageRef.current?.getBoundingClientRect();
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

      const panel = panelRefs.current[scene];
      if (panel && stageBox && scene >= 1 && scene <= stops.length) {
        const box = panel.getBoundingClientRect();
        const visible = box.bottom > 80 && box.top < window.innerHeight - 80;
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
    };
    const request = () => {
      if (watching && !frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      watching = entry.isIntersecting;
      if (watching) request();
    });
    observer.observe(section);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    reduced.addEventListener("change", request);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      reduced.removeEventListener("change", request);
    };
  }, [sceneCount, stops.length]);

  const onReady = useCallback(() => {
    setStage("3d");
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
  // Without JavaScript, or from another tab, the link opens the same mode by URL.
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
      >
        <div className={styles.stageLayer}>
          <div ref={stageRef} className={styles.stage} aria-hidden="true">
            <div className={styles.backdrop} />
            <Image
              className={styles.poster}
              src="/world/overview.webp"
              alt=""
              width={1440}
              height={748}
              sizes="(max-width: 900px) 1px, 72vw"
            />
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
              whileInView="shown"
              viewport={{ amount: 0.4 }}
            >
              <motion.p className={styles.overline} variants={itemMotion}>
                Desa CIVITOWN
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
                whileInView="shown"
                viewport={{ amount: 0.35 }}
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
              whileInView="shown"
              viewport={{ amount: 0.4 }}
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
