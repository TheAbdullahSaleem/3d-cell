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
      0.5 * Math.cos(v.x * freq * 1.6 + v.z * 1.4);
    dir.copy(v).normalize();
    v.addScaledVector(dir, n * amp);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

function createOrganicBump(): THREE.DataTexture {
  const data = new Uint8Array(128 * 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const v =
        128 +
        Math.sin(x * 0.35) * Math.cos(y * 0.35) * 40 +
        Math.sin(x * 0.9 + y * 0.7) * 24 +
        Math.cos(x * 1.7 - y * 1.3) * 14;
      data[y * 128 + x] = Math.max(0, Math.min(255, v));
    }
  }
  const tex = new THREE.DataTexture(data, 128, 128, THREE.RedFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export function buildOrganelleDetail(
  organelleId: string,
  externalMitoScene?: THREE.Object3D | null,
  externalMembraneScene?: THREE.Object3D | null
): BuiltOrganelleDetail {
  const root = new THREE.Group();
  const subpartGroups = new Map<string, THREE.Group>();
  const subpartMaterials = new Map<
    string,
    { mat: THREE.MeshStandardMaterial; isOuter: boolean; baseOpacity: number }[]
  >();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const bumpTex = createOrganicBump();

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
    }
  ) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts?.roughness ?? 0.42,
      metalness: opts?.metalness ?? 0.04,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
      side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      bumpMap: bumpTex,
      bumpScale: opts?.bumpScale ?? 0.04,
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

  // ── 1. RIBOSOMES (60S + 40S + mRNA + A/P/E tRNAs + Polypeptide) ───────────
  if (organelleId === 'ribosomes') {
    const large = getPart('large-subunit');
    const largeGeo = trackGeo(new THREE.SphereGeometry(1.45, 48, 36));
    organicDisplace(largeGeo, 0.16, 1.8);
    const largeMesh = new THREE.Mesh(largeGeo, makeMat('#e11d48', { roughness: 0.38 }));
    largeMesh.scale.set(1.25, 0.88, 1.05);
    largeMesh.position.set(0, 0.82, 0);
    // Central protuberance & stalks
    const protGeo = trackGeo(new THREE.SphereGeometry(0.55, 24, 18));
    const prot = new THREE.Mesh(protGeo, makeMat('#be123c', { roughness: 0.4 }));
    prot.position.set(0.1, 1.75, 0.2);
    const stalk = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.18, 0.85, 8, 14)),
      makeMat('#fb7185', { roughness: 0.4 })
    );
    stalk.position.set(-1.55, 1.15, 0.15);
    stalk.rotation.z = 0.75;
    large.add(largeMesh, prot, stalk);

    const small = getPart('small-subunit');
    const smallGeo = trackGeo(new THREE.SphereGeometry(1.08, 42, 32));
    organicDisplace(smallGeo, 0.12, 2.1);
    const smallMesh = new THREE.Mesh(smallGeo, makeMat('#fb923c', { roughness: 0.4 }));
    smallMesh.scale.set(1.35, 0.68, 0.95);
    smallMesh.position.set(0.15, -0.78, 0.1);
    const head = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.62, 24, 18)),
      makeMat('#f97316', { roughness: 0.38 })
    );
    head.position.set(-0.85, -0.55, 0.35);
    small.add(smallMesh, head);

    const mrna = getPart('mrna-strand');
    const mrnaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, -0.9, 0.8),
      new THREE.Vector3(-1.1, -0.25, 0.55),
      new THREE.Vector3(0, -0.1, 0.45),
      new THREE.Vector3(1.2, -0.25, 0.5),
      new THREE.Vector3(2.6, -0.75, 0.2),
    ]);
    mrna.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(mrnaCurve, 48, 0.11, 12, false)),
        makeMat('#f59e0b', { roughness: 0.3 })
      )
    );

    const trna = getPart('trna-sites');
    const trnaMat = makeMat('#0d9488', { roughness: 0.32 });
    const trnaX = [-0.55, 0.15, 0.85];
    trnaX.forEach((x, idx) => {
      const arm1 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.11, 0.68, 8, 12)),
        idx === 1 ? makeMat('#14b8a6', { roughness: 0.3 }) : trnaMat
      );
      arm1.position.set(x, 0.18, 0.32);
      arm1.rotation.z = 0.2 * (idx - 1);
      trna.add(arm1);
    });

    const poly = getPart('polypeptide-chain');
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.13, 14, 12));
    const beadMat = makeMat('#6366f1', { roughness: 0.28 });
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(beadGeo, beadMat);
      const t = i / 11;
      b.position.set(
        -0.15 + Math.sin(t * Math.PI * 2.5) * 0.35,
        1.55 + t * 1.65,
        -0.1 + Math.cos(t * Math.PI * 2.5) * 0.25
      );
      poly.add(b);
    }
  }

  // ── 2. MITOCHONDRIA (Grab3D CC0 model + mtDNA + ATP Synthase) ─────────────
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
    } else {
      const shell = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(1.3, 2.6, 16, 32)),
        makeMat('#dc2626', { transparent: true, opacity: 0.35, doubleSide: true })
      );
      shell.rotation.z = Math.PI / 2;
      outer.add(shell);
    }

    // Subtle translucent outer envelope & matrix highlight + mtDNA + ATP Synthase
    const outerHalo = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(1.35, 2.5, 16, 28)),
      makeMat('#ea580c', { transparent: true, opacity: 0.16, doubleSide: true })
    );
    outerHalo.rotation.z = Math.PI / 2;
    outer.add(outerHalo);

    const matrixCore = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.85, 1.9, 12, 24)),
      makeMat('#fde68a', { transparent: true, opacity: 0.25, doubleSide: true })
    );
    matrixCore.rotation.z = Math.PI / 2;
    matrix.add(matrixCore);

    const mtdna = getPart('mtdna');
    const dnaMat = makeMat('#6366f1', { roughness: 0.3 });
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 12, 28)), dnaMat);
      ring.position.set(-0.9 + i * 1.8, 0.15, 0.25);
      ring.rotation.set(0.6, 0.4 * i, 0.2);
      mtdna.add(ring);
    }

    const atp = getPart('atp-synthase');
    const atpMat = makeMat('#10b981', { roughness: 0.28 });
    const headGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
    const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8));
    const atpCoords: [number, number, number][] = [
      [0.4, 0.35, 0.35],
      [0.85, 0.28, 0.42],
      [1.2, 0.32, 0.22],
      [-0.3, 0.3, 0.4],
      [0.1, -0.25, 0.45],
    ];
    for (const c of atpCoords) {
      const grp = new THREE.Group();
      const h = new THREE.Mesh(headGeo, atpMat);
      h.position.y = 0.12;
      grp.add(new THREE.Mesh(stalkGeo, atpMat), h);
      grp.position.set(...c);
      atp.add(grp);
    }
  }

  // ── 3. NUCLEUS (Envelope + Pores + Lamina + Chromatin + Nucleolus) ────────
  else if (organelleId === 'nucleus') {
    const env = getPart('nuclear-envelope');
    const envGeo = trackGeo(
      new THREE.SphereGeometry(2.35, 48, 36, Math.PI * 0.45, Math.PI * 1.55)
    );
    env.add(
      new THREE.Mesh(envGeo, makeMat('#4f46e5', { doubleSide: true, roughness: 0.38 }))
    );

    const pores = getPart('nuclear-pores');
    const poreGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.045, 10, 18));
    const poreMat = makeMat('#c7d2fe', { roughness: 0.3 });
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
          opacity: 0.45,
        })
      )
    );

    const chromatin = getPart('chromatin');
    const chrMat = makeMat('#e0e7ff', { roughness: 0.38 });
    for (let i = 0; i < 7; i++) {
      const pts: THREE.Vector3[] = [];
      const a0 = (i / 7) * Math.PI * 2;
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

    const nucleolus = getPart('nucleolus');
    const nucGeo = trackGeo(new THREE.SphereGeometry(0.82, 36, 28));
    organicDisplace(nucGeo, 0.04, 3.6);
    nucleolus.add(new THREE.Mesh(nucGeo, makeMat('#312e81', { roughness: 0.32 })));
  }

  // ── 4. ROUGH ER ───────────────────────────────────────────────────────────
  else if (organelleId === 'rough-er') {
    const cist = getPart('rer-cisternae');
    const lumen = getPart('er-lumen');
    const ribos = getPart('bound-ribosomes');
    const translocons = getPart('translocons');

    const cistMat = makeMat('#0d9488', { doubleSide: true, roughness: 0.4 });
    const lumenMat = makeMat('#99f6e4', { transparent: true, opacity: 0.35, doubleSide: true });
    const riboGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
    const riboMat = makeMat('#e11d48', { roughness: 0.32 });
    const transGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10));
    const transMat = makeMat('#f59e0b', { roughness: 0.3 });

    [-0.9, 0, 0.9].forEach((zOff, idx) => {
      const sheet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.4 - idx * 0.25, 2.2, 0.22)),
        cistMat
      );
      sheet.position.set(0, 0, zOff);
      sheet.rotation.y = 0.15 * (idx - 1);
      cist.add(sheet);

      const lum = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2 - idx * 0.25, 1.9, 0.12)),
        lumenMat
      );
      lum.position.set(0, 0, zOff);
      lum.rotation.y = 0.15 * (idx - 1);
      lumen.add(lum);

      for (let r = 0; r < 6; r++) {
        const x = -1.2 + r * 0.48;
        const y = ((r % 2 === 0 ? 1 : -1) * 0.55) + (idx - 1) * 0.2;
        const rb = new THREE.Mesh(riboGeo, riboMat);
        rb.position.set(x, y, zOff + 0.18);
        ribos.add(rb);

        const tr = new THREE.Mesh(transGeo, transMat);
        tr.rotation.x = Math.PI / 2;
        tr.position.set(x, y, zOff + 0.08);
        translocons.add(tr);
      }
    });
  }

  // ── 5. SMOOTH ER ──────────────────────────────────────────────────────────
  else if (organelleId === 'smooth-er') {
    const tubules = getPart('ser-tubules');
    const ca = getPart('ca-channels');
    const lipid = getPart('lipid-budding');

    const tubMat = makeMat('#14b8a6', { roughness: 0.34 });
    const paths: [number, number, number][][] = [
      [[-2.2, 0.8, 0], [-1.0, 0.4, 0.6], [0.4, 0.9, -0.3], [1.9, 0.2, 0.5]],
      [[-1.8, -0.7, 0.4], [-0.4, -0.2, -0.5], [1.0, -0.8, 0.4], [2.1, -0.3, -0.2]],
      [[-0.8, 1.5, -0.3], [0, 0.1, 0.2], [0.7, -1.4, -0.2]],
    ];
    for (const pts of paths) {
      tubules.add(
        new THREE.Mesh(
          trackGeo(
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
              36,
              0.24,
              14,
              false
            )
          ),
          tubMat
        )
      );
    }

    const caMat = makeMat('#f59e0b', { roughness: 0.3 });
    const caGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.06, 10, 16));
    [
      [0.4, 1.05, -0.1],
      [1.4, 0.45, 0.35],
      [-0.4, -0.15, -0.25],
    ].forEach((p) => {
      const m = new THREE.Mesh(caGeo, caMat);
      m.position.set(p[0], p[1], p[2]);
      ca.add(m);
    });

    const lipMat = makeMat('#facc15', { roughness: 0.25 });
    const lipGeo = trackGeo(new THREE.SphereGeometry(0.28, 18, 14));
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
      const m = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(r, 0.22, 16, 36, Math.PI * 0.9)),
        makeMat(color, { roughness: 0.34 })
      );
      m.position.y = y;
      m.rotation.x = Math.PI / 2;
      m.rotation.z = -Math.PI * 0.45;
      m.scale.set(1.25, 0.9, 0.72);
      return m;
    };

    cis.add(makeSac(1.6, 1.2, '#fbbf24'));
    med.add(makeSac(1.85, 0.4, '#f59e0b'), makeSac(1.9, -0.4, '#d97706'));
    trans.add(makeSac(1.55, -1.2, '#b45309'));

    const vesGeo = trackGeo(new THREE.SphereGeometry(0.26, 18, 14));
    const vesMat = makeMat('#fb7185', { roughness: 0.3 });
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

    const rodGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 10));
    const rodMat = makeMat('#d97706', { roughness: 0.32 });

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
    buildBarrel(dGroup, makeMat('#f59e0b', { roughness: 0.34 }));
    dGroup.rotation.z = Math.PI / 2;
    dGroup.position.set(1.1, -0.5, 0.3);
    daughter.add(dGroup);

    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 12)),
      makeMat('#fde68a', { roughness: 0.3 })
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
        makeMat('#fef3c7', { transparent: true, opacity: 0.18, doubleSide: true })
      )
    );
  }

  // ── 8. LYSOSOMES ──────────────────────────────────────────────────────────
  else if (organelleId === 'lysosomes') {
    const mem = getPart('lyso-membrane');
    const pumps = getPart('v-atpase');
    const core = getPart('hydrolases');

    mem.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.4, Math.PI * 1.6)),
        makeMat('#16a34a', { doubleSide: true, roughness: 0.35 })
      )
    );

    const pumpGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12));
    const pumpMat = makeMat('#f59e0b', { roughness: 0.3 });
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

    const enzGeo = trackGeo(new THREE.DodecahedronGeometry(0.28, 0));
    const enzMat = makeMat('#86efac', { roughness: 0.35 });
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

    mem.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.4, Math.PI * 1.6)),
        makeMat('#65a30d', { doubleSide: true, roughness: 0.35 })
      )
    );
    const crystMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.25, 1.25, 1.25)),
      makeMat('#ecfccb', { roughness: 0.25, metalness: 0.12 })
    );
    crystMesh.rotation.set(0.45, 0.65, 0.2);
    crystal.add(crystMesh);

    matrix.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.78, 28, 20)),
        makeMat('#bef264', { transparent: true, opacity: 0.28, doubleSide: true })
      )
    );
  }

  // ── 10. PLASMA MEMBRANE (Grab3D cell-membrane.glb or bilayer) ─────────────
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
          makeMat('#0284c7', { transparent: true, opacity: 0.55 })
        )
      );
    }

    const chGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 16));
    const chMat = makeMat('#f59e0b', { roughness: 0.3 });
    const c1 = new THREE.Mesh(chGeo, chMat);
    c1.position.set(1.0, 0.2, 0.4);
    channels.add(c1);

    const glyGeo = trackGeo(new THREE.SphereGeometry(0.16, 12, 10));
    const glyMat = makeMat('#10b981', { roughness: 0.3 });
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

    fc.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.65, 28, 22)), makeMat('#e0e7ff')));
    dfc.add(
      new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.05, 0.28, 16, 36)),
        makeMat('#6366f1', { roughness: 0.35 })
      )
    );
    gc.add(
      new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.0, 42, 32, Math.PI * 0.45, Math.PI * 1.55)),
        makeMat('#312e81', { doubleSide: true, transparent: true, opacity: 0.85 })
      )
    );
  }

  // ── 12. NUCLEAR PORES ─────────────────────────────────────────────────────
  else if (organelleId === 'nuclear-pores') {
    const ring = getPart('cytoplasmic-ring');
    const spoke = getPart('spoke-scaffold');
    const fg = getPart('central-fg-channel');
    const basket = getPart('nuclear-basket');

    ring.add(
      new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.5, 0.22, 16, 32)),
        makeMat('#818cf8', { roughness: 0.32 })
      )
    );
    ring.children[0].rotation.x = Math.PI / 2;
    ring.children[0].position.y = 0.95;

    spoke.add(
      new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.65, 1.65, 1.1, 8, 1, true)),
        makeMat('#4f46e5', { doubleSide: true, roughness: 0.36 })
      )
    );

    fg.add(
      new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 20)),
        makeMat('#c7d2fe', { transparent: true, opacity: 0.55 })
      )
    );

    const bMat = makeMat('#a5b4fc', { roughness: 0.35 });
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
      makeMat('#0d9488', { doubleSide: true, roughness: 0.35 })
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
        makeMat('#f59e0b', { roughness: 0.38 })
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
        makeMat('#e11d48', { roughness: 0.32 })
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
        makeMat('#bae6fd', { transparent: true, opacity: 0.2, doubleSide: true })
      )
    );
    const eGeo = trackGeo(new THREE.IcosahedronGeometry(0.26, 1));
    const eMat = makeMat('#0d9488', { roughness: 0.34 });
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
    const vMat = makeMat('#f59e0b', { roughness: 0.3 });
    [
      [1.1, -0.5, 0.6],
      [-0.8, -0.2, -0.8],
    ].forEach((p) => {
      const m = new THREE.Mesh(vGeo, vMat);
      m.position.set(p[0], p[1], p[2]);
      ves.add(m);
    });
  }

  // Tag all meshes with subpartId and cache materials for instant highlight/opacity updates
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
