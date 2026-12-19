import * as THREE from 'three';
import type { BuiltGenericCell } from './buildPlantCell';

function registerPart(
  root: THREE.Group,
  groups: Map<string, THREE.Group>,
  basePositions: Map<string, THREE.Vector3>,
  id: string
) {
  const g = new THREE.Group();
  g.name = id;
  g.userData.organelleId = id;
  root.add(g);
  groups.set(id, g);
  basePositions.set(id, g.position.clone());
  return g;
}

function tagTree(obj: THREE.Object3D, id: string) {
  obj.traverse((child) => {
    child.userData.organelleId = id;
  });
}

function createNoiseBump(baseHex: string, darkRgba: string, lightRgba: string): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const s1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 18.3) * 43758.5453;
    const s3 = Math.sin(i * 419.2 + 71.1) * 43758.5453;
    const x = (s1 - Math.floor(s1)) * size;
    const y = (s2 - Math.floor(s2)) * size;
    const r = 1.5 + (s3 - Math.floor(s3)) * 9;
    ctx.fillStyle = i % 2 === 0 ? lightRgba : darkRgba;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic Bacterial / Prokaryotic Rod Cell (cutaway capsule, wall, nucleoid DNA, plasmids, pili, flagellum) */
export function buildBacterialCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];
  const bump = createNoiseBump('#808080', 'rgba(35,35,35,0.22)', 'rgba(215,215,215,0.22)');

  // 1. Outer Capsule (cutaway translucent earthy ochre shell)
  const capGroup = registerPart(root, groups, basePositions, 'capsule');
  const capGeo = new THREE.CapsuleGeometry(2.15, 4.4, 20, 32);
  capGeo.rotateZ(Math.PI / 2);
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0x9a7b3c,
    roughness: 0.48,
    transparent: true,
    opacity: 0.42,
    clearcoat: 0.3,
    bumpMap: bump,
    bumpScale: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shellMaterials.push(capMat);
  capGroup.add(new THREE.Mesh(capGeo, capMat));
  tagTree(capGroup, 'capsule');

  // 2. Peptidoglycan Cell Wall (open front cutaway cylinder trough)
  const wallGroup = registerPart(root, groups, basePositions, 'cell-wall');
  const wallGeo = new THREE.CapsuleGeometry(1.85, 4.2, 20, 32);
  wallGeo.rotateZ(Math.PI / 2);
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0x587236,
    roughness: 0.72,
    transparent: true,
    opacity: 0.62,
    bumpMap: bump,
    bumpScale: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shellMaterials.push(wallMat);
  wallGroup.add(new THREE.Mesh(wallGeo, wallMat));
  tagTree(wallGroup, 'cell-wall');

  // 3. Inner Plasma Membrane
  const memGroup = registerPart(root, groups, basePositions, 'plasma-membrane');
  const memGeo = new THREE.CapsuleGeometry(1.62, 4.0, 18, 28);
  memGeo.rotateZ(Math.PI / 2);
  const memMat = new THREE.MeshPhysicalMaterial({
    color: 0xb5bfa8,
    roughness: 0.55,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  shellMaterials.push(memMat);
  memGroup.add(new THREE.Mesh(memGeo, memMat));
  tagTree(memGroup, 'plasma-membrane');

  // 4. Nucleoid (tightly supercoiled circular DNA tangle)
  const nucGroup = registerPart(root, groups, basePositions, 'nucleoid');
  const dnaPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 140; i++) {
    const t = (i / 140) * Math.PI * 2;
    const x = Math.sin(t * 3) * 1.55 + Math.cos(t * 7) * 0.32;
    const y = Math.cos(t * 4) * 0.62 + Math.sin(t * 9) * 0.22;
    const z = Math.sin(t * 5) * 0.55 + Math.cos(t * 11) * 0.18;
    dnaPts.push(new THREE.Vector3(x, y, z));
  }
  const dnaCurve = new THREE.CatmullRomCurve3(dnaPts, true);
  nucGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(dnaCurve, 260, 0.085, 8, true),
      new THREE.MeshPhysicalMaterial({
        color: 0x5b4a9e,
        roughness: 0.48,
        bumpMap: bump,
        bumpScale: 0.02,
      })
    )
  );
  tagTree(nucGroup, 'nucleoid');

  // 5. Plasmids (3 distinct small circular DNA rings)
  const plasGroup = registerPart(root, groups, basePositions, 'plasmids');
  const plasMat = new THREE.MeshStandardMaterial({ color: 0x2a7ea0, roughness: 0.42 });
  const plasSpecs: { pos: [number, number, number]; rot: [number, number, number]; r: number }[] = [
    { pos: [1.75, -0.5, 0.45], rot: [0.6, 0.4, 0.2], r: 0.32 },
    { pos: [-1.8, -0.65, 0.35], rot: [-0.5, 0.7, 0.1], r: 0.26 },
    { pos: [1.5, 0.85, -0.35], rot: [0.3, -0.5, 0.4], r: 0.24 },
  ];
  for (const s of plasSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, 0.055, 10, 26), plasMat);
    ring.position.set(...s.pos);
    ring.rotation.set(...s.rot);
    plasGroup.add(ring);
  }
  tagTree(plasGroup, 'plasmids');

  // 6. 70S Ribosomes
  const riboGroup = registerPart(root, groups, basePositions, 'ribosomes');
  const riboGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const riboMat = new THREE.MeshStandardMaterial({ color: 0x873f5a, roughness: 0.65 });
  const riboInst = new THREE.InstancedMesh(riboGeo, riboMat, 42);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996;
    const x = ((i % 9) - 4) * 0.58;
    const r = 0.55 + (i % 4) * 0.24;
    dummy.position.set(x, Math.sin(a) * r, Math.cos(a) * r * 0.85);
    dummy.scale.setScalar(0.8 + (i % 3) * 0.18);
    dummy.updateMatrix();
    riboInst.setMatrixAt(i, dummy.matrix);
  }
  riboInst.instanceMatrix.needsUpdate = true;
  riboGroup.add(riboInst);
  tagTree(riboGroup, 'ribosomes');

  // 7. Pili & Fimbriae (organic bristles radiating around the capsule)
  const piliGroup = registerPart(root, groups, basePositions, 'pili');
  const piliMat = new THREE.MeshStandardMaterial({ color: 0xb08a48, roughness: 0.62 });
  const piliGeo = new THREE.CylinderGeometry(0.024, 0.036, 1.05, 6);
  piliGeo.translate(0, 0.525, 0);
  for (let i = 0; i < 36; i++) {
    const x = ((i % 9) - 4) * 0.72;
    const ang = i * 1.9 + 0.3;
    const ny = Math.sin(ang);
    const nz = Math.cos(ang);
    const p = new THREE.Mesh(piliGeo, piliMat);
    p.position.set(x, ny * 2.08, nz * 2.08);
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, ny, nz).normalize());
    p.scale.y = 0.7 + (i % 3) * 0.25;
    piliGroup.add(p);
  }
  tagTree(piliGroup, 'pili');

  // 8. Rotary Flagellum tail
  const flagGroup = registerPart(root, groups, basePositions, 'flagellum');
  const fPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    fPts.push(new THREE.Vector3(4.15 + t * 4.8, Math.sin(t * Math.PI * 3.2) * 0.68, Math.cos(t * Math.PI * 3.2) * 0.45));
  }
  const flagMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), 80, 0.095, 10, false),
    new THREE.MeshPhysicalMaterial({ color: 0x2f7c61, roughness: 0.42, clearcoat: 0.25 })
  );
  flagGroup.add(flagMesh);
  // Basal collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.08, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e5240, roughness: 0.5 })
  );
  collar.rotation.y = Math.PI / 2;
  collar.position.set(4.18, 0, 0);
  flagGroup.add(collar);
  tagTree(flagGroup, 'flagellum');

  const animate = (elapsed: number) => {
    flagGroup.rotation.x = Math.sin(elapsed * 2.6) * 0.14;
    flagGroup.rotation.z = Math.cos(elapsed * 1.9) * 0.04;
  };

  const dispose = () => {
    bump.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return { root, groups, shellMaterials, basePositions, animate, dispose };
}

/** Realistic Neuron / Nerve Cell (soma, nucleus, branching dendrites, myelinated axon, nodes, terminals) */
export function buildNeuronCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];
  const bump = createNoiseBump('#808080', 'rgba(35,35,35,0.22)', 'rgba(215,215,215,0.22)');

  // 1. Soma (Cell Body)
  const somaGroup = registerPart(root, groups, basePositions, 'soma');
  const somaGeo = new THREE.SphereGeometry(1.42, 36, 28);
  const sPos = somaGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i), y = sPos.getY(i), z = sPos.getZ(i);
    const w = 1 + 0.08 * Math.sin(x * 2.6 + y * 2.2) * Math.cos(z * 2.4);
    sPos.setXYZ(i, x * 1.15 * w, y * w, z * w);
  }
  somaGeo.computeVertexNormals();
  const somaMat = new THREE.MeshPhysicalMaterial({
    color: 0x6f589e,
    roughness: 0.44,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.35,
    bumpMap: bump,
    bumpScale: 0.04,
    depthWrite: false,
  });
  shellMaterials.push(somaMat);
  const somaMesh = new THREE.Mesh(somaGeo, somaMat);
  somaMesh.position.set(-2.9, 0.1, 0);
  somaGroup.add(somaMesh);
  tagTree(somaGroup, 'soma');

  // 2. Nucleus inside Soma
  const nucGroup = registerPart(root, groups, basePositions, 'nucleus');
  const nuc = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 22),
    new THREE.MeshPhysicalMaterial({ color: 0x3b306e, roughness: 0.5, bumpMap: bump, bumpScale: 0.03 })
  );
  nuc.position.set(-2.9, 0.15, 0);
  nucGroup.add(nuc);
  tagTree(nucGroup, 'nucleus');

  // 3. Branching Dendrites
  const dendGroup = registerPart(root, groups, basePositions, 'dendrites');
  const dendMat = new THREE.MeshPhysicalMaterial({ color: 0x826cb5, roughness: 0.52, bumpMap: bump, bumpScale: 0.025 });
  const dendDirs: THREE.Vector3[] = [
    new THREE.Vector3(-1, 0.9, 0.25),
    new THREE.Vector3(-1.1, 0.35, -0.5),
    new THREE.Vector3(-1.05, -0.45, 0.45),
    new THREE.Vector3(-0.85, -1.0, -0.3),
    new THREE.Vector3(-0.4, 1.15, -0.35),
    new THREE.Vector3(-0.35, -1.1, 0.4),
  ];
  dendDirs.forEach((d, idx) => {
    const start = new THREE.Vector3(-3.0, 0.1, 0).add(d.clone().normalize().multiplyScalar(1.2));
    const mid = start.clone().add(d.clone().normalize().multiplyScalar(1.15));
    const end = mid.clone().add(d.clone().normalize().multiplyScalar(1.1));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 20, 0.14 - idx * 0.008, 8, false),
      dendMat
    );
    dendGroup.add(tube);
    // Secondary twig
    const twigEnd = mid.clone().add(new THREE.Vector3(d.x * 0.7 - 0.3, d.y + 0.55, d.z + 0.35));
    dendGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([mid, twigEnd]), 12, 0.075, 7, false),
        dendMat
      )
    );
  });
  tagTree(dendGroup, 'dendrites');

  // 4. Axon core fiber
  const axonGroup = registerPart(root, groups, basePositions, 'axon');
  const axonPts = [
    new THREE.Vector3(-1.55, 0.05, 0),
    new THREE.Vector3(0.4, 0.0, 0.05),
    new THREE.Vector3(2.2, 0.08, -0.05),
    new THREE.Vector3(3.6, 0.05, 0),
  ];
  axonGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(axonPts), 48, 0.16, 12, false),
      new THREE.MeshPhysicalMaterial({ color: 0x3b7ea1, roughness: 0.4, clearcoat: 0.35 })
    )
  );
  tagTree(axonGroup, 'axon');

  // 5. Myelin Sheath segments
  const myelinGroup = registerPart(root, groups, basePositions, 'myelin-sheath');
  const myelinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2934b,
    roughness: 0.52,
    bumpMap: bump,
    bumpScale: 0.035,
    clearcoat: 0.25,
  });
  const segX = [-0.6, 0.9, 2.4];
  for (const sx of segX) {
    const geo = new THREE.CapsuleGeometry(0.46, 0.78, 12, 20);
    geo.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(geo, myelinMat);
    m.position.set(sx, 0.04, 0);
    myelinGroup.add(m);
  }
  tagTree(myelinGroup, 'myelin-sheath');

  // 6. Nodes of Ranvier (exposed rings between myelin sleeves)
  const nodeGroup = registerPart(root, groups, basePositions, 'nodes-of-ranvier');
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0x2c8a85, roughness: 0.4 });
  for (const nx of [0.15, 1.65]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20), nodeMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(nx, 0.04, 0);
    nodeGroup.add(ring);
  }
  tagTree(nodeGroup, 'nodes-of-ranvier');

  // 7. Axon Terminals (branching boutons)
  const termGroup = registerPart(root, groups, basePositions, 'axon-terminals');
  const termMat = new THREE.MeshPhysicalMaterial({ color: 0xa6483e, roughness: 0.45, clearcoat: 0.3 });
  const tTargets: [number, number, number][] = [
    [4.6, 1.05, 0.35],
    [4.8, 0.35, -0.4],
    [4.75, -0.45, 0.35],
    [4.45, -1.05, -0.25],
    [4.95, 0.0, 0.0],
  ];
  for (const [tx, ty, tz] of tTargets) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.5, 0.05, 0),
      new THREE.Vector3(4.15, ty * 0.55, tz * 0.55),
      new THREE.Vector3(tx, ty, tz),
    ]);
    termGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.09, 8, false), termMat));
    const bouton = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), termMat);
    bouton.position.set(tx, ty, tz);
    termGroup.add(bouton);
  }
  tagTree(termGroup, 'axon-terminals');

  const dispose = () => {
    bump.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return { root, groups, shellMaterials, basePositions, dispose };
}

/** Realistic Fungal / Yeast Budding Cell (chitin wall, bud scar, daughter bud, vacuole, nucleus, mitochondria, lipid droplets) */
export function buildFungalCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];
  const bump = createNoiseBump('#808080', 'rgba(40,40,40,0.24)', 'rgba(220,220,220,0.24)');

  // 1. Chitin Cell Wall (cutaway translucent earthy amber-ochre shell)
  const wallGroup = registerPart(root, groups, basePositions, 'cell-wall');
  const wallGeo = new THREE.SphereGeometry(2.65, 40, 32);
  wallGeo.scale(1.06, 0.96, 0.96);
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0x9b7444,
    roughness: 0.68,
    transparent: true,
    opacity: 0.48,
    bumpMap: bump,
    bumpScale: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shellMaterials.push(wallMat);
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.position.set(-0.6, 0, 0);
  wallGroup.add(wallMesh);
  tagTree(wallGroup, 'cell-wall');

  // 2. Plasma Membrane
  const memGroup = registerPart(root, groups, basePositions, 'plasma-membrane');
  const memGeo = new THREE.SphereGeometry(2.38, 36, 28);
  memGeo.scale(1.06, 0.96, 0.96);
  const memMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5c0,
    roughness: 0.48,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  shellMaterials.push(memMat);
  const memMesh = new THREE.Mesh(memGeo, memMat);
  memMesh.position.set(-0.6, 0, 0);
  memGroup.add(memMesh);
  tagTree(memGroup, 'plasma-membrane');

  // 3. Bud Scar (chitin crater ring on upper-left mother wall)
  const scarGroup = registerPart(root, groups, basePositions, 'bud-scar');
  const scar = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.14, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xc49547, roughness: 0.52, bumpMap: bump, bumpScale: 0.03 })
  );
  scar.position.set(-2.55, 1.35, 0.65);
  scar.rotation.set(0.35, -0.95, 0.15);
  scarGroup.add(scar);
  tagTree(scarGroup, 'bud-scar');

  // 4. Daughter Bud emerging on the right
  const budGroup = registerPart(root, groups, basePositions, 'daughter-bud');
  const budGeo = new THREE.SphereGeometry(1.38, 32, 24);
  budGeo.scale(1.02, 0.94, 0.94);
  const budMat = new THREE.MeshPhysicalMaterial({
    color: 0xa67c46,
    roughness: 0.56,
    transparent: true,
    opacity: 0.65,
    bumpMap: bump,
    bumpScale: 0.05,
    depthWrite: false,
  });
  shellMaterials.push(budMat);
  const budMesh = new THREE.Mesh(budGeo, budMat);
  budMesh.position.set(2.85, 0.55, 0);
  budGroup.add(budMesh);
  // Bud neck septum
  const neck = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.12, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x7a572d, roughness: 0.62 })
  );
  neck.position.set(1.85, 0.35, 0);
  neck.rotation.y = Math.PI / 2;
  budGroup.add(neck);
  tagTree(budGroup, 'daughter-bud');

  // 5. Vacuole (translucent aqua-slate sac inside mother cell)
  const vacGroup = registerPart(root, groups, basePositions, 'vacuole');
  const vac = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x3b7c91,
      roughness: 0.28,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.6,
      bumpMap: bump,
      bumpScale: 0.025,
    })
  );
  vac.position.set(0.25, 0.55, -0.15);
  vacGroup.add(vac);
  tagTree(vacGroup, 'vacuole');

  // 6. Nucleus (deep slate-indigo)
  const nucGroup = registerPart(root, groups, basePositions, 'nucleus');
  const nuc = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 28, 22),
    new THREE.MeshPhysicalMaterial({
      color: 0x484073,
      roughness: 0.5,
      bumpMap: bump,
      bumpScale: 0.035,
    })
  );
  nuc.position.set(-1.3, -0.35, 0.25);
  nucGroup.add(nuc);
  tagTree(nucGroup, 'nucleus');

  // 7. Mitochondria (2 earthy burgundy-terracotta capsules)
  const mitoGroup = registerPart(root, groups, basePositions, 'mitochondria');
  const mitoMat = new THREE.MeshPhysicalMaterial({ color: 0x8a342e, roughness: 0.48, bumpMap: bump, bumpScale: 0.03 });
  const m1Geo = new THREE.CapsuleGeometry(0.32, 0.9, 12, 20);
  m1Geo.rotateZ(Math.PI / 2.2);
  const m1 = new THREE.Mesh(m1Geo, mitoMat);
  m1.position.set(-0.35, -1.6, 0.35);
  mitoGroup.add(m1);
  const m2 = new THREE.Mesh(m1Geo, mitoMat);
  m2.position.set(-1.45, 1.35, -0.2);
  m2.rotation.y = 0.65;
  m2.scale.setScalar(0.85);
  mitoGroup.add(m2);
  tagTree(mitoGroup, 'mitochondria');

  // 8. Lipid Droplets (warm muted gold-amber spheres)
  const lipGroup = registerPart(root, groups, basePositions, 'lipid-droplets');
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xc99c36, roughness: 0.35, clearcoat: 0.55 });
  const lipSpecs: [number, number, number, number][] = [
    [0.85, -1.25, 0.45, 0.3],
    [0.3, -1.4, -0.45, 0.24],
    [1.15, -0.8, -0.25, 0.2],
    [2.75, 0.35, 0.35, 0.22],
  ];
  for (const [lx, ly, lz, lr] of lipSpecs) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(lr, 18, 14), lipMat);
    l.position.set(lx, ly, lz);
    lipGroup.add(l);
  }
  tagTree(lipGroup, 'lipid-droplets');

  const dispose = () => {
    bump.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return { root, groups, shellMaterials, basePositions, dispose };
}
