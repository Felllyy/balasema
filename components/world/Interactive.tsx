"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ACESFilmicToneMapping, BackSide, Color, DirectionalLight, DoubleSide, Group,
  HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PCFShadowMap, PMREMGenerator, Scene as ThreeScene,
  ShadowMaterial, SphereGeometry, Vector3, type BufferGeometry, type Material,
  type Object3D, type WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { locationIds, locations, villageViews, type Pins, type VillageProps } from "./locations";
import { animateVillage } from "./movement";
import { Birds, CanalGlints, CloudShadows, FountainSpray, LampGlow, SelectionBeacon } from "./Atmosphere";
import type { BuildingId } from "@/data/catalog";

interface Props extends VillageProps {
  pins: RefObject<Pins>;
  onPaint: () => void;
  onFailure: () => void;
}

/**
 * Spatial camera targets:
 * - explorePoint: centered tabletop architectural overview for full Village Exploration State
 * - showcasePoint: asymmetrically offset so the 3D village sits majestically on the right-center
 *   above the bottom floating cards while leaving warm breathing room for the left editorial headline.
 */
const explorePoint = new Vector3(0, .9, -2.35);
const showcasePoint = new Vector3(-7.4, .9, .35);
const anchors = locationIds.map(id => new Vector3(locations[id].x, locations[id].height, locations[id].z));

const daySunPos = new Vector3(-16, 27, -11);
const duskSunPos = new Vector3(-25, 13, -14);
const daySunColor = new Color("#fff0d0");
const duskSunColor = new Color("#ffa64d");
const dayHemiSky = new Color("#fcf7ea");
const duskHemiSky = new Color("#ffc99a");
const dayHemiGround = new Color("#9ca68f");
const duskHemiGround = new Color("#435460");
const dayRimColor = new Color("#f2e7d2");
const duskRimColor = new Color("#8aa9d4");
const dayShadowColor = new Color("#454c3d");
const duskShadowColor = new Color("#252d40");
const hoverEmissive = new Color("#cf9e52");
const duskEmissive = new Color("#ffba66");
const authorizedEmissive = new Color("#4c9c72");
const fullBuildingTint = new Color("#ffffff");
const lockedBuildingTint = new Color("#9ba39b");

export function objectSite(object: Object3D): BuildingId | undefined {
  let ancestor: Object3D | null = object;
  while (ancestor) {
    if (Object.hasOwn(locations, ancestor.name)) return ancestor.name as BuildingId;
    ancestor = ancestor.parent;
  }
}

export function disposeScene(scene: Group) {
  const materials = new Set<Material>(), geometries = new Set<BufferGeometry>();
  scene.traverse(node => {
    if (!(node instanceof Mesh)) return;
    geometries.add(node.geometry);
    for (const mat of [node.material].flat()) materials.add(mat);
  });
  for (const geo of geometries) geo.dispose();
  for (const mat of materials) mat.dispose();
}

/**
 * Procedural architectural studio PMREM environment:
 * Warm ivory sky dome, sunlit golden bounce orb, soft horizon band, and warm sage-stone ground
 * so roofs, stucco, and canal water reflect natural architectural daylight.
 */
export function buildStudioEnvironment(gl: WebGLRenderer) {
  const pmrem = new PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();
  const envScene = new ThreeScene();
  const domeGeo = new SphereGeometry(12, 18, 12);
  const domeMat = new MeshBasicMaterial({ color: "#f3ede0", side: BackSide });
  const horizonGeo = new SphereGeometry(11.8, 18, 8, 0, Math.PI * 2, Math.PI * .36, Math.PI * .22);
  const horizonMat = new MeshBasicMaterial({ color: "#f9ebd1", side: BackSide });
  const sunGeo = new SphereGeometry(2.6, 12, 8);
  const sunMat = new MeshBasicMaterial({ color: "#fff6dc" });
  const groundGeo = new SphereGeometry(11.6, 14, 8, 0, Math.PI * 2, Math.PI * .52, Math.PI * .48);
  const groundMat = new MeshBasicMaterial({ color: "#adb69b", side: BackSide });
  const dome = new Mesh(domeGeo, domeMat);
  const horizon = new Mesh(horizonGeo, horizonMat);
  const sun = new Mesh(sunGeo, sunMat);
  sun.position.set(-5.5, 7.2, -4.2);
  const ground = new Mesh(groundGeo, groundMat);
  envScene.add(dome, horizon, sun, ground);
  const target = pmrem.fromScene(envScene, .035);
  domeGeo.dispose(); domeMat.dispose();
  horizonGeo.dispose(); horizonMat.dispose();
  sunGeo.dispose(); sunMat.dispose();
  groundGeo.dispose(); groundMat.dispose();
  pmrem.dispose();
  return target;
}

function Scene({
  selected,
  onSelect,
  command,
  atmosphere = "siang",
  viewMode = "showcase",
  managedBuildingIds,
  isAdminScoped = false,
  pins,
  onPaint,
  onFailure,
}: Props) {
  const getRenderer = useThree(state => state.get);
  const size = useThree(state => state.size);
  const invalidate = useThree(state => state.invalidate);
  const [scene, setScene] = useState<Group | null>(null);
  const controls = useRef<OrbitControls | null>(null);
  const target = useRef(new Vector3());
  const destination = useRef(new Vector3());
  const destinationZoom = useRef(1);
  const inFlight = useRef(false), painted = useRef(false), reduced = useRef(false);
  const priority = useRef<BuildingId | undefined>(undefined);
  const animated = useRef<Object3D[]>([]);
  const time = useRef(0);
  const duskMix = useRef(atmosphere === "senja" ? 1 : 0);
  const desiredDusk = useRef(atmosphere === "senja" ? 1 : 0);
  const hoverColors = useRef<Partial<Record<BuildingId, MeshStandardMaterial>>>({});
  const pointerOn = useRef<BuildingId | undefined>(undefined);
  const isDragging = useRef(false);
  const lastPointerCheck = useRef(0);
  const materialDirty = useRef(true);
  const lastShadowDusk = useRef(atmosphere === "senja" ? 1 : 0);
  const slowFrames = useRef(0);
  const slowAccum = useRef(0);
  const pinVisCache = useRef<Record<string, string>>({});
  const pinRecedeCache = useRef<Record<string, string>>({});
  const projected = useMemo(() => new Vector3(), []);
  const projectionDirty = useRef(true);
  const compassHost = useRef<HTMLElement | null>(null);
  const hemiLight = useRef<HemisphereLight>(null);
  const sunLight = useRef<DirectionalLight>(null);
  const rimLight = useRef<DirectionalLight>(null);
  const shadowMat = useRef<ShadowMaterial>(null);

  const compact = size.width <= 920 || size.width / size.height <= 1.25;
  const viewVector = useMemo(() => compact ? new Vector3(17, 25, 29) : new Vector3(13, 22.5, 30.5), [compact]);
  const view = compact ? villageViews.compact : villageViews.overview;
  const overviewWidth = view.width * Math.max(1, size.width / size.height * view.pixels[1] / view.pixels[0]);
  const selectedId = selected && Object.hasOwn(locations, selected) ? selected as BuildingId : undefined;

  useEffect(() => {
    desiredDusk.current = atmosphere === "senja" ? 1 : 0;
    materialDirty.current = true;
    invalidate();
  }, [atmosphere, invalidate]);

  useEffect(() => {
    materialDirty.current = true;
    invalidate();
  }, [selectedId, isAdminScoped, managedBuildingIds, invalidate]);

  useEffect(() => {
    const { gl, scene: rootScene } = getRenderer();
    const envRT = buildStudioEnvironment(gl);
    rootScene.environment = envRT.texture;
    invalidate();
    return () => {
      rootScene.environment = null;
      envRT.dispose();
    };
  }, [getRenderer, invalidate]);

  useEffect(() => {
    const controller = new AbortController();
    let loaded: Group | undefined;
    async function load() {
      const response = await fetch("/world/village.glb", { signal: controller.signal });
      if (!response.ok) throw new Error("Model desa tidak tersedia");
      const asset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await response.arrayBuffer(), "/world/");
      const model = asset.scene;
      if (controller.signal.aborted) { disposeScene(model); return; }
      const moving: Object3D[] = [];
      const colors: Partial<Record<BuildingId, MeshStandardMaterial>> = {};
      const sharedTuned = new Set<Material>();
      model.traverse(node => {
        if (/^(Vehicle|Citizen|Reeds)\d\d$/.test(node.name)) moving.push(node);
        if (!(node instanceof Mesh)) return;
        const id = objectSite(node);
        node.castShadow = !/^(Vehicle|Citizen|Reeds)/.test(node.parent?.name || node.name);
        node.receiveShadow = true;
        if (!id) {
          node.raycast = () => {};
          const mat = node.material;
          if (mat instanceof MeshStandardMaterial && !sharedTuned.has(mat)) {
            const isWater = /water|canal|pond|fountain/i.test(node.name) || /water/i.test(mat.name);
            mat.roughness = isWater ? .28 : .86;
            mat.envMapIntensity = isWater ? .55 : .2;
            sharedTuned.add(mat);
          }
          return;
        }
        if (!colors[id]) {
          const material = (node.material as MeshStandardMaterial).clone();
          material.roughness = .8;
          material.envMapIntensity = .24;
          material.emissive.copy(hoverEmissive);
          material.emissiveIntensity = 0;
          colors[id] = material;
        }
        node.material = colors[id];
      });
      hoverColors.current = colors;
      animated.current = moving;
      getRenderer().gl.shadowMap.needsUpdate = true;
      loaded = model; setScene(model); invalidate();
    }
    load().catch(() => { if (!controller.signal.aborted) onFailure(); });
    return () => { controller.abort(); if (loaded) disposeScene(loaded); };
  }, [getRenderer, invalidate, onFailure]);

  useLayoutEffect(() => {
    const { camera, gl } = getRenderer();
    const orbit = new OrbitControls(camera, gl.domElement);
    compassHost.current = gl.domElement.closest(".explorer");
    orbit.enableDamping = true; orbit.dampingFactor = .1; orbit.rotateSpeed = .52;
    orbit.zoomSpeed = .78; orbit.panSpeed = .72;
    orbit.minPolarAngle = Math.PI * .16; orbit.maxPolarAngle = Math.PI * .39;
    orbit.minZoom = .78; orbit.maxZoom = 2.9;
    orbit.maxTargetRadius = 18; orbit.cursor.copy(explorePoint);
    orbit.screenSpacePanning = false;
    orbit.addEventListener("start", () => {
      inFlight.current = false;
      isDragging.current = true;
      gl.domElement.style.cursor = "grabbing";
    });
    orbit.addEventListener("end", () => {
      isDragging.current = false;
      gl.domElement.style.cursor = pointerOn.current ? "pointer" : "grab";
    });
    orbit.addEventListener("change", () => { projectionDirty.current = true; invalidate(); });
    controls.current = orbit;
    return () => {
      orbit.dispose();
      controls.current = null;
      compassHost.current?.style.removeProperty("--compass-angle");
      compassHost.current = null;
    };
  }, [getRenderer, invalidate]);

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const camera = getRenderer().camera as OrthographicCamera;
    projectionDirty.current = true;
    const half = overviewWidth / 2;
    camera.left = -half; camera.right = half;
    camera.top = half * size.height / size.width; camera.bottom = -camera.top;
    camera.near = .1; camera.far = 190; camera.updateProjectionMatrix();

    // In Homepage Showcase State, keep wheel scrolling free so users glide smoothly to below-the-fold content.
    // Wheel zoom activates automatically in Village Exploration State and Building Focus State (plus +/- buttons always work).
    orbit.enableZoom = viewMode === "explore" || Boolean(selectedId);

    const focus = selectedId ? locations[selectedId] : null;
    if (focus) {
      // Offset target slightly west on desktop so the focused building shines cleanly beside the left floating card
      const panelOffsetX = compact ? 0 : -3.4;
      const panelOffsetZ = compact ? 0 : .85;
      target.current.set(focus.x + panelOffsetX, 1.65, focus.z + panelOffsetZ);
      destinationZoom.current = compact ? 1.94 : 1.84;
    } else if (!compact && viewMode === "showcase") {
      // Asymmetrical architectural showcase framing: village occupies right-center with clean margin around headline, navbar, and dock
      target.current.copy(showcasePoint);
      destinationZoom.current = .94;
    } else {
      // Centered full-viewport exploration vantage
      target.current.copy(explorePoint);
      destinationZoom.current = compact ? 1.0 : 1.08;
    }

    destination.current.copy(target.current).add(viewVector);
    priority.current = selectedId;
    if (!painted.current || reduced.current) {
      orbit.target.copy(target.current); camera.position.copy(destination.current);
      camera.zoom = destinationZoom.current; camera.updateProjectionMatrix();
      orbit.update();
    }
    inFlight.current = true; invalidate();
  }, [getRenderer, compact, invalidate, overviewWidth, selectedId, size.height, size.width, viewMode, viewVector]);

  useEffect(() => {
    const orbit = controls.current;
    if (!command || !orbit) return;
    const camera = getRenderer().camera as OrthographicCamera;
    if (command.kind === "reset") {
      const restTarget = !compact && viewMode === "showcase" ? showcasePoint : explorePoint;
      target.current.copy(restTarget);
      destination.current.copy(restTarget).add(viewVector);
      destinationZoom.current = !compact && viewMode === "showcase" ? .94 : (compact ? 1.0 : 1.08);
    } else if (command.kind === "north") {
      target.current.copy(orbit.target);
      destination.current.copy(orbit.target).add(viewVector);
      destinationZoom.current = inFlight.current ? destinationZoom.current : camera.zoom;
    } else {
      target.current.copy(orbit.target); destination.current.copy(camera.position);
      const factor = command.kind === "in" ? 1.28 : 1 / 1.28;
      destinationZoom.current = MathUtils.clamp((inFlight.current ? destinationZoom.current : camera.zoom) * factor, orbit.minZoom, orbit.maxZoom);
    }
    inFlight.current = true; invalidate();
  }, [getRenderer, command, compact, invalidate, viewMode, viewVector]);

  useEffect(() => {
    const el = getRenderer().gl.domElement;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reduced.current = media.matches;
      invalidate();
    };
    sync();
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    media.addEventListener("change", sync);
    el.addEventListener("webglcontextlost", lost);
    return () => {
      media.removeEventListener("change", sync);
      el.removeEventListener("webglcontextlost", lost);
      el.style.cursor = "";
    };
  }, [getRenderer, invalidate, onFailure]);

  useFrame(({ camera: frameCamera, gl }, delta) => {
    const camera = frameCamera as OrthographicCamera;
    const orbit = controls.current;
    if (!orbit) return;
    // Runtime FPS watchdog: if Chrome still runs software/throttled WebGL (< ~9 FPS over 45 frames),
    // smoothly hand over to the 60fps interactive 2D village rather than lagging.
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
    if (inFlight.current) {
      projectionDirty.current = true;
      const mix = reduced.current ? 1 : 1 - Math.exp(-6.6 * dt);
      orbit.target.lerp(target.current, mix); camera.position.lerp(destination.current, mix);
      camera.zoom = MathUtils.lerp(camera.zoom, destinationZoom.current, mix); camera.updateProjectionMatrix();
      if (camera.position.distanceToSquared(destination.current) < .00002 && Math.abs(camera.zoom - destinationZoom.current) < .001) {
        inFlight.current = false;
        gl.domElement.dataset.focused = priority.current ?? "desa";
      } else invalidate();
    }

    // Smoothly transition atmosphere lighting between siang (architectural sunlit day) and senja (golden twilight).
    const duskDelta = desiredDusk.current - duskMix.current;
    if (Math.abs(duskDelta) > .002 || !painted.current) {
      duskMix.current = reduced.current ? desiredDusk.current : MathUtils.lerp(duskMix.current, desiredDusk.current, 1 - Math.exp(-5.0 * dt));
      if (Math.abs(desiredDusk.current - duskMix.current) <= .002) duskMix.current = desiredDusk.current;
      else invalidate();
      const d = duskMix.current;
      if (hemiLight.current) {
        hemiLight.current.color.copy(dayHemiSky).lerp(duskHemiSky, d);
        hemiLight.current.groundColor.copy(dayHemiGround).lerp(duskHemiGround, d);
        hemiLight.current.intensity = MathUtils.lerp(1.02, .74, d);
      }
      if (sunLight.current) {
        sunLight.current.position.copy(daySunPos).lerp(duskSunPos, d);
        sunLight.current.color.copy(daySunColor).lerp(duskSunColor, d);
        sunLight.current.intensity = MathUtils.lerp(2.76, 3.05, d);
        // Throttle shadow-map rebake during twilight fade (saves 4x GPU shadow passes)
        if (Math.abs(d - lastShadowDusk.current) >= 0.08 || d === desiredDusk.current) {
          lastShadowDusk.current = d;
          gl.shadowMap.needsUpdate = true;
        }
      }
      materialDirty.current = true;
      if (rimLight.current) {
        rimLight.current.color.copy(dayRimColor).lerp(duskRimColor, d);
        rimLight.current.intensity = MathUtils.lerp(.32, .52, d);
      }
      if (shadowMat.current) {
        shadowMat.current.color.copy(dayShadowColor).lerp(duskShadowColor, d);
        shadowMat.current.opacity = MathUtils.lerp(.23, .31, d);
      }
      gl.toneMappingExposure = MathUtils.lerp(1.03, .97, d);
    }

    const orbitChanged = orbit.update(dt);
    if (orbitChanged) {
      projectionDirty.current = true;
      invalidate();
    }
    camera.updateMatrixWorld();
    if (!scene) return;
    if (!reduced.current) time.current += dt;
    if (!reduced.current || !painted.current) animateVillage(animated.current, time.current);

    const hasFocus = Boolean(selectedId);
    const updatePins = projectionDirty.current;
    const updateMats = materialDirty.current || !painted.current;
    for (let index = 0; index < locationIds.length; index++) {
      const id = locationIds[index], pin = pins.current[id];
      if (pin && updatePins) {
        projected.copy(anchors[index]).project(camera);
        const x = (.5 + projected.x * .5) * size.width, y = (.5 - projected.y * .5) * size.height;
        pin.style.setProperty("--live-x", x.toFixed(1) + "px");
        pin.style.setProperty("--live-y", y.toFixed(1) + "px");
        const topEdge = compact ? 26 : 82;
        const bottomEdge = compact ? size.height - 12 : size.height - 56;
        const inBounds = x > 18 && x < size.width - 18 && y > topEdge && y < bottomEdge;
        const hitsHud = hasFocus && id !== selectedId && (
          (!compact && x < 465) ||
          (x > size.width - 80 && y < 120) ||
          (x > size.width - 230 && y > size.height - 76)
        );
        const visStr = String(inBounds && !hitsHud);
        const recStr = String(hasFocus && id !== selectedId);
        if (pinVisCache.current[id] !== visStr) {
          pinVisCache.current[id] = visStr;
          pin.setAttribute("data-visible", visStr);
        }
        if (pinRecedeCache.current[id] !== recStr) {
          pinRecedeCache.current[id] = recStr;
          pin.setAttribute("data-receded", recStr);
        }
      }
      if (updateMats) {
        const material = hoverColors.current[id];
        if (material) {
          const isHovered = id === pointerOn.current;
          const isSelected = id === selectedId;
          const isOwnAuthorized = managedBuildingIds.includes(id);
          const isLockedBuilding = isAdminScoped && !isOwnAuthorized;
          const warmBase = duskMix.current * .045;

          if (isLockedBuilding) {
            material.color.copy(lockedBuildingTint);
            material.roughness = .94;
            material.emissive.copy(hoverEmissive).lerp(duskEmissive, duskMix.current);
            material.emissiveIntensity = isSelected ? .035 : isHovered ? .05 : 0;
          } else if (isOwnAuthorized) {
            material.color.copy(fullBuildingTint);
            material.roughness = .78;
            material.emissive.copy(authorizedEmissive).lerp(hoverEmissive, isHovered ? .55 : .22);
            material.emissiveIntensity = isHovered ? .16 + warmBase : isSelected ? .10 + warmBase : .06 + warmBase;
          } else {
            material.color.copy(fullBuildingTint);
            material.roughness = .80;
            material.emissive.copy(hoverEmissive).lerp(duskEmissive, duskMix.current);
            material.emissiveIntensity = isHovered ? .13 + warmBase : isSelected ? .055 + warmBase : warmBase;
          }
        }
      }
    }
    if (updateMats) materialDirty.current = false;
    if (projectionDirty.current) {
      const basis = camera.matrixWorld.elements;
      const bearing = Math.atan2(-basis[2], -basis[6]);
      compassHost.current?.style.setProperty("--compass-angle", bearing.toFixed(4) + "rad");
      projectionDirty.current = false;
    }
    if (!painted.current) { painted.current = true; onPaint(); }
  });

  function pointerMove(event: ThreeEvent<PointerEvent>) {
    if (isDragging.current) return;
    const now = performance.now();
    if (now - lastPointerCheck.current < 32) return;
    lastPointerCheck.current = now;
    const id = objectSite(event.object);
    event.stopPropagation();
    if (pointerOn.current !== id) {
      pointerOn.current = id;
      materialDirty.current = true;
      getRenderer().gl.domElement.style.cursor = id ? "pointer" : "grab";
      invalidate();
    }
  }

  return <>
    <hemisphereLight ref={hemiLight} color="#fcf7ea" groundColor="#9ca68f" intensity={1.02} />
    <directionalLight ref={sunLight} position={[-16, 27, -11]} intensity={2.76} color="#fff0d0" castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={23} shadow-camera-bottom={-23}
      shadow-intensity={.86} shadow-radius={2.4} shadow-camera-near={.1} shadow-camera-far={76} shadow-bias={-.00022} shadow-normalBias={.026} />
    <directionalLight ref={rimLight} position={[18, 16, 14]} intensity={.32} color="#f2e7d2" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.937, 0]} receiveShadow raycast={() => {}}>
      <planeGeometry args={[140, 140]} />
      <shadowMaterial ref={shadowMat} color="#454c3d" transparent opacity={.23} depthWrite={false} side={DoubleSide} />
    </mesh>
    {scene && <>
      <primitive object={scene} onClick={(event: ThreeEvent<MouseEvent>) => {
        const id = objectSite(event.object);
        if (id && event.delta < 5) { event.stopPropagation(); onSelect(id); }
      }} onPointerMove={pointerMove} onPointerOut={() => {
        if (pointerOn.current !== undefined) {
          pointerOn.current = undefined;
          materialDirty.current = true;
          invalidate();
        }
        if (!isDragging.current) getRenderer().gl.domElement.style.cursor = "grab";
      }} />
      <CloudShadows clock={time} dusk={duskMix} />
      <SelectionBeacon
        selected={selectedId}
        authorized={managedBuildingIds}
        hovered={pointerOn}
        clock={time}
        reduced={reduced}
      />
      <FountainSpray clock={time} dusk={duskMix} />
      <CanalGlints clock={time} dusk={duskMix} />
      <Birds clock={time} dusk={duskMix} />
      <LampGlow intensity={duskMix} clock={time} />
    </>}
  </>;
}

export default function Interactive(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [liveLoop, setLiveLoop] = useState(true);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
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
  }, []);

  return (
    <div ref={hostRef} style={{ width: "100%", height: "100%" }}>
      <Canvas
        orthographic
        frameloop={liveLoop ? "always" : "demand"}
        dpr={[1, 1.35]}
        camera={{ position: [13, 23, 30.5], near: .1, far: 190 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: true,
          preserveDrawingBuffer: false,
        }}
        shadows={{ type: PCFShadowMap, autoUpdate: false, needsUpdate: true }}
        onCreated={({ gl }) => {
          gl.setClearColor(new Color("#efe9dc"), 0);
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.03;
          gl.domElement.style.cursor = "grab";
          gl.domElement.setAttribute("aria-label", "Desa tiga dimensi, pilih lokasi melalui tombol pada peta");
        }}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
