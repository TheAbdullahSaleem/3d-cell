export interface OrganelleSubpart {
  id: string;
  name: string;
  meshNames: string[];
  role: string;
  isOuterShell?: boolean;
}

export const ORGANELLE_SUBPARTS: Record<string, OrganelleSubpart[]> = {
  mitochondria: [
    {
      id: 'outer-membrane',
      name: 'Outer Membrane',
      meshNames: ['outer-membrane'],
      role: 'Smooth lipid bilayer containing porin channels for small molecules and ions.',
      isOuterShell: true,
    },
    {
      id: 'inner-membrane',
      name: 'Inner Membrane (Cristae)',
      meshNames: ['inner-membrane'],
      role: 'Deeply folded membrane housing the electron transport chain and ATP synthase.',
    },
    {
      id: 'matrix',
      name: 'Mitochondrial Matrix',
      meshNames: ['matrix'],
      role: 'Inner compartment containing citric acid cycle enzymes, mtDNA, and 70S ribosomes.',
    },
  ],
  nucleus: [
    {
      id: 'nuclear-envelope',
      name: 'Nuclear Envelope',
      meshNames: ['nuclear-envelope'],
      role: 'Double lipid membrane separating genomic DNA from the cytoplasm.',
      isOuterShell: true,
    },
    {
      id: 'nucleoplasm',
      name: 'Nucleoplasm',
      meshNames: ['nucleoplasm'],
      role: 'Viscoelastic nuclear matrix suspending chromatin and nuclear bodies.',
      isOuterShell: true,
    },
    {
      id: 'chromatin',
      name: 'Chromatin Fibers',
      meshNames: ['chromatin'],
      role: 'DNA wrapped around histone proteins, dynamically packed for transcription or division.',
    },
  ],
  'rough-er': [
    {
      id: 'rer-cisternae',
      name: 'Flattened Cisternae',
      meshNames: ['rer-cisternae'],
      role: 'Interconnected membrane sacs enclosing the oxidizing ER lumen for protein folding.',
    },
    {
      id: 'bound-ribosomes',
      name: 'Bound Ribosomes',
      meshNames: ['bound-ribosomes'],
      role: '80S ribosomes docked on the cytosolic face translating secretory and membrane proteins.',
    },
  ],
  golgi: [
    {
      id: 'cisternae',
      name: 'Golgi Cisternae Stack',
      meshNames: ['cisternae'],
      role: 'Polarized cis-to-trans membrane discs that sequentially modify glycoproteins and lipids.',
    },
    {
      id: 'vesicles',
      name: 'Transport Vesicles',
      meshNames: ['vesicles'],
      role: 'Membrane-bound cargo carriers budding off the trans-Golgi network for delivery.',
    },
  ],
  centrosome: [
    {
      id: 'centrioles',
      name: 'Orthogonal Centrioles',
      meshNames: ['centrioles'],
      role: 'Pair of 9-triplet microtubule barrels arranged at 90° to organize the spindle.',
    },
    {
      id: 'cartwheel',
      name: 'Cartwheel Hub',
      meshNames: ['cartwheel'],
      role: 'SAS-6 9-fold symmetric scaffold establishing centriole symmetry during duplication.',
    },
    {
      id: 'pericentriolar-material',
      name: 'Pericentriolar Material',
      meshNames: ['pericentriolar-material'],
      role: 'Dense protein matrix rich in gamma-tubulin ring complexes that nucleate microtubules.',
      isOuterShell: true,
    },
  ],
  peroxisomes: [
    {
      id: 'peroxisome',
      name: 'Peroxisomal Membrane',
      meshNames: ['peroxisome'],
      role: 'Single lipid bilayer containing importins for peroxisomal matrix enzymes.',
      isOuterShell: true,
    },
    {
      id: 'crystalline-core',
      name: 'Crystalline Enzyme Core',
      meshNames: ['crystalline-core'],
      role: 'Dense paracrystalline core concentrated with catalase and urate oxidase.',
    },
  ],
  'plasma-membrane': [
    {
      id: 'plasma-membrane',
      name: 'Phospholipid Bilayer',
      meshNames: ['plasma-membrane'],
      role: 'Selective semi-permeable boundary regulating transport and signal reception.',
      isOuterShell: true,
    },
    {
      id: 'microvilli',
      name: 'Microvilli Projections',
      meshNames: ['microvilli'],
      role: 'Finger-like membrane folds that dramatically expand surface area for absorption.',
    },
  ],
  nucleolus: [
    {
      id: 'nucleolus',
      name: 'Fibrillar & Granular Centers',
      meshNames: ['nucleolus'],
      role: 'Sites of rRNA transcription and ribosomal subunit assembly.',
    },
  ],
  'nuclear-pores': [
    {
      id: 'nuclear-pores',
      name: 'Nucleoporin Ring Complex',
      meshNames: ['nuclear-pores'],
      role: 'Octagonal channel gating active mRNA export and protein import.',
    },
  ],
  'smooth-er': [
    {
      id: 'ser-tubules',
      name: 'Anastomosing Tubules',
      meshNames: ['ser-tubules'],
      role: 'Curved tubular network synthesizing lipids, steroids, and storing Ca²⁺ ions.',
    },
  ],
  ribosomes: [
    {
      id: 'free-ribosomes',
      name: '80S Ribosome Particles',
      meshNames: ['free-ribosomes'],
      role: '40S + 60S ribonucleoprotein complexes translating cytosolic proteins.',
    },
  ],
  lysosomes: [
    {
      id: 'lysosomes',
      name: 'Acidic Hydrolase Compartment',
      meshNames: ['lysosomes'],
      role: 'Membrane-bound digestive vesicle maintaining pH ~4.8 for macromolecule recycling.',
    },
  ],
  cytoskeleton: [
    {
      id: 'microtubules',
      name: 'Microtubule Tracks',
      meshNames: ['microtubules'],
      role: 'Hollow 25 nm tubulin polymers providing structural support and motor protein highways.',
    },
  ],
  cytoplasm: [
    {
      id: 'cytoplasm',
      name: 'Aqueous Cytosol',
      meshNames: ['cytoplasm'],
      role: 'Gel-like intracellular fluid hosting glycolysis and metabolic diffusion.',
      isOuterShell: true,
    },
  ],
};
