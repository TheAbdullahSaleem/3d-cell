import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type { OrganelleInfo } from '../data/organelles';
import type { BuiltGenericCell } from '../three/buildPlantCell';

interface GenericCellCanvasProps {
  builderKey: string;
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
  const zoomActionRef = useRef<((dir: 'in' | 'out' | 'fit') => void) | null>(null);
  const flyRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(0, 4, 17),
    target: new THREE.Vector3(),
    active: false,
  });

  const propsRef = useRef({
    organelles,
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
    organelles,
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

    const cancelFly = () => {
      flyRef.current.active = false;
    };
    controls.addEventListener('start', cancelFly);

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

    const pickId = (clientX: number, clientY: number): string | null => {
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
          return oid;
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
      const hitId = pickId(e.clientX, e.clientY);
      propsRef.current.onSelect(hitId);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onResize = () => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const tmpVec = new THREE.Vector3();

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const elapsed = clock.getElapsedTime();
      const {
        organelles: list,
        selectedId: selId,
        hoveredId: hovId,
        hiddenIds: hid,
        cutaway: cut,
        explode: exp,
        showLabels: showLbl,
        autoRotate: autoRot,
      } = propsRef.current;

      controls.autoRotate = autoRot;
      controls.autoRotateSpeed = 0.85;

      // Apply cutaway transparency to vacuole / outer shell materials
      const shellOpacity = THREE.MathUtils.lerp(0.92, 0.25, cut);
      for (const m of built.shellMaterials) {
        m.opacity = shellOpacity;
      }

      // Apply visibility + explode offsets
      for (const org of list) {
        const g = built.groups.get(org.id);
        const base = built.basePositions.get(org.id);
        if (!g || !base) continue;
        g.visible = !hid.has(org.id);
        const targetX = base.x + org.explodeOffset[0] * exp;
        const targetY = base.y + org.explodeOffset[1] * exp;
        const targetZ = base.z + org.explodeOffset[2] * exp;
        g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, 0.12);
        g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, 0.12);
        g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, 0.12);
      }

      built.animate?.(elapsed);

      if (flyRef.current.active) {
        camera.position.lerp(flyRef.current.pos, 0.09);
        controls.target.lerp(flyRef.current.target, 0.09);
        if (camera.position.distanceTo(flyRef.current.pos) < 0.05) {
          flyRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 3D labels
      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const org of list) {
        const el = labelRefs.current.get(org.id);
        if (!el) continue;
        const visible = !hid.has(org.id) && (showLbl || selId === org.id || hovId === org.id);
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        tmpVec.set(
          org.anchor[0] + org.explodeOffset[0] * exp,
          org.anchor[1] + org.explodeOffset[1] * exp,
          org.anchor[2] + org.explodeOffset[2] * exp
        );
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
        el.style.transform = `translate(-50%, -50%) translate(${sx}px, ${sy}px)`;
      }
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelFly);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      built.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [builderKey]);

  // Smooth camera focus when user clicks Focus or selects from sidebar
  useEffect(() => {
    if (!focusRequest.organelleId) {
      if (focusRequest.nonce > 0) zoomActionRef.current?.('fit');
      return;
    }
    const org = organelles.find((o) => o.id === focusRequest.organelleId);
    if (!org) return;
    const target = new THREE.Vector3(...org.anchor);
    const pos = new THREE.Vector3(...org.cameraOffset);
    flyRef.current = { pos, target, active: true };
  }, [focusRequest, organelles]);

  return (
    <div ref={containerRef} className="studio-canvas-bg relative h-full w-full overflow-hidden">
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
                className="cursor-pointer px-2 py-0.5 text-[11px] font-medium tracking-tight"
              >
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
