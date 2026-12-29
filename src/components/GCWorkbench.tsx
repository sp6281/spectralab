import React, { useMemo, useState } from 'react';
import { MOLECULE_MAP, MOLECULES } from '../data/molecules';
import { CurriculumLevel, MoleculeEntry } from '../types/spectroscopy';
import { GCPeakResult, simulateGasChromatogram } from '../utils/spectralMath';

interface GCWorkbenchProps {
  selectedMolecule: MoleculeEntry;
  onSelectMolecule: (id: string) => void;
  level: CurriculumLevel;
}

type MixturePresetId = 'pure' | 'oxygenates' | 'isomers' | 'aromatics' | 'custom';

const PRESETS: { id: MixturePresetId; label: string; description: string; ids: string[] }[] = [
  {
    id: 'oxygenates',
    label: 'Oxygenates Lab Mix',
    description: 'Separates Ethanal, Propanone, Ethanol, Ethyl Ethanoate, and Ethanoic Acid.',
    ids: ['ethanal', 'propanone', 'ethanol', 'ethyl-ethanoate', 'ethanoic-acid'],
  },
  {
    id: 'isomers',
    label: 'cis / trans Isomers',
    description: 'Separates trans-1,2-Dichloroethene (48.7 °C) from cis-1,2-Dichloroethene (60.3 °C).',
    ids: ['trans-dce', 'cis-dce', 'benzene'],
  },
  {
    id: 'aromatics',
    label: 'Polarity Flip Demo',
    description: 'Switch Non-Polar vs Polar column to watch Benzene (80.1 °C) and Ethanol (78.4 °C) swap elution order!',
    ids: ['propanone', 'ethanol', 'benzene', 'cyclohexene', 'benzaldehyde'],
  },
  {
    id: 'pure',
    label: 'Selected Pure Sample',
    description: 'Injects only the currently selected compound plus dichloromethane solvent front.',
    ids: [],
  },
];

export const GCWorkbench: React.FC<GCWorkbenchProps> = ({
  selectedMolecule,
  onSelectMolecule,
  level,
}) => {
  const [preset, setPreset] = useState<MixturePresetId>('aromatics');
  const [customIds, setCustomIds] = useState<string[]>([
    'propanone',
    'ethanol',
    'benzene',
    'ethyl-ethanoate',
  ]);
  const [columnTempC, setColumnTempC] = useState<number>(85);
  const [columnPolarity, setColumnPolarity] = useState<'non-polar' | 'polar'>('non-polar');
  const [flowRate, setFlowRate] = useState<number>(1.5);
  const [hoveredPeakId, setHoveredPeakId] = useState<string | null>(null);

  const activeIds = useMemo(() => {
    if (preset === 'pure') return [selectedMolecule.id];
    if (preset === 'custom') return customIds.length > 0 ? customIds : [selectedMolecule.id];
    const found = PRESETS.find((p) => p.id === preset);
    const ids = found ? [...found.ids] : [selectedMolecule.id];
    if (!ids.includes(selectedMolecule.id) && selectedMolecule.gc.boilingPointC > -60) {
      ids.push(selectedMolecule.id);
    }
    return ids;
  }, [preset, customIds, selectedMolecule]);

  const mixture = useMemo(() => {
    const valid = activeIds
      .map((id) => MOLECULE_MAP[id])
      .filter((m): m is MoleculeEntry => Boolean(m));
    const frac = 1 / Math.max(1, valid.length);
    return valid.map((m) => ({ molecule: m, moleFraction: frac }));
  }, [activeIds]);

  const sim = useMemo(
    () => simulateGasChromatogram(mixture, columnTempC, columnPolarity, flowRate),
    [mixture, columnTempC, columnPolarity, flowRate]
  );

  const totalArea = sim.peaks.reduce((sum, p) => sum + p.area, 0) || 1;
  const activePeak: GCPeakResult | null =
    sim.peaks.find((p) => p.molecule.id === hoveredPeakId) ??
    sim.peaks.find((p) => p.molecule.id === selectedMolecule.id) ??
    sim.peaks[0] ??
    null;

  const viewW = 760;
  const viewH = 290;
  const pad = { top: 28, right: 24, bottom: 42, left: 52 };
  const plotW = viewW - pad.left - pad.right;
  const plotH = viewH - pad.top - pad.bottom;

  const tToX = (t: number) => pad.left + (t / sim.maxTime) * plotW;
  const sToY = (s: number) => pad.top + ((100 - s) / 100) * plotH;

  const curvePath = useMemo(
    () =>
      sim.curve
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'}${tToX(pt.time).toFixed(1)},${sToY(pt.signal).toFixed(1)}`
        )
        .join(' '),
    [sim]
  );

  const xTicks: number[] = [];
  const tickStep = sim.maxTime > 20 ? 5 : sim.maxTime > 12 ? 2 : 1;
  for (let t = 0; t <= sim.maxTime; t += tickStep) xTicks.push(t);

  const toggleCustomMolecule = (id: string) => {
    setPreset('custom');
    setCustomIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      {/* Mixture Preset & Instrument Controls Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  preset === p.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                preset === 'custom'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Mix
            </button>
          </div>

          {/* Stationary Phase Polarity Switch */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Column Phase:</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setColumnPolarity('non-polar')}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  columnPolarity === 'non-polar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Non-Polar (DB-1)
              </button>
              <button
                type="button"
                onClick={() => setColumnPolarity('polar')}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  columnPolarity === 'polar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Polar (Carbowax PEG)
              </button>
            </div>
          </div>
        </div>

        {/* Sliders Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          <label className="flex flex-col gap-1.5 text-xs">
            <span className="flex justify-between text-slate-600">
              <span>Oven Temperature</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {columnTempC} °C
              </span>
            </span>
            <input
              type="range"
              min={40}
              max={200}
              step={5}
              value={columnTempC}
              onChange={(e) => setColumnTempC(parseInt(e.target.value, 10))}
              className="accent-sky-600 h-1.5 bg-slate-200 rounded cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="flex justify-between text-slate-600">
              <span>Carrier Gas Flow (He)</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {flowRate.toFixed(1)} mL/min
              </span>
            </span>
            <input
              type="range"
              min={0.6}
              max={3.0}
              step={0.1}
              value={flowRate}
              onChange={(e) => setFlowRate(parseFloat(e.target.value))}
              className="accent-sky-600 h-1.5 bg-slate-200 rounded cursor-pointer"
            />
          </label>

          <div className="flex flex-col justify-center text-xs text-slate-600">
            <div className="font-medium text-slate-800">
              {columnPolarity === 'non-polar'
                ? 'Separation Driver: Boiling Point (Volatility)'
                : 'Separation Driver: Polarity & H-Bonding'}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {columnPolarity === 'non-polar'
                ? 'Lower boiling-point analytes elute first on non-polar PDMS.'
                : 'Polar alcohols & acids interact strongly with PEG and elute much later.'}
            </p>
          </div>
        </div>

        {/* Custom Mixture Selector */}
        {preset === 'custom' && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
            {MOLECULES.filter((m) => m.gc.boilingPointC > -60).map((m) => {
              const checked = customIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleCustomMolecule(m.id)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                    checked
                      ? 'bg-sky-50 border-sky-300 text-sky-900 font-medium'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main GC Plot + Peak Integration Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-0.5 bg-sky-600" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Gas Chromatogram (GC-FID)
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {activePeak
                ? `${activePeak.molecule.name} · tR = ${activePeak.retentionTimeMin.toFixed(2)} min`
                : `Run time: ${sim.maxTime} min`}
            </span>
          </div>

          <div className="px-2 py-2">
            <svg
              viewBox={`0 0 ${viewW} ${viewH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Simulated Gas Chromatogram"
            >
              <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="#ffffff" />

              {[0, 25, 50, 75, 100].map((y) => (
                <g key={`gc-y-${y}`}>
                  <line
                    x1={pad.left}
                    y1={sToY(y)}
                    x2={pad.left + plotW}
                    y2={sToY(y)}
                    stroke="#f1f5f9"
                  />
                  <text
                    x={pad.left - 8}
                    y={sToY(y) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#64748b"
                  >
                    {y}
                  </text>
                </g>
              ))}

              {xTicks.map((t) => (
                <g key={`gc-x-${t}`}>
                  <line
                    x1={tToX(t)}
                    y1={pad.top}
                    x2={tToX(t)}
                    y2={pad.top + plotH}
                    stroke="#f1f5f9"
                  />
                  <line
                    x1={tToX(t)}
                    y1={pad.top + plotH}
                    x2={tToX(t)}
                    y2={pad.top + plotH + 4}
                    stroke="#94a3b8"
                  />
                  <text
                    x={tToX(t)}
                    y={pad.top + plotH + 17}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#475569"
                  >
                    {t}
                  </text>
                </g>
              ))}

              {/* Solvent front label */}
              <text
                x={tToX(sim.solventTime)}
                y={pad.top + plotH - 58}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fill="#94a3b8"
              >
                Solvent (t₀)
              </text>

              {/* Highlight active analyte retention time */}
              {activePeak && (
                <g>
                  <rect
                    x={tToX(activePeak.retentionTimeMin - activePeak.widthMin * 2.2)}
                    y={pad.top}
                    width={Math.max(
                      12,
                      tToX(activePeak.retentionTimeMin + activePeak.widthMin * 2.2) -
                        tToX(activePeak.retentionTimeMin - activePeak.widthMin * 2.2)
                    )}
                    height={plotH}
                    fill="rgba(2, 132, 199, 0.10)"
                  />
                  <line
                    x1={tToX(activePeak.retentionTimeMin)}
                    y1={pad.top}
                    x2={tToX(activePeak.retentionTimeMin)}
                    y2={pad.top + plotH}
                    stroke="#0284c7"
                    strokeDasharray="3 3"
                  />
                </g>
              )}

              {/* Chromatogram Curve */}
              <path
                d={curvePath}
                fill="none"
                stroke="#0284c7"
                strokeWidth={2}
                strokeLinejoin="round"
              />

              {/* Interactive Peak Labels */}
              {sim.peaks.map((pk, idx) => {
                const px = tToX(pk.retentionTimeMin);
                const isSelected = activePeak?.molecule.id === pk.molecule.id;
                const staggerY = pad.top + 14 + (idx % 2) * 14;
                return (
                  <g
                    key={pk.molecule.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPeakId(pk.molecule.id)}
                    onClick={() => onSelectMolecule(pk.molecule.id)}
                  >
                    <rect
                      x={px - 14}
                      y={pad.top}
                      width={28}
                      height={plotH}
                      fill="transparent"
                    />
                    <text
                      x={px}
                      y={staggerY}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={isSelected ? 600 : 500}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={isSelected ? '#0369a1' : '#475569'}
                    >
                      {pk.molecule.name}
                    </text>
                  </g>
                );
              })}

              <rect
                x={pad.left}
                y={pad.top}
                width={plotW}
                height={plotH}
                fill="none"
                stroke="#cbd5e1"
              />

              <text
                x={pad.left + plotW / 2}
                y={viewH - 6}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={500}
                fill="#475569"
              >
                Retention Time tR (minutes)
              </text>
              <text
                x={14}
                y={pad.top + plotH / 2}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={500}
                fill="#475569"
                transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
              >
                FID Detector Response
              </text>
            </svg>
          </div>
        </div>

        {/* Peak Table & Chromatography Notes */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Elution Order &amp; Peak Integration
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any peak to load its full IR, Raman, NMR, and MS data.
              </p>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
              {sim.peaks.map((pk, idx) => {
                const isSelected = activePeak?.molecule.id === pk.molecule.id;
                const areaPct = (pk.area / totalArea) * 100;
                return (
                  <button
                    key={pk.molecule.id}
                    type="button"
                    onMouseEnter={() => setHoveredPeakId(pk.molecule.id)}
                    onClick={() => onSelectMolecule(pk.molecule.id)}
                    className={`w-full px-3 py-2 text-left text-xs transition-colors ${
                      isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {idx + 1}. {pk.molecule.name}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-sky-700">
                        {pk.retentionTimeMin.toFixed(2)} min
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      <span>bp {pk.molecule.gc.boilingPointC.toFixed(1)} °C</span>
                      <span>Area {areaPct.toFixed(1)}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed space-y-1.5">
            <div className="font-semibold text-slate-800">
              {level === 'a-level' ? 'A-Level GC-MS Concept' : 'Degree Resolution & Van Deemter Note'}
            </div>
            <p>
              {level === 'a-level'
                ? 'Retention time depends on each analyte’s affinity for the stationary phase vs volatility in the mobile carrier gas. Area under each peak is proportional to concentration.'
                : 'Raising oven temperature decreases partition ratio k′, speeding elution at the cost of resolution (Rₛ). Try switching Non-Polar DB-1 to Polar Carbowax on the Polarity Flip Demo to observe Ethanol (bp 78.4 °C) overtake Benzene (bp 80.1 °C).'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
