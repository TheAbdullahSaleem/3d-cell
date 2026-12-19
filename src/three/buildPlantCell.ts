import * as THREE from 'three';

export interface BuiltGenericCell {
  root: THREE.Group;
  groups: Map<string, THREE.Group>;
  shellMaterials: THREE.MeshPhysicalMaterial[];
  basePositions: Map<string, THREE.Vector3>;
  animate?: (elapsed: number) => void;
  dispose: () => void;
}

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

function makeChloroplast(): THREE.Group {
  const g = new THREE.Group();

  // Translucent green outer lens envelope
  const outerGeo = new THREE.SphereGeometry(1, 32, 24);
  outerGeo.scale(1.15, 0.56, 0.72);
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    roughness: 0.3,
    metalness: 0.0,
    transparent: true,
    opacity: 0.52,
    transmission: 0.25,
    thickness: 0.5,
    clearcoat: 0.5,
    depthWrite: false,
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  g.add(outer);

  // Stacked grana (thylakoid discs) inside the stroma
  const discGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.055, 16);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.45,
    metalness: 0.05,
    emissive: 0x064e3b,
    emissiveIntensity: 0.25,
  });
  const stackPositions: [number, number, number][] = [
    [-0.55, 0, -0.1],
    [-0.18, 0.04, 0.15],
    [0.2, -0.02, -0.12],
    [0.56, 0.02, 0.08],
    [0.0, -0.05, -0.25],
  ];
  for (const [sx, sy, sz] of stackPositions) {
    const layers = 4 + Math.abs(Math.round(sx * 2));
    for (let i = 0; i < layers; i++) {
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.set(sx, sy + (i - layers / 2) * 0.068, sz);
      g.add(disc);
    }
  }

  // Thin stroma lamellae bridges linking stacks
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.5,
  });
  const bGeo = new THREE.BoxGeometry(0.38, 0.022, 0.06);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(bGeo, bridgeMat);
    b.position.set(-0.36 + i * 0.36, (i % 2 === 0 ? 0.05 : -0.05), 0);
    b.rotation.y = (i - 1) * 0.35;
    g.add(b);
  }

  return g;
}

function makeMitochondrion(): THREE.Group {
  const g = new THREE.Group();
  const outerGeo = new THREE.CapsuleGeometry(0.32, 0.85, 16, 24);
  outerGeo.rotateZ(Math.PI / 2);
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    roughness: 0.35,
    transparent: true,
    opacity: 0.65,
    clearcoat: 0.4,
    depthWrite: false,
  });
  g.add(new THREE.Mesh(outerGeo, outerMat));

  // Inner folded cristae ribbon
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = (t - 0.5) * 1.1;
    const z = Math.sin(t * Math.PI * 6) * 0.17;
    const y = Math.cos(t * Math.PI * 3) * 0.08;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const cristae = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.065, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.45 })
  );
  g.add(cristae);
  return g;
}

export function buildPlantCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];

  // 1. Rigid Cellulose Cell Wall (beveled hollow box with open front cutaway)
  const wallGroup = registerPart(root, groups, basePositions, 'cell-wall');
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b8e23,
    roughness: 0.62,
    metalness: 0.02,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shellMaterials.push(wallMat);

  const wallW = 10.6;
  const wallH = 7.4;
  const wallD = 7.2;
  const t = 0.42;

  const makeWallSlab = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    wallGroup.add(m);
  };
  // Back, Top, Bottom, Left, Right slabs
  makeWallSlab(wallW, wallH, t, 0, 0, -wallD / 2);
  makeWallSlab(wallW, t, wallD, 0, wallH / 2, 0);
  makeWallSlab(wallW, t, wallD, 0, -wallH / 2, 0);
  makeWallSlab(t, wallH, wallD, -wallW / 2, 0, 0);
  makeWallSlab(t, wallH, wallD, wallW / 2, 0, 0);

  // Subtle solid corner framing rails so the rigid plant wall silhouette reads cleanly
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.55,
  });
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(wallW, wallH, wallD));
  const edgeLines = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.65 })
  );
  wallGroup.add(edgeLines);
  tagTree(wallGroup, 'cell-wall');

  // 2. Inner Plasma Membrane lining
  const memGroup = registerPart(root, groups, basePositions, 'plasma-membrane');
  const memMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    transparent: true,
    opacity: 0.22,
    clearcoat: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shellMaterials.push(memMat);
  const memBox = new THREE.Mesh(
    new THREE.BoxGeometry(wallW - 0.85, wallH - 0.85, wallD - 0.85),
    memMat
  );
  memGroup.add(memBox);
  tagTree(memGroup, 'plasma-membrane');

  // 3. Plasmodesmata tunnels piercing the left & right cell walls
  const plasmoGroup = registerPart(root, groups, basePositions, 'plasmodesmata');
  const poreGeo = new THREE.CylinderGeometry(0.18, 0.18, t + 0.3, 14);
  poreGeo.rotateZ(Math.PI / 2);
  const poreMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    emissive: 0x92400e,
    emissiveIntensity: 0.2,
  });
  const porePositions: [number, number, number][] = [
    [wallW / 2, 1.4, -1.2],
    [wallW / 2, 0.2, 0.3],
    [wallW / 2, -1.5, 1.2],
    [-wallW / 2, 1.8, -0.8],
    [-wallW / 2, -0.4, 1.4],
  ];
  for (const [px, py, pz] of porePositions) {
    const pore = new THREE.Mesh(poreGeo, poreMat);
    pore.position.set(px, py, pz);
    plasmoGroup.add(pore);
  }
  tagTree(plasmoGroup, 'plasmodesmata');

  // 4. Large Central Vacuole (translucent glowing aquamarine sac pushed slightly right)
  const vacGroup = registerPart(root, groups, basePositions, 'central-vacuole');
  const vacGeo = new THREE.SphereGeometry(1, 40, 32);
  const vPos = vacGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const y = vPos.getY(i);
    const z = vPos.getZ(i);
    const wobble = 1 + 0.06 * Math.sin(x * 3.1 + y * 2.4) * Math.cos(z * 2.8);
    vPos.setXYZ(i, x * 2.7 * wobble, y * 2.25 * wobble, z * 2.05 * wobble);
  }
  vacGeo.computeVertexNormals();
  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    transmission: 0.35,
    thickness: 1.2,
    clearcoat: 0.85,
    emissive: 0x0369a1,
    emissiveIntensity: 0.12,
    depthWrite: false,
  });
  const vacMesh = new THREE.Mesh(vacGeo, vacMat);
  vacMesh.position.set(1.3, 0.25, -0.5);
  vacGroup.add(vacMesh);
  tagTree(vacGroup, 'central-vacuole');

  // 5. Chloroplasts (6 detailed translucent green lenses with stacked grana inside)
  const chloroGroup = registerPart(root, groups, basePositions, 'chloroplasts');
  const chloroSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
    { pos: [-2.8, 2.2, 1.8], rot: [0.3, 0.5, 0.2], scale: 0.85 },
    { pos: [3.2, 2.1, -1.6], rot: [-0.2, -0.8, 0.4], scale: 0.8 },
    { pos: [-1.4, -2.6, -1.9], rot: [0.5, 0.2, -0.3], scale: 0.78 },
    { pos: [0.8, 2.75, 1.7], rot: [-0.4, 0.7, 0.1], scale: 0.76 },
    { pos: [4.1, -0.6, 1.5], rot: [0.2, 1.1, 0.6], scale: 0.72 },
    { pos: [-3.9, 0.9, -1.7], rot: [0.6, -0.4, 0.3], scale: 0.78 },
  ];
  for (const spec of chloroSpecs) {
    const c = makeChloroplast();
    c.position.set(...spec.pos);
    c.rotation.set(...spec.rot);
    c.scale.setScalar(spec.scale);
    chloroGroup.add(c);
  }
  tagTree(chloroGroup, 'chloroplasts');

  // 6. Nucleus (pushed left by the central vacuole) + nucleolus + pores
  const nucGroup = registerPart(root, groups, basePositions, 'nucleus');
  const nucEnv = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 36, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      roughness: 0.38,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.5,
      depthWrite: false,
    })
  );
  nucEnv.position.set(-2.6, -0.9, 0.8);
  nucGroup.add(nucEnv);

  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0x312e81,
      roughness: 0.5,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.3,
    })
  );
  nucleolus.position.set(-2.55, -0.88, 0.8);
  nucGroup.add(nucleolus);

  // Nuclear pores
  const nPoreGeo = new THREE.TorusGeometry(0.11, 0.032, 8, 14);
  const nPoreMat = new THREE.MeshStandardMaterial({ color: 0xa5b4fc, roughness: 0.4 });
  for (let i = 0; i < 16; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const p = new THREE.Mesh(nPoreGeo, nPoreMat);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    p.position.copy(dir.clone().multiplyScalar(1.37)).add(nucEnv.position);
    p.lookAt(dir.clone().multiplyScalar(3).add(nucEnv.position));
    nucGroup.add(p);
  }
  tagTree(nucGroup, 'nucleus');

  // 7. Rough ER (folded membrane ribbons wrapping the left side of the nucleus)
  const erGroup = registerPart(root, groups, basePositions, 'rough-er');
  const erMat = new THREE.MeshPhysicalMaterial({
    color: 0xa855f7,
    roughness: 0.42,
    clearcoat: 0.3,
  });
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.62 + i * 0.22, 0.11, 12, 32, Math.PI * 0.95),
      erMat
    );
    arc.position.set(-2.6, -0.9, 0.8);
    arc.rotation.set(0.2 * i - 0.3, Math.PI * 0.55, Math.PI * 0.55 + i * 0.15);
    erGroup.add(arc);
  }
  tagTree(erGroup, 'rough-er');

  // 8. Golgi Apparatus (dictyosomes stacked curved sacs)
  const golgiGroup = registerPart(root, groups, basePositions, 'golgi');
  const golgiMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.38,
    clearcoat: 0.4,
  });
  for (let i = 0; i < 5; i++) {
    const sac = new THREE.Mesh(
      new THREE.TorusGeometry(0.65 - Math.abs(i - 2) * 0.1, 0.085, 10, 24, Math.PI * 0.85),
      golgiMat
    );
    sac.position.set(-1.1, -2.55 + i * 0.18, 2.0);
    sac.rotation.set(Math.PI * 0.38, 0.2, 0.4);
    golgiGroup.add(sac);
  }
  tagTree(golgiGroup, 'golgi');

  // 9. Mitochondria (4 detailed capsules with internal cristae)
  const mitoGroup = registerPart(root, groups, basePositions, 'mitochondria');
  const mitoSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
    { pos: [2.9, -2.2, 2.0], rot: [0.3, 0.6, 0.2], scale: 0.72 },
    { pos: [-0.8, 1.9, -2.2], rot: [-0.4, 0.3, 0.5], scale: 0.65 },
    { pos: [4.0, -1.8, -1.6], rot: [0.5, -0.5, -0.2], scale: 0.65 },
    { pos: [-3.6, -2.4, 1.4], rot: [0.1, 0.9, 0.4], scale: 0.6 },
  ];
  for (const spec of mitoSpecs) {
    const m = makeMitochondrion();
    m.position.set(...spec.pos);
    m.rotation.set(...spec.rot);
    m.scale.setScalar(spec.scale);
    mitoGroup.add(m);
  }
  tagTree(mitoGroup, 'mitochondria');

  // 10. Peroxisomes (compact teal spheres)
  const peroxGroup = registerPart(root, groups, basePositions, 'peroxisomes');
  const peroxGeo = new THREE.SphereGeometry(0.28, 20, 16);
  const peroxMat = new THREE.MeshPhysicalMaterial({
    color: 0x14b8a6,
    roughness: 0.35,
    clearcoat: 0.45,
  });
  const peroxPos: [number, number, number][] = [
    [3.6, 1.5, 1.8],
    [-1.9, 1.2, 2.3],
    [1.8, -2.4, -1.8],
    [3.9, 0.4, -2.1],
  ];
  for (const [px, py, pz] of peroxPos) {
    const p = new THREE.Mesh(peroxGeo, peroxMat);
    p.position.set(px, py, pz);
    peroxGroup.add(p);
  }
  tagTree(peroxGroup, 'peroxisomes');

  // 11. Ribosomes (scattered tiny magenta beads)
  const riboGroup = registerPart(root, groups, basePositions, 'ribosomes');
  const riboGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const riboMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.5 });
  const riboInst = new THREE.InstancedMesh(riboGeo, riboMat, 48);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39996;
    const r = 1.8 + (i % 7) * 0.42;
    const x = Math.cos(a) * r;
    const y = Math.sin(i * 1.37) * 2.7;
    const z = Math.sin(a) * 2.3;
    dummy.position.set(
      THREE.MathUtils.clamp(x, -4.4, 4.4),
      THREE.MathUtils.clamp(y, -2.9, 2.9),
      THREE.MathUtils.clamp(z, -2.4, 2.4)
    );
    dummy.scale.setScalar(0.85 + (i % 4) * 0.14);
    dummy.updateMatrix();
    riboInst.setMatrixAt(i, dummy.matrix);
  }
  riboInst.instanceMatrix.needsUpdate = true;
  riboGroup.add(riboInst);
  tagTree(riboGroup, 'ribosomes');

  const animate = (elapsed: number) => {
    // Gentle cytoplasmic turgor breathing & floating motion on small organelles
    chloroGroup.position.y = basePositions.get('chloroplasts')!.y + Math.sin(elapsed * 0.5) * 0.04;
    mitoGroup.position.y = basePositions.get('mitochondria')!.y + Math.sin(elapsed * 0.7 + 1.2) * 0.035;
    peroxGroup.position.y = basePositions.get('peroxisomes')!.y + Math.sin(elapsed * 0.9 + 2.4) * 0.04;
  };

  const dispose = () => {
    railMat.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return { root, groups, shellMaterials, basePositions, animate, dispose };
}
