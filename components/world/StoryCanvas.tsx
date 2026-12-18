"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ACESFilmicToneMapping, Color, DoubleSide, MathUtils, Mesh, MeshStandardMaterial,
  PCFShadowMap, Vector3, type Group, type Material, type Object3D, type OrthographicCamera,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { BuildingId } from "@/data/catalog";
import { Birds, CanalGlints, CloudShadows, FountainSpray, SelectionBeacon } from "./Atmosphere";
import { buildStudioEnvironment, disposeScene, objectSite } from "./Interactive";
import { hasHardwareWebGL2 } from "./webgl";
import { locationIds, locations, villageViews } from "./locations";
import { animateVillage } from "./movement";

/**
 * Scroll-driven camera for the "Desa yang hidup" story.
 *
 * It renders the same village model with the same lighting as the interactive map, but the camera
 * is driven by a scroll progress value (0..1) instead of OrbitControls. Poses are interpolated
 * between keyframes with an ease, then damped per frame, so fast scrolling still reads as one
 * continuous camera move. Rendering stays on demand: frames are requested on scroll, while the
 * camera settles, and at 30 fps for the ambient life (cars, people) only while visible.
 */

export interface StoryPose {
  /** World point the camera looks at. */
  target: readonly [number, number, number];
  /** Degrees around the vertical axis; 0 looks from the south. */
  azimuth: number;
  /** Degrees above the horizon. */
  elevation: number;
  /** Orthographic zoom; 1 frames the whole village. */
  zoom: number;
  /** Moves the subject right of centre by this fraction of the half-width (room for the text panel). */
  shift: number;
}

interface Props {
  /** One pose per scene; poses[0] is the pre-roll while the section scrolls into view. */
  poses: readonly StoryPose[];
  /** Scene position as a float: 0 = pre-roll, 1 = first scene centred, poses.length - 1 = last. */
  progress: RefObject<number>;
  focus: BuildingId | null;
  /** Receives R3F's invalidate (null on unmount) so scroll handlers can request a frame. */
  onInvalidator: (invalidate: (() => void) | null) => void;
  /** DOM markers positioned over each building (CSS vars --mx / --my). */
  markers: RefObject<Partial<Record<BuildingId, HTMLElement | null>>>;
  /** SVG with a <path> and a <circle>, drawn from the text panel to the focused building. */
  leader: RefObject<SVGSVGElement | null>;
  /** Start point of the leader line in stage pixels. */
  leaderStart: RefObject<{ x: number; y: number }>;
  onReady: () => void;
  onFailure: () => void;
}

const DISTANCE = 40;
const anchors = Object.fromEntries(
  locationIds.map((id) => [id, new Vector3(locations[id].x, locations[id].height, locations[id].z)]),
) as Record<BuildingId, Vector3>;
const dimTint = new Color("#c6ccc0");
const white = new Color("#ffffff");
const glow = new Color("#d9a35c");
const noHover = { current: undefined } as RefObject<BuildingId | undefined>;
const dayDusk = { current: 0 } as RefObject<number>;

function ease(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Pose at a fractional scene position. The camera holds still around each scene centre
 *  (the outer 18% of every segment) so the copy can be read, and travels in between. */
function sample(poses: readonly StoryPose[], p: number, out: StoryPose & { target: [number, number, number] }) {
  const last = poses.length - 1;
  const clamped = MathUtils.clamp(p, 0, last);
  const i = Math.min(Math.floor(clamped), last - 1);
  const f = clamped - i;
  const a = poses[i], b = poses[i + 1];
  const t = i === 0 ? ease(f) : ease(MathUtils.clamp((f - .18) / .64, 0, 1));
  for (let k = 0; k < 3; k++) out.target[k] = MathUtils.lerp(a.target[k], b.target[k], t);
  // Scroll-linked drift of a couple of degrees while a scene is held: a slight orbit, never a
  // free spin. Continuous: 0 at each scene centre, +2° leaving it, -2° arriving at the next.
  const drift = i === 0 ? 0 : f < .18 ? f / .18 * 2 : f > .82 ? -(1 - f) / .18 * 2 : 2 - 4 * (f - .18) / .64;
  out.azimuth = MathUtils.lerp(a.azimuth, b.azimuth, t) + drift;
  out.elevation = MathUtils.lerp(a.elevation, b.elevation, t);
  out.zoom = MathUtils.lerp(a.zoom, b.zoom, t);
  out.shift = MathUtils.lerp(a.shift, b.shift, t);
  return out;
}

function Scene({ poses, progress, focus, onInvalidator, markers, leader, leaderStart, onReady, onFailure }: Props) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const [model, setModel] = useState<Group | null>(null);
  const materials = useRef<Partial<Record<BuildingId, MeshStandardMaterial>>>({});
  const moving = useRef<Object3D[]>([]);
  const clock = useRef(0);
  const reduced = useRef(false);
  const painted = useRef(false);
  const emphasis = useRef<Record<string, number>>({});
  const focusRef = useRef(focus);
  const desiredRef = useRef({ target: [0, 0, 0] as [number, number, number], azimuth: 0, elevation: 0, zoom: 1, shift: 0 });
  const current = useRef<StoryPose & { target: [number, number, number] } | null>(null);
  const lookAt = useMemo(() => new Vector3(), []);
  const projected = useMemo(() => new Vector3(), []);
  const markerBoundsCache = useRef<Record<string, string>>({});
  const slowFrames = useRef(0);
  const slowAccum = useRef(0);

  const overviewWidth = villageViews.overview.width
    * Math.max(1, (size.width / size.height) * villageViews.overview.pixels[1] / villageViews.overview.pixels[0]);

  useEffect(() => {
    focusRef.current = focus;
    invalidate();
  }, [focus, invalidate]);

  useEffect(() => {
    onInvalidator(invalidate);
    return () => onInvalidator(null);
  }, [onInvalidator, invalidate]);

  useEffect(() => {
    const { gl, scene } = get();
    const env = buildStudioEnvironment(gl);
    scene.environment = env.texture;
    invalidate();
    return () => { scene.environment = null; env.dispose(); };
  }, [get, invalidate]);

  useEffect(() => {
    const controller = new AbortController();
    let loaded: Group | undefined;
    (async () => {
      const response = await fetch("/world/village.glb", { signal: controller.signal });
      if (!response.ok) throw new Error("Model desa tidak tersedia");
      const asset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(await response.arrayBuffer(), "/world/");
      const root = asset.scene;
      if (controller.signal.aborted) { disposeScene(root); return; }
      const owned: Partial<Record<BuildingId, MeshStandardMaterial>> = {};
      const tuned = new Set<Material>();
      const animated: Object3D[] = [];
      root.traverse((node) => {
        if (/^(Vehicle|Citizen|Reeds)\d\d$/.test(node.name)) animated.push(node);
        if (!(node instanceof Mesh)) return;
        node.raycast = () => {};
        node.castShadow = !/^(Vehicle|Citizen|Reeds)/.test(node.parent?.name || node.name);
        node.receiveShadow = true;
        const id = objectSite(node);
        if (!id) {
          const mat = node.material;
          if (mat instanceof MeshStandardMaterial && !tuned.has(mat)) {
            const isWater = /water|canal|pond|fountain/i.test(node.name) || /water/i.test(mat.name);
            mat.roughness = isWater ? .28 : .86;
            mat.envMapIntensity = isWater ? .55 : .2;
            tuned.add(mat);
          }
          return;
        }
        if (!owned[id]) {
          const material = (node.material as MeshStandardMaterial).clone();
          material.roughness = .8;
          material.envMapIntensity = .24;
          material.emissive.copy(glow);
          material.emissiveIntensity = 0;
          owned[id] = material;
        }
        node.material = owned[id];
      });
      materials.current = owned;
      moving.current = animated;
      get().gl.shadowMap.needsUpdate = true;
      loaded = root;
      setModel(root);
      invalidate();
    })().catch(() => { if (!controller.signal.aborted) onFailure(); });
    return () => {
      controller.abort();
      if (loaded) disposeScene(loaded);
      for (const material of Object.values(materials.current)) material?.dispose();
    };
  }, [get, invalidate, onFailure]);

  useLayoutEffect(() => {
    const camera = get().camera as OrthographicCamera;
    const half = overviewWidth / 2;
    camera.left = -half; camera.right = half;
    camera.top = half * size.height / size.width; camera.bottom = -camera.top;
    camera.near = .1; camera.far = 190;
    camera.updateProjectionMatrix();
    invalidate();
  }, [get, invalidate, overviewWidth, size.height, size.width]);

  // Keep reduced-motion & context-loss synced; VSync cadence is managed by Canvas frameloop.
  useEffect(() => {
    const el = get().gl.domElement;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = media.matches;
      invalidate();
    };
    update();
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    media.addEventListener("change", update);
    el.addEventListener("webglcontextlost", lost);
    return () => {
      media.removeEventListener("change", update);
      el.removeEventListener("webglcontextlost", lost);
    };
  }, [get, invalidate, onFailure]);

  useFrame(({ camera: frameCamera }, delta) => {
    const camera = frameCamera as OrthographicCamera;
    if (painted.current && !document.hidden && delta < 0.8) {
      if (delta > 0.11) {
        slowFrames.current += 1;
        slowAccum.current += delta;
        if (slowFrames.current >= 45 && slowAccum.current / slowFrames.current > 0.115) {
          onFailure();
          return;
        }
      } else {
        slowFrames.current = 0;
        slowAccum.current = 0;
      }
    }
    const dt = Math.min(delta, .05);
    const desired = sample(poses, progress.current ?? 0, desiredRef.current);

    let settling = false;
    if (!current.current || reduced.current) {
      current.current = { ...desired, target: [...desired.target] as [number, number, number] };
    } else {
      const c = current.current;
      const mix = 1 - Math.exp(-7.5 * dt);
      for (let k = 0; k < 3; k++) c.target[k] = MathUtils.lerp(c.target[k], desired.target[k], mix);
      c.azimuth = MathUtils.lerp(c.azimuth, desired.azimuth, mix);
      c.elevation = MathUtils.lerp(c.elevation, desired.elevation, mix);
      c.zoom = MathUtils.lerp(c.zoom, desired.zoom, mix);
      c.shift = MathUtils.lerp(c.shift, desired.shift, mix);
      settling = Math.abs(c.zoom - desired.zoom) > .0005
        || Math.abs(c.azimuth - desired.azimuth) > .01
        || Math.abs(c.elevation - desired.elevation) > .01
        || Math.abs(c.target[0] - desired.target[0]) + Math.abs(c.target[2] - desired.target[2]) > .002;
    }

    const c = current.current;
    const az = MathUtils.degToRad(c.azimuth), el = MathUtils.degToRad(c.elevation);
    const halfVisible = overviewWidth / 2 / c.zoom;
    // Slide the look-at point left along the screen's right vector, so the subject sits right of centre.
    lookAt.set(
      c.target[0] - Math.cos(az) * c.shift * halfVisible,
      c.target[1],
      c.target[2] + Math.sin(az) * c.shift * halfVisible,
    );
    camera.position.set(
      lookAt.x + Math.sin(az) * Math.cos(el) * DISTANCE,
      lookAt.y + Math.sin(el) * DISTANCE,
      lookAt.z + Math.cos(az) * Math.cos(el) * DISTANCE,
    );
    camera.lookAt(lookAt);
    camera.zoom = c.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (model) {
      if (!reduced.current) clock.current += dt;
      if (!reduced.current || !painted.current) animateVillage(moving.current, clock.current);

      // Focused building warms up; the others step back a little but stay readable.
      const focused = focusRef.current;
      for (const id of locationIds) {
        const material = materials.current[id];
        if (!material) continue;
        const goal = focused ? (id === focused ? 1 : -1) : 0;
        const prev = emphasis.current[id] ?? 0;
        const next = reduced.current ? goal : MathUtils.lerp(prev, goal, 1 - Math.exp(-6 * dt));
        emphasis.current[id] = next;
        if (Math.abs(next - goal) > .004) settling = true;
        material.emissiveIntensity = Math.max(0, next) * .16;
        material.color.copy(white).lerp(dimTint, Math.max(0, -next) * .55);
      }
    }

    // Project building anchors to stage pixels for the DOM markers and the leader line.
    const list = markers.current;
    let focusX = -1, focusY = -1;
    for (const id of locationIds) {
      projected.copy(anchors[id]).project(camera);
      const x = (.5 + projected.x * .5) * size.width;
      const y = (.5 - projected.y * .5) * size.height;
      const node = list?.[id];
      if (node) {
        node.style.setProperty("--mx", x.toFixed(1) + "px");
        node.style.setProperty("--my", y.toFixed(1) + "px");
        const inBoundsStr = String(x > 24 && x < size.width - 24 && y > 72 && y < size.height - 24);
        if (markerBoundsCache.current[id] !== inBoundsStr) {
          markerBoundsCache.current[id] = inBoundsStr;
          node.setAttribute("data-inbounds", inBoundsStr);
        }
      }
      if (id === focusRef.current) { focusX = x; focusY = y; }
    }
    const svg = leader.current;
    if (svg) {
      const paths = svg.querySelectorAll("path");
      const dot = svg.querySelector("circle");
      const start = leaderStart.current;
      const show = focusX >= 0 && start && start.x > 0 && focusX > start.x + 48;
      if (show && dot) {
        const endY = focusY + 10;
        const bend = Math.max(36, (focusX - start.x) * .42);
        const d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} C ${(start.x + bend).toFixed(1)} ${start.y.toFixed(1)}, ${(focusX - bend * .35).toFixed(1)} ${endY.toFixed(1)}, ${focusX.toFixed(1)} ${endY.toFixed(1)}`;
        for (const path of paths) path.setAttribute("d", d);
        dot.setAttribute("cx", focusX.toFixed(1));
        dot.setAttribute("cy", endY.toFixed(1));
      }
      svg.setAttribute("data-visible", String(Boolean(show)));
    }

    if (settling) invalidate();
    if (model && !painted.current) { painted.current = true; onReady(); }
  });

  return <>
    <hemisphereLight color="#fcf7ea" groundColor="#9ca68f" intensity={1.02} />
    <directionalLight position={[-16, 27, -11]} intensity={2.76} color="#fff0d0" castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={23} shadow-camera-bottom={-23}
      shadow-intensity={.86} shadow-radius={2.4} shadow-camera-near={.1} shadow-camera-far={76}
      shadow-bias={-.00022} shadow-normalBias={.026} />
    <directionalLight position={[18, 16, 14]} intensity={.38} color="#f2e7d2" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.937, 0]} receiveShadow raycast={() => {}}>
      <planeGeometry args={[140, 140]} />
      <shadowMaterial color="#0b1510" transparent opacity={.34} depthWrite={false} side={DoubleSide} />
    </mesh>
    {model && <>
      <primitive object={model} />
      <CloudShadows clock={clock} dusk={dayDusk} />
      <SelectionBeacon selected={focus ?? undefined} authorized={[]} hovered={noHover} clock={clock} reduced={reduced} />
      <FountainSpray clock={clock} dusk={dayDusk} />
      <CanalGlints clock={clock} dusk={dayDusk} />
      <Birds clock={clock} dusk={dayDusk} />
    </>}
  </>;
}

export default function StoryCanvas(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [supported] = useState(() => hasHardwareWebGL2());
  const [liveLoop, setLiveLoop] = useState(false);
  const { onFailure } = props;

  useEffect(() => {
    if (!supported) onFailure();
  }, [supported, onFailure]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !supported) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => setLiveLoop(visible && !document.hidden && !media.matches);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    sync();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [supported]);

  if (!supported) return null;

  return (
    <div ref={hostRef} style={{ width: "100%", height: "100%" }}>
      <Canvas
        orthographic
        frameloop={liveLoop ? "always" : "demand"}
        dpr={[1, 1.25]}
        camera={{ position: [13, 23, 30.5], near: .1, far: 190 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: true,
        }}
        shadows={{ type: PCFShadowMap, autoUpdate: false, needsUpdate: true }}
        onCreated={({ gl }) => {
          gl.setClearColor(new Color("#172a22"), 0);
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.04;
          gl.domElement.setAttribute("aria-hidden", "true");
        }}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
