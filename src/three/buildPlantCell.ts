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

function makeRoundedHexShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Rich sculpted cutaway chloroplast with emerald outer bowl, bright stroma face, and stacked grana */
function makeChloroplast(): THREE.Group {
  const g = new THREE.Group();

  // Solid outer emerald-green lens (lower/back shell)
  const shellGeo = new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52);
  shellGeo.scale(1.22, 0.72, 0.74);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(shellGeo, shellMat));

  // Cutaway stroma flat top oval
  const stromaGeo = new THREE.CircleGeometry(1, 28);
  stromaGeo.rotateX(-Math.PI / 2);
  stromaGeo.scale(1.16, 1, 0.7);
  const stromaMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    roughness: 0.58,
    emissive: 0x14532d,
    emissiveIntensity: 0.22,
  });
  const stroma = new THREE.Mesh(stromaGeo, stromaMat);
  stroma.position.y = 0.02;
  g.add(stroma);

  // Dark double-membrane rim ring
  const rimGeo = new THREE.TorusGeometry(1, 0.055, 10, 32);
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.scale(1.18, 1, 0.71);
  const rim = new THREE.Mesh(
    rimGeo,
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.4 })
  );
  rim.position.y = 0.025;
  g.add(rim);

  // Stacked grana thylakoid columns sitting cleanly on the stroma surface
  const discGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.06, 18);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.4,
    emissive: 0x052e16,
    emissiveIntensity: 0.2,
  });
  const stacks: { x: number; z: number; count: number }[] = [
    { x: -0.62, z: -0.05, count: 4 },
    { x: -0.18, z: 0.16, count: 5 },
    { x: 0.24, z: -0.14, count: 4 },
    { x: 0.62, z: 0.08, count: 3 },
  ];
  for (const st of stacks) {
    for (let i = 0; i < st.count; i++) {
      const d = new THREE.Mesh(discGeo, discMat);
      d.position.set(st.x, 0.06 + i * 0.068, st.z);
      g.add(d);
    }
  }

  // Flat stroma lamellae bridges
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.07), bridgeMat);
  b1.position.set(-0.4, 0.15, 0.05);
  b1.rotation.y = -0.45;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.07), bridgeMat);
  b2.position.set(0.03, 0.18, 0.02);
  b2.rotation.y = 0.62;
  g.add(b2);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.025, 0.07), bridgeMat);
  b3.position.set(0.44, 0.12, -0.03);
  b3.rotation.y = -0.5;
  g.add(b3);

  return g;
}

/** Rich cutaway mitochondrion with deep crimson shell, warm matrix face, and zig-zag cristae */
function makeMitochondrion(): THREE.Group {
  const g = new THREE.Group();

  // Lower solid capsule body (cutaway along Y=0)
  const outerGeo = new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  outerGeo.scale(1.15, 0.62, 0.58);
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.5,
    side: THREE.DoubleSide,
  });
  g.add(new THREE.Mesh(outerGeo, outerMat));

  // Warm orange-rose matrix flat cutaway face
  const matrixGeo = new THREE.CircleGeometry(1, 28);
  matrixGeo.rotateX(-Math.PI / 2);
  matrixGeo.scale(1.09, 1, 0.54);
  const matrix = new THREE.Mesh(
    matrixGeo,
    new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.55 })
  );
  matrix.position.y = 0.015;
  g.add(matrix);

  // Outer rim collar
  const rimGeo = new THREE.TorusGeometry(1, 0.055, 10, 32);
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.scale(1.12, 1, 0.56);
  g.add(
    new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.42 }))
  );

  // Crisp zig-zag cristae ridges on the cutaway face
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector3((t - 0.5) * 1.75, 0.065, i % 2 === 0 ? 0.3 : -0.3));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
  const cristae = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.065, 10, false),
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.4,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.2,
    })
  );
  g.add(cristae);

  return g;
}

export function buildPlantCell(): BuiltGenericCell {
  const root = new THREE.Group();
  const groups = new Map<string, THREE.Group>();
  const basePositions = new Map<string, THREE.Vector3>();
  const shellMaterials: THREE.MeshPhysicalMaterial[] = [];

  // 1. Thick Rounded Sculpted Cellulose Cell Wall (open front cutaway tray — NO milky front glass!)
  const wallGroup = registerPart(root, groups, basePositions, 'cell-wall');
  const outerW = 10.6;
  const outerH = 7.2;
  const innerW = 9.45;
  const innerH = 6.05;
  const depth = 4.6;

  // Hollow extruded rounded-rectangle frame (gives thick beveled cellulose walls all around)
  const wallShape = makeRoundedHexShape(outerW, outerH, 1.15);
  const holePath = makeRoundedHexShape(innerW, innerH, 0.78);
  wallShape.holes.push(holePath);

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 4,
    curveSegments: 16,
  });
  wallGeo.translate(0, 0, -depth / 2 - 0.5);

  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c7c2c,
    roughness: 0.65,
    metalness: 0.02,
    clearcoat: 0.18,
  });
  // Solid botanical wall — stays rich and crisp while cutaway controls the back/rim emphasis
  const wallRimMesh = new THREE.Mesh(wallGeo, wallMat);
  wallGroup.add(wallRimMesh);

  // Solid back cellulose plate so interior organelles have a rich contrasting stage
  const backGeo = new THREE.ExtrudeGeometry(makeRoundedHexShape(outerW, outerH, 1.15), {
    depth: 0.35,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 16,
  });
  backGeo.translate(0, 0, -depth / 2 - 0.82);
  const backWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b6824,
    roughness: 0.7,
    metalness: 0.02,
  });
  wallGroup.add(new THREE.Mesh(backGeo, backWallMat));
  tagTree(wallGroup, 'cell-wall');

  // 2. Inner Plasma Membrane (warm creamy chartreuse lining inside the cell wall tray)
  const memGroup = registerPart(root, groups, basePositions, 'plasma-membrane');
  const memShape = makeRoundedHexShape(innerW, innerH, 0.78);
  const memHole = makeRoundedHexShape(innerW - 0.24, innerH - 0.24, 0.65);
  memShape.holes.push(memHole);
  const memGeo = new THREE.ExtrudeGeometry(memShape, {
    depth: depth - 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 14,
  });
  memGeo.translate(0, 0, -depth / 2 - 0.42);
  const memMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9f99d,
    roughness: 0.42,
    clearcoat: 0.35,
  });
  memGroup.add(new THREE.Mesh(memGeo, memMat));

  // Soft sage inner cytoplasm floor behind all organelles (high contrast, NO milky front veil)
  const cytoBackGeo = new THREE.ExtrudeGeometry(makeRoundedHexShape(innerW - 0.16, innerH - 0.16, 0.68), {
    depth: 0.18,
    bevelEnabled: false,
    curveSegments: 14,
  });
  cytoBackGeo.translate(0, 0, -depth / 2 - 0.45);
  const cytoBackMat = new THREE.MeshStandardMaterial({
    color: 0xdfebd0,
    roughness: 0.82,
    metalness: 0.0,
  });
  memGroup.add(new THREE.Mesh(cytoBackGeo, cytoBackMat));
  tagTree(memGroup, 'plasma-membrane');

  // 3. Plasmodesmata (golden recessed pore rings flush on left & right outer walls)
  const plasmoGroup = registerPart(root, groups, basePositions, 'plasmodesmata');
  const poreOuterGeo = new THREE.TorusGeometry(0.24, 0.07, 10, 18);
  poreOuterGeo.rotateY(Math.PI / 2);
  const poreInnerGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.62, 14);
  poreInnerGeo.rotateZ(Math.PI / 2);
  const poreRimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.15,
  });
  const poreCoreMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.7,
  });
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

  // 4. Prominent Turgid Central Vacuole (rich aqua-blue glossy sac dominating right-center)
  const vacGroup = registerPart(root, groups, basePositions, 'central-vacuole');
  const vacGeo = new THREE.SphereGeometry(1, 44, 34);
  const vPos = vacGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const y = vPos.getY(i);
    const z = vPos.getZ(i);
    const wobble = 1 + 0.055 * Math.sin(x * 3.0 + y * 2.2) * Math.cos(z * 2.6);
    vPos.setXYZ(i, x * 2.45 * wobble, y * 1.95 * wobble, z * 1.5 * wobble);
  }
  vacGeo.computeVertexNormals();
  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.02,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    emissive: 0x075985,
    emissiveIntensity: 0.25,
  });
  shellMaterials.push(vacMat);
  const vacMesh = new THREE.Mesh(vacGeo, vacMat);
  vacMesh.position.set(1.35, 0.25, -0.75);
  vacGroup.add(vacMesh);
  tagTree(vacGroup, 'central-vacuole');

  // 5. Sculpted Cutaway Chloroplasts (6 rich emerald bowls with visible grana stacks)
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
    const c = makeChloroplast();
    c.position.set(...spec.pos);
    c.rotation.set(...spec.rot);
    c.scale.setScalar(spec.scale);
    chloroGroup.add(c);
  }
  tagTree(chloroGroup, 'chloroplasts');

  // 6. Sculpted Cutaway Nucleus (deep indigo-violet envelope + glowing nucleolus inside — NO ER intersection!)
  const nucGroup = registerPart(root, groups, basePositions, 'nucleus');
  const nucCenter = new THREE.Vector3(-2.35, -0.9, 0.05);

  // Outer nuclear envelope with clean front cutaway opening
  const nucShellGeo = new THREE.SphereGeometry(1.18, 36, 28, Math.PI * 0.55, Math.PI * 1.45);
  const nucShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x4f46e5,
    roughness: 0.36,
    metalness: 0.05,
    clearcoat: 0.5,
    side: THREE.DoubleSide,
  });
  const nucShell = new THREE.Mesh(nucShellGeo, nucShellMat);
  nucShell.position.copy(nucCenter);
  nucShell.rotation.set(0.15, -0.35, 0);
  nucGroup.add(nucShell);

  // Soft indigo inner nucleoplasm (back cavity, radius smaller so nucleolus sits prominently inside)
  const nucInner = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 28, 22, Math.PI * 0.55, Math.PI * 1.45),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      roughness: 0.6,
      side: THREE.BackSide,
    })
  );
  nucInner.position.copy(nucCenter);
  nucInner.rotation.set(0.15, -0.35, 0);
  nucGroup.add(nucInner);

  // Prominent glowing dark-indigo nucleolus clearly visible in the cutaway opening
  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.32,
      emissive: 0x3730a3,
      emissiveIntensity: 0.35,
    })
  );
  nucleolus.position.set(nucCenter.x + 0.05, nucCenter.y + 0.04, nucCenter.z + 0.15);
  nucGroup.add(nucleolus);

  // Nuclear pore rings dotted cleanly on the visible outer shell
  const nPoreGeo = new THREE.TorusGeometry(0.09, 0.028, 8, 14);
  const nPoreMat = new THREE.MeshStandardMaterial({ color: 0xa5b4fc, roughness: 0.35 });
  for (let i = 0; i < 14; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    if (dir.z > 0.45 && dir.x > -0.1) continue; // keep cutaway window clean
    const p = new THREE.Mesh(nPoreGeo, nPoreMat);
    p.position.copy(dir.clone().multiplyScalar(1.19)).add(nucCenter);
    p.lookAt(dir.clone().multiplyScalar(3).add(nucCenter));
    nucGroup.add(p);
  }
  tagTree(nucGroup, 'nucleus');

  // 7. Rough ER (sculpted wavy purple cisternae strictly wrapping the LEFT/BACK side of the nucleus — ZERO clipping!)
  const erGroup = registerPart(root, groups, basePositions, 'rough-er');
  const erMat = new THREE.MeshPhysicalMaterial({
    color: 0x9333ea,
    roughness: 0.42,
    clearcoat: 0.3,
  });
  const erDotGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const erDotMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.6 });
  for (let i = 0; i < 3; i++) {
    const rad = 1.48 + i * 0.25;
    const arcGeo = new THREE.TorusGeometry(rad, 0.095, 10, 28, Math.PI * 0.68);
    const arc = new THREE.Mesh(arcGeo, erMat);
    arc.position.set(nucCenter.x - 0.12, nucCenter.y, nucCenter.z - 0.15);
    arc.rotation.set(0.18 * (i - 1), -0.25, Math.PI * 0.68);
    erGroup.add(arc);

    // Studded ribosomes along the ER ridge
    for (let j = 0; j < 7; j++) {
      const ang = (j / 6) * Math.PI * 0.64;
      const dot = new THREE.Mesh(erDotGeo, erDotMat);
      dot.position.set(Math.cos(ang) * (rad + 0.09), Math.sin(ang) * (rad + 0.09), 0.06);
      arc.add(dot);
    }
  }
  tagTree(erGroup, 'rough-er');

  // 8. Sculpted Golgi Apparatus (curved kidney cisternae + budding secretory vesicles)
  const golgiGroup = registerPart(root, groups, basePositions, 'golgi');
  const golgiCenter = new THREE.Vector3(-0.75, -2.15, 0.55);
  const golgiMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.36,
    clearcoat: 0.45,
  });
  for (let i = 0; i < 5; i++) {
    const r = 0.58 - Math.abs(i - 2) * 0.07;
    const sac = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.078, 12, 26, Math.PI * 0.85),
      golgiMat
    );
    sac.position.set(golgiCenter.x, golgiCenter.y + (i - 2) * 0.19, golgiCenter.z - i * 0.04);
    sac.rotation.set(0.7, 0.15, Math.PI * 0.08);
    golgiGroup.add(sac);
  }
  // Budding golden vesicles around trans face
  const vesGeo = new THREE.SphereGeometry(0.1, 14, 12);
  const vesMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.3, clearcoat: 0.6 });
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

  // 9. Sculpted Cutaway Mitochondria (3 bold crimson-terracotta with visible cristae)
  const mitoGroup = registerPart(root, groups, basePositions, 'mitochondria');
  const mitoSpecs: { pos: [number, number, number]; rot: [number, number, number]; scale: number }[] = [
    { pos: [3.2, -2.1, 0.55], rot: [0.88, -0.25, 0.3], scale: 0.72 },
    { pos: [-1.15, 2.25, 0.2], rot: [0.85, 0.35, -0.25], scale: 0.62 },
    { pos: [-3.55, -2.35, 0.35], rot: [0.82, 0.45, 0.2], scale: 0.58 },
  ];
  for (const spec of mitoSpecs) {
    const m = makeMitochondrion();
    m.position.set(...spec.pos);
    m.rotation.set(...spec.rot);
    m.scale.setScalar(spec.scale);
    mitoGroup.add(m);
  }
  tagTree(mitoGroup, 'mitochondria');

  // 10. Peroxisomes (cleanly spaced teal spheres with subtle inner core)
  const peroxGroup = registerPart(root, groups, basePositions, 'peroxisomes');
  const peroxOuterGeo = new THREE.SphereGeometry(0.24, 20, 16);
  const peroxOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d9488,
    roughness: 0.28,
    clearcoat: 0.6,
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

  // 11. Ribosomes (neatly placed outside the central vacuole in the peripheral cytoplasm)
  const riboGroup = registerPart(root, groups, basePositions, 'ribosomes');
  const riboGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const riboMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.45 });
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
