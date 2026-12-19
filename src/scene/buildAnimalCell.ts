import * as THREE from 'three';
import { ORGANELLE_MAP } from '../data/organelles';

export interface BuiltCellScene {
  root: THREE.Group;
  groups: Map<string, THREE.Group>;
  clipPlane: THREE.Plane;
  interactiveMeshes: THREE.Object3D[];
  updateIdle: (elapsedSec: number) => void;
  dispose: () => void;
}

function tagOrganelle(obj: THREE.Object3D, organelleId: string) {
  obj.traverse((child) => {
    child.userData.organelleId = organelleId;
  });
}

function makeGroup(id: string): THREE.Group {
  const group = new THREE.Group();
  group.name = id;
  group.userData.organelleId = id;
  const info = ORGANELLE_MAP.get(id);
  group.userData.basePosition = new THREE.Vector3(0, 0, 0);
  group.userData.explodeOffset = new THREE.Vector3(
    ...(info?.explodeOffset ?? [0, 0, 0])
  );
  return group;
}

/** Subtle organic vertex displacement so the cell reads as living biology rather than a rigid CAD sphere. */
function organicizeSphere(geo: THREE.BufferGeometry, amplitude: number, freq = 2.4) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * freq) * Math.cos(v.y * freq) * Math.sin(v.z * freq) +
      0.5 * Math.cos(v.x * freq * 1.7 + v.z * 1.3);
    v.addScaledVector(v.clone().normalize(), n * amplitude);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

export function buildAnimalCell(): BuiltCellScene {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const interactiveMeshes: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Soft studio shadow disc underneath the cell to ground it in 3D space
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.06)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 256, 256);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(15, 15)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -6.75;
  root.add(shadowPlane);

  const clipPlane = new THREE.Plane(
    new THREE.Vector3(-0.28, -0.36, -0.89).normalize(),
    0.8
  );

  // 1. PLASMA MEMBRANE (Organic translucent bilayer)
  const membraneGroup = makeGroup('plasma-membrane');
  const membraneGeo = trackGeo(new THREE.SphereGeometry(6.1, 72, 54));
  organicizeSphere(membraneGeo, 0.14, 0.55);

  const membraneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.18,
      metalness: 0.02,
      transmission: 0.62,
      transparent: true,
      opacity: 0.3,
      ior: 1.38,
      thickness: 0.65,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide,
      clippingPlanes: [clipPlane],
      clipShadows: true,
      depthWrite: false,
    })
  );
  membraneGroup.add(new THREE.Mesh(membraneGeo, membraneMat));

  // Transmembrane protein channels
  const channelGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 14));
  const channelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.32,
      clippingPlanes: [clipPlane],
    })
  );
  const channelDirs = [
    [0.8, 0.4, -0.4],
    [-0.7, 0.5, -0.5],
    [0.3, -0.8, -0.4],
    [-0.5, -0.6, -0.6],
    [0.1, 0.9, -0.3],
    [-0.9, -0.1, -0.3],
    [0.7, -0.5, 0.4],
    [-0.4, 0.7, 0.5],
  ];
  for (const dir of channelDirs) {
    const v = new THREE.Vector3(...dir).normalize();
    const ch = new THREE.Mesh(channelGeo, channelMat);
    ch.position.copy(v).multiplyScalar(6.08);
    ch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    membraneGroup.add(ch);
  }
  tagOrganelle(membraneGroup, 'plasma-membrane');
  groups.set('plasma-membrane', membraneGroup);
  root.add(membraneGroup);
  interactiveMeshes.push(membraneGroup);

  // 2. CYTOPLASM
  const cytoplasmGroup = makeGroup('cytoplasm');
  const cytoplasmGeo = trackGeo(new THREE.SphereGeometry(5.82, 48, 36));
  organicizeSphere(cytoplasmGeo, 0.12, 0.55);
  const cytoplasmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.7,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      clippingPlanes: [clipPlane],
      depthWrite: false,
    })
  );
  cytoplasmGroup.add(new THREE.Mesh(cytoplasmGeo, cytoplasmMat));
  tagOrganelle(cytoplasmGroup, 'cytoplasm');
  groups.set('cytoplasm', cytoplasmGroup);
  root.add(cytoplasmGroup);
  interactiveMeshes.push(cytoplasmGroup);

  // 3. NUCLEUS
  const nucleusGroup = makeGroup('nucleus');
  const nucleusShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6366f1',
      roughness: 0.36,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const nucleusShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.9, 52, 40, Math.PI * 0.45, Math.PI * 1.55)),
    nucleusShellMat
  );
  nucleusShell.castShadow = true;
  nucleusShell.receiveShadow = true;
  nucleusGroup.add(nucleusShell);

  const nucleoplasmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a5b4fc',
      roughness: 0.65,
      transparent: true,
      opacity: 0.38,
    })
  );
  nucleusGroup.add(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.78, 32, 24)), nucleoplasmMat)
  );

  const chromatinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e0e7ff',
      roughness: 0.42,
    })
  );
  for (let i = 0; i < 7; i++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (i / 7) * Math.PI * 2;
    for (let t = 0; t <= 16; t++) {
      const u = t / 16;
      const a = baseAngle + u * Math.PI * 2.4;
      const r = 0.84 + 0.54 * Math.sin(u * Math.PI * 3 + i);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * r,
          Math.sin(u * Math.PI * 2 + i) * 0.88,
          Math.sin(a) * r
        )
      );
    }
    const tube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.03, 6, false)),
      chromatinMat
    );
    nucleusGroup.add(tube);
  }
  tagOrganelle(nucleusGroup, 'nucleus');
  groups.set('nucleus', nucleusGroup);
  root.add(nucleusGroup);
  interactiveMeshes.push(nucleusGroup);

  // 4. NUCLEOLUS
  const nucleolusGroup = makeGroup('nucleolus');
  const nucleolusGeo = trackGeo(new THREE.SphereGeometry(0.64, 36, 28));
  organicizeSphere(nucleolusGeo, 0.03, 4.2);
  const nucleolusMesh = new THREE.Mesh(
    nucleolusGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3730a3',
        roughness: 0.3,
        metalness: 0.08,
      })
    )
  );
  nucleolusMesh.position.set(0.12, 0.08, 0.1);
  nucleolusMesh.castShadow = true;
  nucleolusGroup.add(nucleolusMesh);
  tagOrganelle(nucleolusGroup, 'nucleolus');
  groups.set('nucleolus', nucleolusGroup);
  root.add(nucleolusGroup);
  interactiveMeshes.push(nucleolusGroup);

  // 5. NUCLEAR PORES
  const poresGroup = makeGroup('nuclear-pores');
  const poreGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.036, 10, 18));
  const poreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c7d2fe',
      roughness: 0.28,
      metalness: 0.1,
    })
  );
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  for (let i = 0; i < 34; i++) {
    const theta = (2 * Math.PI * i) / goldenRatio;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 34);
    const pos = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    if (pos.x > 0.25 && pos.z > 0.2) continue;
    const pore = new THREE.Mesh(poreGeo, poreMat);
    pore.position.copy(pos).multiplyScalar(1.91);
    pore.lookAt(pos.clone().multiplyScalar(3));
    poresGroup.add(pore);
  }
  tagOrganelle(poresGroup, 'nuclear-pores');
  groups.set('nuclear-pores', poresGroup);
  root.add(poresGroup);
  interactiveMeshes.push(poresGroup);

  // 6. ROUGH ER
  const roughErGroup = makeGroup('rough-er');
  const roughErMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0d9488',
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  const boundRiboGeo = trackGeo(new THREE.SphereGeometry(0.052, 8, 8));
  const boundRiboMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fda4af',
      roughness: 0.35,
    })
  );
  [2.25, 2.6, 2.95].forEach((r, idx) => {
    const arc = Math.PI * (0.72 - idx * 0.08);
    const sheet = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(r, r, 1.55 - idx * 0.18, 32, 4, true, -0.35, arc)
      ),
      roughErMat
    );
    sheet.rotation.z = 0.18 * (idx % 2 === 0 ? 1 : -1);
    sheet.rotation.y = 0.25;
    sheet.castShadow = true;
    roughErGroup.add(sheet);

    for (let s = 0; s < 16; s++) {
      const a = -0.3 + (s / 16) * (arc - 0.1) + 0.25;
      const y = ((s % 5) - 2) * 0.26;
      const dot = new THREE.Mesh(boundRiboGeo, boundRiboMat);
      dot.position.set(Math.sin(a) * (r + 0.045), y, Math.cos(a) * (r + 0.045));
      roughErGroup.add(dot);
    }
  });
  tagOrganelle(roughErGroup, 'rough-er');
  groups.set('rough-er', roughErGroup);
  root.add(roughErGroup);
  interactiveMeshes.push(roughErGroup);

  // 7. SMOOTH ER
  const smoothErGroup = makeGroup('smooth-er');
  const smoothErMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.34 })
  );
  const smoothBranches: [number, number, number][][] = [
    [
      [2.85, -0.2, 0.9],
      [3.35, -0.45, 1.1],
      [3.85, -0.25, 0.6],
      [4.1, -0.75, 0.2],
    ],
    [
      [3.1, -0.6, 0.5],
      [3.55, -0.95, 0.9],
      [3.95, -1.25, 0.55],
    ],
    [
      [2.95, 0.2, 0.6],
      [3.45, 0.35, 0.15],
      [3.95, 0.05, -0.35],
    ],
    [
      [3.35, -0.45, 1.1],
      [3.6, -0.1, 1.55],
      [3.9, -0.5, 1.75],
    ],
  ];
  for (const pts of smoothBranches) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 24, 0.13, 12, false)),
      smoothErMat
    );
    tube.castShadow = true;
    smoothErGroup.add(tube);
  }
  tagOrganelle(smoothErGroup, 'smooth-er');
  groups.set('smooth-er', smoothErGroup);
  root.add(smoothErGroup);
  interactiveMeshes.push(smoothErGroup);

  // 8. GOLGI APPARATUS
  const golgiGroup = makeGroup('golgi');
  const golgiMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.34 })
  );
  const golgiAnchor = new THREE.Group();
  golgiAnchor.position.set(1.2, -2.55, 2.05);
  golgiAnchor.rotation.set(0.35, -0.4, 0.2);
  for (let i = 0; i < 5; i++) {
    const radius = 0.72 + Math.sin((i / 4) * Math.PI) * 0.28;
    const sac = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius, 0.11, 12, 28, Math.PI * 0.85)),
      golgiMat
    );
    sac.position.set(0, (i - 2) * 0.24, 0);
    sac.rotation.x = Math.PI / 2;
    sac.rotation.z = -Math.PI * 0.42;
    sac.scale.set(1.15, 0.85, 0.72);
    sac.castShadow = true;
    golgiAnchor.add(sac);
  }
  const vesicleGeo = trackGeo(new THREE.SphereGeometry(0.13, 16, 12));
  const vesicleOffsets: [number, number, number][] = [
    [0.95, 0.2, 0.4],
    [1.1, -0.25, 0.2],
    [-0.95, 0.15, 0.35],
    [0.6, -0.55, 0.75],
    [-0.5, 0.6, 0.65],
  ];
  for (const off of vesicleOffsets) {
    const v = new THREE.Mesh(vesicleGeo, golgiMat);
    v.position.set(...off);
    golgiAnchor.add(v);
  }
  golgiGroup.add(golgiAnchor);
  tagOrganelle(golgiGroup, 'golgi');
  groups.set('golgi', golgiGroup);
  root.add(golgiGroup);
  interactiveMeshes.push(golgiGroup);

  // 9. MITOCHONDRIA
  const mitoGroup = makeGroup('mitochondria');
  const mitoOuterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ea580c',
      roughness: 0.36,
      side: THREE.DoubleSide,
    })
  );
  const mitoInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#fed7aa', roughness: 0.42 })
  );
  const mitoItems: THREE.Object3D[] = [];

  function createMitochondrion(cutOpen: boolean): THREE.Group {
    const g = new THREE.Group();
    if (cutOpen) {
      const halfBody = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.42, 0.85, 10, 20)),
        mitoOuterMat
      );
      halfBody.scale.set(1, 1, 0.55);
      halfBody.position.z = -0.1;
      halfBody.castShadow = true;
      g.add(halfBody);

      const cristaPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const y = -0.58 + (i / 12) * 1.16;
        const x = (i % 2 === 0 ? 1 : -1) * 0.24;
        cristaPts.push(new THREE.Vector3(x, y, 0.14));
      }
      const cristaMesh = new THREE.Mesh(
        trackGeo(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cristaPts), 40, 0.055, 8, false)
        ),
        mitoInnerMat
      );
      g.add(cristaMesh);
    } else {
      const body = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.4, 0.85, 12, 20)),
        mitoOuterMat
      );
      body.castShadow = true;
      g.add(body);
    }
    return g;
  }

  const mitoPlacements: {
    pos: [number, number, number];
    rot: [number, number, number];
    cut: boolean;
  }[] = [
    { pos: [-2.85, -1.25, 1.55], rot: [0.3, 0.5, 1.1], cut: true },
    { pos: [2.4, 1.75, 1.9], rot: [-0.4, -0.3, 0.65], cut: true },
    { pos: [-1.45, -2.95, -1.85], rot: [0.7, 0.2, -0.8], cut: false },
    { pos: [0.85, 3.25, -1.65], rot: [0.2, 0.9, 1.25], cut: false },
  ];
  for (const p of mitoPlacements) {
    const m = createMitochondrion(p.cut);
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    m.userData.baseY = p.pos[1];
    mitoGroup.add(m);
    mitoItems.push(m);
  }
  tagOrganelle(mitoGroup, 'mitochondria');
  groups.set('mitochondria', mitoGroup);
  root.add(mitoGroup);
  interactiveMeshes.push(mitoGroup);

  // 10. FREE RIBOSOMES
  const riboGroup = makeGroup('ribosomes');
  const riboGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const riboMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.3 })
  );
  const riboCoords: [number, number, number][] = [
    [-1.8, 2.2, 2.0],
    [-2.1, 2.4, 1.7],
    [-1.55, 2.05, 2.25],
    [-3.1, 0.8, 1.9],
    [-3.4, 0.55, 1.6],
    [1.6, 2.8, 1.1],
    [1.9, 2.6, 0.85],
    [0.2, -2.2, -2.5],
    [-0.2, -2.4, -2.2],
    [3.1, -2.1, -1.2],
    [-2.7, 2.9, -0.9],
    [2.5, -1.9, 2.6],
    [-0.9, 3.6, 1.2],
    [1.2, -3.5, 0.6],
  ];
  for (const c of riboCoords) {
    const r = new THREE.Mesh(riboGeo, riboMat);
    r.position.set(...c);
    riboGroup.add(r);
  }
  tagOrganelle(riboGroup, 'ribosomes');
  groups.set('ribosomes', riboGroup);
  root.add(riboGroup);
  interactiveMeshes.push(riboGroup);

  // 11. LYSOSOMES
  const lysoGroup = makeGroup('lysosomes');
  const lysoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#16a34a',
      roughness: 0.32,
      transparent: true,
      opacity: 0.88,
    })
  );
  const lysoCoreMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#bbf7d0', roughness: 0.5 })
  );
  const lysoGeo = trackGeo(new THREE.SphereGeometry(0.36, 24, 18));
  const lysoCoreGeo = trackGeo(new THREE.SphereGeometry(0.18, 14, 12));
  const lysoCoords: [number, number, number][] = [
    [-2.2, -3.05, 0.9],
    [3.35, 1.05, -1.55],
    [-3.85, 1.15, -0.8],
    [0.45, -1.65, 3.45],
  ];
  for (const c of lysoCoords) {
    const outer = new THREE.Mesh(lysoGeo, lysoMat);
    outer.position.set(...c);
    outer.castShadow = true;
    outer.add(new THREE.Mesh(lysoCoreGeo, lysoCoreMat));
    lysoGroup.add(outer);
  }
  tagOrganelle(lysoGroup, 'lysosomes');
  groups.set('lysosomes', lysoGroup);
  root.add(lysoGroup);
  interactiveMeshes.push(lysoGroup);

  // 12. PEROXISOMES
  const peroxGroup = makeGroup('peroxisomes');
  const peroxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.34 })
  );
  const peroxCoreMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ecfccb', roughness: 0.4 })
  );
  const peroxGeo = trackGeo(new THREE.SphereGeometry(0.27, 20, 16));
  const peroxCoreGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.16));
  const peroxCoords: [number, number, number][] = [
    [2.8, 2.35, -0.6],
    [-3.2, -0.45, 2.85],
    [1.95, -3.45, -1.1],
    [-1.1, 3.45, -2.1],
  ];
  for (const c of peroxCoords) {
    const outer = new THREE.Mesh(peroxGeo, peroxMat);
    outer.position.set(...c);
    outer.castShadow = true;
    const crystal = new THREE.Mesh(peroxCoreGeo, peroxCoreMat);
    crystal.rotation.set(0.5, 0.7, 0.2);
    outer.add(crystal);
    peroxGroup.add(outer);
  }
  tagOrganelle(peroxGroup, 'peroxisomes');
  groups.set('peroxisomes', peroxGroup);
  root.add(peroxGroup);
  interactiveMeshes.push(peroxGroup);

  // 13. CENTROSOME & CENTRIOLES
  const centroGroup = makeGroup('centrosome');
  const centroMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.35 })
  );
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8));

  function createCentriole(): THREE.Group {
    const barrel = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rod = new THREE.Mesh(rodGeo, centroMat);
      rod.position.set(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16);
      barrel.add(rod);
    }
    return barrel;
  }

  const centroAnchor = new THREE.Group();
  centroAnchor.position.set(-2.3, 1.6, -1.2);
  const c1 = createCentriole();
  const c2 = createCentriole();
  c2.rotation.z = Math.PI / 2;
  c2.position.set(0.32, -0.18, 0.1);
  centroAnchor.add(c1, c2);
  centroGroup.add(centroAnchor);
  tagOrganelle(centroGroup, 'centrosome');
  groups.set('centrosome', centroGroup);
  root.add(centroGroup);
  interactiveMeshes.push(centroGroup);

  // 14. CYTOSKELETON
  const cytoSkelGroup = makeGroup('cytoskeleton');
  const skelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.55,
      transparent: true,
      opacity: 0.45,
    })
  );
  const origin = new THREE.Vector3(-2.3, 1.6, -1.2);
  const targets: [number, number, number][] = [
    [3.8, 3.2, -1.8],
    [4.4, -1.5, 1.2],
    [1.2, -4.6, -1.6],
    [-4.2, -2.5, 1.4],
    [-4.5, 2.2, 1.8],
    [0.5, 4.6, -1.5],
    [-1.8, -4.3, -2.2],
    [3.6, -3.2, -1.8],
  ];
  for (const t of targets) {
    const end = new THREE.Vector3(...t);
    const mid = origin.clone().lerp(end, 0.5).add(new THREE.Vector3(0.2, -0.3, 0.2));
    const curve = new THREE.CatmullRomCurve3([origin, mid, end]);
    cytoSkelGroup.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 20, 0.024, 6, false)), skelMat)
    );
  }
  tagOrganelle(cytoSkelGroup, 'cytoskeleton');
  groups.set('cytoskeleton', cytoSkelGroup);
  root.add(cytoSkelGroup);
  interactiveMeshes.push(cytoSkelGroup);

  const updateIdle = (elapsedSec: number) => {
    mitoItems.forEach((m, i) => {
      const baseY = m.userData.baseY as number;
      m.position.y = baseY + Math.sin(elapsedSec * 1.1 + i * 1.4) * 0.04;
    });
  };

  return {
    root,
    groups,
    clipPlane,
    interactiveMeshes,
    updateIdle,
    dispose: () => {
      shadowTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
