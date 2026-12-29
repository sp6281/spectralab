import { MoleculeEntry, ProtonNMRPeak, VibrationalMode } from '../types/spectroscopy';

/**
 * Computes a realistic synthetic IR transmittance (%) curve from 4000 down to 400 cm^-1
 * using Lorentzian-Gaussian (pseudo-Voigt) band profiles and Beer-Lambert conversion.
 */
export function generateIRCurve(
  modes: VibrationalMode[],
  minWn = 400,
  maxWn = 4000,
  samples = 720,
  mode: 'transmittance' | 'absorbance' = 'transmittance'
): { wn: number; value: number }[] {
  const points: { wn: number; value: number }[] = [];
  const step = (maxWn - minWn) / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const wn = maxWn - i * step; // Standard IR: high to low wavenumber left-to-right
    let absorbance = 0.015; // realistic subtle baseline

    for (const m of modes) {
      if (m.irIntensity <= 0.005) continue;
      const gamma = m.fwhm / 2;
      const diff = wn - m.wavenumber;
      // Pseudo-Voigt: 65% Lorentzian + 35% Gaussian for realistic IR band tails
      const lorentz = 1 / (1 + (diff / gamma) ** 2);
      const gauss = Math.exp(-Math.LN2 * (diff / gamma) ** 2);
      const shape = 0.65 * lorentz + 0.35 * gauss;
      // Map irIntensity [0..1] to realistic peak absorbance [0..1.35]
      const peakA = m.irIntensity * 1.35;
      absorbance += peakA * shape;
    }

    if (mode === 'transmittance') {
      const transmittance = Math.max(2, Math.min(100, Math.pow(10, -absorbance) * 100));
      points.push({ wn, value: transmittance });
    } else {
      points.push({ wn, value: Math.min(1.6, absorbance) });
    }
  }
  return points;
}

/**
 * Computes a realistic synthetic Raman intensity curve (0 to 100) from 4000 down to 400 cm^-1.
 * Raman bands are typically sharper (narrower FWHM) and rise upward from a flat baseline.
 */
export function generateRamanCurve(
  modes: VibrationalMode[],
  minWn = 400,
  maxWn = 4000,
  samples = 720
): { wn: number; value: number }[] {
  const points: { wn: number; value: number }[] = [];
  const step = (maxWn - minWn) / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const wn = maxWn - i * step;
    let intensity = 1.2; // clean baseline

    for (const m of modes) {
      if (m.ramanIntensity <= 0.005) continue;
      const gamma = Math.max(10, m.fwhm * 0.42);
      const diff = wn - m.wavenumber;
      const lorentz = 1 / (1 + (diff / gamma) ** 2);
      const gauss = Math.exp(-Math.LN2 * (diff / gamma) ** 2);
      const shape = 0.55 * lorentz + 0.45 * gauss;
      intensity += m.ramanIntensity * 94 * shape;
    }

    points.push({ wn, value: Math.min(100, intensity) });
  }
  return points;
}

/**
 * Generates a realistic 1H NMR spectrum curve (12.5 ppm down to 0 ppm) with Pascal's triangle
 * multiplet splitting at a given spectrometer field (default 400 MHz).
 */
export function generateProtonNMRCurve(
  peaks: ProtonNMRPeak[],
  minPpm = 0,
  maxPpm = 12.5,
  samples = 1100,
  mhz = 400
): { ppm: number; value: number }[] {
  const points: { ppm: number; value: number }[] = [];
  const step = (maxPpm - minPpm) / (samples - 1);

  // Precompute sub-lines for every multiplet
  const lines: { center: number; height: number; width: number }[] = [
    // TMS reference at 0.00 ppm
    { center: 0.0, height: 0.14, width: 0.018 },
  ];

  const pascalWeights: Record<string, number[]> = {
    s: [1],
    'br s': [1],
    d: [1, 1],
    t: [1, 2, 1],
    q: [1, 3, 3, 1],
    sextet: [1, 5, 10, 10, 5, 1],
    m: [0.4, 0.9, 1.0, 0.9, 0.4],
  };

  for (const p of peaks) {
    const weights = pascalWeights[p.multiplicity] || [1];
    const sumW = weights.reduce((a, b) => a + b, 0);
    // Exaggerate J slightly for crisp visual legibility on a 12.5 ppm sweep
    const jPpm = p.jHz > 0 ? Math.max(0.045, (p.jHz / mhz) * 2.4) : 0;
    const width = p.multiplicity === 'br s' ? 0.095 : 0.022;
    const mid = (weights.length - 1) / 2;

    weights.forEach((w, idx) => {
      const center = p.shift + (idx - mid) * jPpm;
      const height = (p.integration * (w / sumW)) * (p.multiplicity === 'br s' ? 0.42 : 1.0);
      lines.push({ center, height, width });
    });
  }

  let maxVal = 0.01;
  const raw: { ppm: number; value: number }[] = [];

  for (let i = 0; i < samples; i++) {
    const ppm = maxPpm - i * step;
    let y = 0;
    for (const l of lines) {
      const d = (ppm - l.center) / l.width;
      if (Math.abs(d) > 12) continue;
      y += l.height / (1 + d * d);
    }
    if (y > maxVal) maxVal = y;
    raw.push({ ppm, value: y });
  }

  for (const pt of raw) {
    points.push({ ppm: pt.ppm, value: (pt.value / maxVal) * 92 });
  }

  return points;
}

export interface GCPeakResult {
  molecule: MoleculeEntry;
  retentionTimeMin: number;
  widthMin: number;
  area: number;
  height: number;
}

/**
 * Simulates capillary Gas Chromatography (GC-FID) retention times and Gaussian peak shapes
 * as a function of column temperature, stationary phase polarity, and carrier gas flow rate.
 */
export function simulateGasChromatogram(
  mixture: { molecule: MoleculeEntry; moleFraction: number }[],
  columnTempC: number,
  columnPolarity: 'non-polar' | 'polar',
  flowRateMlMin: number
): {
  peaks: GCPeakResult[];
  curve: { time: number; signal: number }[];
  maxTime: number;
  solventTime: number;
} {
  // Dead time t0 (void time) inversely proportional to carrier flow rate (baseline 1.0 min at 1.5 mL/min)
  const t0 = 1.5 / Math.max(0.5, flowRateMlMin);
  const solventTime = t0 + 0.18;

  const peaks: GCPeakResult[] = mixture.map(({ molecule, moleFraction }) => {
    const ri = columnPolarity === 'non-polar' ? molecule.gc.riNonPolar : molecule.gc.riPolar;
    // Van't Hoff-like temperature dependence: every +20°C roughly halves retention factor k'
    const baseLogK = (ri - 260) / 280 - (columnTempC - 60) / 48;
    const kPrime = Math.max(0.18, Math.pow(2.15, baseLogK));
    const retentionTimeMin = t0 * (1 + kPrime);

    // Band broadening scales gently with retention time and Van Deemter efficiency around 1.5 mL/min
    const flowPenalty = 1 + 0.18 * Math.abs(flowRateMlMin - 1.5);
    const widthMin = Math.max(0.06, (0.045 + 0.028 * retentionTimeMin) * flowPenalty);
    const area = moleFraction * molecule.gc.fidResponse * 100;
    const height = area / (widthMin * Math.sqrt(2 * Math.PI));

    return {
      molecule,
      retentionTimeMin,
      widthMin,
      area,
      height,
    };
  });

  peaks.sort((a, b) => a.retentionTimeMin - b.retentionTimeMin);

  const lastRt = peaks.length > 0 ? peaks[peaks.length - 1].retentionTimeMin : 5;
  const maxTime = Math.max(8, Math.ceil(lastRt * 1.25));
  const samples = 640;
  const step = maxTime / (samples - 1);

  const rawCurve: { time: number; signal: number }[] = [];
  let maxSignal = 1;

  for (let i = 0; i < samples; i++) {
    const t = i * step;
    // Solvent front peak (unretained dichloromethane/hexane marker)
    let sig = 0.6;
    const dSol = (t - solventTime) / 0.06;
    if (Math.abs(dSol) < 6) {
      sig += 24 * Math.exp(-0.5 * dSol * dSol);
    }

    for (const p of peaks) {
      const d = (t - p.retentionTimeMin) / p.widthMin;
      if (Math.abs(d) > 6) continue;
      sig += p.height * Math.exp(-0.5 * d * d);
    }
    if (sig > maxSignal) maxSignal = sig;
    rawCurve.push({ time: t, signal: sig });
  }

  const curve = rawCurve.map((pt) => ({
    time: pt.time,
    signal: (pt.signal / maxSignal) * 95,
  }));

  return { peaks, curve, maxTime, solventTime };
}
