export type OrganelleCategory =
  | 'Boundary & Matrix'
  | 'Genetic Control'
  | 'Endomembrane System'
  | 'Energy & Metabolism'
  | 'Structure & Division';

export interface OrganelleInfo {
  id: string;
  name: string;
  category: OrganelleCategory;
  color: string;
  size: string;
  typicalCount: string;
  summary: string;
  structure: string;
  functions: string[];
  note: string;
  anchor: [number, number, number];
  specimenAnchor?: [number, number, number];
  extraSpecimenAnchors?: [number, number, number][];
  cameraOffset: [number, number, number];
  explodeOffset: [number, number, number];
}

export const ORGANELLES: OrganelleInfo[] = [
  {
    id: 'plasma-membrane',
    name: 'Plasma Membrane',
    category: 'Boundary & Matrix',
    color: '#0EA5E9',
    size: '7–10 nm thick',
    typicalCount: '1 outer envelope',
    summary:
      'Selective phospholipid bilayer studded with embedded proteins, cholesterol, and glycoproteins that encloses the entire cell.',
    structure:
      'Fluid mosaic bilayer of amphipathic phospholipids with hydrophilic heads facing outward/inward and hydrophobic fatty-acid tails inside.',
    functions: [
      'Regulates transport of ions, nutrients, and waste via channels and pumps',
      'Receives external chemical signals through surface receptor proteins',
      'Maintains electrochemical gradients and cell-to-cell adhesion',
    ],
    note: 'Use the Cutaway slider below to slice open the membrane and inspect interior organelles.',
    anchor: [0, 5.4, 1.8],
    specimenAnchor: [-4.45, 0.5, 1.8],
    extraSpecimenAnchors: [
      [-3.8, -2.5, 1.5],
      [-1.2, -4.6, 1.3],
      [3.2, -3.9, 1.2],
      [-3.4, 3.8, 1.2],
    ],
    cameraOffset: [0, 2.5, 13.5],
    explodeOffset: [0, 0, -2.5],
  },
  {
    id: 'cytoplasm',
    name: 'Cytoplasm (Cytosol)',
    category: 'Boundary & Matrix',
    color: '#93C5FD',
    size: '~10–30 μm span',
    typicalCount: 'Fills cell interior',
    summary:
      'Gel-like aqueous matrix filling the space between the plasma membrane and nuclear envelope, suspending all organelles.',
    structure:
      'Composed of ~70–80% water, dissolved ions, enzymes, metabolites, and signaling molecules.',
    functions: [
      'Hosts core metabolic pathways including glycolysis and protein translation',
      'Provides a medium for intracellular diffusion and vesicle trafficking',
      'Buffers pH and maintains internal osmotic balance',
    ],
    note: 'Toggle Cytoplasm visibility off if you want maximum contrast on deep internal structures.',
    anchor: [-3.9, -2.2, 2.0],
    specimenAnchor: [-2.8, -3.5, 1.5],
    cameraOffset: [-2, 1.5, 12.5],
    explodeOffset: [0, -1.5, -1.5],
  },
  {
    id: 'nucleus',
    name: 'Nucleus',
    category: 'Genetic Control',
    color: '#6366F1',
    size: '5–10 μm diameter',
    typicalCount: '1 (usually)',
    summary:
      'The genetic command center housing chromosomal DNA, chromatin fibers, and the machinery for DNA replication and transcription.',
    structure:
      'Double-membrane nuclear envelope enclosing nucleoplasm, euchromatin, heterochromatin, and a supporting nuclear lamina.',
    functions: [
      'Protects and organizes the cell’s genomic DNA',
      'Coordinates gene expression via mRNA transcription and splicing',
      'Duplicates DNA prior to mitosis during the S phase',
    ],
    note: 'Notice the cutaway window revealing tangled chromatin strands inside the nucleoplasm.',
    anchor: [0.3, 1.9, 1.2],
    specimenAnchor: [0.5, 2.2, 1.2],
    cameraOffset: [2.8, 2.2, 6.2],
    explodeOffset: [0, 1.8, 0],
  },
  {
    id: 'nucleolus',
    name: 'Nucleolus',
    category: 'Genetic Control',
    color: '#4338CA',
    size: '1–3 μm diameter',
    typicalCount: '1–4 per nucleus',
    summary:
      'Dense, membrane-less sub-compartment inside the nucleus dedicated to ribosomal RNA (rRNA) transcription and ribosome assembly.',
    structure:
      'Granular and fibrillar centers formed around nucleolar organizer regions (NORs) of chromosomes.',
    functions: [
      'Transcribes ribosomal RNA (rRNA) genes',
      'Assembles rRNA with imported ribosomal proteins into 40S and 60S subunits',
      'Senses cellular stress and regulates cell-cycle progression',
    ],
    note: 'The size of the nucleolus correlates directly with a cell’s rate of protein synthesis.',
    anchor: [0.2, 0.4, 0.4],
    specimenAnchor: [2.54, 0.66, 0.8],
    cameraOffset: [2.0, 1.4, 4.4],
    explodeOffset: [0, 2.8, 0.8],
  },
  {
    id: 'nuclear-pores',
    name: 'Nuclear Pores',
    category: 'Genetic Control',
    color: '#818CF8',
    size: '~120 nm outer ring',
    typicalCount: '2,000–4,000 / nucleus',
    summary:
      'Octagonal multiprotein channels perforating the nuclear envelope to gate macromolecular traffic between nucleus and cytoplasm.',
    structure:
      'Built from ~30 distinct nucleoporin proteins arranged in an 8-fold symmetric ring with a central transport basket.',
    functions: [
      'Exports mature mRNA, tRNA, and ribosomal subunits to the cytoplasm',
      'Imports transcription factors, histones, and DNA polymerases',
      'Allows passive diffusion of small ions and metabolites',
    ],
    note: 'Each pore complex can actively transport up to ~1,000 macromolecules per second.',
    anchor: [-1.45, 1.25, 1.2],
    specimenAnchor: [0.7, 1.38, 1.4],
    cameraOffset: [-2.8, 2.2, 5.0],
    explodeOffset: [-1.2, 2.2, 1.2],
  },
  {
    id: 'rough-er',
    name: 'Rough Endoplasmic Reticulum',
    category: 'Endomembrane System',
    color: '#0D9488',
    size: '20–50 nm lumen',
    typicalCount: 'Continuous network',
    summary:
      'Flattened membrane sheets (cisternae) continuous with the outer nuclear envelope and studded with protein-synthesizing ribosomes.',
    structure:
      'Interconnected flattened sacs stabilized by luminal chaperones and directly linked to the nuclear membrane.',
    functions: [
      'Translates and folds secretory, lysosomal, and integral membrane proteins',
      'Performs N-linked glycosylation and disulfide bond formation',
      'Executes quality control, targeting misfolded proteins for degradation',
    ],
    note: 'Directly wraps around the nucleus so nascent mRNA can reach bound ribosomes quickly.',
    anchor: [2.25, 0.5, 1.3],
    specimenAnchor: [0.34, -0.08, 1.3],
    extraSpecimenAnchors: [
      [-1.4, 1.2, 1.3],
      [0.2, -1.3, 1.3],
    ],
    cameraOffset: [5.4, 2.0, 5.6],
    explodeOffset: [2.4, 0.4, 1.2],
  },
  {
    id: 'smooth-er',
    name: 'Smooth Endoplasmic Reticulum',
    category: 'Endomembrane System',
    color: '#14B8A6',
    size: '30–60 nm tubules',
    typicalCount: 'Tubular meshwork',
    summary:
      'Ribosome-free branching network of membrane tubules specializing in lipid synthesis, detoxification, and calcium storage.',
    structure:
      'Anastomosing cylindrical tubules branching off the rough ER without surface ribosomes.',
    functions: [
      'Synthesizes phospholipids, cholesterol, and steroid hormones',
      'Detoxifies drugs and metabolic byproducts in liver cells',
      'Stores and releases Ca²⁺ ions for signaling and muscle contraction',
    ],
    note: 'Especially abundant in hepatocytes (liver) and steroid-producing endocrine cells.',
    anchor: [3.4, -0.7, 0.8],
    specimenAnchor: [2.2, -1.5, 1.0],
    extraSpecimenAnchors: [
      [1.2, -2.0, 1.1],
    ],
    cameraOffset: [6.4, 0.6, 5.2],
    explodeOffset: [3.4, -0.8, 1.0],
  },
  {
    id: 'golgi',
    name: 'Golgi Apparatus',
    category: 'Endomembrane System',
    color: '#F59E0B',
    size: '1–3 μm stack',
    typicalCount: '1–dozens of stacks',
    summary:
      'Polarized stack of curved membrane cisternae that modifies, sorts, and packages proteins and lipids for delivery.',
    structure:
      '4–8 stacked cisternae progressing from the cis (receiving) face near the ER to the trans (shipping) face.',
    functions: [
      'Modifies oligosaccharide chains on glycoproteins and glycolipids',
      'Sorts cargo into clathrin- or COPI/COPII-coated transport vesicles',
      'Routes enzymes to lysosomes and secretory vesicles to the plasma membrane',
    ],
    note: 'Notice the budding transport vesicles detaching from the trans face.',
    anchor: [1.3, -2.5, 2.2],
    specimenAnchor: [0.67, 3.48, 1.2],
    extraSpecimenAnchors: [
      [0.9, 3.2, 1.2],
    ],
    cameraOffset: [3.2, -2.2, 6.8],
    explodeOffset: [1.8, -2.4, 2.0],
  },
  {
    id: 'mitochondria',
    name: 'Mitochondria',
    category: 'Energy & Metabolism',
    color: '#EA580C',
    size: '0.5–1 × 1–4 μm',
    typicalCount: '200–2,000 / cell',
    summary:
      'Double-membraned bioenergetic powerhouses generating most of the cell’s ATP via oxidative phosphorylation.',
    structure:
      'Smooth outer membrane, deeply folded inner membrane (cristae) maximizing surface area, and a mitochondrial matrix with circular mtDNA.',
    functions: [
      'Produces ATP via the citric acid cycle and electron transport chain',
      'Regulates intrinsic apoptosis (programmed cell death) via cytochrome c',
      'Buffers intracellular calcium and synthesizes heme and Fe-S clusters',
    ],
    note: 'Look closely at the sliced mitochondrion to see the folded inner cristae.',
    anchor: [-2.8, -1.3, 1.6],
    specimenAnchor: [-0.69, -1.42, 1.5],
    extraSpecimenAnchors: [
      [-1.6, 2.7, 1.4], // top-left orange mitochondrion
      [2.4, -2.7, 1.3], // bottom-right orange mitochondrion
      [3.1, -0.3, 1.2], // right-edge orange mitochondrion
    ],
    cameraOffset: [-5.8, 0.4, 5.4],
    explodeOffset: [-2.6, -1.2, 1.6],
  },
  {
    id: 'ribosomes',
    name: 'Ribosomes (Free)',
    category: 'Genetic Control',
    color: '#E11D48',
    size: '~25–30 nm',
    typicalCount: 'Millions per cell',
    summary:
      'Ribonucleoprotein molecular machines that decode mRNA codons into polypeptide chains.',
    structure:
      'Two subunits (60S large and 40S small in eukaryotes) composed of rRNA and ~80 ribosomal proteins.',
    functions: [
      'Translates mRNA into cytosolic, nuclear, and mitochondrial proteins',
      'Catalyzes peptide bond formation via its rRNA peptidyl transferase center',
      'Often forms polyribosomes (polysomes) translating a single mRNA simultaneously',
    ],
    note: 'Free ribosomes synthesize proteins that stay inside the cell; ER-bound ones make secreted/membrane proteins.',
    anchor: [-1.8, 2.2, 2.0],
    specimenAnchor: [-3.19, 2.94, 1.5],
    cameraOffset: [-3.8, 3.0, 5.6],
    explodeOffset: [-1.8, 2.0, 1.8],
  },
  {
    id: 'lysosomes',
    name: 'Lysosomes',
    category: 'Energy & Metabolism',
    color: '#16A34A',
    size: '0.2–0.8 μm',
    typicalCount: '50–1,000 / cell',
    summary:
      'Acidic recycling compartments packed with hydrolytic enzymes that break down worn-out organelles and macromolecules.',
    structure:
      'Single-membrane spheres maintained at pH ~4.5–5.0 by V-ATPase proton pumps, lined internally with protective glycosylated proteins.',
    functions: [
      'Digests engulfed pathogens (phagocytosis) and extracellular cargo (endocytosis)',
      'Recycles damaged organelles through autophagy',
      'Releases amino acids, sugars, and lipids back into the cytosol',
    ],
    note: 'Their acidic interior ensures digestive enzymes stay inactive if a lysosome ever leaks into neutral cytosol.',
    anchor: [-2.2, -3.1, 0.9],
    specimenAnchor: [-2.85, -0.15, 1.3],
    extraSpecimenAnchors: [
      [-2.3, 0.2, 1.3],
    ],
    cameraOffset: [-4.5, -3.2, 5.5],
    explodeOffset: [-2.4, -2.8, 1.2],
  },
  {
    id: 'peroxisomes',
    name: 'Peroxisomes',
    category: 'Energy & Metabolism',
    color: '#84CC16',
    size: '0.2–1.0 μm',
    typicalCount: '100–500 / cell',
    summary:
      'Oxidative microbodies that break down very-long-chain fatty acids and neutralize toxic hydrogen peroxide.',
    structure:
      'Single-membrane vesicles containing a dense crystalline enzyme core rich in catalase and oxidases.',
    functions: [
      'Performs beta-oxidation of very-long-chain and branched fatty acids',
      'Converts toxic H₂O₂ into water and oxygen using catalase',
      'Synthesizes plasmalogens essential for myelin sheaths in nerve cells',
    ],
    note: 'Peroxisomes replicate by growth and division or bud de novo from the ER.',
    anchor: [2.8, 2.4, -0.6],
    specimenAnchor: [-2.5, 1.8, 1.3],
    cameraOffset: [5.0, 3.2, 4.6],
    explodeOffset: [2.6, 2.4, -0.8],
  },
  {
    id: 'centrosome',
    name: 'Centrosome & Centrioles',
    category: 'Structure & Division',
    color: '#D97706',
    size: '~0.2 × 0.5 μm',
    typicalCount: '1 pair (2 centrioles)',
    summary:
      'Primary microtubule-organizing center (MTOC) containing two perpendicular barrel-shaped centrioles.',
    structure:
      'Orthogonal pair of cylindrical centrioles, each built from 9 triplets of microtubules (9×3) surrounded by pericentriolar material.',
    functions: [
      'Nucleates and anchors the cell’s microtubule cytoskeleton',
      'Duplicates before mitosis and forms the poles of the mitotic spindle',
      'Serves as the basal body for cilia and flagella',
    ],
    note: 'Zoom in to see the classic 9-triplet barrel geometry arranged at a 90° angle.',
    anchor: [-2.3, 1.6, -1.2],
    specimenAnchor: [5.19, -1.22, 0.9],
    cameraOffset: [-4.0, 2.4, 3.2],
    explodeOffset: [-2.2, 1.8, -1.6],
  },
  {
    id: 'cytoskeleton',
    name: 'Cytoskeleton',
    category: 'Structure & Division',
    color: '#64748B',
    size: '7–25 nm filaments',
    typicalCount: 'Cell-wide network',
    summary:
      'Dynamic three-dimensional scaffold of microtubules, actin microfilaments, and intermediate filaments.',
    structure:
      'Hollow tubulin microtubules (25 nm), structural intermediate filaments (10 nm), and cortical actin filaments (7 nm).',
    functions: [
      'Maintains cell shape and resists mechanical compression or tension',
      'Provides intracellular tracks for kinesin and dynein motor proteins',
      'Drives cell migration, endocytosis, and cytokinesis',
    ],
    note: 'Microtubules radiate outward from the centrosome like cellular highways.',
    anchor: [0.8, -3.9, -1.4],
    specimenAnchor: [0.85, -3.48, 1.2],
    cameraOffset: [2.5, -2.5, 9.5],
    explodeOffset: [0, -2.0, -1.8],
  },
];

export const ORGANELLE_MAP = new Map(ORGANELLES.map((o) => [o.id, o]));
