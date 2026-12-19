import * as THREE from 'three';
import { ORGANELLE_SUBPARTS } from '../data/organelleSubparts';

export interface BuiltOrganelleDetail {
  root: THREE.Group;
  subpartGroups: Map<string, THREE.Group>;
  subpartMaterials: Map<
    string,
    { mat: THREE.MeshStandardMaterial; isOuter: boolean; baseOpacity: number }[]
  >;
  dispose: () => void;
}

function organicDisplace(geo: THREE.BufferGeometry, amp: number, freq = 2.2) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * freq) * Math.cos(v.y * freq) * Math.sin(v.z * freq) +
      0.5 * Math.cos(v.x * freq * 1.6 + v.z * 1.4) +
      0.25 * Math.sin(v.y * freq * 2.7 - v.x * 1.9);
    dir.copy(v).normalize();
    v.addScaledVector(dir, n * amp);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

function createOrganicMaps(): { bump: THREE.DataTexture; roughness: THREE.DataTexture } {
  const size = 256;
  const bumpData = new Uint8Array(size * size);
  const roughData = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fbm =
        Math.sin(x * 0.14) * Math.cos(y * 0.14) * 42 +
        Math.sin(x * 0.37 + y * 0.29) * 26 +
        Math.cos(x * 0.83 - y * 0.71) * 16 +
        Math.sin(x * 1.6 + y * 1.4) * 8;
      bumpData[y * size + x] = Math.max(0, Math.min(255, 128 + fbm));
      roughData[y * size + x] = Math.max(85, Math.min(235, 155 + fbm * 0.65));
    }
  }
  const bump = new THREE.DataTexture(bumpData, size, size, THREE.RedFormat);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  bump.needsUpdate = true;

  const roughness = new THREE.DataTexture(roughData, size, size, THREE.RedFormat);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(3, 3);
  roughness.needsUpdate = true;

  return { bump, roughness };
}

export function buildOrganelleDetail(
  organelleId: string,
  externalMitoScene?: THREE.Object3D | null,
  externalMembraneScene?: THREE.Object3D | null,
  externalDnaScene?: THREE.Object3D | null
): BuiltOrganelleDetail {
  const root = new THREE.Group();
  const subpartGroups = new Map<string, THREE.Group>();
  const subpartMaterials = new Map<
    string,
    { mat: THREE.MeshStandardMaterial; isOuter: boolean; baseOpacity: number }[]
  >();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const { bump: bumpTex, roughness: roughTex } = createOrganicMaps();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (
    color: string,
    opts?: {
      roughness?: number;
      metalness?: number;
      opacity?: number;
      transparent?: boolean;
      doubleSide?: boolean;
      bumpScale?: number;
      clearcoat?: number;
      sheen?: number;
    }
  ) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: opts?.roughness ?? 0.48,
      metalness: opts?.metalness ?? 0.03,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
      side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      bumpMap: bumpTex,
      bumpScale: opts?.bumpScale ?? 0.065,
      roughnessMap: roughTex,
      clearcoat: opts?.clearcoat ?? 0.25,
      clearcoatRoughness: 0.35,
      sheen: opts?.sheen ?? 0.2,
      sheenColor: new THREE.Color('#fffbeb'),
    });
    materials.push(m);
    return m;
  };

  const subpartDefs = ORGANELLE_SUBPARTS[organelleId] ?? [];
  const getPart = (id: string): THREE.Group => {
    let g = subpartGroups.get(id);
    if (!g) {
      g = new THREE.Group();
      g.name = id;
      const def = subpartDefs.find((d) => d.id === id);
      g.userData.subpartId = id;
      g.userData.explodeOffset = new THREE.Vector3(...(def?.explodeOffset ?? [0, 0, 0]));
      g.userData.isOuterShell = Boolean(def?.isOuterShell);
      subpartGroups.set(id, g);
      root.add(g);
    }
    return g;
  };

  // ── 1. RIBOSOMES (Cryo-EM molecular-surface style 60S + 40S + mRNA + tRNA) ─
  if (organelleId === 'ribosomes') {
    const large = getPart('large-subunit');
    const lobeGeo = trackGeo(new THREE.SphereGeometry(0.42, 20, 16));
    organicDisplace(lobeGeo, 0.06, 4.2);
    const largeMat = makeMat('#b9384f', { roughness: 0.52, clearcoat: 0.18 });
    const largeAltMat = makeMat('#9f2d42', { roughness: 0.55, clearcoat: 0.15 });

    // Pack 36 molecular domains into the 60S crown + central protuberance + stalks
    const golden = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < 36; i++) {
      const th = (2 * Math.PI * i) / golden;
      const ph = Math.acos(1 - (2 * (i + 0.5)) / 36);
      const r = 0.72 + (i % 4) * 0.18;
      const m = new THREE.Mesh(lobeGeo, i % 3 === 0 ? largeAltMat : largeMat);
      m.position.set(
        Math.sin(ph) * Math.cos(th) * r * 1.25,
        0.9 + Math.cos(ph) * r * 0.85,
        Math.sin(ph) * Math.sin(th) * r * 0.95
      );
      m.scale.setScalar(0.85 + (i % 5) * 0.12);
      large.add(m);
    }
    // Central protuberance & L1/P stalks
    const prot = new THREE.Mesh(lobeGeo, largeAltMat);
    prot.position.set(0.05, 1.95, 0.15);
    prot.scale.set(1.2, 1.3, 1.1);
    large.add(prot);

    const small = getPart('small-subunit');
    const smallMat = makeMat('#c96b3b', { roughness: 0.5, clearcoat: 0.2 });
    const smallAltMat = makeMat('#a8552a', { roughness: 0.54, clearcoat: 0.15 });
    for (let i = 0; i < 24; i++) {
      const th = (2 * Math.PI * i) / golden;
      const ph = Math.acos(1 - (2 * (i + 0.5)) / 24);
      const r = 0.55 + (i % 3) * 0.14;
      const m = new THREE.Mesh(lobeGeo, i % 2 === 0 ? smallMat : smallAltMat);
      m.position.set(
        0.15 + Math.sin(ph) * Math.cos(th) * r * 1.35,
        -0.82 + Math.cos(ph) * r * 0.68,
        0.1 + Math.sin(ph) * Math.sin(th) * r * 0.9
      );
      m.scale.setScalar(0.72 + (i % 4) * 0.1);
      small.add(m);
    }

    const mrna = getPart('mrna-strand');
    const mrnaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, -0.95, 0.75),
      new THREE.Vector3(-1.1, -0.25, 0.52),
      new THREE.Vector3(0, -0.1, 0.45),
      new THREE.Vector3(1.2, -0.25, 0.5),
      new THREE.Vector3(2.6, -0.75, 0.2),
    ]);
    mrna.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(mrnaCurve, 48, 0.085, 12, false)),
        makeMat('#d97706', { roughness: 0.38 })
      )
    );
    // Nucleotide codon ticks along mRNA
    const tickGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6));
    const tickMat = makeMat('#fde68a', { roughness: 0.4 });
    for (let i = 1; i < 18; i++) {
      const pt = mrnaCurve.getPoint(i / 18);
      const t = new THREE.Mesh(tickGeo, tickMat);
      t.position.copy(pt).add(new THREE.Vector3(0, 0.09, 0));
      mrna.add(t);
    }

    const trna = getPart('trna-sites');
    const trnaMat = makeMat('#0f766e', { roughness: 0.36 });
    [-0.55, 0.12, 0.8].forEach((x) => {
      const lCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, -0.22, 0.35),
        new THREE.Vector3(x, 0.28, 0.25),
        new THREE.Vector3(x + 0.22, 0.42, 0.1),
      ]);
      trna.add(
        new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(lCurve, 16, 0.085, 10, false)),
          trnaMat
        )
      );
    });

    const poly = getPart('polypeptide-chain');
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
    const beadMat = makeMat('#4f46e5', { roughness: 0.34 });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(beadGeo, beadMat);
      const t = i / 13;
      b.position.set(
        -0.15 + Math.sin(t * Math.PI * 3) * 0.3,
        1.65 + t * 1.65,
        -0.1 + Math.cos(t * Math.PI * 3) * 0.22
      );
      poly.add(b);
    }
  }

  // ── 2. MITOCHONDRIA (Grab3D CC0 model + Grab3D DNA + ATP Synthase) ─────────
  else if (organelleId === 'mitochondria') {
    const outer = getPart('outer-membrane');
    const cristae = getPart('cristae');
    const matrix = getPart('matrix');

    if (externalMitoScene) {
      const clone = externalMitoScene.clone(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 5.4 / (Math.max(size.x, size.y, size.z) || 1);
      clone.scale.setScalar(scale);
      clone.position.copy(center).multiplyScalar(-scale);
      cristae.add(clone);
    }

    const outerHalo = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(1.35, 2.5, 16, 28)),
      makeMat('#c2410c', { transparent: true, opacity: 0.14, doubleSide: true })
    );
    outerHalo.rotation.z = Math.PI / 2;
    outer.add(outerHalo);

    const matrixCore = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.85, 1.9, 12, 24)),
      makeMat('#fde68a', { transparent: true, opacity: 0.2, doubleSide: true })
    );
    matrixCore.rotation.z = Math.PI / 2;
    matrix.add(matrixCore);

    const mtdna = getPart('mtdna');
    const dnaMat = makeMat('#4f46e5', { roughness: 0.35 });
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.05, 12, 28)), dnaMat);
      ring.position.set(-0.9 + i * 1.8, 0.15, 0.25);
      ring.rotation.set(0.6, 0.4 * i, 0.2);
      mtdna.add(ring);
    }

    const atp = getPart('atp-synthase');
    const atpMat = makeMat('#059669', { roughness: 0.32 });
    const headGeo = trackGeo(new THREE.SphereGeometry(0.1, 12, 10));
    const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 8));
    [
      [0.4, 0.35, 0.35],
      [0.85, 0.28, 0.42],
      [1.2, 0.32, 0.22],
      [-0.3, 0.3, 0.4],
      [0.1, -0.25, 0.45],
    ].forEach((c) => {
      const grp = new THREE.Group();
      const h = new THREE.Mesh(headGeo, atpMat);
      h.position.y = 0.11;
      grp.add(new THREE.Mesh(stalkGeo, atpMat), h);
      grp.position.set(c[0], c[1], c[2]);
      atp.add(grp);
    });
  }

  // ── 3. NUCLEUS (Organic Envelope + Pores + Lamina + Grab3D DNA Chromatin) ─
  else if (organelleId === 'nucleus') {
    const env = getPart('nuclear-envelope');
    const envGeo = trackGeo(
      new THREE.SphereGeometry(2.35, 52, 40, Math.PI * 0.45, Math.PI * 1.55)
    );
    organicDisplace(envGeo, 0.04, 1.8);
    env.add(
      new THREE.Mesh(envGeo, makeMat('#4338ca', { doubleSide: true, roughness: 0.46 }))
    );

    const pores = getPart('nuclear-pores');
    const poreGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.045, 10, 18));
    const poreMat = makeMat('#a5b4fc', { roughness: 0.36 });
    const phiG = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < 28; i++) {
      const theta = (2 * Math.PI * i) / phiG;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 28);
      const p = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
      if (p.x > 0.25 && p.z > 0.2) continue;
      const mesh = new THREE.Mesh(poreGeo, poreMat);
      mesh.position.copy(p).multiplyScalar(2.36);
      mesh.lookAt(p.clone().multiplyScalar(4));
      pores.add(mesh);
    }

    const lamina = getPart('nuclear-lamina');
    lamina.add(
      new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(2.18, 2)),
        new THREE.MeshStandardMaterial({
          color: '#818cf8',
          wireframe: true,
          transparent: true,
          opacity: 0.38,
        })
      )
    );

    const chromatin = getPart('chromatin');
    if (externalDnaScene) {
      const dnaClone = externalDnaScene.clone(true);
      const dBox = new THREE.Box3().setFromObject(dnaClone);
      const dSize = dBox.getSize(new THREE.Vector3());
      const dCenter = dBox.getCenter(new THREE.Vector3());
      const dScale = 2.6 / (Math.max(dSize.x, dSize.y, dSize.z) || 1);
      dnaClone.scale.setScalar(dScale);
      dnaClone.position.copy(dCenter).multiplyScalar(-dScale).add(new THREE.Vector3(0.5, 0.2, 0.6));
      dnaClone.rotation.set(0.5, 0.4, 0.3);
      chromatin.add(dnaClone);
    } else {
      const chrMat = makeMat('#c7d2fe', { roughness: 0.42 });
      for (let i = 0; i < 6; i++) {
        const pts: THREE.Vector3[] = [];
        const a0 = (i / 6) * Math.PI * 2;
        for (let t = 0; t <= 16; t++) {
          const u = t / 16;
          const a = a0 + u * Math.PI * 2.4;
          const r = 1.05 + 0.65 * Math.sin(u * Math.PI * 3 + i);
          pts.push(
            new THREE.Vector3(Math.cos(a) * r, Math.sin(u * Math.PI * 2 + i) * 1.1, Math.sin(a) * r)
          );
        }
        chromatin.add(
          new THREE.Mesh(
            trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8, false)),
            chrMat
          )
        );
      }
    }

    const nucleolus = getPart('nucleolus');
    const nucGeo = trackGeo(new THREE.SphereGeometry(0.78, 36, 28));
    organicDisplace(nucGeo, 0.05, 3.6);
    nucleolus.add(new THREE.Mesh(nucGeo, makeMat('#1e1b4b', { roughness: 0.38 })));
  }

  // ── 4. ROUGH ER (Undulating curved cisternal sheets + docked ribosomes) ────
  else if (organelleId === 'rough-er') {
    const cist = getPart('rer-cisternae');
    const lumen = getPart('er-lumen');
    const ribos = getPart('bound-ribosomes');
    const translocons = getPart('translocons');

    const cistMat = makeMat('#0f766e', { doubleSide: true, roughness: 0.45 });
    const lumenMat = makeMat('#99f6e4', { transparent: true, opacity: 0.25, doubleSide: true });
    const riboGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
    organicDisplace(riboGeo, 0.018, 8);
    const riboMat = makeMat('#be123c', { roughness: 0.42 });
    const transGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 10));
    const transMat = makeMat('#d97706', { roughness: 0.36 });

    [1.3, 1.8, 2.3].forEach((radius, idx) => {
      const sheetGeo = trackGeo(
        new THREE.CylinderGeometry(radius, radius, 2.2 - idx * 0.2, 36, 6, true, -0.8, 1.6)
      );
      organicDisplace(sheetGeo, 0.08, 2.6);
      const sheet = new THREE.Mesh(sheetGeo, cistMat);
      sheet.rotation.z = 0.14 * (idx - 1);
      cist.add(sheet);

      const lumGeo = trackGeo(
        new THREE.CylinderGeometry(radius - 0.06, radius - 0.06, 2.0 - idx * 0.2, 24, 2, true, -0.75, 1.5)
      );
      const lum = new THREE.Mesh(lumGeo, lumenMat);
      lum.rotation.z = 0.14 * (idx - 1);
      lumen.add(lum);

      for (let r = 0; r < 10; r++) {
        const a = -0.65 + (r / 9) * 1.3;
        const y = ((r % 3) - 1) * 0.6;
        const rb = new THREE.Mesh(riboGeo, riboMat);
        rb.position.set(Math.sin(a) * (radius + 0.09), y, Math.cos(a) * (radius + 0.09));
        ribos.add(rb);

        const tr = new THREE.Mesh(transGeo, transMat);
        tr.position.set(Math.sin(a) * (radius + 0.02), y, Math.cos(a) * (radius + 0.02));
        tr.lookAt(Math.sin(a) * (radius + 2), y, Math.cos(a) * (radius + 2));
        tr.rotateX(Math.PI / 2);
        translocons.add(tr);
      }
    });
  }

  // ── 5. SMOOTH ER ──────────────────────────────────────────────────────────
  else if (organelleId === 'smooth-er') {
    const tubules = getPart('ser-tubules');
    const ca = getPart('ca-channels');
    const lipid = getPart('lipid-budding');

    const tubMat = makeMat('#0d9488', { roughness: 0.42 });
    const paths: [number, number, number][][] = [
      [[-2.2, 0.8, 0], [-1.0, 0.4, 0.6], [0.4, 0.9, -0.3], [1.9, 0.2, 0.5]],
      [[-1.8, -0.7, 0.4], [-0.4, -0.2, -0.5], [1.0, -0.8, 0.4], [2.1, -0.3, -0.2]],
      [[-0.8, 1.5, -0.3], [0, 0.1, 0.2], [0.7, -1.4, -0.2]],
    ];
    for (const pts of paths) {
      const geo = trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
          40,
          0.24,
          16,
          false
        )
      );
      organicDisplace(geo, 0.025, 3.0);
      tubules.add(new THREE.Mesh(geo, tubMat));
    }

    const caMat = makeMat('#d97706', { roughness: 0.35 });
    const caGeo = trackGeo(new THREE.TorusGeometry(0.15, 0.055, 10, 16));
    [
      [0.4, 1.05, -0.1],
      [1.4, 0.45, 0.35],
      [-0.4, -0.15, -0.25],
    ].forEach((p) => {
      const m = new THREE.Mesh(caGeo, caMat);
      m.position.set(p[0], p[1], p[2]);
      ca.add(m);
    });

    const lipMat = makeMat('#eab308', { roughness: 0.3 });
    const lipGeo = trackGeo(new THREE.SphereGeometry(0.28, 18, 14));
    organicDisplace(lipGeo, 0.02, 4.0);
    [
      [-1.5, -0.75, 0.5],
      [-0.9, 0.45, 0.7],
    ].forEach((p) => {
      const m = new THREE.Mesh(lipGeo, lipMat);
      m.position.set(p[0], p[1], p[2]);
      lipid.add(m);
    });
  }

  // ── 6. GOLGI APPARATUS ────────────────────────────────────────────────────
  else if (organelleId === 'golgi') {
    const cis = getPart('cis-golgi');
    const med = getPart('medial-cisternae');
    const trans = getPart('trans-golgi');
    const ves = getPart('transport-vesicles');

    const makeSac = (r: number, y: number, color: string) => {
      const geo = trackGeo(new THREE.TorusGeometry(r, 0.22, 18, 40, Math.PI * 0.9));
      organicDisplace(geo, 0.04, 2.5);
      const m = new THREE.Mesh(geo, makeMat(color, { roughness: 0.42 }));
      m.position.y = y;
      m.rotation.x = Math.PI / 2;
      m.rotation.z = -Math.PI * 0.45;
      m.scale.set(1.25, 0.9, 0.72);
      return m;
    };

    cis.add(makeSac(1.6, 1.2, '#d97706'));
    med.add(makeSac(1.85, 0.4, '#b45309'), makeSac(1.9, -0.4, '#92400e'));
    trans.add(makeSac(1.55, -1.2, '#78350f'));

    const vesGeo = trackGeo(new THREE.SphereGeometry(0.25, 18, 14));
    organicDisplace(vesGeo, 0.02, 5.0);
    const vesMat = makeMat('#be123c', { roughness: 0.38 });
    [
      [2.1, -0.9, 0.5],
      [2.3, -0.1, 0.2],
      [-2.1, 0.8, 0.4],
      [1.4, -1.7, 0.9],
    ].forEach((p) => {
      const v = new THREE.Mesh(vesGeo, vesMat);
      v.position.set(p[0], p[1], p[2]);
      ves.add(v);
    });
  }

  // ── 7. CENTROSOME & CENTRIOLES ────────────────────────────────────────────
  else if (organelleId === 'centrosome') {
    const mother = getPart('mother-centriole');
    const daughter = getPart('daughter-centriole');
    const cartwheel = getPart('cartwheel');
    const pcm = getPart('pcm');

    const rodGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.9, 10));
    const rodMat = makeMat('#b45309', { roughness: 0.38 });

    const buildBarrel = (target: THREE.Group, mat: THREE.Material) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        for (let t = 0; t < 3; t++) {
          const r = 0.58 + t * 0.08;
          const ang = a + t * 0.07;
          const rod = new THREE.Mesh(rodGeo, mat);
          rod.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
          target.add(rod);
        }
      }
    };

    const mGroup = new THREE.Group();
    buildBarrel(mGroup, rodMat);
    mGroup.position.set(-1.1, 0.2, 0);
    mother.add(mGroup);

    const dGroup = new THREE.Group();
    buildBarrel(dGroup, makeMat('#d97706', { roughness: 0.4 }));
    dGroup.rotation.z = Math.PI / 2;
    dGroup.position.set(1.1, -0.5, 0.3);
    daughter.add(dGroup);

    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.6, 12)),
      makeMat('#fde68a', { roughness: 0.35 })
    );
    hub.position.set(-1.1, 0.2, 0);
    cartwheel.add(hub);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6)),
        makeMat('#fef3c7')
      );
      spoke.position.set(-1.1 + Math.cos(a) * 0.28, 0.2, Math.sin(a) * 0.28);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a;
      cartwheel.add(spoke);
    }

    pcm.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.55, 32, 24)),
        makeMat('#fef3c7', { transparent: true, opacity: 0.16, doubleSide: true })
      )
    );
  }

  // ── 8. LYSOSOMES ──────────────────────────────────────────────────────────
  else if (organelleId === 'lysosomes') {
    const mem = getPart('lyso-membrane');
    const pumps = getPart('v-atpase');
    const core = getPart('hydrolases');

    const memGeo = trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.4, Math.PI * 1.6));
    organicDisplace(memGeo, 0.05, 2.5);
    mem.add(new THREE.Mesh(memGeo, makeMat('#15803d', { doubleSide: true, roughness: 0.42 })));

    const pumpGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12));
    const pumpMat = makeMat('#d97706', { roughness: 0.35 });
    [
      [0, 2.02, 0],
      [-1.7, 1.0, 0.3],
      [0.8, -1.75, 0.5],
    ].forEach((p) => {
      const v = new THREE.Vector3(p[0], p[1], p[2]).normalize();
      const m = new THREE.Mesh(pumpGeo, pumpMat);
      m.position.copy(v).multiplyScalar(2.02);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      pumps.add(m);
    });

    const enzGeo = trackGeo(new THREE.SphereGeometry(0.26, 16, 14));
    organicDisplace(enzGeo, 0.05, 6.0);
    const enzMat = makeMat('#86efac', { roughness: 0.45 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const e = new THREE.Mesh(enzGeo, enzMat);
      e.position.set(Math.cos(a) * 0.85, ((i % 3) - 1) * 0.55, Math.sin(a) * 0.85);
      core.add(e);
    }
  }

  // ── 9. PEROXISOMES ────────────────────────────────────────────────────────
  else if (organelleId === 'peroxisomes') {
    const mem = getPart('perox-membrane');
    const crystal = getPart('crystalline-core');
    const matrix = getPart('oxidase-matrix');

    const memGeo = trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.4, Math.PI * 1.6));
    organicDisplace(memGeo, 0.04, 2.6);
    mem.add(new THREE.Mesh(memGeo, makeMat('#4d7c0f', { doubleSide: true, roughness: 0.42 })));

    const crystMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.25, 1.25, 1.25)),
      makeMat('#ecfccb', { roughness: 0.28, metalness: 0.1 })
    );
    crystMesh.rotation.set(0.45, 0.65, 0.2);
    crystal.add(crystMesh);

    matrix.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.78, 28, 20)),
        makeMat('#bef264', { transparent: true, opacity: 0.24, doubleSide: true })
      )
    );
  }

  // ── 10. PLASMA MEMBRANE (Grab3D cell-membrane.glb) ────────────────────────
  else if (organelleId === 'plasma-membrane') {
    const bilayer = getPart('phospholipid-bilayer');
    const channels = getPart('protein-channels');
    const glyco = getPart('glycoproteins');

    if (externalMembraneScene) {
      const clone = externalMembraneScene.clone(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 5.6 / (Math.max(size.x, size.y, size.z) || 1);
      clone.scale.setScalar(scale);
      clone.position.copy(center).multiplyScalar(-scale);
      bilayer.add(clone);
    } else {
      bilayer.add(
        new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.8, 1.2, 2.8)),
          makeMat('#0369a1', { transparent: true, opacity: 0.5 })
        )
      );
    }

    const chGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 1.6, 16));
    const chMat = makeMat('#d97706', { roughness: 0.35 });
    const c1 = new THREE.Mesh(chGeo, chMat);
    c1.position.set(1.0, 0.2, 0.4);
    channels.add(c1);

    const glyGeo = trackGeo(new THREE.SphereGeometry(0.15, 12, 10));
    const glyMat = makeMat('#059669', { roughness: 0.35 });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Mesh(glyGeo, glyMat);
      g.position.set(-1.1 + i * 0.15, 0.9 + i * 0.28, 0.3);
      glyco.add(g);
    }
  }

  // ── 11. NUCLEOLUS ─────────────────────────────────────────────────────────
  else if (organelleId === 'nucleolus') {
    const fc = getPart('fibrillar-center');
    const dfc = getPart('dense-fibrillar');
    const gc = getPart('granular-component');

    const fcGeo = trackGeo(new THREE.SphereGeometry(0.65, 28, 22));
    organicDisplace(fcGeo, 0.05, 4.0);
    fc.add(new THREE.Mesh(fcGeo, makeMat('#e0e7ff')));
    dfc.add(
      new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.05, 0.26, 16, 36)),
        makeMat('#4f46e5', { roughness: 0.42 })
      )
    );
    const gcGeo = trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.45, Math.PI * 1.55));
    organicDisplace(gcGeo, 0.06, 2.8);
    gc.add(
      new THREE.Mesh(
        gcGeo,
        makeMat('#1e1b4b', { doubleSide: true, transparent: true, opacity: 0.85 })
      )
    );
  }

  // ── 12. NUCLEAR PORES ─────────────────────────────────────────────────────
  else if (organelleId === 'nuclear-pores') {
    const ring = getPart('cytoplasmic-ring');
    const spoke = getPart('spoke-scaffold');
    const fg = getPart('central-fg-channel');
    const basket = getPart('nuclear-basket');

    const rMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.5, 0.22, 16, 32)),
      makeMat('#6366f1', { roughness: 0.38 })
    );
    rMesh.rotation.x = Math.PI / 2;
    rMesh.position.y = 0.95;
    ring.add(rMesh);

    spoke.add(
      new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.65, 1.65, 1.1, 8, 1, true)),
        makeMat('#4338ca', { doubleSide: true, roughness: 0.42 })
      )
    );

    fg.add(
      new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 20)),
        makeMat('#c7d2fe', { transparent: true, opacity: 0.5 })
      )
    );

    const bMat = makeMat('#a5b4fc', { roughness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const strut = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8)),
        bMat
      );
      strut.position.set(Math.cos(a) * 1.0, -1.1, Math.sin(a) * 1.0);
      basket.add(strut);
    }
  }

  // ── 13. CYTOSKELETON ──────────────────────────────────────────────────────
  else if (organelleId === 'cytoskeleton') {
    const mt = getPart('microtubules');
    const inter = getPart('intermediate-filaments');
    const actin = getPart('actin-filaments');

    const mtMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 4.4, 16, 1, true)),
      makeMat('#0f766e', { doubleSide: true, roughness: 0.4 })
    );
    mtMesh.rotation.z = Math.PI / 2;
    mtMesh.position.y = 0.9;
    mt.add(mtMesh);

    const iCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.2, -0.4, 0.4),
      new THREE.Vector3(-0.6, -0.1, -0.3),
      new THREE.Vector3(0.9, -0.5, 0.3),
      new THREE.Vector3(2.2, -0.2, -0.2),
    ]);
    inter.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(iCurve, 32, 0.16, 10, false)),
        makeMat('#d97706', { roughness: 0.42 })
      )
    );

    const aCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.2, -1.2, -0.2),
      new THREE.Vector3(-0.8, -0.9, 0.5),
      new THREE.Vector3(0.8, -1.3, -0.4),
      new THREE.Vector3(2.2, -1.0, 0.3),
    ]);
    actin.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(aCurve, 32, 0.09, 8, false)),
        makeMat('#be123c', { roughness: 0.38 })
      )
    );
  }

  // ── 14. CYTOPLASM ─────────────────────────────────────────────────────────
  else {
    const matrix = getPart('cytosol-matrix');
    const enzymes = getPart('enzyme-complexes');
    const ves = getPart('cytosolic-vesicles');

    matrix.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.3, 36, 28)),
        makeMat('#bae6fd', { transparent: true, opacity: 0.18, doubleSide: true })
      )
    );
    const eGeo = trackGeo(new THREE.SphereGeometry(0.28, 18, 14));
    organicDisplace(eGeo, 0.05, 5.0);
    const eMat = makeMat('#0f766e', { roughness: 0.4 });
    [
      [-1.0, 0.5, 0.6],
      [0.8, 0.8, -0.4],
      [-0.4, -0.7, 0.8],
    ].forEach((p) => {
      const m = new THREE.Mesh(eGeo, eMat);
      m.position.set(p[0], p[1], p[2]);
      enzymes.add(m);
    });

    const vGeo = trackGeo(new THREE.SphereGeometry(0.32, 18, 14));
    const vMat = makeMat('#d97706', { roughness: 0.35 });
    [
      [1.1, -0.5, 0.6],
      [-0.8, -0.2, -0.8],
    ].forEach((p) => {
      const m = new THREE.Mesh(vGeo, vMat);
      m.position.set(p[0], p[1], p[2]);
      ves.add(m);
    });
  }

  for (const [spId, group] of subpartGroups) {
    const isOuter = Boolean(group.userData.isOuterShell);
    const entries: { mat: THREE.MeshStandardMaterial; isOuter: boolean; baseOpacity: number }[] =
      [];
    group.traverse((child) => {
      child.userData.subpartId = spId;
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        entries.push({
          mat: child.material,
          isOuter,
          baseOpacity: child.material.opacity ?? 1,
        });
      }
    });
    subpartMaterials.set(spId, entries);
  }

  return {
    root,
    subpartGroups,
    subpartMaterials,
    dispose: () => {
      bumpTex.dispose();
      roughTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
