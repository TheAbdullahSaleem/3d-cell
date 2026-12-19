import * as THREE from 'three';

interface ParticleRoute {
  fromId: string;
  toId: string;
  phase: number;
  speed: number;
  arcHeight: number;
}

export interface CellSimulation {
  root: THREE.Group;
  update: (
    elapsedSec: number,
    anchors: Map<string, THREE.Vector3>,
    explodeOffsets: Map<string, THREE.Vector3>,
    explodeAmount: number,
    hiddenIds: Set<string>
  ) => void;
  dispose: () => void;
}

const MRNA_ROUTES: ParticleRoute[] = Array.from({ length: 10 }, (_, i) => ({
  fromId: 'nucleus',
  toId: i % 2 === 0 ? 'rough-er' : 'ribosomes',
  phase: i / 10,
  speed: 0.22 + (i % 3) * 0.04,
  arcHeight: 0.45 + (i % 4) * 0.12,
}));

const VESICLE_ROUTES: ParticleRoute[] = Array.from({ length: 10 }, (_, i) => ({
  fromId: i % 2 === 0 ? 'rough-er' : 'golgi',
  toId: i % 2 === 0 ? 'golgi' : 'plasma-membrane',
  phase: i / 10,
  speed: 0.18 + (i % 3) * 0.03,
  arcHeight: 0.6 + (i % 3) * 0.18,
}));

const ATP_COUNT = 14;

export function createCellSimulation(): CellSimulation {
  const root = new THREE.Group();
  root.name = 'cell-simulation';

  const sphereGeo = new THREE.SphereGeometry(0.085, 12, 10);

  const mrnaMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const vesicleMat = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    emissive: '#e11d48',
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const atpMat = new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#059669',
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const mrnaMesh = new THREE.InstancedMesh(sphereGeo, mrnaMat, MRNA_ROUTES.length);
  const vesicleMesh = new THREE.InstancedMesh(sphereGeo, vesicleMat, VESICLE_ROUTES.length);
  const atpMesh = new THREE.InstancedMesh(sphereGeo, atpMat, ATP_COUNT);

  mrnaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  vesicleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  atpMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  root.add(mrnaMesh, vesicleMesh, atpMesh);

  // Pre-allocated scratch objects for zero-GC 60fps updates
  const dummy = new THREE.Object3D();
  const pFrom = new THREE.Vector3();
  const pTo = new THREE.Vector3();
  const pPos = new THREE.Vector3();
  const tmpOffset = new THREE.Vector3();

  const resolvePos = (
    id: string,
    out: THREE.Vector3,
    anchors: Map<string, THREE.Vector3>,
    explodeOffsets: Map<string, THREE.Vector3>,
    explodeAmount: number
  ): boolean => {
    const a = anchors.get(id);
    if (!a) return false;
    out.copy(a);
    const off = explodeOffsets.get(id);
    if (off) {
      tmpOffset.copy(off).multiplyScalar(explodeAmount);
      out.add(tmpOffset);
    }
    return true;
  };

  const updateRoutePool = (
    mesh: THREE.InstancedMesh,
    routes: ParticleRoute[],
    elapsedSec: number,
    anchors: Map<string, THREE.Vector3>,
    explodeOffsets: Map<string, THREE.Vector3>,
    explodeAmount: number,
    hiddenIds: Set<string>,
    baseScale: number
  ) => {
    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      const visible =
        !hiddenIds.has(r.fromId) &&
        !hiddenIds.has(r.toId) &&
        resolvePos(r.fromId, pFrom, anchors, explodeOffsets, explodeAmount) &&
        resolvePos(r.toId, pTo, anchors, explodeOffsets, explodeAmount);

      if (!visible) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const t = (elapsedSec * r.speed + r.phase) % 1;
      pPos.lerpVectors(pFrom, pTo, t);
      pPos.y += Math.sin(t * Math.PI) * r.arcHeight;

      // Smooth fade-in and fade-out at endpoints
      const envelope = Math.sin(t * Math.PI);
      dummy.position.copy(pPos);
      dummy.scale.setScalar(baseScale * (0.4 + 0.8 * envelope));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  const update = (
    elapsedSec: number,
    anchors: Map<string, THREE.Vector3>,
    explodeOffsets: Map<string, THREE.Vector3>,
    explodeAmount: number,
    hiddenIds: Set<string>
  ) => {
    updateRoutePool(
      mrnaMesh,
      MRNA_ROUTES,
      elapsedSec,
      anchors,
      explodeOffsets,
      explodeAmount,
      hiddenIds,
      0.95
    );
    updateRoutePool(
      vesicleMesh,
      VESICLE_ROUTES,
      elapsedSec,
      anchors,
      explodeOffsets,
      explodeAmount,
      hiddenIds,
      1.15
    );

    // ATP energy bursts radiating gently from mitochondria
    const mitoVisible =
      !hiddenIds.has('mitochondria') &&
      resolvePos('mitochondria', pFrom, anchors, explodeOffsets, explodeAmount);

    for (let i = 0; i < ATP_COUNT; i++) {
      if (!mitoVisible) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        atpMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const t = (elapsedSec * 0.32 + i / ATP_COUNT) % 1;
      const angle = (i / ATP_COUNT) * Math.PI * 2 + elapsedSec * 0.4;
      const elev = Math.sin(i * 1.7 + elapsedSec * 0.5) * 1.4;
      const radius = 0.6 + t * 2.1;

      dummy.position.set(
        pFrom.x + Math.cos(angle) * radius,
        pFrom.y + elev * t,
        pFrom.z + Math.sin(angle) * radius
      );
      dummy.scale.setScalar(0.85 * Math.sin(t * Math.PI));
      dummy.updateMatrix();
      atpMesh.setMatrixAt(i, dummy.matrix);
    }
    atpMesh.instanceMatrix.needsUpdate = true;
  };

  return {
    root,
    update,
    dispose: () => {
      sphereGeo.dispose();
      mrnaMat.dispose();
      vesicleMat.dispose();
      atpMat.dispose();
    },
  };
}
