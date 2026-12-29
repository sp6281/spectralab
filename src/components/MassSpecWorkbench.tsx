import React, { useEffect, useState } from 'react';
import {
  CurriculumLevel,
  MassSpecPeak,
  MoleculeEntry,
} from '../types/spectroscopy';
import { COMMON_MS_FRAGMENTS } from '../data/referenceData';

interface MassSpecWorkbenchProps {
  molecule: MoleculeEntry;
  level: CurriculumLevel;
}

export const MassSpecWorkbench: React.FC<MassSpecWorkbenchProps> = ({
  molecule,
  level,
}) => {
  const basePeak =
    molecule.massSpec.find((p) => p.isBasePeak) ?? molecule.massSpec[0];
  const molecularIon = molecule.massSpec.find((p) => p.isMolecularIon);

  const [activePeak, setActivePeak] = useState<MassSpecPeak | null>(basePeak ?? null);

  useEffect(() => {
    setActivePeak(
      molecule.massSpec.find((p) => p.isBasePeak) ?? molecule.massSpec[0] ?? null
    );
  }, [molecule.id]);

  const maxMz = Math.max(
    65,
    Math.ceil((Math.max(...molecule.massSpec.map((p) => p.mz)) + 14) / 10) * 10
  );

  const viewW = 760;
  const viewH = 300;
  const pad = { top: 28, right: 24, bottom: 42, left: 54 };
  const plotW = viewW - pad.left - pad.right;
  const plotH = viewH - pad.top - pad.bottom;

  const mzToX = (mz: number) => pad.left + (mz / maxMz) * plotW;
  const intToY = (intensity: number) => pad.top + ((100 - intensity) / 100) * plotH;

  const xTicks: number[] = [];
  const step = maxMz > 100 ? 20 : 10;
  for (let t = 0; t <= maxMz; t += step) xTicks.push(t);

  const hasNitrogen = molecule.formula.includes('N');
  const hasChlorine = molecule.formula.includes('Cl');
  const roundedMr = Math.round(molecule.molarMass);

  return (
    <div className="space-y-4">
      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Molecular Ion [M]⁺•</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {molecularIon ? molecularIon.mz : roundedMr}
            </span>
            <span className="text-xs font-mono text-slate-400">m/z</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Exact Mᵣ: {molecule.molarMass.toFixed(2)} g·mol⁻¹
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Base Peak (100%)</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-rose-700">
              {basePeak?.mz ?? '—'}
            </span>
            <span className="text-xs font-mono text-slate-400">m/z</span>
          </div>
          <div className="text-xs font-mono text-slate-600 mt-0.5 truncate">
            {basePeak?.formula ?? '—'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Nitrogen Rule</div>
          <div className="mt-1 text-base font-semibold text-slate-900">
            {hasNitrogen ? 'Odd M⁺ (Odd # of N)' : 'Even M⁺ (0 or Even N)'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {hasNitrogen
              ? 'Odd nominal mass confirms 1 nitrogen atom.'
              : 'Even nominal mass with C, H, O, Cl.'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Isotope Pattern</div>
          <div className="mt-1 text-base font-semibold text-slate-900">
            {hasChlorine ? 'M : M+2 : M+4 = 9:6:1' : '¹³C [M+1]⁺ (~1.1% per C)'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {hasChlorine
              ? 'Characteristic two-chlorine (³⁵Cl / ³⁷Cl) cluster.'
              : 'Standard organic carbon-13 abundance.'}
          </div>
        </div>
      </div>

      {/* Interactive Mass Spectrum Plot + Fragment Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-0.5 bg-rose-700" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Electron Ionization Mass Spectrum (EI-MS, 70 eV)
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {activePeak
                ? `m/z ${activePeak.mz} (${activePeak.intensity}% · ${activePeak.formula})`
                : 'Hover any ion peak'}
            </span>
          </div>

          <div className="px-2 py-2">
            <svg
              viewBox={`0 0 ${viewW} ${viewH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={`Mass spectrum of ${molecule.name}`}
            >
              <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="#ffffff" />

              {/* Y Grid */}
              {[0, 25, 50, 75, 100].map((y) => (
                <g key={`ms-y-${y}`}>
                  <line
                    x1={pad.left}
                    y1={intToY(y)}
                    x2={pad.left + plotW}
                    y2={intToY(y)}
                    stroke="#f1f5f9"
                  />
                  <text
                    x={pad.left - 8}
                    y={intToY(y) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#64748b"
                  >
                    {y}
                  </text>
                </g>
              ))}

              {/* X Ticks */}
              {xTicks.map((t) => (
                <g key={`ms-x-${t}`}>
                  <line
                    x1={mzToX(t)}
                    y1={pad.top + plotH}
                    x2={mzToX(t)}
                    y2={pad.top + plotH + 4}
                    stroke="#94a3b8"
                  />
                  <text
                    x={mzToX(t)}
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

              {/* Mass loss arrow between M+ and selected fragment */}
              {molecularIon &&
                activePeak &&
                activePeak.mz < molecularIon.mz && (
                  <g className="pointer-events-none">
                    <line
                      x1={mzToX(molecularIon.mz)}
                      y1={pad.top + 14}
                      x2={mzToX(activePeak.mz)}
                      y2={pad.top + 14}
                      stroke="#64748b"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={(mzToX(molecularIon.mz) + mzToX(activePeak.mz)) / 2}
                      y={pad.top + 10}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#475569"
                    >
                      Δm = −{molecularIon.mz - activePeak.mz} Da
                    </text>
                  </g>
                )}

              {/* Stick Peaks */}
              {molecule.massSpec.map((peak) => {
                const px = mzToX(peak.mz);
                const py = intToY(peak.intensity);
                const isSelected = activePeak?.mz === peak.mz;

                const barColor = peak.isMolecularIon
                  ? '#1d4ed8'
                  : peak.isIsotopePeak
                    ? '#d97706'
                    : '#be123c';

                return (
                  <g
                    key={peak.mz}
                    className="cursor-pointer"
                    onMouseEnter={() => setActivePeak(peak)}
                    onClick={() => setActivePeak(peak)}
                  >
                    {/* Generous invisible hit area */}
                    <rect
                      x={px - 9}
                      y={pad.top}
                      width={18}
                      height={plotH}
                      fill={isSelected ? 'rgba(190, 18, 60, 0.08)' : 'transparent'}
                    />
                    <line
                      x1={px}
                      y1={pad.top + plotH}
                      x2={px}
                      y2={py}
                      stroke={barColor}
                      strokeWidth={isSelected ? 4.5 : 2.8}
                      strokeLinecap="butt"
                    />
                    <text
                      x={px}
                      y={Math.max(pad.top + 24, py - 6)}
                      textAnchor="middle"
                      fontSize={isSelected ? '10.5' : '9.5'}
                      fontWeight={isSelected ? 600 : 500}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={isSelected ? '#0f172a' : '#475569'}
                    >
                      {peak.mz}
                      {peak.isMolecularIon ? ' (M⁺)' : ''}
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
                Mass-to-Charge Ratio (m/z)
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
                Relative Intensity (%)
              </text>
            </svg>
          </div>
        </div>

        {/* Fragment Inspector Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Fragment Ion Inspector
            </h3>

            {activePeak ? (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-baseline justify-between border-b border-slate-100 pb-2">
                  <span className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
                    m/z {activePeak.mz}
                  </span>
                  <span className="font-mono text-rose-700 font-semibold">
                    {activePeak.formula}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>
                    <div className="text-slate-400">Relative Abundance</div>
                    <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {activePeak.intensity}%
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Mass Lost from M⁺</div>
                    <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {molecularIon && activePeak.mz < molecularIon.mz
                        ? `−${molecularIon.mz - activePeak.mz} Da`
                        : activePeak.isIsotopePeak
                          ? `+${activePeak.mz - (molecularIon?.mz ?? activePeak.mz)} Da (Isotope)`
                          : '0 Da (Intact)'}
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <div className="font-medium text-slate-800">{activePeak.label}</div>
                  {activePeak.mechanism && (
                    <p className="text-slate-600 leading-relaxed mt-1">
                      {activePeak.mechanism}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Hover over any peak to inspect its ion formula and fragmentation pathway.
              </p>
            )}

            {/* Peak Table */}
            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Major Fragment Ions
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden max-h-48 overflow-y-auto">
                {molecule.massSpec.map((p) => (
                  <button
                    key={p.mz}
                    type="button"
                    onMouseEnter={() => setActivePeak(p)}
                    onClick={() => setActivePeak(p)}
                    className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      activePeak?.mz === p.mz
                        ? 'bg-rose-50 text-rose-900'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="font-mono tabular-nums font-semibold">
                      m/z {p.mz}
                    </span>
                    <span className="font-mono text-[11px] truncate text-slate-600">
                      {p.formula}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      {p.intensity}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {level === 'degree' && (
            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-700">High-Resolution MS Note:</span>{' '}
              Accurate mass to 4 decimal places distinguishes isobars such as Ethanoic acid (60.0211 Da) vs Propan-2-ol (60.0575 Da).
            </div>
          )}
        </div>
      </div>

      {/* Common Diagnostic Fragments Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
          Diagnostic Organic Fragmentation Reference
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {COMMON_MS_FRAGMENTS.slice(0, 4).map((f) => (
            <div key={f.mz} className="border border-slate-100 bg-slate-50/60 rounded-md p-2.5">
              <div className="flex items-baseline justify-between font-mono">
                <span className="font-semibold text-slate-900">m/z {f.mz}</span>
                <span className="text-rose-700">{f.formula}</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">{f.origin}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
