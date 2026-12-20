import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ORGANELLES } from '../data/organelles';
import type { BuiltCellScene } from '../scene/buildAnimalCell';
import { createCellSimulation, type CellSimulation } from '../scene/cellSimulation';

export type ViewMode = 'model' | 'layers';

export interface FocusRequest {
  organelleId: string | null;
  nonce: number;
}

interface CellCanvasProps {
  viewMode: ViewMode;
  selectedId: string | null;
  hoveredId: string | null;
  inspectedOrganelleId: string | null;
  selectedSubpartId: string | null;
  hiddenIds: Set<string>;
  cutaway: number; // 0..1
  explode: number; // 0..1
  showLabels: boolean;
  autoRotate: boolean;
  liveSim: boolean;
  focusRequest: FocusRequest;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onOpenDetails?: (id: string) => void;
  onZoomEnterOrganelle?: (id: string) => void;
  onSelectSubpart: (id: string | null) => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(7.5, 4.8, 12.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

// Order matters: extract child organelles (nucleolus, nuclear-pores) before parent (nucleus)
const EXTRACT_ORDER = [
  'nucleolus',
  'nuclear-pores',
  'nucleus',
  'rough-er',
  'smooth-er',
  'golgi',
  'mitochondria',
  'ribosomes',
  'lysosomes',
  'peroxisomes',
  'centrosome',
  'cytoskeleton',
  'cytoplasm',
  'plasma-membrane',
];

export function CellCanvas({
  viewMode,
  selectedId,
  hoveredId,
  inspectedOrganelleId,
  selectedSubpartId,
  hiddenIds,
  cutaway,
  explode,
  showLabels,
  autoRotate,
  liveSim,
  focusRequest,
  onSelect,
  onHover,
  onOpenDetails,
  onZoomEnterOrganelle,
  onSelectSubpart,
}: CellCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [loadProgress, setLoadProgress] = useState<number | null>(0);
  const [modelError, setModelError] = useState<string | null>(null);

  const stateRef = useRef({
    viewMode,
    selectedId,
    hoveredId,
    inspectedOrganelleId,
    selectedSubpartId,
    hiddenIds,
    cutaway,
    explode,
    showLabels,
    autoRotate,
    liveSim,
  });
  stateRef.current = {
    viewMode,
    selectedId,
    hoveredId,
    inspectedOrganelleId,
    selectedSubpartId,
    hiddenIds,
    cutaway,
    explode,
    showLabels,
    autoRotate,
    liveSim,
  };

  const callbacksRef = useRef({ onSelect, onHover, onOpenDetails, onZoomEnterOrganelle, onSelectSubpart });
  callbacksRef.current = { onSelect, onHover, onOpenDetails, onZoomEnterOrganelle, onSelectSubpart };

  const dynamicAnchorsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const dynamicExplodeRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const clickedObjectRef = useRef<{
    id: string;
    obj: THREE.Object3D;
    point: THREE.Vector3;
  } | null>(null);
  const frameOrganelleRef = useRef<((id: string | null) => void) | null>(null);
  const needsRenderRef = useRef(true);
  const zoomActionRef = useRef<((mode: 'in' | 'out' | 'fit') => void) | null>(null);
  const buildInspectModelRef = useRef<((id: string | null) => void) | null>(null);
  const ensureModeLoadedRef = useRef<((mode: ViewMode) => void) | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: DEFAULT_CAMERA_POS.clone(),
    target: DEFAULT_TARGET.clone(),
    active: false,
  });

  useEffect(() => {
    ensureModeLoadedRef.current?.(viewMode);
    needsRenderRef.current = true;
  }, [
    viewMode,
    selectedId,
    hoveredId,
    inspectedOrganelleId,
    selectedSubpartId,
    hiddenIds,
    cutaway,
    explode,
    showLabels,
    autoRotate,
    liveSim,
  ]);

  useEffect(() => {
    buildInspectModelRef.current?.(inspectedOrganelleId);
  }, [inspectedOrganelleId]);

  useEffect(() => {
    if (focusRequest.nonce === 0) return;
    frameOrganelleRef.current?.(focusRequest.organelleId);
  }, [focusRequest]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.copy(DEFAULT_CAMERA_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    // Shadows disabled on high-poly GLB meshes to keep show/hide & orbit 60fps; studio lighting + IBL provides depth
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.78;

    const controls = new OrbitControls(camera, renderer.domElement);
    cameraRef.current = camera;
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.zoomToCursor = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.6;
    controls.maxDistance = 34;
    controls.autoRotateSpeed = 0.8;

    const cancelFly = () => {
      cameraGoalRef.current.active = false;
    };
    const markDirty = () => {
      needsRenderRef.current = true;
    };
    controls.addEventListener('start', cancelFly);
    controls.addEventListener('change', markDirty);

    zoomActionRef.current = (mode) => {
      if (mode === 'fit') {
        cameraGoalRef.current = {
          pos: DEFAULT_CAMERA_POS.clone(),
          target: DEFAULT_TARGET.clone(),
          active: true,
        };
      } else {
        const factor = mode === 'in' ? 0.65 : 1.45;
        const offset = camera.position.clone().sub(controls.target);
        const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 0.7, 32);
        offset.setLength(nextDist);
        cameraGoalRef.current = {
          pos: controls.target.clone().add(offset),
          target: controls.target.clone(),
          active: true,
        };
      }
      needsRenderRef.current = true;
    };

    const hemi = new THREE.HemisphereLight('#fffdf9', '#c7c2b8', 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffdf8', 1.75);
    keyLight.position.set(10, 14, 12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#fde68a', 0.8);
    rimLight.position.set(-10, -4, -10);
    scene.add(rimLight);

    // Subtle organic micro-bump texture so organelles have biological surface depth instead of flat plastic
    const bumpData = new Uint8Array(128 * 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const v =
          128 +
          Math.sin(x * 0.35) * Math.cos(y * 0.35) * 38 +
          Math.sin(x * 0.9 + y * 0.7) * 24 +
          Math.cos(x * 1.7 - y * 1.3) * 14;
        bumpData[y * 128 + x] = Math.max(0, Math.min(255, v));
      }
    }
    const organicBumpTex = new THREE.DataTexture(bumpData, 128, 128, THREE.RedFormat);
    organicBumpTex.wrapS = THREE.RepeatWrapping;
    organicBumpTex.wrapT = THREE.RepeatWrapping;
    organicBumpTex.repeat.set(3, 3);
    organicBumpTex.needsUpdate = true;

    let fallbackBuilt: BuiltCellScene | null = null;
    const layersContainer = new THREE.Group();
    const layerGroups = new Map<string, THREE.Group>();
    // Pre-cached materials per organelle so we never traverse() 60fps
    const cachedMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
    const layerClipPlane = new THREE.Plane(
      new THREE.Vector3(-0.28, -0.36, -0.89).normalize(),
      0.8
    );
    let layersLoaded = false;
    scene.add(layersContainer);

    // Realistic sculpted PBR specimen container for "3D Specimen" mode
    const specimenContainer = new THREE.Group();
    specimenContainer.visible = false;
    scene.add(specimenContainer);
    let specimenLoaded = false;
    const specimenWorldBox = new THREE.Box3();
    const snappedSpecimenAnchors = new Map<string, THREE.Vector3>();
    const snappedExtraAnchors = new Map<string, THREE.Vector3[]>();
    let hoveredCopyId: string | null = null;
    const hoveredCopyPos = new THREE.Vector3();

    // Standalone big-model Organelle Studio container
    const inspectContainer = new THREE.Group();
    inspectContainer.visible = false;
    scene.add(inspectContainer);

    interface SubpartMatEntry {
      mat: THREE.MeshStandardMaterial;
      isOuter: boolean;
      baseOpacity: number;
    }
    const inspectSubpartMats = new Map<string, SubpartMatEntry[]>();
    let hoveredSubpartId: string | null = null;
    let prevInspectSubpartId: string | null = null;
    let prevInspectHoveredSubpart: string | null = null;

    const clearInspectModel = () => {
      while (inspectContainer.children.length > 0) {
        const child = inspectContainer.children[0];
        inspectContainer.remove(child);
      }
      for (const entries of inspectSubpartMats.values()) {
        for (const e of entries) e.mat.dispose();
      }
      inspectSubpartMats.clear();
      hoveredSubpartId = null;
      prevInspectSubpartId = null;
      prevInspectHoveredSubpart = null;
    };

    const buildInspectModel = (organelleId: string | null) => {
      clearInspectModel();
      if (!organelleId) {
        inspectContainer.visible = false;
        cameraGoalRef.current = {
          pos: DEFAULT_CAMERA_POS.clone(),
          target: DEFAULT_TARGET.clone(),
          active: true,
        };
        needsRenderRef.current = true;
        return;
      }

      const sourceGroup = (
        layersLoaded ? layerGroups : fallbackBuilt ? fallbackBuilt.groups : layerGroups
      ).get(organelleId);
      if (!sourceGroup) return;

      // For multi-copy organelles, pick a single hero instance so it renders big and clear
      let targetObj: THREE.Object3D = sourceGroup;
      if (organelleId === 'mitochondria' && realisticMitoTemplate) {
        targetObj = realisticMitoTemplate;
      } else if (organelleId === 'plasma-membrane') {
        if (realisticMembraneTemplate) {
          targetObj = realisticMembraneTemplate;
        } else {
          gltfLoader.load('/models/cell-membrane.glb', (gltf) => {
            if (disposed) return;
            realisticMembraneTemplate = gltf.scene;
            if (stateRef.current.inspectedOrganelleId === 'plasma-membrane') {
              buildInspectModel('plasma-membrane');
            }
          });
        }
      } else if (
        (organelleId === 'mitochondria' ||
          organelleId === 'lysosomes' ||
          organelleId === 'peroxisomes') &&
        sourceGroup.children.length > 0
      ) {
        const inner = sourceGroup.children[0];
        targetObj = inner.children.length > 0 ? inner.children[0] : inner;
      }

      const clone = targetObj.clone(true);
      clone.position.set(0, 0, 0);
      clone.visible = true;

      const pivot = new THREE.Group();
      pivot.add(clone);
      pivot.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(pivot);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 6.0 / maxDim;

      clone.position.sub(center);
      pivot.scale.setScalar(scale);

      clone.traverse((child) => {
        child.visible = true;
        if (child instanceof THREE.Mesh && child.material instanceof THREE.Material) {
          const spId = organelleId;
          const isOuter = false;
          child.userData.subpartId = spId;

          const clonedMat = child.material.clone() as THREE.MeshStandardMaterial;
          clonedMat.clippingPlanes = [];
          const baseOpacity = clonedMat.opacity ?? 1;
          child.material = clonedMat;

          const list = inspectSubpartMats.get(spId) ?? [];
          list.push({ mat: clonedMat, isOuter, baseOpacity });
          inspectSubpartMats.set(spId, list);
        }
      });

      inspectContainer.add(pivot);
      inspectContainer.visible = true;
      cameraGoalRef.current.active = false;
      camera.position.set(4.8, 3.0, 8.8);
      controls.target.set(0, 0, 0);
      controls.update();
      needsRenderRef.current = true;
    };

    buildInspectModelRef.current = buildInspectModel;

    const simulation: CellSimulation = createCellSimulation();
    simulation.root.visible = false;
    scene.add(simulation.root);

    let disposed = false;
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let specimenState: 'idle' | 'loading' | 'loaded' | 'error' = 'idle';
    let layersState: 'idle' | 'loading' | 'loaded' | 'error' = 'idle';
    let realisticMitoTemplate: THREE.Object3D | null = null;
    let realisticMembraneTemplate: THREE.Object3D | null = null;

    const loadSpecimen = () => {
      if (specimenState !== 'idle') return;
      specimenState = 'loading';
      setLoadProgress(5);
      setModelError(null);

      gltfLoader.load(
        '/models/animal-cell.glb',
        (gltf) => {
          if (disposed) return;
          setLoadProgress(95);
          requestAnimationFrame(() => {
            if (disposed) return;
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 11.2 / maxDim;

            model.scale.setScalar(scale);
            model.position.copy(center).multiplyScalar(-scale);
            specimenContainer.add(model);
            specimenContainer.updateMatrixWorld(true);
            specimenWorldBox.setFromObject(specimenContainer);

            // Snap each specimenAnchor directly along the default camera view ray onto the GLB surface
            const snapRay = new THREE.Raycaster();
            const snapTarget = new THREE.Vector3();
            const snapDir = new THREE.Vector3();
            for (const org of ORGANELLES) {
              if (!org.specimenAnchor) continue;
              snapTarget.set(org.specimenAnchor[0], org.specimenAnchor[1], org.specimenAnchor[2]);
              snapDir.subVectors(snapTarget, DEFAULT_CAMERA_POS).normalize();
              snapRay.set(DEFAULT_CAMERA_POS, snapDir);
              const hits = snapRay.intersectObject(specimenContainer, true);
              if (hits.length > 0) {
                snappedSpecimenAnchors.set(org.id, hits[0].point.clone());
              }
              if (org.extraSpecimenAnchors?.length) {
                const extras: THREE.Vector3[] = [];
                for (const ea of org.extraSpecimenAnchors) {
                  snapTarget.set(ea[0], ea[1], ea[2]);
                  snapDir.subVectors(snapTarget, DEFAULT_CAMERA_POS).normalize();
                  snapRay.set(DEFAULT_CAMERA_POS, snapDir);
                  const eHits = snapRay.intersectObject(specimenContainer, true);
                  extras.push(eHits.length > 0 ? eHits[0].point.clone() : new THREE.Vector3(...ea));
                }
                snappedExtraAnchors.set(org.id, extras);
              }
            }

            specimenLoaded = true;
            specimenState = 'loaded';
            needsRenderRef.current = true;
            if (stateRef.current.viewMode === 'model') setLoadProgress(null);
          });
        },
        (xhr) => {
          if (disposed || !xhr.total || stateRef.current.viewMode !== 'model') return;
          setLoadProgress(Math.min(92, Math.round((xhr.loaded / xhr.total) * 90)));
        },
        (err) => {
          if (disposed) return;
          console.error('Failed to load animal-cell.glb:', err);
          specimenState = 'error';
          if (stateRef.current.viewMode === 'model') setLoadProgress(null);
        }
      );
    };

    const loadLayers = () => {
      if (layersState !== 'idle') return;
      layersState = 'loading';
      if (stateRef.current.viewMode === 'layers') setLoadProgress(5);

      gltfLoader.load(
        '/models/animal-multi.glb',
        (gltf) => {
          if (disposed) return;
          if (stateRef.current.viewMode === 'layers') setLoadProgress(95);

          requestAnimationFrame(() => {
            if (disposed) return;
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 11.6 / maxDim;

            model.scale.setScalar(scale);
            model.position.copy(center).multiplyScalar(-scale);
            model.updateMatrixWorld(true);

            const membraneNode = model.getObjectByName('plasma-membrane');
            const microvilliNode = model.getObjectByName('microvilli');
            if (membraneNode && microvilliNode) {
              membraneNode.attach(microvilliNode);
            }

            for (const id of EXTRACT_ORDER) {
              const node = model.getObjectByName(id);
              if (!node) continue;

              layersContainer.attach(node);
              const group = new THREE.Group();
              group.name = id;
              layersContainer.add(group);
              group.attach(node);

              // For scattered/multi-copy organelles, anchor on the first hero instance instead of (0,0,0)
              let anchorTarget: THREE.Object3D = group;
              if (
                (id === 'mitochondria' ||
                  id === 'lysosomes' ||
                  id === 'peroxisomes' ||
                  id === 'ribosomes') &&
                group.children.length > 0
              ) {
                const inner = group.children[0];
                anchorTarget = inner.children.length > 0 ? inner.children[0] : inner;
              }
              const orgBox = new THREE.Box3().setFromObject(anchorTarget);
              const orgCenter = orgBox.getCenter(new THREE.Vector3());
              if (id === 'plasma-membrane' || id === 'cytoplasm' || id === 'cytoskeleton') {
                orgCenter.set(0, 1.2, 3.8);
              }
              dynamicAnchorsRef.current.set(id, orgCenter.clone());

              const fullBox = new THREE.Box3().setFromObject(group);
              const fullCenter = fullBox.getCenter(new THREE.Vector3());
              const explodeDir =
                id === 'plasma-membrane'
                  ? new THREE.Vector3(0, 0, -2.5)
                  : id === 'cytoplasm'
                    ? new THREE.Vector3(0, -1.5, -1.5)
                    : fullCenter.lengthSq() > 0.1
                      ? fullCenter.clone().normalize().multiplyScalar(2.6)
                      : new THREE.Vector3(0, 2.0, 0);
              dynamicExplodeRef.current.set(id, explodeDir);

              group.userData.organelleId = id;
              group.userData.basePosition = group.position.clone();
              group.userData.explodeOffset = explodeDir;

              const mats: THREE.MeshStandardMaterial[] = [];
              const seenMats = new Set<THREE.Material>();

              group.traverse((child) => {
                child.userData.organelleId = id;
                if (child instanceof THREE.Mesh) {
                  if (id === 'plasma-membrane' || id === 'cytoplasm') {
                    const mat = (child.material as THREE.Material).clone();
                    mat.transparent = true;
                    mat.depthWrite = false;
                    mat.side = THREE.DoubleSide;
                    mat.clippingPlanes = [layerClipPlane];
                    if ('opacity' in mat) {
                      (mat as THREE.MeshStandardMaterial).opacity =
                        id === 'cytoplasm' ? 0.12 : 0.28;
                    }
                    child.material = mat;
                  } else if (child.material instanceof THREE.MeshStandardMaterial) {
                    if (!seenMats.has(child.material)) {
                      const cloned = child.material.clone();
                      cloned.bumpMap = organicBumpTex;
                      cloned.bumpScale = 0.045;
                      cloned.roughness = Math.max(0.32, cloned.roughness);
                      seenMats.add(cloned);
                      mats.push(cloned);
                      child.material = cloned;
                    }
                  }
                }
              });

              cachedMaterials.set(id, mats);
              layerGroups.set(id, group);
            }

            layersLoaded = true;
            layersState = 'loaded';

            // Upgrade mitochondria in Dissect Layers with realistic Grab3D CC0 cutaway model
            // placed at the exact non-overlapping slot positions & sizes from animal-multi.glb
            gltfLoader.load('/models/mitochondria.glb', (mitoGltf) => {
              if (disposed) return;
              realisticMitoTemplate = mitoGltf.scene;
              const mitoGroup = layerGroups.get('mitochondria');
              if (mitoGroup) {
                const mBox = new THREE.Box3().setFromObject(realisticMitoTemplate);
                const mSize = mBox.getSize(new THREE.Vector3());
                const mCenter = mBox.getCenter(new THREE.Vector3());
                const mitoRawMax = Math.max(mSize.x, mSize.y, mSize.z) || 1;

                const slotTransforms: {
                  pos: THREE.Vector3;
                  quat: THREE.Quaternion;
                  targetSize: number;
                }[] = [];

                const inner = mitoGroup.children[0];
                const slotNodes = inner && inner.children.length > 0 ? inner.children : mitoGroup.children;
                mitoGroup.updateMatrixWorld(true);
                for (const slot of slotNodes) {
                  const sBox = new THREE.Box3().setFromObject(slot);
                  const sSize = sBox.getSize(new THREE.Vector3());
                  const sCenter = sBox.getCenter(new THREE.Vector3());
                  const sQuat = new THREE.Quaternion();
                  slot.getWorldQuaternion(sQuat);
                  const targetSize = Math.min(Math.max(sSize.x, sSize.y, sSize.z) || 1.3, 1.55);
                  slotTransforms.push({ pos: sCenter, quat: sQuat, targetSize });
                }

                while (mitoGroup.children.length > 0) {
                  mitoGroup.remove(mitoGroup.children[0]);
                }

                const instanceHolder = new THREE.Group();
                const mats: THREE.MeshStandardMaterial[] = [];
                for (const slot of slotTransforms) {
                  const instWrap = new THREE.Group();
                  const inst = realisticMitoTemplate.clone(true);
                  const mScale = slot.targetSize / mitoRawMax;
                  inst.scale.setScalar(mScale);
                  inst.position.copy(mCenter).multiplyScalar(-mScale);
                  instWrap.add(inst);
                  instWrap.position.copy(slot.pos);
                  instWrap.quaternion.copy(slot.quat);
                  instWrap.traverse((ch) => {
                    ch.userData.organelleId = 'mitochondria';
                    if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
                      ch.material = ch.material.clone();
                      mats.push(ch.material);
                    }
                  });
                  instanceHolder.add(instWrap);
                }
                mitoGroup.add(instanceHolder);
                cachedMaterials.set('mitochondria', mats);
                if (slotTransforms.length > 0) {
                  dynamicAnchorsRef.current.set('mitochondria', slotTransforms[0].pos.clone());
                }

                if (stateRef.current.inspectedOrganelleId === 'mitochondria') {
                  buildInspectModel('mitochondria');
                } else if (stateRef.current.selectedId === 'mitochondria') {
                  frameOrganelleRef.current?.('mitochondria');
                }
                needsRenderRef.current = true;
              }
            });

            if (stateRef.current.inspectedOrganelleId) {
              buildInspectModel(stateRef.current.inspectedOrganelleId);
            } else if (stateRef.current.selectedId) {
              frameOrganelleRef.current?.(stateRef.current.selectedId);
            }
            needsRenderRef.current = true;
            if (stateRef.current.viewMode === 'layers') setLoadProgress(null);
          });
        },
        (xhr) => {
          if (disposed || !xhr.total || stateRef.current.viewMode !== 'layers') return;
          setLoadProgress(Math.min(92, Math.round((xhr.loaded / xhr.total) * 90)));
        },
        async (err) => {
          if (disposed) return;
          console.error('Failed to load animal-multi.glb, using procedural fallback:', err);
          layersState = 'error';
          setModelError('Loaded lightweight fallback model');
          const { buildAnimalCell } = await import('../scene/buildAnimalCell');
          if (disposed) return;
          fallbackBuilt = buildAnimalCell();
          scene.add(fallbackBuilt.root);
          needsRenderRef.current = true;
          if (stateRef.current.viewMode === 'layers') setLoadProgress(null);
        }
      );
    };

    ensureModeLoadedRef.current = (mode: ViewMode) => {
      if (mode === 'model') {
        loadSpecimen();
        setLoadProgress(specimenState === 'loading' ? 15 : null);
      } else {
        loadLayers();
        setLoadProgress(layersState === 'loading' ? 15 : null);
      }
    };
    ensureModeLoadedRef.current(stateRef.current.viewMode);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const getActiveGroups = () =>
      layersLoaded ? layerGroups : fallbackBuilt ? fallbackBuilt.groups : layerGroups;
    const getActiveClipPlane = () =>
      layersLoaded ? layerClipPlane : fallbackBuilt ? fallbackBuilt.clipPlane : layerClipPlane;

    const findInstanceRoot = (hitObj: THREE.Object3D, id: string): THREE.Object3D => {
      const group = getActiveGroups().get(id);
      if (!group) return hitObj;
      if (id === 'mitochondria' && group.children.length > 0) {
        const inner = group.children[0];
        if (inner.children.length > 0) {
          let cur: THREE.Object3D | null = hitObj;
          while (cur && cur.parent !== inner) {
            cur = cur.parent;
          }
          if (cur && cur.parent === inner) return cur;
        }
      }
      return group;
    };

    const MERGED_SCATTERED_IDS = new Set([
      'lysosomes',
      'peroxisomes',
      'ribosomes',
      'nuclear-pores',
      'cytoskeleton',
    ]);

    frameOrganelleRef.current = (id: string | null) => {
      if (!id) {
        clickedObjectRef.current = null;
        cameraGoalRef.current = {
          pos: DEFAULT_CAMERA_POS.clone(),
          target: DEFAULT_TARGET.clone(),
          active: true,
        };
        needsRenderRef.current = true;
        return;
      }

      const group = getActiveGroups().get(id);
      if (!group) return;

      const viewDir = camera.position.clone().sub(controls.target).normalize();
      if (viewDir.lengthSq() < 0.01) viewDir.set(0.45, 0.35, 0.82).normalize();

      const clicked = clickedObjectRef.current;
      clickedObjectRef.current = null;

      // For merged multi-copy meshes (lysosomes, peroxisomes, ribosomes, nuclear-pores),
      // zoom onto the exact clicked instance point instead of the whole-cell bounding box
      if (clicked && clicked.id === id && MERGED_SCATTERED_IDS.has(id)) {
        const focusDist = id === 'cytoskeleton' ? 6.5 : 2.6;
        cameraGoalRef.current = {
          pos: clicked.point.clone().addScaledVector(viewDir, focusDist),
          target: clicked.point.clone(),
          active: true,
        };
        needsRenderRef.current = true;
        return;
      }

      let targetObj: THREE.Object3D = group;
      if (clicked && clicked.id === id) {
        targetObj = clicked.obj;
      } else if (id === 'mitochondria' && group.children.length > 0) {
        const inner = group.children[0];
        targetObj = inner.children.length > 0 ? inner.children[0] : inner;
      }

      targetObj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(targetObj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const radius = Math.max(size.length() * 0.5, 0.55);

      const focusDist =
        id === 'plasma-membrane' || id === 'cytoplasm'
          ? 14.5
          : THREE.MathUtils.clamp(radius * 2.7, 2.4, 12.0);

      cameraGoalRef.current = {
        pos: center.clone().addScaledVector(viewDir, focusDist),
        target: center,
        active: true,
      };
      needsRenderRef.current = true;
    };

    const tmpSpecimenPick = new THREE.Vector3();
    const pickOrganelle = (
      clientX: number,
      clientY: number
    ): { id: string; obj: THREE.Object3D; point: THREE.Vector3 } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (stateRef.current.viewMode !== 'layers') {
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        // Fast O(1) bounding-box gate instead of raycasting 100k+ GLB triangles per mousemove
        if (!specimenLoaded || !raycaster.ray.intersectsBox(specimenWorldBox)) return null;

        const mx = clientX - rect.left;
        const my = clientY - rect.top;
        let bestId: string | null = null;
        let bestDist = 68;
        let bestPt = new THREE.Vector3();
        for (const org of ORGANELLES) {
          if (org.id === 'cytoplasm') continue; // cytoplasm acts as open-interior fallback
          const candidates: THREE.Vector3[] = [];
          const snapped = snappedSpecimenAnchors.get(org.id);
          if (snapped) candidates.push(snapped);
          else {
            const a = org.specimenAnchor ?? org.anchor;
            candidates.push(new THREE.Vector3(a[0], a[1], a[2]));
          }
          const extras = snappedExtraAnchors.get(org.id);
          if (extras) candidates.push(...extras);
          else if (org.extraSpecimenAnchors) {
            for (const ea of org.extraSpecimenAnchors) {
              candidates.push(new THREE.Vector3(ea[0], ea[1], ea[2]));
            }
          }
          for (const pt of candidates) {
            tmpSpecimenPick.copy(pt).project(camera);
            if (tmpSpecimenPick.z > 1) continue;
            const sx = (tmpSpecimenPick.x * 0.5 + 0.5) * rect.width;
            const sy = (-tmpSpecimenPick.y * 0.5 + 0.5) * rect.height;
            const d = Math.hypot(mx - sx, my - sy);
            if (d < bestDist) {
              bestDist = d;
              bestId = org.id;
              bestPt.copy(pt);
            }
          }
        }
        if (bestId) return { id: bestId, obj: scene, point: bestPt };
        // Fallback: anywhere inside the open cell interior shows Cytoplasm right at cursor
        const boxHit = new THREE.Vector3();
        if (raycaster.ray.intersectBox(specimenWorldBox, boxHit)) {
          return { id: 'cytoplasm', obj: scene, point: boxHit };
        }
        return null;
      }
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const visibleRoots = Array.from(getActiveGroups().values()).filter((g) => g.visible);
      const hits = raycaster.intersectObjects(visibleRoots, true);
      if (hits.length === 0) return null;

      for (const hit of hits) {
        const id = hit.object.userData.organelleId as string | undefined;
        if (!id) continue;
        if (id === 'plasma-membrane' || id === 'cytoplasm') continue;
        return { id, obj: findInstanceRoot(hit.object, id), point: hit.point.clone() };
      }

      const clip = getActiveClipPlane();
      for (const hit of hits) {
        const id = hit.object.userData.organelleId as string | undefined;
        if (!id) continue;
        if (clip.distanceToPoint(hit.point) >= 0) {
          return { id, obj: findInstanceRoot(hit.object, id), point: hit.point.clone() };
        }
      }
      return null;
    };

    const pickSubpart = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(inspectContainer.children, true);
      if (hits.length === 0) return null;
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
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 5) return;
      if (stateRef.current.inspectedOrganelleId) {
        const spId = pickSubpart(e.clientX, e.clientY);
        callbacksRef.current.onSelectSubpart(spId);
        return;
      }
      const hit = pickOrganelle(e.clientX, e.clientY);
      if (hit) {
        clickedObjectRef.current = { id: hit.id, obj: hit.obj, point: hit.point };
        callbacksRef.current.onSelect(hit.id);
      } else {
        clickedObjectRef.current = null;
        callbacksRef.current.onSelect(null);
      }
    };

    let lastMoveTs = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      const now = performance.now();
      if (now - lastMoveTs < 32) return;
      lastMoveTs = now;
      if (stateRef.current.inspectedOrganelleId) {
        const spId = pickSubpart(e.clientX, e.clientY);
        if (spId !== hoveredSubpartId) {
          hoveredSubpartId = spId;
          needsRenderRef.current = true;
        }
        renderer.domElement.style.cursor = spId ? 'pointer' : 'grab';
        return;
      }
      const hit = pickOrganelle(e.clientX, e.clientY);
      const hitId = hit?.id ?? null;
      if (hit) {
        hoveredCopyId = hit.id;
        hoveredCopyPos.copy(hit.point);
        needsRenderRef.current = true;
      } else if (hoveredCopyId !== null) {
        hoveredCopyId = null;
        needsRenderRef.current = true;
      }
      if (hitId !== stateRef.current.hoveredId) {
        callbacksRef.current.onHover(hitId);
      }
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onDoubleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const visibleRoots = Array.from(getActiveGroups().values()).filter((g) => g.visible);
      const hits = raycaster.intersectObjects(visibleRoots, true);
      if (hits.length === 0) return;

      const clip = getActiveClipPlane();
      const validHit =
        hits.find((h) => {
          const id = h.object.userData.organelleId as string | undefined;
          if (id === 'plasma-membrane' || id === 'cytoplasm') {
            return clip.distanceToPoint(h.point) >= 0;
          }
          return true;
        }) ?? hits[0];

      const currentDist = camera.position.distanceTo(controls.target);
      const targetDist = THREE.MathUtils.clamp(currentDist * 0.45, 1.1, 10);
      const dir = camera.position.clone().sub(validHit.point).normalize();

      cameraGoalRef.current = {
        pos: validHit.point.clone().addScaledVector(dir, targetDist),
        target: validHit.point.clone(),
        active: true,
      };
      needsRenderRef.current = true;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    const onResize = () => {
      if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      needsRenderRef.current = true;
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const mountTime = performance.now();
    let zoomTriggered = false;
    let animId = 0;
    let currentExplode = stateRef.current.explode;
    let prevSelectedId: string | null = null;
    let prevHoveredId: string | null = null;
    const projVec = new THREE.Vector3();
    const scratchAnchor = new THREE.Vector3();
    const scratchOffset = new THREE.Vector3();

    const setHighlight = (id: string | null, hex: number, intensity: number) => {
      if (!id || id === 'plasma-membrane' || id === 'cytoplasm') return;
      const mats = cachedMaterials.get(id);
      if (!mats) return;
      for (let i = 0; i < mats.length; i++) {
        mats[i].emissive.setHex(hex);
        mats[i].emissiveIntensity = intensity;
      }
    };

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);
      const {
        viewMode: mode,
        selectedId: sel,
        hoveredId: hov,
        inspectedOrganelleId: inspId,
        selectedSubpartId: selSub,
        hiddenIds: hid,
        cutaway: cut,
        explode: expGoal,
        showLabels: labelsOn,
        autoRotate: rot,
        liveSim: simOn,
      } = stateRef.current;

      const isInspecting = Boolean(inspId);
      const isLayers = mode === 'layers';
      specimenContainer.visible = !isInspecting && !isLayers && specimenLoaded;
      layersContainer.visible = !isInspecting && isLayers && layersLoaded;
      if (fallbackBuilt) fallbackBuilt.root.visible = !isInspecting && isLayers && !layersLoaded;
      inspectContainer.visible = isInspecting;

      simulation.root.visible = !isInspecting && isLayers && simOn && layersLoaded;
      if (simulation.root.visible) {
        simulation.update(
          time * 0.001,
          dynamicAnchorsRef.current,
          dynamicExplodeRef.current,
          currentExplode,
          hid
        );
      }

      if (!layersLoaded && fallbackBuilt && !prefersReducedMotion) {
        fallbackBuilt.updateIdle(time * 0.001);
      }

      controls.autoRotate = rot;
      const controlsMoved = controls.update();
      if (controlsMoved) needsRenderRef.current = true;

      const activeClip = getActiveClipPlane();
      const targetCut = isLayers ? cut : 0.62;
      if (Math.abs(activeClip.constant - THREE.MathUtils.lerp(7.0, -0.6, targetCut)) > 0.002) {
        activeClip.constant = THREE.MathUtils.lerp(7.0, -0.6, targetCut);
        needsRenderRef.current = true;
      }

      const targetExplode = isLayers ? expGoal : 0;
      if (Math.abs(currentExplode - targetExplode) > 0.002) {
        currentExplode = THREE.MathUtils.lerp(currentExplode, targetExplode, 0.14);
        if (Math.abs(currentExplode - targetExplode) <= 0.002) currentExplode = targetExplode;
        needsRenderRef.current = true;
      }

      // Update highlight only when selection/hover changes (plus subtle pulse on selected)
      if (sel !== prevSelectedId || hov !== prevHoveredId) {
        if (prevSelectedId && prevSelectedId !== sel && prevSelectedId !== hov) {
          setHighlight(prevSelectedId, 0x000000, 0);
        }
        if (prevHoveredId && prevHoveredId !== sel && prevHoveredId !== hov) {
          setHighlight(prevHoveredId, 0x000000, 0);
        }
        if (hov && hov !== sel) {
          setHighlight(hov, 0xb45309, 0.14);
        }
        if (sel) {
          setHighlight(sel, 0xb45309, 0.22);
        }
        prevSelectedId = sel;
        prevHoveredId = hov;
        needsRenderRef.current = true;
      }

      // Update standalone organelle inspect mode highlights & cutaway shell opacity
      if (isInspecting) {
        const outerOpacity = THREE.MathUtils.clamp(1 - cut * 0.78, 0.16, 1);
        for (const [spId, entries] of inspectSubpartMats) {
          const isSel = spId === selSub;
          const isHov = spId === hoveredSubpartId;
          for (const e of entries) {
            if (e.isOuter) {
              e.mat.opacity = Math.min(e.baseOpacity, outerOpacity);
              e.mat.depthWrite = outerOpacity > 0.85;
            }
            if (
              selSub !== prevInspectSubpartId ||
              hoveredSubpartId !== prevInspectHoveredSubpart
            ) {
              e.mat.emissive.setHex(isSel || isHov ? 0xb45309 : 0x000000);
              e.mat.emissiveIntensity = isSel ? 0.28 : isHov ? 0.15 : 0;
            }
          }
        }
        prevInspectSubpartId = selSub;
        prevInspectHoveredSubpart = hoveredSubpartId;
      }

      for (const [id, group] of getActiveGroups()) {
        const shouldBeVisible = isLayers ? !hid.has(id) : true;
        if (shouldBeVisible && !group.visible && isLayers) {
          group.userData.revealScale = prefersReducedMotion ? 1 : 0.72;
          needsRenderRef.current = true;
        }
        if (group.visible !== shouldBeVisible) {
          group.visible = shouldBeVisible;
          needsRenderRef.current = true;
        }

        const currentScale = (group.userData.revealScale as number | undefined) ?? 1;
        if (currentScale < 0.999) {
          const nextScale = THREE.MathUtils.lerp(currentScale, 1, 0.18);
          group.userData.revealScale = nextScale > 0.995 ? 1 : nextScale;
          group.scale.setScalar(group.userData.revealScale as number);
          needsRenderRef.current = true;
        }

        const base = group.userData.basePosition as THREE.Vector3;
        const offset = group.userData.explodeOffset as THREE.Vector3;
        group.position.copy(base).addScaledVector(offset, currentExplode);

        if (
          isLayers &&
          simOn &&
          !prefersReducedMotion &&
          (id === 'mitochondria' || id === 'lysosomes' || id === 'peroxisomes')
        ) {
          group.position.y += Math.sin(time * 0.0018 + id.length) * 0.06;
          needsRenderRef.current = true;
        }
      }

      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.12);
        controls.target.lerp(cameraGoalRef.current.target, 0.12);
        needsRenderRef.current = true;
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.05
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      // Seamless zoom-in transition: zooming closely onto an organelle opens it alone in Organelle Lab
      const camDist = camera.position.distanceTo(controls.target);
      if (
        !zoomTriggered &&
        !isInspecting &&
        !cameraGoalRef.current.active &&
        performance.now() - mountTime > 1200 &&
        camDist < 3.0 &&
        callbacksRef.current.onZoomEnterOrganelle
      ) {
        let targetOrgId: string | null =
          sel && sel !== 'plasma-membrane' && sel !== 'cytoplasm' ? sel : null;

        if (!targetOrgId && layersLoaded) {
          pointer.set(0, 0);
          raycaster.setFromCamera(pointer, camera);
          const visibleRoots = Array.from(getActiveGroups().values()).filter((g) => g.visible);
          const hits = raycaster.intersectObjects(visibleRoots, true);
          for (const h of hits) {
            const id = h.object.userData.organelleId as string | undefined;
            if (id && id !== 'plasma-membrane' && id !== 'cytoplasm') {
              targetOrgId = id;
              break;
            }
          }
        }

        if (!targetOrgId) {
          let bestDist = 3.2;
          for (const [id, anchor] of dynamicAnchorsRef.current) {
            if (id === 'plasma-membrane' || id === 'cytoplasm' || hid.has(id)) continue;
            const d = anchor.distanceTo(controls.target);
            if (d < bestDist) {
              bestDist = d;
              targetOrgId = id;
            }
          }
        }

        if (targetOrgId) {
          zoomTriggered = true;
          callbacksRef.current.onZoomEnterOrganelle(targetOrgId);
        }
      }

      if (simulation.root.visible || rot || (!layersLoaded && fallbackBuilt && !prefersReducedMotion)) {
        needsRenderRef.current = true;
      }

      if (!needsRenderRef.current) return;
      needsRenderRef.current = false;

      renderer.render(scene, camera);

      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const org of ORGANELLES) {
        const el = labelRefs.current.get(org.id);
        if (!el) continue;
        const isVisibleOrg = isLayers ? !hid.has(org.id) : true;
        const shouldShowLabel =
          !isInspecting && isVisibleOrg && (labelsOn || org.id === sel || org.id === hov);
        if (!shouldShowLabel) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const dynAnchor = isLayers && layersLoaded ? dynamicAnchorsRef.current.get(org.id) : null;
        const dynExplode = isLayers && layersLoaded ? dynamicExplodeRef.current.get(org.id) : null;
        const snapped = !isLayers ? snappedSpecimenAnchors.get(org.id) : null;
        if (org.id === hov && hoveredCopyId === org.id) {
          projVec.copy(hoveredCopyPos);
        } else {
          if (dynAnchor) scratchAnchor.copy(dynAnchor);
          else if (snapped) scratchAnchor.copy(snapped);
          else {
            const a = !isLayers && org.specimenAnchor ? org.specimenAnchor : org.anchor;
            scratchAnchor.set(a[0], a[1], a[2]);
          }
          if (dynExplode) scratchOffset.copy(dynExplode);
          else scratchOffset.set(org.explodeOffset[0], org.explodeOffset[1], org.explodeOffset[2]);

          projVec.copy(scratchAnchor);
          if (isLayers) {
            projVec.addScaledVector(scratchOffset, currentExplode);
          }
        }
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
        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -110%)`;
      }
    };

    animId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelFly);
      controls.removeEventListener('change', markDirty);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      controls.dispose();
      dracoLoader.dispose();
      organicBumpTex.dispose();
      clearInspectModel();
      simulation.dispose();
      fallbackBuilt?.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="studio-canvas-bg relative h-full w-full overflow-hidden">
      {loadProgress !== null && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="panel-surface flex w-56 flex-col gap-2 rounded-md px-4 py-3 text-xs font-medium text-[var(--text-primary)]">
            <div className="flex items-center justify-between">
              <span>Loading 3D cell</span>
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

      {modelError && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center">
          <div className="panel-surface rounded-sm px-3.5 py-2 text-xs text-[var(--accent-text)]">
            {modelError}
          </div>
        </div>
      )}

      {viewMode === 'layers' && liveSim && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-3">
          <div className="panel-surface flex flex-wrap items-center gap-3 rounded-sm px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-yellow-400" />
              mRNA Export
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Vesicle Traffic
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              ATP Energy
            </span>
          </div>
        </div>
      )}

      {/* Floating Custom Zoom Controls (+ / - / Fit) */}
      <div className="panel-surface absolute bottom-16 right-3 z-10 flex flex-col overflow-hidden rounded-md lg:bottom-4 lg:right-4">
        <button
          type="button"
          onClick={() => zoomActionRef.current?.('in')}
          aria-label="Zoom in"
          title="Zoom in (or scroll / double-click anywhere)"
          className="btn-press cursor-pointer border-b border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => zoomActionRef.current?.('out')}
          aria-label="Zoom out"
          title="Zoom out"
          className="btn-press cursor-pointer border-b border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => zoomActionRef.current?.('fit')}
          aria-label="Zoom to fit cell"
          title="Zoom to fit"
          className="btn-press cursor-pointer p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--text-primary)]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Projected 3D labels layer with hover Details option */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {ORGANELLES.map((org) => {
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
                    onOpenDetails?.(org.id);
                  }}
                  className={`cursor-pointer border-l px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                    isSelected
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
  );
}
