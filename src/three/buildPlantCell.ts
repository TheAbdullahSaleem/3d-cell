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

/** Deterministic pseudo-random helper so organic shapes look natural every reload */
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Generates a fibrous cellulose bump/albedo CanvasTexture for the plant cell wall */
function createCelluloseTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctxM = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d')!;

  ctxM.fillStyle = '#53683b';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Subtle woven cellulose microfibrils
  for (let i = 0; i < 220; i++) {
    const y = hash2(i, 1) * size;
    const h = 1 + hash2(i, 2) * 3;
    const bright = hash2(i, 3);
    ctxM.fillStyle = bright > 0.5 ? 'rgba(130, 154, 92, 0.22)' : 'rgba(48, 62, 32, 0.28)';
    ctxM.fillRect(0, y, size, h);
    const gv = Math.round(90 + bright * 110);
    ctxB.fillStyle = `rgba(${gv},${gv},${gv},0.45)`;
    ctxB.fillRect(0, y, size, h);
  }
  for (let i = 0; i < 120; i++) {
    const x = hash2(i, 4) * size;
    const w = 1 + hash2(i, 5) * 2.5;
    const bright = hash2(i, 6);
    ctxM.fillStyle = bright > 0.5 ? 'rgba(116, 138, 80, 0.14)' : 'rgba(38, 52, 24, 0.16)';
    ctxM.fillRect(x, 0, w, size);
    const gv = Math.round(100 + bright * 80);
    ctxB.fillStyle = `rgba(${gv},${gv},${gv},0.25)`;
    ctxB.fillRect(x, 0, w, size);
  }

  // Fine organic pores & grain
  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 7) * size;
    const y = hash2(i, 8) * size;
    const r = 0.6 + hash2(i, 9) * 1.6;
    ctxM.fillStyle = hash2(i, 10) > 0.5 ? 'rgba(160,178,120,0.08)' : 'rgba(32,42,20,0.12)';
    ctxM.beginPath();
    ctxM.arc(x, y, r, 0, Math.PI * 2);
    ctxM.fill();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1.5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1.5, 1.5);
  return { map, bump };
}

/** Generates a soft mottled organic bump/albedo CanvasTexture for cytosol/organelles */
function createOrganicNoiseTexture(baseHex: string, darkRgba: string, lightRgba: string): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const x = hash2(i, 11) * size;
    const y = hash2(i, 12) * size;
    const r = 2 + hash2(i, 13) * 10;
    ctx.fillStyle = hash2(i, 14) > 0.5 ? lightRgba : darkRgba;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOrganicPlantWallShape(w: number, h: number, r: number): THREE.Shape {
  // Slightly irregular botanical rounded-chamfer polygon (less Tupperware/lunchbox!)
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r * 0.9, -hh + 0.08);
  s.lineTo(hw - r * 1.05, -hh - 0.04);
  s.quadraticCurveTo(hw + 0.06, -hh - 0.02, hw + 0.04, -hh + r);
  s.lineTo(hw - 0.06, hh - r * 0.95);
  s.quadraticCurveTo(hw - 0.04, hh + 0.05, hw - r, hh + 0.04);
  s.lineTo(-hw + r * 1.05, hh - 0.04);
  s.quadraticCurveTo(-hw - 0.04, hh - 0.02, -hw - 0.04, hh - r * 0.9);
  s.lineTo(-hw + 0.04, -hh + r * 1.05);
  s.quadraticCurveTo(-hw + 0.04, -hh + 0.04, -hw + r * 0.9, -hh + 0.08);
  return s;
}

/** Realistic organic chloroplast cutaway with dark botanical shell, mottled stroma & dense grana */
function makeChloroplast(organicBump: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  const shellGeo = new THREE.SphereGeometry(1, 32, 22, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54);
  shellGeo.scale(1.24, 0.72, 0.74);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e4d2e,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.28,
    bumpMap: organicBump,
    bumpScale: 0.03,
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(shellGeo, shellMat));

  const stromaGeo = new THREE.CircleGeometry(1, 32);
  stromaGeo.rotateX(-Math.PI / 2);
  stromaGeo.scale(1.16, 1, 0.69);
  const stromaMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e49,
    roughness: 0.72,
    bumpMap: organicBump,
    bumpScale: 0.02,
  });
  const stroma = new THREE.Mesh(stromaGeo, stromaMat);
  stroma.position.y = 0.02;
  g.add(stroma);

  const rimGeo = new THREE.TorusGeometry(1, 0.052, 10, 32);
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.scale(1.18, 1, 0.7);
  const rim = new THREE.Mesh(
    rimGeo,
    new THREE.MeshStandardMaterial({ color: 0x163822, roughness: 0.55 })
  );
  rim.position.y = 0.026;
  g.add(rim);

  const discGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.058, 18);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x123821,
    roughness: 0.52,
    bumpMap: organicBump,
    bumpScale: 0.015,
  });
  const stacks: { x: number; z: number; count: number }[] = [
    { x: -0.62, z: -0.06, count: 4 },
    { x: -0.18, z: 0.15, count: 5 },
    { x: 0.24, z: -0.14, count: 4 },
    { x: 0.6, z: 0.08, count: 3 },
  ];
  for (const st of stacks) {
    for (let i = 0; i < st.count; i++) {
      const d = new THREE.Mesh(discGeo, discMat);
      d.position.set(st.x, 0.055 + i * 0.066, st.z);
      g.add(d);
    }
  }

  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x2a5f3c, roughness: 0.6 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.06), bridgeMat);
  b1.position.set(-0.4, 0.15, 0.05);
  b1.rotation.y = -0.45;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.06), bridgeMat);
  b2.position.set(0.03, 0.18, 0.02);
  b2.rotation.y = 0.62;
  g.add(b2);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.022, 0.06), bridgeMat);
  b3.position.set(0.42, 0.12, -0.03);
  b3.rotation.y = -0.5;
  g.add(b3);

  return g;
}

/** Realistic earthy burgundy-terracotta cutaway mitochondrion with organic cristae */
function makeMitochondrion(organicBump: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  const outerGeo = new THREE.SphereGeometry(1, 32, 22, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  outerGeo.scale(1.18, 0.64, 0.56);
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0x7f2f2b,
    roughness: 0.5,
    clearcoat: 0.25,
    bumpMap: organicBump,
    bumpScale: 0.03,
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(outerGeo, outerMat));

  const matrixGeo = new THREE.CircleGeometry(1, 28);
  matrixGeo.rotateX(-Math.PI / 2);
  matrixGeo.scale(1.12, 1, 0.52);
  const matrix = new THREE.Mesh(
    matrixGeo,
    new THREE.MeshStandardMaterial({
      color: 0xc28a7c,
      roughness: 0.72,
      bumpMap: organicBump,
      bumpScale: 0.02,
    })
  );
  matrix.position.y = 0.015;
  g.add(matrix);

  const rimGeo = new THREE.TorusGeometry(1, 0.052, 10, 32);
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.scale(1.14, 1, 0.54);
  g.add(new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: 0x5c1f1c, roughness: 0.55 })));

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector3((t - 0.5) * 1.75, 0.06, i % 2 === 0 ? 0.28 : -0.28));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.28);
  const cristae = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.06, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x8c3c2a, roughness: 0.55 })
  );
  g.add(cristae);

  return g;
}

export function buildPlantCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];

  const cellulose = createCelluloseTextures();
  const cytoTex = createOrganicNoiseTexture('#aeb8a2', 'rgba(84,96,72,0.14)', 'rgba(205,214,194,0.16)');
  const organicBump = createOrganicNoiseTexture('#808080', 'rgba(40,40,40,0.22)', 'rgba(215,215,215,0.22)');
  const extraTextures: THREE.Texture[] = [cellulose.map, cellulose.bump, cytoTex, organicBump];

  // 1. Fibrous Organic Cellulose Cell Wall (muted deep olive-moss, beveled cutaway tray)
  const wallGroup = registerPart(root, groups, basePositions, 'cell-wall');
  const outerW = 10.6;
  const outerH = 7.2;
  const innerW = 9.45;
  const innerH = 6.05;
  const depth = 4.6;

  const wallShape = makeOrganicPlantWallShape(outerW, outerH, 1.35);
  wallShape.holes.push(makeOrganicPlantWallShape(innerW, innerH, 0.92));

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.15,
    bevelSegments: 4,
    curveSegments: 20,
  });
  wallGeo.translate(0, 0, -depth / 2 - 0.5);

  const wallMat = new THREE.MeshPhysicalMaterial({
    map: cellulose.map,
    bumpMap: cellulose.bump,
    bumpScale: 0.08,
    roughness: 0.8,
    metalness: 0.02,
    clearcoat: 0.08,
  });
  wallGroup.add(new THREE.Mesh(wallGeo, wallMat));

  const backGeo = new THREE.ExtrudeGeometry(makeOrganicPlantWallShape(outerW, outerH, 1.35), {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 20,
  });
  backGeo.translate(0, 0, -depth / 2 - 0.82);
  wallGroup.add(
    new THREE.Mesh(
      backGeo,
      new THREE.MeshPhysicalMaterial({
        map: cellulose.map,
        bumpMap: cellulose.bump,
        bumpScale: 0.06,
        color: 0x3f502d,
        roughness: 0.86,
      })
    )
  );
  tagTree(wallGroup, 'cell-wall');

  // 2. Inner Plasma Membrane & Mottled Organic Cytosol Floor
  const memGroup = registerPart(root, groups, basePositions, 'plasma-membrane');
  const memShape = makeOrganicPlantWallShape(innerW, innerH, 0.92);
  memShape.holes.push(makeOrganicPlantWallShape(innerW - 0.22, innerH - 0.22, 0.78));
  const memGeo = new THREE.ExtrudeGeometry(memShape, {
    depth: depth - 0.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  });
  memGeo.translate(0, 0, -depth / 2 - 0.42);
  memGroup.add(
    new THREE.Mesh(
      memGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xaab592,
        roughness: 0.62,
        bumpMap: organicBump,
        bumpScale: 0.02,
      })
    )
  );

  const cytoBackGeo = new THREE.ExtrudeGeometry(makeOrganicPlantWallShape(innerW - 0.14, innerH - 0.14, 0.8), {
    depth: 0.18,
    bevelEnabled: false,
    curveSegments: 16,
  });
  cytoBackGeo.translate(0, 0, -depth / 2 - 0.46);
  memGroup.add(
    new THREE.Mesh(
      cytoBackGeo,
      new THREE.MeshStandardMaterial({
        map: cytoTex,
        bumpMap: organicBump,
        bumpScale: 0.025,
        roughness: 0.88,
      })
    )
  );
  tagTree(memGroup, 'plasma-membrane');

  // 3. Plasmodesmata (muted bronze-amber pore collars along outer wall edges)
  const plasmoGroup = registerPart(root, groups, basePositions, 'plasmodesmata');
  const poreOuterGeo = new THREE.TorusGeometry(0.24, 0.068, 10, 18);
  poreOuterGeo.rotateY(Math.PI / 2);
  const poreInnerGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.62, 14);
  poreInnerGeo.rotateZ(Math.PI / 2);
  const poreRimMat = new THREE.MeshStandardMaterial({ color: 0xb5833e, roughness: 0.48, metalness: 0.1 });
  const poreCoreMat = new THREE.MeshStandardMaterial({ color: 0x3b2a14, roughness: 0.82 });
  const poreCoords: [number, number, number][] = [
    [outerW / 2 - 0.02, 1.4, -0.4],
    [outerW / 2 - 0.02, -0.3, 0.2],
    [outerW / 2 - 0.02, -1.7, -0.8],
    [-outerW / 2 + 0.02, 1.5, -0.5],
    [-outerW / 2 + 0.02, -0.9, 0.1],
  ];
  for (const [px, py, pz] of poreCoords) {
    const collar = new THREE.Mesh(poreOuterGeo, poreRimMat);
    collar.position.set(px + (px > 0 ? 0.12 : -0.12), py, pz);
    plasmoGroup.add(collar);
    const core = new THREE.Mesh(poreInnerGeo, poreCoreMat);
    core.position.set(px + (px > 0 ? -0.12 : 0.12), py, pz);
    plasmoGroup.add(core);
  }
  tagTree(plasmoGroup, 'plasmodesmata');

  // 4. Realistic Mineral-Teal Translucent Central Vacuole
  const vacGroup = registerPart(root, groups, basePositions, 'central-vacuole');
  const vacGeo = new THREE.SphereGeometry(1, 48, 36);
  const vPos = vacGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const y = vPos.getY(i);
    const z = vPos.getZ(i);
    const wobble =
      1 +
      0.065 * Math.sin(x * 3.0 + y * 2.2) * Math.cos(z * 2.6) +
      0.025 * Math.cos(x * 5.2 - z * 4.1);
    vPos.setXYZ(i, x * 2.45 * wobble, y * 1.95 * wobble, z * 1.5 * wobble);
  }
  vacGeo.computeVertexNormals();
  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0x3f7e8e,
    roughness: 0.26,
    metalness: 0.02,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.65,
    clearcoatRoughness: 0.24,
    bumpMap: organicBump,
    bumpScale: 0.02,
    emissive: 0x163945,
    emissiveIntensity: 0.2,
  });
  shellMaterials.push(vacMat);
  const vacMesh = new THREE.Mesh(vacGeo, vacMat);
  vacMesh.position.set(1.35, 0.25, -0.75);
  vacGroup.add(vacMesh);
  tagTree(vacGroup, 'central-vacuole');

  // 5. Realistic Cutaway Chloroplasts
  const chloroGroup = registerPart(root, groups, basePositions, 'chloroplasts');
  const chloroSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
    { pos: [-2.6, 2.0, 0.35], rot: [0.85, 0.3, -0.15], scale: 0.72 },
    { pos: [0.4, 2.25, 0.45], rot: [0.9, -0.2, 0.1], scale: 0.68 },
    { pos: [3.3, 1.85, 0.25], rot: [0.82, -0.55, 0.2], scale: 0.68 },
    { pos: [3.65, -0.85, 0.4], rot: [0.75, -0.65, -0.25], scale: 0.65 },
    { pos: [1.5, -2.25, 0.45], rot: [0.72, 0.25, 0.15], scale: 0.68 },
    { pos: [-3.5, 0.65, 0.15], rot: [0.85, 0.55, 0.1], scale: 0.62 },
  ];
  for (const spec of chloroSpecs) {
    const c = makeChloroplast(organicBump);
    c.position.set(...spec.pos);
    c.rotation.set(...spec.rot);
    c.scale.setScalar(spec.scale);
    chloroGroup.add(c);
  }
  tagTree(chloroGroup, 'chloroplasts');

  // 6. Realistic Cutaway Nucleus (deep slate-plum envelope + chromatin threads + dark nucleolus)
  const nucGroup = registerPart(root, groups, basePositions, 'nucleus');
  const nucCenter = new THREE.Vector3(-2.35, -0.9, 0.05);

  const nucShell = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 36, 28, Math.PI * 0.55, Math.PI * 1.45),
    new THREE.MeshPhysicalMaterial({
      color: 0x4b426b,
      roughness: 0.52,
      clearcoat: 0.22,
      bumpMap: organicBump,
      bumpScale: 0.035,
      side: THREE.DoubleSide,
    })
  );
  nucShell.position.copy(nucCenter);
  nucShell.rotation.set(0.15, -0.35, 0);
  nucGroup.add(nucShell);

  const nucInner = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 28, 22, Math.PI * 0.55, Math.PI * 1.45),
    new THREE.MeshStandardMaterial({
      color: 0x766c96,
      roughness: 0.78,
      bumpMap: organicBump,
      bumpScale: 0.025,
      side: THREE.BackSide,
    })
  );
  nucInner.position.copy(nucCenter);
  nucInner.rotation.set(0.15, -0.35, 0);
  nucGroup.add(nucInner);

  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0x261e42,
      roughness: 0.52,
      bumpMap: organicBump,
      bumpScale: 0.03,
    })
  );
  nucleolus.position.set(nucCenter.x + 0.05, nucCenter.y + 0.04, nucCenter.z + 0.15);
  nucGroup.add(nucleolus);

  const nPoreGeo = new THREE.TorusGeometry(0.088, 0.028, 8, 14);
  const nPoreMat = new THREE.MeshStandardMaterial({ color: 0x8e83b0, roughness: 0.55 });
  for (let i = 0; i < 14; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    if (dir.z > 0.4 && dir.x > -0.2) continue;
    const p = new THREE.Mesh(nPoreGeo, nPoreMat);
    p.position.copy(dir.clone().multiplyScalar(1.19)).add(nucCenter);
    p.lookAt(dir.clone().multiplyScalar(3).add(nucCenter));
    nucGroup.add(p);
  }
  tagTree(nucGroup, 'nucleus');

  // 7. Realistic Rough ER (dusty plum-mauve ribbed cisternae)
  const erGroup = registerPart(root, groups, basePositions, 'rough-er');
  const erMat = new THREE.MeshPhysicalMaterial({
    color: 0x6f4668,
    roughness: 0.58,
    bumpMap: organicBump,
    bumpScale: 0.025,
    clearcoat: 0.15,
  });
  const erDotGeo = new THREE.SphereGeometry(0.046, 8, 6);
  const erDotMat = new THREE.MeshStandardMaterial({ color: 0x3b2236, roughness: 0.72 });
  for (let i = 0; i < 3; i++) {
    const rad = 1.48 + i * 0.25;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.092, 10, 28, Math.PI * 0.68), erMat);
    arc.position.set(nucCenter.x - 0.12, nucCenter.y, nucCenter.z - 0.15);
    arc.rotation.set(0.18 * (i - 1), -0.25, Math.PI * 0.68);
    erGroup.add(arc);
    for (let j = 0; j < 7; j++) {
      const ang = (j / 6) * Math.PI * 0.64;
      const dot = new THREE.Mesh(erDotGeo, erDotMat);
      dot.position.set(Math.cos(ang) * (rad + 0.09), Math.sin(ang) * (rad + 0.09), 0.06);
      arc.add(dot);
    }
  }
  tagTree(erGroup, 'rough-er');

  // 8. Realistic Golgi Apparatus (warm ochre-amber cisternae)
  const golgiGroup = registerPart(root, groups, basePositions, 'golgi');
  const golgiCenter = new THREE.Vector3(-0.75, -2.15, 0.55);
  const golgiMat = new THREE.MeshPhysicalMaterial({
    color: 0xb57d36,
    roughness: 0.52,
    bumpMap: organicBump,
    bumpScale: 0.025,
    clearcoat: 0.22,
  });
  for (let i = 0; i < 5; i++) {
    const r = 0.58 - Math.abs(i - 2) * 0.07;
    const sac = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.076, 12, 26, Math.PI * 0.85),
      golgiMat
    );
    sac.position.set(golgiCenter.x, golgiCenter.y + (i - 2) * 0.19, golgiCenter.z - i * 0.04);
    sac.rotation.set(0.7, 0.15, Math.PI * 0.08);
    golgiGroup.add(sac);
  }
  const vesGeo = new THREE.SphereGeometry(0.095, 14, 12);
  const vesMat = new THREE.MeshPhysicalMaterial({ color: 0xc9964f, roughness: 0.48, clearcoat: 0.3 });
  const vesOffsets: [number, number, number][] = [
    [0.65, 0.28, 0.22],
    [0.52, -0.32, 0.35],
    [-0.6, 0.3, 0.18],
    [0.18, 0.58, 0.15],
  ];
  for (const [vx, vy, vz] of vesOffsets) {
    const v = new THREE.Mesh(vesGeo, vesMat);
    v.position.set(golgiCenter.x + vx, golgiCenter.y + vy, golgiCenter.z + vz);
    golgiGroup.add(v);
  }
  tagTree(golgiGroup, 'golgi');

  // 9. Realistic Mitochondria (deep burgundy-terracotta)
  const mitoGroup = registerPart(root, groups, basePositions, 'mitochondria');
  const mitoSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
    { pos: [3.2, -2.1, 0.55], rot: [0.88, -0.25, 0.3], scale: 0.72 },
    { pos: [-1.15, 2.25, 0.2], rot: [0.85, 0.35, -0.25], scale: 0.62 },
    { pos: [-3.55, -2.35, 0.35], rot: [0.82, 0.45, 0.2], scale: 0.58 },
  ];
  for (const spec of mitoSpecs) {
    const m = makeMitochondrion(organicBump);
    m.position.set(...spec.pos);
    m.rotation.set(...spec.rot);
    m.scale.setScalar(spec.scale);
    mitoGroup.add(m);
  }
  tagTree(mitoGroup, 'mitochondria');

  // 10. Peroxisomes (muted sea-slate organic vesicles)
  const peroxGroup = registerPart(root, groups, basePositions, 'peroxisomes');
  const peroxOuterGeo = new THREE.SphereGeometry(0.24, 20, 16);
  const peroxOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c6b69,
    roughness: 0.48,
    bumpMap: organicBump,
    bumpScale: 0.025,
    clearcoat: 0.25,
  });
  const peroxCoords: [number, number, number][] = [
    [2.35, 1.95, 0.5],
    [-1.4, 0.95, 0.55],
    [3.85, 0.55, 0.45],
    [0.35, -2.35, 0.65],
  ];
  for (const [px, py, pz] of peroxCoords) {
    const p = new THREE.Mesh(peroxOuterGeo, peroxOuterMat);
    p.position.set(px, py, pz);
    peroxGroup.add(p);
  }
  tagTree(peroxGroup, 'peroxisomes');

  // 11. Ribosomes (subtle muted dusty-rose beads in peripheral cytoplasm)
  const riboGroup = registerPart(root, groups, basePositions, 'ribosomes');
  const riboGeo = new THREE.SphereGeometry(0.062, 10, 8);
  const riboMat = new THREE.MeshStandardMaterial({ color: 0x7c3f58, roughness: 0.68 });
  const riboCoords: [number, number, number][] = [
    [-3.8, 1.65, 0.2], [-3.3, 1.45, 0.35], [-1.9, 1.75, 0.25], [-0.4, 2.35, 0.15],
    [1.4, 2.3, 0.2], [2.75, 2.45, 0.15], [4.1, 1.4, 0.25], [4.2, -0.1, 0.3],
    [4.05, -1.55, 0.25], [2.5, -2.4, 0.3], [0.9, -2.55, 0.25], [-2.1, -2.45, 0.35],
    [-4.1, -1.45, 0.3], [-4.25, -0.25, 0.25], [-1.35, 0.35, 0.5], [-3.9, 0.2, 0.35],
    [-0.25, 1.55, 0.55], [2.95, 1.2, 0.45],
  ];
  const riboInst = new THREE.InstancedMesh(riboGeo, riboMat, riboCoords.length);
  const dummy = new THREE.Object3D();
  riboCoords.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.15);
    dummy.updateMatrix();
    riboInst.setMatrixAt(i, dummy.matrix);
  });
  riboInst.instanceMatrix.needsUpdate = true;
  riboGroup.add(riboInst);
  tagTree(riboGroup, 'ribosomes');

  const animate = (elapsed: number) => {
    chloroGroup.position.y = basePositions.get('chloroplasts')!.y + Math.sin(elapsed * 0.55) * 0.035;
    mitoGroup.position.y = basePositions.get('mitochondria')!.y + Math.sin(elapsed * 0.72 + 1.1) * 0.03;
    peroxGroup.position.y = basePositions.get('peroxisomes')!.y + Math.sin(elapsed * 0.9 + 2.2) * 0.035;
  };

  const dispose = () => {
    extraTextures.forEach((t) => t.dispose());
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
