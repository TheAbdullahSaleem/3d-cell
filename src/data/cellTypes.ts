export type CellTypeId = 'animal' | 'plant' | 'bacteria' | 'neuron' | 'fungal';

export interface CellTypeInfo {
  id: CellTypeId;
  name: string;
  shortName: string;
  scale: string;
  classification: string;
  description: string;
  highlights: string[];
  ready: boolean;
}

export const CELL_TYPES: CellTypeInfo[] = [
  {
    id: 'animal',
    name: 'Animal Cell',
    shortName: 'Animal',
    scale: '~20 μm',
    classification: 'Eukaryote',
    description:
      'Flexible membrane-bound eukaryotic cell with a true nucleus, mitochondria, ER, Golgi apparatus, lysosomes, and cytoskeleton.',
    highlights: ['Plasma Membrane', 'Nucleus', 'Mitochondria', 'Golgi', 'Centrosome'],
    ready: true,
  },
  {
    id: 'plant',
    name: 'Plant Cell',
    shortName: 'Plant',
    scale: '~50 μm',
    classification: 'Eukaryote',
    description:
      'Rigid cellulose-walled photosynthetic cell dominated by a large central vacuole, green chloroplasts, and plasmodesmata.',
    highlights: ['Cell Wall', 'Chloroplasts', 'Central Vacuole', 'Plasmodesmata'],
    ready: false,
  },
  {
    id: 'bacteria',
    name: 'Bacterial Cell',
    shortName: 'Bacteria',
    scale: '~2 μm',
    classification: 'Prokaryote',
    description:
      'Compact single-celled prokaryote without a nucleus, featuring a capsule, peptidoglycan wall, nucleoid DNA, plasmids, and flagellum.',
    highlights: ['Capsule', 'Cell Wall', 'Nucleoid DNA', 'Plasmids', 'Flagellum'],
    ready: false,
  },
  {
    id: 'neuron',
    name: 'Neuron (Nerve Cell)',
    shortName: 'Neuron',
    scale: '~100 μm+',
    classification: 'Specialized Eukaryote',
    description:
      'Electrically excitable signaling cell with branching dendrites, cell body (soma), myelinated axon, and synaptic terminals.',
    highlights: ['Soma', 'Dendrites', 'Myelin Sheath', 'Nodes of Ranvier', 'Axon Terminals'],
    ready: false,
  },
  {
    id: 'fungal',
    name: 'Fungal / Yeast Cell',
    shortName: 'Yeast',
    scale: '~8 μm',
    classification: 'Eukaryote',
    description:
      'Budding eukaryotic cell encased in a rigid chitin cell wall with a bud scar, prominent vacuole, mitochondria, and lipid droplets.',
    highlights: ['Chitin Wall', 'Bud Scar', 'Daughter Bud', 'Vacuole', 'Lipid Droplets'],
    ready: false,
  },
];

export const CELL_TYPE_MAP = new Map<CellTypeId, CellTypeInfo>(
  CELL_TYPES.map((c) => [c.id, c])
);
