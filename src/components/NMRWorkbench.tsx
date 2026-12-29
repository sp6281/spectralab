import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CarbonNMRPeak,
  CurriculumLevel,
  MoleculeEntry,
  ProtonNMRPeak,
  VibrationalMode,
} from '../types/spectroscopy';
import { generateProtonNMRCurve } from '../utils/spectralMath';
import { MoleculeVisualizer } from './MoleculeVisualizer';
import { VibrationalSpectrumChart } from './VibrationalSpectrumChart';

interface NMRWorkbenchProps {
  molecule: MoleculeEntry;
  level: CurriculumLevel;
}

export const NMRWorkbench: React.FC<NMRWorkbenchProps> = ({ molecule, level }) => {
  const [activeHPeak, setActiveHPeak] = useState<ProtonNMRPeak | null>(
    molecule.hNMR[0] ?? null
  );
  const [activeCPeak, setActiveCPeak] = useState<CarbonNMRPeak | null>(null);
  const [activeIRMode, setActiveIRMode] = useState<VibrationalMode | null>(null);
  const [d2oShake, setD2oShake] = useState(false);
  const [showIRAlongside, setShowIRAlongside] = useState(true);
  const [hCursorPpm, setHCursorPpm] = useState<number | null>(null);
  const [cCursorPpm, setCCursorPpm] = useState<number | null>(null);

  const hSvgRef = useRef<SVGSVGElement | null>(null);
  const cSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    setActiveHPeak(molecule.hNMR[0] ?? null);
    setActiveCPeak(null);
    setActiveIRMode(null);
    setD2oShake(false);
  }, [molecule.id]);

  // Filter out exchangeable O-H / N-H / COOH peaks when D2O shake is enabled
  const visibleHPeaks = useMemo(() => {
    if (!d2oShake) return molecule.hNMR;
    return molecule.hNMR.filter(
      (p) => !p.environment.includes('OH') && !p.environment.includes('NH')
    );
  }, [molecule.hNMR, d2oShake]);

  const hasExchangeableProtons = useMemo(
    () =>
      molecule.hNMR.some(
        (p) => p.environment.includes('OH') || p.environment.includes('NH')
      ),
    [molecule.hNMR]
  );

  // 1H NMR SVG Geometry (12.5 ppm left -> 0.0 ppm right)
  const hViewW = 760;
  const hViewH = 220;
  const pad = { top: 24, right: 22, bottom: 34, left: 46 };
  const plotW = hViewW - pad.left - pad.right;
  const hPlotH = hViewH - pad.top - pad.bottom;

  const hMin = -0.3;
  const hMax = 12.5;
  const hPpmToX = (ppm: number) => pad.left + ((hMax - ppm) / (hMax - hMin)) * plotW;
  const xToHPpm = (x: number) => hMax - ((x - pad.left) / plotW) * (hMax - hMin);
  const hValToY = (v: number) => pad.top + ((100 - v) / 100) * hPlotH;

  const hCurve = useMemo(
    () => generateProtonNMRCurve(visibleHPeaks, hMin, hMax, 1000, 400),
    [visibleHPeaks]
  );

  const hPath = useMemo(
    () =>
      hCurve
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'}${hPpmToX(pt.ppm).toFixed(1)},${hValToY(pt.value).toFixed(1)}`
        )
        .join(' '),
    [hCurve]
  );

  // 13C NMR Geometry (220 ppm left -> 0 ppm right)
  const cViewW = 760;
  const cViewH = 190;
  const cPlotH = cViewH - pad.top - pad.bottom;
  const cMin = -5;
  const cMax = 220;
  const cPpmToX = (ppm: number) => pad.left + ((cMax - ppm) / (cMax - cMin)) * plotW;
  const xToCPpm = (x: number) => cMax - ((x - pad.left) / plotW) * (cMax - cMin);

  const handleHPointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = hSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (hViewW / rect.width);
    if (x < pad.left || x > hViewW - pad.right) {
      setHCursorPpm(null);
      return;
    }
    const ppm = xToHPpm(x);
    setHCursorPpm(ppm);
    let nearest: ProtonNMRPeak | null = null;
    let bestD = 0.65;
    for (const p of visibleHPeaks) {
      const d = Math.abs(p.shift - ppm);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (nearest) {
      setActiveHPeak(nearest);
      setActiveCPeak(null);
      setActiveIRMode(null);
    }
  };

  const handleCPointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = cSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (cViewW / rect.width);
    if (x < pad.left || x > cViewW - pad.right) {
      setCCursorPpm(null);
      return;
    }
    const ppm = xToCPpm(x);
    setCCursorPpm(ppm);
    let nearest: CarbonNMRPeak | null = null;
    let bestD = 12;
    for (const p of molecule.cNMR) {
      const d = Math.abs(p.shift - ppm);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (nearest) {
      setActiveCPeak(nearest);
      setActiveHPeak(null);
      setActiveIRMode(null);
    }
  };

  const highlightedAtomIds = activeHPeak
    ? activeHPeak.atomIds
    : activeCPeak
      ? activeCPeak.atomIds
      : [];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Combined NMR &amp; IR Analysis</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>Hover any ¹H or ¹³C signal to highlight those nuclei directly on the structure</span>
        </div>

        <div className="flex items-center gap-4 text-xs">
          {hasExchangeableProtons && (
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={d2oShake}
                onChange={(e) => setD2oShake(e.target.checked)}
                className="accent-indigo-700 rounded"
              />
              <span>D₂O Shake Test</span>
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showIRAlongside}
              onChange={(e) => setShowIRAlongside(e.target.checked)}
              className="accent-blue-700 rounded"
            />
            <span>Show IR Alongside</span>
          </label>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Spectra Column */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* 1H NMR Chart */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-0.5 bg-indigo-700" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  ¹H NMR Spectrum (400 MHz, CDCl₃)
                </h3>
                {d2oShake && (
                  <span className="text-xs font-mono text-indigo-700">
                    · D₂O added (O–H / N–H exchanged)
                  </span>
                )}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-600">
                {hCursorPpm !== null
                  ? `δ ${hCursorPpm.toFixed(2)} ppm`
                  : activeHPeak
                    ? `δ ${activeHPeak.shift.toFixed(2)} ppm (${activeHPeak.multiplicity}, ${activeHPeak.integration}H)`
                    : '12.5 – 0.0 ppm'}
              </div>
            </div>

            {molecule.hNMR.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <p className="font-medium text-slate-700">No ¹H NMR Signal</p>
                <p className="mt-1">
                  {molecule.name} ({molecule.formula}) contains no hydrogen atoms, so it is silent in ¹H NMR spectroscopy.
                </p>
              </div>
            ) : (
              <div className="px-2 py-1.5">
                <svg
                  ref={hSvgRef}
                  viewBox={`0 0 ${hViewW} ${hViewH}`}
                  className="w-full h-auto block cursor-crosshair select-none"
                  onMouseMove={handleHPointerMove}
                  onMouseLeave={() => setHCursorPpm(null)}
                  role="img"
                  aria-label={`Proton NMR spectrum of ${molecule.name}`}
                >
                  <rect x={pad.left} y={pad.top} width={plotW} height={hPlotH} fill="#ffffff" />

                  {[12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((tick) => (
                    <g key={`h-t-${tick}`}>
                      <line
                        x1={hPpmToX(tick)}
                        y1={pad.top}
                        x2={hPpmToX(tick)}
                        y2={pad.top + hPlotH}
                        stroke="#f1f5f9"
                        strokeWidth={1}
                      />
                      <line
                        x1={hPpmToX(tick)}
                        y1={pad.top + hPlotH}
                        x2={hPpmToX(tick)}
                        y2={pad.top + hPlotH + 4}
                        stroke="#94a3b8"
                      />
                      <text
                        x={hPpmToX(tick)}
                        y={pad.top + hPlotH + 16}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#475569"
                      >
                        {tick}
                      </text>
                    </g>
                  ))}

                  {/* TMS label */}
                  <text
                    x={hPpmToX(0)}
                    y={pad.top + hPlotH - 22}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#94a3b8"
                  >
                    TMS
                  </text>

                  {/* Highlight band for active 1H peak */}
                  {activeHPeak && visibleHPeaks.some((p) => p.id === activeHPeak.id) && (
                    <g>
                      <rect
                        x={hPpmToX(activeHPeak.shift + 0.35)}
                        y={pad.top}
                        width={hPpmToX(activeHPeak.shift - 0.35) - hPpmToX(activeHPeak.shift + 0.35)}
                        height={hPlotH}
                        fill="rgba(67, 56, 202, 0.10)"
                      />
                      <line
                        x1={hPpmToX(activeHPeak.shift)}
                        y1={pad.top}
                        x2={hPpmToX(activeHPeak.shift)}
                        y2={pad.top + hPlotH}
                        stroke="#4338ca"
                        strokeWidth={1.2}
                        strokeDasharray="3 3"
                      />
                    </g>
                  )}

                  {/* 1H NMR Curve */}
                  <path
                    d={hPath}
                    fill="none"
                    stroke="#4338ca"
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                  />

                  {/* Peak integration markers above peaks */}
                  {visibleHPeaks.map((p) => {
                    const px = hPpmToX(p.shift);
                    const isActive = activeHPeak?.id === p.id;
                    return (
                      <g
                        key={p.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setActiveHPeak(p);
                          setActiveCPeak(null);
                        }}
                      >
                        <text
                          x={px}
                          y={pad.top - 7}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight={isActive ? 600 : 400}
                          fontFamily="IBM Plex Mono, monospace"
                          fill={isActive ? '#312e81' : '#64748b'}
                        >
                          {p.integration}H ({p.multiplicity})
                        </text>
                      </g>
                    );
                  })}

                  {hCursorPpm !== null && (
                    <line
                      x1={hPpmToX(hCursorPpm)}
                      y1={pad.top}
                      x2={hPpmToX(hCursorPpm)}
                      y2={pad.top + hPlotH}
                      stroke="#94a3b8"
                      strokeDasharray="2 2"
                      className="pointer-events-none"
                    />
                  )}

                  <rect
                    x={pad.left}
                    y={pad.top}
                    width={plotW}
                    height={hPlotH}
                    fill="none"
                    stroke="#cbd5e1"
                  />
                  <text
                    x={pad.left + plotW / 2}
                    y={hViewH - 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight={500}
                    fill="#475569"
                  >
                    Chemical Shift δ (ppm) — Downfield (deshielded) ← → Upfield (shielded)
                  </text>
                </svg>
              </div>
            )}
          </div>

          {/* 13C NMR Chart */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-0.5 bg-violet-700" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  ¹³C NMR Spectrum (¹H-decoupled, 100 MHz)
                </h3>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-600">
                {cCursorPpm !== null
                  ? `δ ${cCursorPpm.toFixed(1)} ppm`
                  : activeCPeak
                    ? `δ ${activeCPeak.shift.toFixed(1)} ppm (${activeCPeak.environment})`
                    : `${molecule.cNMR.length} carbon environment${molecule.cNMR.length === 1 ? '' : 's'}`}
              </div>
            </div>

            <div className="px-2 py-1.5">
              <svg
                ref={cSvgRef}
                viewBox={`0 0 ${cViewW} ${cViewH}`}
                className="w-full h-auto block cursor-crosshair select-none"
                onMouseMove={handleCPointerMove}
                onMouseLeave={() => setCCursorPpm(null)}
                role="img"
                aria-label={`Carbon-13 NMR spectrum of ${molecule.name}`}
              >
                <rect x={pad.left} y={pad.top} width={plotW} height={cPlotH} fill="#ffffff" />

                {[220, 200, 180, 160, 140, 120, 100, 80, 60, 40, 20, 0].map((tick) => (
                  <g key={`c-t-${tick}`}>
                    <line
                      x1={cPpmToX(tick)}
                      y1={pad.top}
                      x2={cPpmToX(tick)}
                      y2={pad.top + cPlotH}
                      stroke="#f1f5f9"
                    />
                    <line
                      x1={cPpmToX(tick)}
                      y1={pad.top + cPlotH}
                      x2={cPpmToX(tick)}
                      y2={pad.top + cPlotH + 4}
                      stroke="#94a3b8"
                    />
                    <text
                      x={cPpmToX(tick)}
                      y={pad.top + cPlotH + 16}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#475569"
                    >
                      {tick}
                    </text>
                  </g>
                ))}

                {/* Baseline */}
                <line
                  x1={pad.left}
                  y1={pad.top + cPlotH - 4}
                  x2={pad.left + plotW}
                  y2={pad.top + cPlotH - 4}
                  stroke="#6d28d9"
                  strokeWidth={1.2}
                />

                {/* CDCl3 solvent triplet reference at 77.0 ppm */}
                <g opacity={0.35}>
                  {[76.6, 77.0, 77.4].map((s) => (
                    <line
                      key={s}
                      x1={cPpmToX(s)}
                      y1={pad.top + cPlotH - 4}
                      x2={cPpmToX(s)}
                      y2={pad.top + cPlotH - 28}
                      stroke="#64748b"
                      strokeWidth={1.2}
                    />
                  ))}
                  <text
                    x={cPpmToX(77.0)}
                    y={pad.top + cPlotH - 33}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#64748b"
                  >
                    CDCl₃
                  </text>
                </g>

                {/* Sharp decoupled 13C lines */}
                {molecule.cNMR.map((c) => {
                  const px = cPpmToX(c.shift);
                  const isActive = activeCPeak?.id === c.id;
                  const topY = pad.top + 20;
                  return (
                    <g
                      key={c.id}
                      className="cursor-pointer"
                      onMouseEnter={() => {
                        setActiveCPeak(c);
                        setActiveHPeak(null);
                      }}
                    >
                      {isActive && (
                        <rect
                          x={px - 10}
                          y={pad.top}
                          width={20}
                          height={cPlotH}
                          fill="rgba(109, 40, 217, 0.12)"
                        />
                      )}
                      <line
                        x1={px}
                        y1={pad.top + cPlotH - 4}
                        x2={px}
                        y2={topY}
                        stroke={isActive ? '#4c1d95' : '#6d28d9'}
                        strokeWidth={isActive ? 2.6 : 1.9}
                      />
                      <text
                        x={px}
                        y={topY - 6}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight={isActive ? 600 : 400}
                        fontFamily="IBM Plex Mono, monospace"
                        fill={isActive ? '#4c1d95' : '#64748b'}
                      >
                        {c.shift.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {cCursorPpm !== null && (
                  <line
                    x1={cPpmToX(cCursorPpm)}
                    y1={pad.top}
                    x2={cPpmToX(cCursorPpm)}
                    y2={pad.top + cPlotH}
                    stroke="#94a3b8"
                    strokeDasharray="2 2"
                    className="pointer-events-none"
                  />
                )}

                <rect
                  x={pad.left}
                  y={pad.top}
                  width={plotW}
                  height={cPlotH}
                  fill="none"
                  stroke="#cbd5e1"
                />
                <text
                  x={pad.left + plotW / 2}
                  y={cViewH - 4}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={500}
                  fill="#475569"
                >
                  ¹³C Chemical Shift δ (ppm)
                </text>
              </svg>
            </div>
          </div>

          {/* Optional IR Spectrum Alongside NMR */}
          {showIRAlongside && (
            <VibrationalSpectrumChart
              kind="ir"
              molecule={molecule}
              comparisonMolecule={null}
              activeMode={activeIRMode}
              lockedModeId={null}
              onHoverMode={(m) => {
                setActiveIRMode(m);
                if (m) {
                  setActiveHPeak(null);
                  setActiveCPeak(null);
                }
              }}
              onToggleLockMode={(m) => setActiveIRMode(m)}
              showFingerprint={true}
              showALevelGuides={false}
              level={level}
              height={185}
            />
          )}
        </div>

        {/* Right Column: Highlighted Molecule + Signal Assignments */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="h-[395px]">
            <MoleculeVisualizer
              molecule={molecule}
              activeMode={activeIRMode}
              highlightedAtomIds={highlightedAtomIds}
              level={level}
              showDipoleDefault={false}
              showPolarizabilityDefault={false}
              compact
            />
          </div>

          {/* Active NMR Signal Explanation Card */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 flex-1">
            <h3 className="text-sm font-semibold text-slate-900">
              NMR Environment Inspector
            </h3>

            {activeHPeak ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="font-semibold text-indigo-800">
                    ¹H · {activeHPeak.environment}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 font-semibold">
                    δ {activeHPeak.shift.toFixed(2)} ppm
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-600">
                  <div>
                    <div className="text-slate-400">Splitting</div>
                    <div className="text-slate-900 font-semibold">{activeHPeak.multiplicity}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Integration</div>
                    <div className="text-slate-900 font-semibold">{activeHPeak.integration}H</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Coupling J</div>
                    <div className="text-slate-900 font-semibold">
                      {activeHPeak.jHz > 0 ? `${activeHPeak.jHz.toFixed(1)} Hz` : '—'}
                    </div>
                  </div>
                </div>
                <p className="text-slate-600 leading-relaxed pt-1">
                  {activeHPeak.explanation}
                </p>
              </div>
            ) : activeCPeak ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="font-semibold text-violet-800">
                    ¹³C · {activeCPeak.environment}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 font-semibold">
                    δ {activeCPeak.shift.toFixed(1)} ppm
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  Hybridization: <span className="text-slate-900 font-semibold">{activeCPeak.hybridization}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {activeCPeak.explanation}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Hover or click any peak in the ¹H or ¹³C NMR spectra to inspect its splitting, integration, and highlight its atoms on the molecule.
              </p>
            )}

            {/* Quick Clickable Signal Lists */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              {molecule.hNMR.length > 0 && (
                <div>
                  <div className="text-[11px] font-medium text-slate-500 mb-1">
                    ¹H Signals ({molecule.hNMR.length})
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
                    {molecule.hNMR.map((p) => {
                      const exchanged =
                        d2oShake &&
                        (p.environment.includes('OH') || p.environment.includes('NH'));
                      const isActive = activeHPeak?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onMouseEnter={() => {
                            setActiveHPeak(p);
                            setActiveCPeak(null);
                            setActiveIRMode(null);
                          }}
                          onClick={() => {
                            setActiveHPeak(p);
                            setActiveCPeak(null);
                            setActiveIRMode(null);
                          }}
                          className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            isActive ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                          } ${exchanged ? 'line-through opacity-45' : ''}`}
                        >
                          <span className="truncate font-medium">{p.environment}</span>
                          <span className="font-mono tabular-nums shrink-0 text-[11px]">
                            {p.shift.toFixed(2)} ({p.multiplicity}, {p.integration}H)
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-medium text-slate-500 mb-1">
                  ¹³C Signals ({molecule.cNMR.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
                  {molecule.cNMR.map((c) => {
                    const isActive = activeCPeak?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onMouseEnter={() => {
                          setActiveCPeak(c);
                          setActiveHPeak(null);
                          setActiveIRMode(null);
                        }}
                        onClick={() => {
                          setActiveCPeak(c);
                          setActiveHPeak(null);
                          setActiveIRMode(null);
                        }}
                        className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                          isActive ? 'bg-violet-50 text-violet-900' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className="truncate font-medium">{c.environment}</span>
                        <span className="font-mono tabular-nums shrink-0 text-[11px]">
                          {c.shift.toFixed(1)} ppm
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
