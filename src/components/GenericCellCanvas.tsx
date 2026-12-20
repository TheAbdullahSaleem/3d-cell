import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type { OrganelleInfo } from '../data/organelles';
import type { BuiltGenericCell } from '../three/buildPlantCell';
import type { ViewMode } from './CellCanvas';

interface GenericCellCanvasProps {
  builderKey: string;
  viewMode: ViewMode;
  specimenUrl?: string;
  specimenTint?: number;
  specimenRotation?: [number, number, number];
  specimenOrganelleIds?: string[];
  buildCell: () => BuiltGenericCell;
  organelles: OrganelleInfo[];
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: Set<string>;
  cutaway: number;
  explode: number;
  showLabels: boolean;
  autoRotate: boolean;
  focusRequest: { organelleId: string | null; nonce: number };
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onOpenDetails?: () => void;
}

export function GenericCellCanvas({
  builderKey,
  viewMode,
  specimenUrl,
  specimenTint,
  specimenRotation,
  specimenOrganelleIds,
  buildCell,
  organelles,
  selectedId,
  hoveredId,
  hiddenIds,
  cutaway,
  explode,
  showLabels,
  autoRotate,
  focusRequest,
  onSelect,
  onHover,
  onOpenDetails,
}: GenericCellCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const builtRef = useRef<BuiltGenericCell | null>(null);
  const snappedSpecimenAnchorsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const snappedExtraAnchorsRef = useRef<Map<string, THREE.Vector3[]>>(new Map());
  const hoveredCopyRef = useRef<{ id: string; point: THREE.Vector3 } | null>(null);
  const needsRenderRef = useRef(true);
  const zoomActionRef = useRef<((dir: 'in' | 'out' | 'fit') => void) | null>(null);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const flyRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(0.4, 2.8, 17.8),
    target: new THREE.Vector3(-1.35, -0.05, 0),
    active: false,
  });

  const rotX = specimenRotation?.[0] ?? 0;
  const rotY = specimenRotation?.[1] ?? 0;
  const rotZ = specimenRotation?.[2] ?? 0;

  const propsRef = useRef({
    viewMode,
    organelles,
    specimenOrganelleIds,
    selectedId,
    hoveredId,
    hiddenIds,
    cutaway,
    explode,
    showLabels,
    autoRotate,
    onSelect,
    onHover,
  });
  propsRef.current = {
    viewMode,
    organelles,
    specimenOrganelleIds,
    selectedId,
    hoveredId,
    hiddenIds,
    cutaway,
    explode,
    showLabels,
    autoRotate,
    onSelect,
    onHover,
  };
  needsRenderRef.current = true;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      200
    );
    const defaultCamPos = new THREE.Vector3(0.4, 2.8, 17.8);
    const defaultTarget = new THREE.Vector3(-1.35, -0.05, 0);
    camera.position.copy(defaultCamPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(9, 13, 14);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffe4b5, 0.5);
    rimLight.position.set(-10, -4, -10);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 34;
    controls.target.copy(defaultTarget);
    controls.update();

    const built = buildCell();
    builtRef.current = built;
    scene.add(built.root);

    // Optional high-detail realistic GLB specimen for "3D Specimen" mode
    const specimenGroup = new THREE.Group();
    scene.add(specimenGroup);
    let specimenLoaded = false;
    const specimenWorldBox = new THREE.Box3();
    let disposed = false;
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    // Clear previously snapped anchors when switching cell types
    snappedSpecimenAnchorsRef.current.clear();
    snappedExtraAnchorsRef.current.clear();
    hoveredCopyRef.current = null;

    if (specimenUrl) {
      setLoadProgress(10);
      gltfLoader.load(
        specimenUrl,
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          // Auto-center and normalize scale to ~10.2 units across
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 10.2 / maxDim;
          model.scale.setScalar(scale);
          model.position.copy(center).multiplyScalar(-scale);

          if (specimenTint !== undefined) {
            model.traverse((obj) => {
              if (obj instanceof THREE.Mesh) {
                const mat = obj.material as THREE.MeshStandardMaterial;
                if (!mat || !mat.map) {
                  // NIH 3D STL-converted GLBs often lack normals or carry dark vertex colors
                  if (obj.geometry.attributes.color) {
                    obj.geometry.deleteAttribute('color');
                  }
                  if (!obj.geometry.attributes.normal) {
                    obj.geometry.computeVertexNormals();
                  }
                  obj.material = new THREE.MeshPhysicalMaterial({
                    color: specimenTint,
                    roughness: 0.42,
                    metalness: 0.05,
                    clearcoat: 0.35,
                    side: THREE.DoubleSide,
                  });
                }
              }
            });
          }

          specimenGroup.add(model);
          specimenGroup.rotation.set(rotX, rotY, rotZ);
          specimenGroup.updateMatrixWorld(true);
          specimenWorldBox.setFromObject(specimenGroup);

          // Snap each specimenAnchor directly along the default camera view ray onto the GLB surface
          const snapRay = new THREE.Raycaster();
          const snapTarget = new THREE.Vector3();
          const snapDir = new THREE.Vector3();
          for (const org of propsRef.current.organelles) {
            if (!org.specimenAnchor) continue;
            snapTarget.set(org.specimenAnchor[0], org.specimenAnchor[1], org.specimenAnchor[2]);
            snapDir.subVectors(snapTarget, defaultCamPos).normalize();
            snapRay.set(defaultCamPos, snapDir);
            const hits = snapRay.intersectObject(specimenGroup, true);
            if (hits.length > 0) {
              snappedSpecimenAnchorsRef.current.set(org.id, hits[0].point.clone());
            }
            if (org.extraSpecimenAnchors?.length) {
              const extras: THREE.Vector3[] = [];
              for (const ea of org.extraSpecimenAnchors) {
                snapTarget.set(ea[0], ea[1], ea[2]);
                snapDir.subVectors(snapTarget, defaultCamPos).normalize();
                snapRay.set(defaultCamPos, snapDir);
                const eHits = snapRay.intersectObject(specimenGroup, true);
                extras.push(eHits.length > 0 ? eHits[0].point.clone() : new THREE.Vector3(...ea));
              }
              snappedExtraAnchorsRef.current.set(org.id, extras);
            }
          }

          specimenLoaded = true;
          needsRenderRef.current = true;
          setLoadProgress(null);
        },
        (evt) => {
          if (disposed) return;
          if (evt.lengthComputable && evt.total > 0) {
            setLoadProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
        () => {
          if (!disposed) setLoadProgress(null);
        }
      );
    }

    const markDirty = () => {
      needsRenderRef.current = true;
    };
    const cancelFly = () => {
      flyRef.current.active = false;
      needsRenderRef.current = true;
    };
    controls.addEventListener('start', cancelFly);
    controls.addEventListener('change', markDirty);

    zoomActionRef.current = (dir) => {
      if (dir === 'fit') {
        flyRef.current = {
          pos: defaultCamPos.clone(),
          target: defaultTarget.clone(),
          active: true,
        };
        return;
      }
      const offset = camera.position.clone().sub(controls.target);
      const factor = dir === 'in' ? 0.76 : 1.3;
      const len = THREE.MathUtils.clamp(offset.length() * factor, 4, 32);
      offset.setLength(len);
      flyRef.current = {
        pos: controls.target.clone().add(offset),
        target: controls.target.clone(),
        active: true,
      };
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const tmpPickVec = new THREE.Vector3();
    const pickNearestAnchor = (
      clientX: number,
      clientY: number
    ): { id: string; point: THREE.Vector3 } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      // Fast O(1) bounding-box gate instead of raycasting 100k+ GLB triangles per mousemove
      if (!specimenLoaded || !raycaster.ray.intersectsBox(specimenWorldBox)) return null;

      const allowedIds = propsRef.current.specimenOrganelleIds
        ? new Set(propsRef.current.specimenOrganelleIds)
        : null;
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      let bestId: string | null = null;
      let bestDist = 52;
      const bestPt = new THREE.Vector3();
      for (const org of propsRef.current.organelles) {
        if (allowedIds && !allowedIds.has(org.id)) continue;
        const candidates: THREE.Vector3[] = [];
        const snapped = snappedSpecimenAnchorsRef.current.get(org.id);
        if (snapped) candidates.push(snapped);
        else {
          const a = org.specimenAnchor ?? org.anchor;
          candidates.push(new THREE.Vector3(a[0], a[1], a[2]));
        }
        const extras = snappedExtraAnchorsRef.current.get(org.id);
        if (extras) candidates.push(...extras);
        else if (org.extraSpecimenAnchors) {
          for (const ea of org.extraSpecimenAnchors) {
            candidates.push(new THREE.Vector3(ea[0], ea[1], ea[2]));
          }
        }
        for (const pt of candidates) {
          tmpPickVec.copy(pt).project(camera);
          if (tmpPickVec.z > 1) continue;
          const sx = (tmpPickVec.x * 0.5 + 0.5) * rect.width;
          const sy = (-tmpPickVec.y * 0.5 + 0.5) * rect.height;
          const d = Math.hypot(mx - sx, my - sy);
          if (d < bestDist) {
            bestDist = d;
            bestId = org.id;
            bestPt.copy(pt);
          }
        }
      }
      return bestId ? { id: bestId, point: bestPt } : null;
    };

    const pickHit = (
      clientX: number,
      clientY: number
    ): { id: string; point: THREE.Vector3 } | null => {
      if (propsRef.current.viewMode === 'model' && specimenLoaded) {
        return pickNearestAnchor(clientX, clientY);
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets: THREE.Object3D[] = [];
      built.groups.forEach((g, id) => {
        if (!propsRef.current.hiddenIds.has(id)) targets.push(g);
      });
      const hits = raycaster.intersectObjects(targets, true);
      for (const h of hits) {
        const oid = h.object.userData.organelleId as string | undefined;
        if (oid && !propsRef.current.hiddenIds.has(oid)) {
          return { id: oid, point: h.point.clone() };
        }
      }
      return null;
    };

    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const hit = pickHit(e.clientX, e.clientY);
      propsRef.current.onSelect(hit?.id ?? null);
    };
    let lastMoveTs = 0;
    const onMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      const now = performance.now();
      if (now - lastMoveTs < 32) return;
      lastMoveTs = now;
      const hit = pickHit(e.clientX, e.clientY);
      if (hit) {
        hoveredCopyRef.current = hit;
        needsRenderRef.current = true;
      } else if (hoveredCopyRef.current !== null) {
        hoveredCopyRef.current = null;
        needsRenderRef.current = true;
      }
      const hitId = hit?.id ?? null;
      if (hitId !== propsRef.current.hoveredId) {
        propsRef.current.onHover(hitId);
      }
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove);

    const onResize = () => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      needsRenderRef.current = true;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const tmpVec = new THREE.Vector3();

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const {
        viewMode: mode,
        organelles: list,
        selectedId: selId,
        hoveredId: hovId,
        hiddenIds: hid,
        cutaway: cut,
        explode: exp,
        showLabels: showLbl,
        autoRotate: autoRot,
      } = propsRef.current;

      const showSpecimen = mode === 'model' && specimenLoaded;
      const hasAmbient = !showSpecimen && Boolean(built.animate);
      if (autoRot || flyRef.current.active || hasAmbient) {
        needsRenderRef.current = true;
      }
      controls.autoRotate = autoRot;
      controls.autoRotateSpeed = 0.85;
      if (controls.update()) {
        needsRenderRef.current = true;
      }

      if (!needsRenderRef.current) return;
      needsRenderRef.current = false;

      const elapsed = clock.getElapsedTime();
      specimenGroup.visible = showSpecimen;
      built.root.visible = !showSpecimen;

      // Apply cutaway transparency to vacuole / outer shell materials
      const shellOpacity = THREE.MathUtils.lerp(0.92, 0.25, cut);
      for (const m of built.shellMaterials) {
        m.opacity = shellOpacity;
      }

      // Apply visibility + explode offsets (only lerp while moving)
      if (!showSpecimen) {
        for (const org of list) {
          const g = built.groups.get(org.id);
          const base = built.basePositions.get(org.id);
          if (!g || !base) continue;
          g.visible = !hid.has(org.id);
          const targetX = base.x + org.explodeOffset[0] * exp;
          const targetY = base.y + org.explodeOffset[1] * exp;
          const targetZ = base.z + org.explodeOffset[2] * exp;
          const dx = Math.abs(g.position.x - targetX);
          const dy = Math.abs(g.position.y - targetY);
          const dz = Math.abs(g.position.z - targetZ);
          if (dx + dy + dz > 0.004) {
            g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, 0.14);
            g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, 0.14);
            g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, 0.14);
            needsRenderRef.current = true;
          }
        }
        built.animate?.(elapsed);
      }

      if (flyRef.current.active) {
        camera.position.lerp(flyRef.current.pos, 0.09);
        controls.target.lerp(flyRef.current.target, 0.09);
        controls.update();
        if (camera.position.distanceTo(flyRef.current.pos) < 0.05) {
          flyRef.current.active = false;
        }
      }

      renderer.render(scene, camera);

      // Update projected 3D labels
      const w = container.clientWidth;
      const h = container.clientHeight;
      const allowedSpecimen = propsRef.current.specimenOrganelleIds
        ? new Set(propsRef.current.specimenOrganelleIds)
        : null;
      for (const org of list) {
        const el = labelRefs.current.get(org.id);
        if (!el) continue;
        const existsInSpecimen = !showSpecimen || !allowedSpecimen || allowedSpecimen.has(org.id);
        const visible =
          existsInSpecimen &&
          (showSpecimen || !hid.has(org.id)) &&
          (showLbl || selId === org.id || hovId === org.id);
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const hoveredCopy = hoveredCopyRef.current;
        if (org.id === hovId && hoveredCopy?.id === org.id) {
          tmpVec.copy(hoveredCopy.point);
        } else {
          const snapped = showSpecimen ? snappedSpecimenAnchorsRef.current.get(org.id) : null;
          if (snapped) {
            tmpVec.copy(snapped);
          } else {
            const anchorPos =
              showSpecimen && org.specimenAnchor ? org.specimenAnchor : org.anchor;
            tmpVec.set(
              anchorPos[0] + (showSpecimen ? 0 : org.explodeOffset[0] * exp),
              anchorPos[1] + (showSpecimen ? 0 : org.explodeOffset[1] * exp),
              anchorPos[2] + (showSpecimen ? 0 : org.explodeOffset[2] * exp)
            );
          }
        }
        tmpVec.project(camera);
        if (tmpVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const sx = (tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-tmpVec.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -110%)`;
      }
    };
    loop();

    return () => {
      disposed = true;
      setLoadProgress(null);
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelFly);
      controls.removeEventListener('change', markDirty);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      controls.dispose();
      dracoLoader.dispose();
      specimenGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      built.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [builderKey, specimenUrl, specimenTint, rotX, rotY, rotZ]);

  // Smooth camera focus when user clicks Focus or selects from sidebar
  useEffect(() => {
    if (!focusRequest.organelleId) {
      if (focusRequest.nonce > 0) zoomActionRef.current?.('fit');
      return;
    }
    const org = organelles.find((o) => o.id === focusRequest.organelleId);
    if (!org) return;
    const targetCoords =
      viewMode === 'model' && org.specimenAnchor ? org.specimenAnchor : org.anchor;
    const target = new THREE.Vector3(...targetCoords);
    const pos =
      viewMode === 'model' && org.specimenAnchor
        ? new THREE.Vector3(targetCoords[0] + 0.5, targetCoords[1] + 0.8, 9.5)
        : new THREE.Vector3(...org.cameraOffset);
    flyRef.current = { pos, target, active: true };
    needsRenderRef.current = true;
  }, [focusRequest, organelles, viewMode]);

  return (
    <div ref={containerRef} className="studio-canvas-bg relative h-full w-full overflow-hidden">
      {loadProgress !== null && viewMode === 'model' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="panel-surface flex w-56 flex-col gap-2 rounded-md px-4 py-3 text-xs font-medium text-[var(--text-primary)]">
            <div className="flex items-center justify-between">
              <span>Loading 3D specimen</span>
              <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {loadProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Floating Zoom Controls */}
      <div className="panel-surface absolute bottom-16 right-3 z-10 flex flex-col overflow-hidden rounded-md lg:bottom-4 lg:right-4">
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
          aria-label="Zoom to fit cell"
          className="btn-press cursor-pointer p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Projected 3D Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {organelles.map((org) => {
          const isSelected = selectedId === org.id;
          const isHovered = hoveredId === org.id;
          return (
            <div
              key={org.id}
              ref={(el) => {
                if (el) labelRefs.current.set(org.id, el);
                else labelRefs.current.delete(org.id);
              }}
              onMouseEnter={() => onHover(org.id)}
              onMouseLeave={() => onHover(null)}
              style={{ opacity: 0 }}
              className={`absolute left-0 top-0 flex items-center overflow-hidden rounded-[3px] border shadow-sm backdrop-blur-md transition-colors duration-150 ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-md'
                  : isHovered
                    ? 'border-[var(--accent-border)] bg-[var(--bg-chrome)] text-[var(--text-primary)] shadow-md'
                    : 'border-[var(--border-panel)] bg-[var(--bg-panel)] text-[var(--text-primary)] hover:bg-[var(--bg-chrome)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(org.id)}
                className="flex cursor-pointer items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium tracking-tight"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-yellow-400" />
                <span className="whitespace-nowrap">{org.name}</span>
              </button>
              {isHovered && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect(org.id);
                    onOpenDetails?.();
                  }}
                  className={`cursor-pointer border-l px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                    isSelected
                      ? 'border-black/15 bg-[var(--btn-solid-bg)] text-[var(--btn-solid-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--accent)] text-[var(--accent-ink)]'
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
  );
}
