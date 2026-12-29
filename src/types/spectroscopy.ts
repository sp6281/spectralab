export type CurriculumLevel = 'a-level' | 'degree';

export type WorkspaceTab =
  | 'ir-raman'
  | 'nmr'
  | 'mass-spec'
  | 'gc'
  | 'selection-rules';

export type FunctionalClass =
  | 'Alcohol'
  | 'Carboxylic Acid'
  | 'Ketone'
  | 'Aldehyde'
  | 'Ester'
  | 'Alkene'
  | 'Aromatic'
  | 'Haloalkene'
  | 'Nitrile'
  | 'Amine'
  | 'Linear Reference';

export type ElementSymbol = 'C' | 'H' | 'O' | 'N' | 'Cl';

export interface AtomNode {
  id: string;
  element: ElementSymbol;
  /** Equilibrium coordinates in a 320x220 logical SVG box */
  x: number;
  y: number;
  label?: string;
}

export interface BondEdge {
  from: string;
  to: string;
  order: 1 | 2 | 3 | 1.5;
}

export type ActivityStatus = 'Strong' | 'Medium' | 'Weak' | 'Forbidden';

export type PolarizabilityMode = 'breathing' | 'elongate-x' | 'elongate-y' | 'shear' | 'none';

export interface VibrationalMode {
  id: string;
  name: string;
  bondGroup: string;
  wavenumber: number; // cm^-1
  fwhm: number; // cm^-1 peak width
  irIntensity: number; // 0 to 1
  ramanIntensity: number; // 0 to 1
  irActivity: ActivityStatus;
  ramanActivity: ActivityStatus;
  symmetrySpecies: string; // e.g., A1, B2, Σg+, Σu+, Πu
  /** Net change in dipole moment vector during +Q displacement */
  dipoleDelta: { dx: number; dy: number } | null;
  /** Polarizability ellipsoid deformation mode during +Q displacement */
  polarizabilityMode: PolarizabilityMode;
  /** Per-atom displacement vectors { dx, dy } in logical SVG pixels at full +Q amplitude */
  displacements: Record<string, { dx: number; dy: number }>;
  /** Highlighted bond indices (into molecule.bonds) participating in this mode */
  activeBondIndices: number[];
  /** Out-of-plane wag indicator (scales atom size slightly to convey z-axis motion) */
  outOfPlaneAtomIds?: string[];
  /** A-Level concise functional group note */
  aLevelNote: string;
  /** Undergraduate/degree physical chemistry explanation */
  degreeNote: string;
  /** Whether this peak lies in the fingerprint region (< 1500 cm^-1) */
  isFingerprint?: boolean;
}

export type Multiplicity = 's' | 'd' | 't' | 'q' | 'm' | 'br s' | 'sextet';

export interface ProtonNMRPeak {
  id: string;
  shift: number; // ppm
  multiplicity: Multiplicity;
  jHz: number; // coupling constant in Hz (0 for singlet)
  integration: number; // number of equivalent protons
  environment: string;
  explanation: string;
  atomIds: string[];
}

export interface CarbonNMRPeak {
  id: string;
  shift: number; // ppm
  environment: string;
  hybridization: 'sp³' | 'sp²' | 'sp';
  explanation: string;
  atomIds: string[];
}

export interface MassSpecPeak {
  mz: number;
  intensity: number; // relative abundance 0-100
  formula: string;
  label: string;
  mechanism?: string;
  isMolecularIon?: boolean;
  isBasePeak?: boolean;
  isIsotopePeak?: boolean;
}

export interface GCProperties {
  boilingPointC: number;
  /** Polarity index 0 (non-polar) to 10 (highly polar / H-bonding) */
  polarityIndex: number;
  /** Kovats retention index on non-polar DB-1 column */
  riNonPolar: number;
  /** Kovats retention index on polar Carbowax (PEG) column */
  riPolar: number;
  /** Typical FID response factor relative to hexane */
  fidResponse: number;
}

export interface MoleculeEntry {
  id: string;
  name: string;
  iupacName: string;
  formula: string;
  condensedFormula: string;
  molarMass: number;
  functionalClass: FunctionalClass;
  pointGroup: string;
  centrosymmetric: boolean;
  dipoleMomentDebye: number;
  summary: string;
  aLevelKeyFeatures: string[];
  degreeKeyFeatures: string[];
  atoms: AtomNode[];
  bonds: BondEdge[];
  modes: VibrationalMode[];
  hNMR: ProtonNMRPeak[];
  cNMR: CarbonNMRPeak[];
  massSpec: MassSpecPeak[];
  gc: GCProperties;
}

export interface ReferenceIRBand {
  bond: string;
  compoundClass: string;
  rangeMin: number;
  rangeMax: number;
  appearance: string;
  level: CurriculumLevel;
}

export interface ReferenceNMRBand {
  type: '1H' | '13C';
  environment: string;
  rangeMin: number;
  rangeMax: number;
  notes: string;
}
