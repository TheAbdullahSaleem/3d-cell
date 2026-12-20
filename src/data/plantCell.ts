import type { OrganelleInfo } from './organelles';

export const PLANT_CELL_ORGANELLES: OrganelleInfo[] = [
  {
    id: 'cell-wall',
    name: 'Cell Wall',
    category: 'Boundary & Matrix',
    color: '#6B8E23',
    size: '0.1–1 μm thick',
    typicalCount: '1 rigid outer box',
    summary:
      'Tough, semi-rigid outer layer built from cellulose microfibrils embedded in pectin and hemicellulose that gives plant cells their boxy shape and turgor strength.',
    structure:
      'Layered primary and secondary walls composed of criss-crossed cellulose chains cemented together by matrix polysaccharides.',
    functions: [
      'Provides structural rigidity and prevents bursting under turgor pressure',
      'Protects against mechanical stress and invading pathogens',
      'Filters large molecules while permitting water and solutes through',
    ],
    note: 'Use Cutaway to slice open the front face of the cellulose wall and inspect interior organelles.',
    anchor: [0, 3.2, 1.8],
    specimenAnchor: [-3.2, 3.6, 0.8],
    extraSpecimenAnchors: [
      [3.2, 3.6, 0.8],
      [-4.1, -1.5, 0.8],
      [4.1, 1.5, 0.8],
      [0, -3.8, 0.8],
    ],
    cameraOffset: [0, 3, 18],
    explodeOffset: [0, 0, -2.5],
  },
  {
    id: 'plasma-membrane',
    name: 'Plasma Membrane',
    category: 'Boundary & Matrix',
    color: '#94A3B8',
    size: '7–10 nm thick',
    typicalCount: '1 inner lining',
    summary:
      'Selective phospholipid bilayer pressed tightly against the inside of the rigid cell wall by internal vacuolar turgor pressure.',
    structure:
      'Fluid mosaic bilayer of phospholipids, plant sterols, transport pumps, and aquaporin water channels.',
    functions: [
      'Controls ion, sugar, and water exchange across the cell boundary',
      'Synthesizes cellulose microfibrils via membrane-embedded rosette complexes',
      'Relays hormonal and environmental stress signals',
    ],
    note: 'When a plant cell loses water, this membrane pulls away from the cell wall (plasmolysis).',
    anchor: [-4.5, 0.6, 1.6],
    specimenAnchor: [-3.35, 0.75, 0.8],
    extraSpecimenAnchors: [
      [3.2, 0.8, 0.8],
    ],
    cameraOffset: [-8, 3, 12],
    explodeOffset: [-1.4, 0, -1.2],
  },
  {
    id: 'plasmodesmata',
    name: 'Plasmodesmata',
    category: 'Boundary & Matrix',
    color: '#D97706',
    size: '30–60 nm diameter',
    typicalCount: '1,000–10,000 / cell',
    summary:
      'Microscopic cytoplasmic channels piercing directly through the cell wall to connect neighboring plant cells into one continuous symplast.',
    structure:
      'Membrane-lined tunnels containing a narrow central tube of endoplasmic reticulum called the desmotubule.',
    functions: [
      'Allows direct transport of water, ions, and small metabolites between cells',
      'Coordinates growth signals, hormones, and small RNA across tissues',
      'Enables rapid electrical and defense signaling',
    ],
    note: 'Look along the side walls of the cutaway box for the golden pore channels.',
    anchor: [5.3, -0.3, 0.4],
    specimenAnchor: [4.05, -1.75, 0.8],
    cameraOffset: [11, 2, 7],
    explodeOffset: [2.2, 0, 0],
  },
  {
    id: 'central-vacuole',
    name: 'Central Vacuole',
    category: 'Boundary & Matrix',
    color: '#38BDF8',
    size: '30–90% of cell volume',
    typicalCount: '1 dominant sac',
    summary:
      'Massive fluid-filled organelle enclosed by the tonoplast membrane that generates turgor pressure to keep stems and leaves crisp and upright.',
    structure:
      'Single-membrane sac filled with cell sap containing water, ions, sugars, organic acids, pigments, and storage proteins.',
    functions: [
      'Maintains turgor pressure driving cell expansion and plant posture',
      'Stores water, nutrients, pigments (anthocyanins), and waste metabolites',
      'Acts like a giant lysosome breaking down aged macromolecules',
    ],
    note: 'Its sheer size pushes the nucleus, chloroplasts, and ER toward the outer edges of the cell.',
    anchor: [1.35, 0.25, 0.8],
    specimenAnchor: [-0.5, -0.5, 1.3],
    extraSpecimenAnchors: [
      [-0.8, 1.0, 1.3],
      [0.1, -1.8, 1.3],
    ],
    cameraOffset: [6, 3, 12],
    explodeOffset: [1.5, 0.2, -1.8],
  },
  {
    id: 'chloroplasts',
    name: 'Chloroplasts',
    category: 'Energy & Metabolism',
    color: '#16A34A',
    size: '4–8 μm long',
    typicalCount: '20–100 / mesophyll cell',
    summary:
      'Solar-powered organelles containing chlorophyll that convert light energy, water, and CO₂ into glucose and oxygen via photosynthesis.',
    structure:
      'Double outer envelope surrounding fluid stroma packed with stacked disc-like grana (thylakoids) linked by stroma lamellae.',
    functions: [
      'Captures sunlight in thylakoid membranes to generate ATP and NADPH',
      'Fixes atmospheric CO₂ into sugars in the Calvin cycle (stroma)',
      'Produces amino acids, fatty acids, and plant hormones',
    ],
    note: 'Zoom close to the green translucent lens-shaped organelles to see the stacked grana discs inside.',
    anchor: [-2.6, 2.0, 0.9],
    specimenAnchor: [-2.3, -1.0, 1.0],
    extraSpecimenAnchors: [
      [-0.8, 3.0, 1.0], // top-left green chloroplast
      [2.8, -2.4, 1.0], // bottom-right green chloroplast
    ],
    cameraOffset: [-6, 4, 8],
    explodeOffset: [-1.8, 1.6, 1.8],
  },
  {
    id: 'nucleus',
    name: 'Nucleus',
    category: 'Genetic Control',
    color: '#6366F1',
    size: '5–10 μm diameter',
    typicalCount: '1 per cell',
    summary:
      'Command center housing the plant genome inside chromatin fibers, pushed to the side by the large central vacuole.',
    structure:
      'Double nuclear envelope perforated by nuclear pore complexes, enclosing chromatin and a dense nucleolus.',
    functions: [
      'Protects DNA and regulates gene expression during growth and light response',
      'Transcribes mRNA for protein synthesis',
      'Assembles ribosomal subunits inside the nucleolus',
    ],
    note: 'Unlike animal cells where the nucleus sits centrally, turgor pushes the plant nucleus near the wall.',
    anchor: [-2.35, -0.9, 1.3],
    specimenAnchor: [1.9, 1.6, 1.5],
    cameraOffset: [-7, 2, 9],
    explodeOffset: [-2.4, -0.8, 1.4],
  },
  {
    id: 'rough-er',
    name: 'Rough ER',
    category: 'Endomembrane System',
    color: '#A855F7',
    size: 'Network around nucleus',
    typicalCount: '1 continuous sheet',
    summary:
      'Ribbon-like folded membrane sheets studded with ribosomes directly continuous with the outer nuclear envelope.',
    structure:
      'Flattened cisternae connected in a labyrinth coated on the cytosolic side by protein-making ribosomes.',
    functions: [
      'Synthesizes, folds, and modifies secreted and membrane-bound proteins',
      'Packages newly folded proteins into COPII transport vesicles',
      'Maintains calcium storage and quality control of polypeptides',
    ],
    note: 'Closely wraps around the left side of the nucleus.',
    anchor: [-3.75, -0.9, 0.9],
    specimenAnchor: [1.9, 0.25, 1.2],
    extraSpecimenAnchors: [
      [0.9, 1.2, 1.2],
    ],
    cameraOffset: [-8.5, 1.5, 7],
    explodeOffset: [-3.1, -1.2, 0.6],
  },
  {
    id: 'golgi',
    name: 'Golgi Apparatus',
    category: 'Endomembrane System',
    color: '#F59E0B',
    size: '1–3 μm stack',
    typicalCount: 'Dozens of dictyosomes',
    summary:
      'Stacked flattened membrane discs (dictyosomes) that process proteins and synthesize cell-wall polysaccharides like pectin and hemicellulose.',
    structure:
      'Polarized stack of curved cisternae with cis (entry) and trans (exit) budding faces releasing secretory vesicles.',
    functions: [
      'Modifies and sorts proteins arriving from the ER',
      'Builds complex hemicellulose and pectin sugars for new cell walls',
      'Ships vesicles to the plasma membrane and central vacuole',
    ],
    note: 'Plants contain many dispersed Golgi stacks called dictyosomes rather than one giant ribbon.',
    anchor: [-0.75, -2.15, 1.1],
    specimenAnchor: [1.5, -1.05, 1.1],
    cameraOffset: [-3, -2, 8],
    explodeOffset: [-0.8, -2.2, 2.0],
  },
  {
    id: 'mitochondria',
    name: 'Mitochondria',
    category: 'Energy & Metabolism',
    color: '#EF4444',
    size: '0.5–3 μm long',
    typicalCount: 'Hundreds / cell',
    summary:
      'Double-membraned powerhouses that break down sugars made by chloroplasts into usable ATP—especially vital at night and in roots.',
    structure:
      'Smooth outer membrane and deeply folded inner membrane (cristae) surrounding the enzymatic matrix.',
    functions: [
      'Generates ATP through aerobic cellular respiration',
      'Participates in photorespiration alongside chloroplasts and peroxisomes',
      'Carries its own circular DNA and divides independently',
    ],
    note: 'Plants have both chloroplasts (make sugar) and mitochondria (burn sugar for ATP).',
    anchor: [3.2, -2.1, 1.1],
    specimenAnchor: [-2.6, 1.5, 1.0],
    extraSpecimenAnchors: [
      [-0.5, -2.8, 1.0], // bottom-center orange mitochondrion
    ],
    cameraOffset: [6, -1.5, 8],
    explodeOffset: [2.2, -2.0, 2.0],
  },
  {
    id: 'peroxisomes',
    name: 'Peroxisomes',
    category: 'Energy & Metabolism',
    color: '#14B8A6',
    size: '0.2–1 μm diameter',
    typicalCount: 'Dozens / cell',
    summary:
      'Small single-membrane sacs loaded with catalase enzyme that detoxify hydrogen peroxide and support photorespiration.',
    structure:
      'Compact spherical vesicles containing dense oxidative enzymes and sometimes a crystalline catalase core.',
    functions: [
      'Breaks down toxic hydrogen peroxide (H₂O₂) into water and oxygen',
      'Recycles glycolate during photorespiration with chloroplasts and mitochondria',
      'Converts stored seed lipids into sugars during germination',
    ],
    note: 'Found tucked near chloroplasts and mitochondria for rapid metabolite hand-off.',
    anchor: [2.35, 1.95, 1.0],
    specimenAnchor: [-1.5, -2.2, 1.0],
    cameraOffset: [7.5, 3, 7],
    explodeOffset: [2.6, 1.4, 1.8],
  },
  {
    id: 'ribosomes',
    name: 'Ribosomes',
    category: 'Genetic Control',
    color: '#EC4899',
    size: '20–30 nm diameter',
    typicalCount: 'Millions / cell',
    summary:
      'Tiny RNA-protein machines scattered through the cytosol and docked on the rough ER that translate mRNA into polypeptide chains.',
    structure:
      'Two interlocking subunits (large 60S + small 40S in cytosol; smaller 70S versions inside chloroplasts and mitochondria).',
    functions: [
      'Reads mRNA codons to assemble amino acids into proteins',
      'Builds soluble enzymes right inside the cytosol',
      'Supports continuous growth and photosynthetic protein turnover',
    ],
    note: 'Chloroplasts and mitochondria also carry their own smaller bacterial-like ribosomes.',
    anchor: [0.4, 2.35, 0.9],
    specimenAnchor: [0.4, 2.2, 1.1],
    cameraOffset: [1, 4, 8],
    explodeOffset: [0, 2.2, 2.4],
  },
];

export const PLANT_SHELL_IDS = new Set(['cell-wall', 'plasma-membrane']);
