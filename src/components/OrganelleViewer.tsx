import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw, RotateCw, Scissors, Sparkles, Tag } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ORGANELLES } from '../data/organelles';
import { ORGANELLE_SUBPARTS } from '../data/organelleSubparts';
import {
  buildOrganelleDetail,
  type BuiltOrganelleDetail,
} from '../scene/buildOrganelleDetail';

interface OrganelleViewerProps {
  organelleId: string;
  selectedSubpartId: string | null;
  onSelectSubpart: (id: string | null) => void;
  onOpenDetails?: () => void;
  onSwitchOrganelle: (id: string) => void;
  onZoomExitToCell?: () => void;
}

const DEFAULT_POS = new THREE.Vector3(4.6, 3.0, 7.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

export function OrganelleViewer({
  organelleId,
  selectedSubpartId,
  onSelectSubpart,
  onOpenDetails,
  onSwitchOrganelle,
  onZoomExitToCell,
}: OrganelleViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [explode, setExplode] = useState(0);
  const [cutaway, setCutaway] = useState(0.55);
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [hoveredSubpartId, setHoveredSubpartId] = useState<string | null>(null);
  const [loadingExt, setLoadingExt] = useState(false);

  const subparts = ORGANELLE_SUBPARTS[organelleId] ?? [];

  const stateRef = useRef({
    organelleId,
    selectedSubpartId,
    hoveredSubpartId,
    explode,
    cutaway,
    showLabels,
    autoRotate,
  });
  stateRef.current = {
    organelleId,
    selectedSubpartId,
    hoveredSubpartId,
    explode,
    cutaway,
    showLabels,
    autoRotate,
  };

  const callbacksRef = useRef({ onSelectSubpart, onZoomExitToCell });
  callbacksRef.current = { onSelectSubpart, onZoomExitToCell };

  const needsRenderRef = useRef(true);
  const zoomActionRef = useRef<((mode: 'in' | 'out' | 'fit') => void) | null>(null);
  const rebuildModelRef = useRef<((id: string) => void) | null>(null);

  useEffect(() => {
    needsRenderRef.current = true;
  }, [selectedSubpartId, hoveredSubpartId, explode, cutaway, showLabels, autoRotate]);

  useEffect(() => {
    rebuildModelRef.current?.(organelleId);
  }, [organelleId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      80
    );
    camera.position.copy(DEFAULT_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.8;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.zoomToCursor = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.8;
    controls.maxDistance = 20;
    controls.autoRotateSpeed = 0.9;

    const cameraGoal = {
      pos: DEFAULT_POS.clone(),
      target: DEFAULT_TARGET.clone(),
      active: false,
    };
    const cancelFly = () => {
      cameraGoal.active = false;
    };
    const markDirty = () => {
      needsRenderRef.current = true;
    };
    controls.addEventListener('start', cancelFly);
    controls.addEventListener('change', markDirty);

    zoomActionRef.current = (mode) => {
      if (mode === 'fit') {
        cameraGoal.pos.copy(DEFAULT_POS);
        cameraGoal.target.copy(DEFAULT_TARGET);
        cameraGoal.active = true;
      } else {
        const factor = mode === 'in' ? 0.68 : 1.42;
        const offset = camera.position.clone().sub(controls.target);
        const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 0.9, 18);
        offset.setLength(nextDist);
        cameraGoal.pos.copy(controls.target).add(offset);
        cameraGoal.target.copy(controls.target);
        cameraGoal.active = true;
      }
      needsRenderRef.current = true;
    };

    const hemi = new THREE.HemisphereLight('#fffdf9', '#c7c2b8', 0.7);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fffdf8', 1.75);
    key.position.set(8, 12, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#fde68a', 0.75);
    rim.position.set(-8, -4, -8);
    scene.add(rim);

    const gltfLoader = new GLTFLoader();
    let mitoCache: THREE.Object3D | null = null;
    let membraneCache: THREE.Object3D | null = null;
    let dnaCache: THREE.Object3D | null = null;
    let currentBuilt: BuiltOrganelleDetail | null = null;
    let disposed = false;

    const mountDetail = (id: string) => {
      if (currentBuilt) {
        scene.remove(currentBuilt.root);
        currentBuilt.dispose();
        currentBuilt = null;
      }
      currentBuilt = buildOrganelleDetail(id, mitoCache, membraneCache, dnaCache);
      scene.add(currentBuilt.root);
      cameraGoal.active = false;
      camera.position.copy(DEFAULT_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
      needsRenderRef.current = true;
    };

    rebuildModelRef.current = (id: string) => {
      mountDetail(id);
      if (id === 'mitochondria' && !mitoCache) {
        setLoadingExt(true);
        gltfLoader.load(
          '/models/mitochondria.glb',
          (gltf) => {
            if (disposed) return;
            mitoCache = gltf.scene;
            setLoadingExt(false);
            if (stateRef.current.organelleId === 'mitochondria') {
              mountDetail('mitochondria');
            }
          },
          undefined,
          () => {
            if (!disposed) setLoadingExt(false);
          }
        );
      } else if (id === 'plasma-membrane' && !membraneCache) {
        setLoadingExt(true);
        gltfLoader.load(
          '/models/cell-membrane.glb',
          (gltf) => {
            if (disposed) return;
            membraneCache = gltf.scene;
            setLoadingExt(false);
            if (stateRef.current.organelleId === 'plasma-membrane') {
              mountDetail('plasma-membrane');
            }
          },
          undefined,
          () => {
            if (!disposed) setLoadingExt(false);
          }
        );
      } else if (id === 'nucleus' && !dnaCache) {
        setLoadingExt(true);
        gltfLoader.load(
          '/models/dna-helix.glb',
          (gltf) => {
            if (disposed) return;
            dnaCache = gltf.scene;
            setLoadingExt(false);
            if (stateRef.current.organelleId === 'nucleus') {
              mountDetail('nucleus');
            }
          },
          undefined,
          () => {
            if (!disposed) setLoadingExt(false);
          }
        );
      } else {
        setLoadingExt(false);
      }
    };

    rebuildModelRef.current(stateRef.current.organelleId);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const pickSubpart = (clientX: number, clientY: number): string | null => {
      if (!currentBuilt) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(currentBuilt.root.children, true);
      if (hits.length === 0) return null;

      // Prefer internal sub-parts over translucent outer shells when Outer Shell slider > 0.1
      const outerIds = new Set(
        (ORGANELLE_SUBPARTS[stateRef.current.organelleId] ?? [])
          .filter((s) => s.isOuterShell)
          .map((s) => s.id)
      );

      if (stateRef.current.cutaway > 0.1) {
        for (const hit of hits) {
          const spId = hit.object.userData.subpartId as string | undefined;
          if (spId && !outerIds.has(spId)) return spId;
        }
      }

      for (const hit of hits) {
        const spId = hit.object.userData.subpartId as string | undefined;
        if (spId) return spId;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
      const spId = pickSubpart(e.clientX, e.clientY);
      callbacksRef.current.onSelectSubpart(spId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const spId = pickSubpart(e.clientX, e.clientY);
      if (spId !== stateRef.current.hoveredSubpartId) {
        setHoveredSubpartId(spId);
      }
      renderer.domElement.style.cursor = spId ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      needsRenderRef.current = true;
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const mountTime = performance.now();
    let zoomExitTriggered = false;
    let animId = 0;
    let currentExplode = stateRef.current.explode;
    let prevSel: string | null = null;
    let prevHov: string | null = null;
    const projVec = new THREE.Vector3();
    const scratchAnchor = new THREE.Vector3();
    const scratchOffset = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const {
        organelleId: orgId,
        selectedSubpartId: sel,
        hoveredSubpartId: hov,
        explode: expGoal,
        cutaway: cut,
        showLabels: labelsOn,
        autoRotate: rot,
      } = stateRef.current;

      controls.autoRotate = rot;
      if (controls.update() || rot) needsRenderRef.current = true;

      if (Math.abs(currentExplode - expGoal) > 0.002) {
        currentExplode = THREE.MathUtils.lerp(currentExplode, expGoal, 0.14);
        if (Math.abs(currentExplode - expGoal) <= 0.002) currentExplode = expGoal;
        needsRenderRef.current = true;
      }

      if (currentBuilt) {
        for (const [, grp] of currentBuilt.subpartGroups) {
          const offset = grp.userData.explodeOffset as THREE.Vector3;
          grp.position.copy(offset).multiplyScalar(currentExplode);
        }

        const outerOpacity = THREE.MathUtils.clamp(1 - cut * 0.78, 0.16, 1);
        for (const [spId, entries] of currentBuilt.subpartMaterials) {
          const isSel = spId === sel;
          const isHov = spId === hov;
          for (const e of entries) {
            if (e.isOuter) {
              e.mat.opacity = Math.min(e.baseOpacity, outerOpacity);
              e.mat.depthWrite = outerOpacity > 0.85;
            }
            if (sel !== prevSel || hov !== prevHov) {
              e.mat.emissive.setHex(isSel || isHov ? 0xb45309 : 0x000000);
              e.mat.emissiveIntensity = isSel ? 0.28 : isHov ? 0.15 : 0;
            }
          }
        }
        prevSel = sel;
        prevHov = hov;
      }

      if (cameraGoal.active) {
        camera.position.lerp(cameraGoal.pos, 0.12);
        controls.target.lerp(cameraGoal.target, 0.12);
        needsRenderRef.current = true;
        if (
          camera.position.distanceTo(cameraGoal.pos) < 0.04 &&
          controls.target.distanceTo(cameraGoal.target) < 0.04
        ) {
          cameraGoal.active = false;
        }
      }

      // Seamless zoom-out transition: zooming far out returns to the full cell view
      if (
        !zoomExitTriggered &&
        !cameraGoal.active &&
        performance.now() - mountTime > 1200 &&
        camera.position.distanceTo(controls.target) > 14.5 &&
        callbacksRef.current.onZoomExitToCell
      ) {
        zoomExitTriggered = true;
        callbacksRef.current.onZoomExitToCell();
      }

      if (!needsRenderRef.current) return;
      needsRenderRef.current = false;

      renderer.render(scene, camera);

      const defs = ORGANELLE_SUBPARTS[orgId] ?? [];
      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const def of defs) {
        const el = labelRefs.current.get(def.id);
        if (!el) continue;
        const shouldShow = labelsOn || def.id === sel || def.id === hov;
        if (!shouldShow) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        scratchAnchor.set(def.anchor[0], def.anchor[1], def.anchor[2]);
        scratchOffset.set(def.explodeOffset[0], def.explodeOffset[1], def.explodeOffset[2]);
        projVec.copy(scratchAnchor).addScaledVector(scratchOffset, currentExplode);
        projVec.project(camera);

        if (projVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const x = (projVec.x * 0.5 + 0.5) * w;
        const y = (-projVec.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
    };

    animId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelFly);
      controls.removeEventListener('change', markDirty);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      currentBuilt?.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="studio-canvas-bg relative h-full w-full overflow-hidden">
      {/* Compact Floating Organelle Switcher */}
      <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-3">
        <label className="panel-surface pointer-events-auto flex items-center gap-2 rounded-xl px-3.5 py-1.5 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Organelle
          </span>
          <select
            value={organelleId}
            onChange={(e) => onSwitchOrganelle(e.target.value)}
            aria-label="Switch organelle in Organelle Lab"
            className="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-[var(--text-primary)] focus:outline-none [&>option]:bg-[var(--bg-page)] [&>option]:text-[var(--text-primary)]"
          >
            {ORGANELLES.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* 3D Sub-part Canvas */}
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
        {loadingExt && (
          <div className="pointer-events-none absolute inset-x-0 top-27 z-10 flex justify-center">
            <div className="panel-surface flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--border-panel)] border-t-yellow-400" />
              <span>Loading high-detail organelle model...</span>
            </div>
          </div>
        )}

        {/* Floating Zoom Controls */}
        <div className="panel-surface absolute bottom-20 right-3 z-10 flex flex-col overflow-hidden rounded-xl lg:bottom-4 lg:right-4">
          <button
            type="button"
            onClick={() => zoomActionRef.current?.('in')}
            aria-label="Zoom in"
            className="btn-press cursor-pointer border-b border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomActionRef.current?.('out')}
            aria-label="Zoom out"
            className="btn-press cursor-pointer border-b border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomActionRef.current?.('fit')}
            aria-label="Zoom to fit organelle"
            className="btn-press cursor-pointer p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 3D Sub-part Labels with hover Details option */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {subparts.map((sp) => {
            const isSel = selectedSubpartId === sp.id;
            const isHov = hoveredSubpartId === sp.id;
            return (
              <div
                key={sp.id}
                ref={(el) => {
                  if (el) labelRefs.current.set(sp.id, el);
                  else labelRefs.current.delete(sp.id);
                }}
                onMouseEnter={() => setHoveredSubpartId(sp.id)}
                onMouseLeave={() => setHoveredSubpartId(null)}
                style={{ opacity: 0 }}
                className={`absolute left-0 top-0 flex items-center overflow-hidden rounded-md border shadow-sm backdrop-blur-md transition-colors duration-150 ${
                  isSel
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-md'
                    : isHov
                      ? 'border-[var(--accent-border)] bg-[var(--bg-chrome)] text-[var(--text-primary)] shadow-md'
                      : 'border-[var(--border-panel)] bg-[var(--bg-panel)] text-[var(--text-primary)] hover:bg-[var(--bg-chrome)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSubpart(isSel ? null : sp.id)}
                  className="cursor-pointer px-2 py-0.5 text-[11px] font-medium tracking-tight"
                >
                  <span className="whitespace-nowrap">{sp.name}</span>
                </button>
                {isHov && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSubpart(sp.id);
                      onOpenDetails?.();
                    }}
                    className={`cursor-pointer border-l px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                      isSel
                        ? 'border-black/15 bg-[var(--btn-solid-bg)] text-[var(--btn-solid-text)] hover:bg-[var(--btn-solid-hover)]'
                        : 'border-[var(--border-subtle)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]'
                    }`}
                  >
                    See details
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Organelle Viewer Controls Dock */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center lg:bottom-4">
        <div className="panel-surface pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-xl px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(parseFloat(e.target.value))}
                aria-label="Explode organelle sub-parts"
                className="studio-slider w-18 sm:w-24"
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <Scissors className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>Shell</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={cutaway}
                onChange={(e) => setCutaway(parseFloat(e.target.value))}
                aria-label="Adjust outer membrane transparency"
                className="studio-slider w-18 sm:w-24"
              />
            </label>
          </div>

          <div className="hidden h-4 w-px bg-[var(--border-subtle)] sm:block" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                showLabels
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Labels</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`btn-press flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                autoRotate
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExplode(0);
                setCutaway(0.55);
                setAutoRotate(false);
                onSelectSubpart(null);
                zoomActionRef.current?.('fit');
              }}
              className="btn-press flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
