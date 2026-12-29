import React, { useMemo, useRef, useState } from 'react';
import {
  CurriculumLevel,
  MoleculeEntry,
  VibrationalMode,
} from '../types/spectroscopy';
import { generateIRCurve, generateRamanCurve } from '../utils/spectralMath';

interface VibrationalSpectrumChartProps {
  kind: 'ir' | 'raman';
  molecule: MoleculeEntry;
  comparisonMolecule: MoleculeEntry | null;
  activeMode: VibrationalMode | null;
  lockedModeId: string | null;
  onHoverMode: (mode: VibrationalMode | null) => void;
  onToggleLockMode: (mode: VibrationalMode) => void;
  irDisplayMode?: 'transmittance' | 'absorbance';
  showFingerprint: boolean;
  showALevelGuides: boolean;
  level: CurriculumLevel;
  height?: number;
}

const MIN_WN = 400;
const MAX_WN = 4000;

const A_LEVEL_GUIDES = [
  { label: 'O–H (alc)', min: 3230, max: 3550, color: 'rgba(29, 78, 216, 0.05)' },
  { label: 'C–H', min: 2850, max: 3100, color: 'rgba(100, 116, 139, 0.06)' },
  { label: 'C≡N', min: 2220, max: 2260, color: 'rgba(13, 148, 136, 0.08)' },
  { label: 'C=O', min: 1680, max: 1750, color: 'rgba(217, 119, 6, 0.08)' },
  { label: 'C=C', min: 1620, max: 1680, color: 'rgba(16, 185, 129, 0.07)' },
  { label: 'C–O', min: 1000, max: 1300, color: 'rgba(99, 102, 241, 0.06)' },
];

export const VibrationalSpectrumChart: React.FC<VibrationalSpectrumChartProps> = ({
  kind,
  molecule,
  comparisonMolecule,
  activeMode,
  lockedModeId,
  onHoverMode,
  onToggleLockMode,
  irDisplayMode = 'transmittance',
  showFingerprint,
  showALevelGuides,
  level,
  height = 240,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [cursorWn, setCursorWn] = useState<number | null>(null);

  const viewW = 760;
  const viewH = height;
  const pad = { top: 26, right: 20, bottom: 36, left: 52 };
  const plotW = viewW - pad.left - pad.right;
  const plotH = viewH - pad.top - pad.bottom;

  // Map wavenumber (4000 on left -> 400 on right) to SVG X coordinate
  const wnToX = (wn: number) =>
    pad.left + ((MAX_WN - wn) / (MAX_WN - MIN_WN)) * plotW;

  const xToWn = (x: number) => {
    const t = Math.max(0, Math.min(1, (x - pad.left) / plotW));
    return MAX_WN - t * (MAX_WN - MIN_WN);
  };

  // Map Y value to SVG Y coordinate
  const valToY = (v: number) => {
    if (kind === 'ir' && irDisplayMode === 'transmittance') {
      // 100% transmittance at top, 0% at bottom
      return pad.top + ((100 - v) / 100) * plotH;
    }
    if (kind === 'ir' && irDisplayMode === 'absorbance') {
      return pad.top + ((1.6 - v) / 1.6) * plotH;
    }
    // Raman intensity 0 at bottom -> 100 at top
    return pad.top + ((100 - v) / 100) * plotH;
  };

  const primaryCurve = useMemo(() => {
    if (kind === 'ir') {
      return generateIRCurve(molecule.modes, MIN_WN, MAX_WN, 640, irDisplayMode);
    }
    return generateRamanCurve(molecule.modes, MIN_WN, MAX_WN, 640);
  }, [kind, molecule, irDisplayMode]);

  const comparisonCurve = useMemo(() => {
    if (!comparisonMolecule) return null;
    if (kind === 'ir') {
      return generateIRCurve(comparisonMolecule.modes, MIN_WN, MAX_WN, 540, irDisplayMode);
    }
    return generateRamanCurve(comparisonMolecule.modes, MIN_WN, MAX_WN, 540);
  }, [kind, comparisonMolecule, irDisplayMode]);

  const buildPath = (pts: { wn: number; value: number }[]) =>
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${wnToX(p.wn).toFixed(1)},${valToY(p.value).toFixed(1)}`)
      .join(' ');

  const primaryPath = useMemo(() => buildPath(primaryCurve), [primaryCurve, viewH]);
  const comparisonPath = useMemo(
    () => (comparisonCurve ? buildPath(comparisonCurve) : null),
    [comparisonCurve, viewH]
  );

  // Evaluate Y height at a mode's exact wavenumber on the curve
  const getCurveValueAtWn = (wn: number) => {
    let best = primaryCurve[0];
    let minDiff = Infinity;
    for (const pt of primaryCurve) {
      const d = Math.abs(pt.wn - wn);
      if (d < minDiff) {
        minDiff = d;
        best = pt;
      }
    }
    return best ? best.value : 0;
  };

  const findNearestMode = (wn: number): VibrationalMode | null => {
    let closest: VibrationalMode | null = null;
    let bestDist = Infinity;

    for (const m of molecule.modes) {
      const intensity = kind === 'ir' ? m.irIntensity : m.ramanIntensity;
      // Allow hovering near active peaks primarily, or forbidden markers if within tight radius
      const hitRadius = intensity > 0.01 ? Math.max(85, m.fwhm * 0.72) : 52;
      const dist = Math.abs(m.wavenumber - wn);
      if (dist <= hitRadius && dist < bestDist) {
        bestDist = dist;
        closest = m;
      }
    }
    return closest;
  };

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = viewW / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    if (x < pad.left || x > viewW - pad.right) {
      setCursorWn(null);
      if (!lockedModeId) onHoverMode(null);
      return;
    }
    const wn = xToWn(x);
    setCursorWn(wn);
    const nearest = findNearestMode(wn);
    if (!lockedModeId) {
      onHoverMode(nearest);
    } else if (nearest) {
      onHoverMode(nearest);
    }
  };

  const handlePointerLeave = () => {
    setCursorWn(null);
    onHoverMode(null);
  };

  const handleClick = () => {
    if (cursorWn === null) return;
    const nearest = findNearestMode(cursorWn);
    if (nearest) {
      onToggleLockMode(nearest);
    }
  };

  const xTicks = [4000, 3500, 3000, 2500, 2000, 1500, 1000, 500];
  const yTicks =
    kind === 'ir' && irDisplayMode === 'absorbance'
      ? [0, 0.4, 0.8, 1.2, 1.6]
      : [0, 25, 50, 75, 100];

  const primaryStroke = kind === 'ir' ? '#1d4ed8' : '#0d9488';
  const accentFill =
    kind === 'ir' ? 'rgba(29, 78, 216, 0.10)' : 'rgba(13, 148, 136, 0.12)';
  const accentBandStroke = kind === 'ir' ? '#1d4ed8' : '#0d9488';

  const isModeForbiddenHere =
    activeMode &&
    ((kind === 'ir' && activeMode.irActivity === 'Forbidden') ||
      (kind === 'raman' && activeMode.ramanActivity === 'Forbidden'));

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Compact Instrument Chart Header */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-block w-3 h-0.5 shrink-0"
            style={{ backgroundColor: primaryStroke }}
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            {kind === 'ir' ? 'Infrared (IR) Spectrum' : 'Raman Shift Spectrum'}
          </h3>
          <span className="text-xs text-slate-500 hidden sm:inline">
            {kind === 'ir'
              ? irDisplayMode === 'transmittance'
                ? '% Transmittance · Absorption (Δμ ≠ 0)'
                : 'Absorbance · Absorption (Δμ ≠ 0)'
              : 'Scattering Intensity · Stokes Shift (Δα ≠ 0)'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
          {comparisonMolecule && (
            <span className="inline-flex items-center gap-1.5 text-amber-700 font-sans font-medium">
              <span className="inline-block w-3 border-t-2 border-dashed border-amber-600" />
              {comparisonMolecule.name}
            </span>
          )}
          {cursorWn !== null ? (
            <span className="text-slate-900 font-medium">
              {Math.round(cursorWn)} cm⁻¹
            </span>
          ) : activeMode ? (
            <span className="text-slate-700">
              {activeMode.wavenumber} cm⁻¹ ({activeMode.bondGroup})
            </span>
          ) : (
            <span className="text-slate-400">4000 – 400 cm⁻¹</span>
          )}
        </div>
      </div>

      {/* SVG Plot Stage */}
      <div className="px-2 py-1.5">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          onClick={handleClick}
          role="img"
          aria-label={`${kind === 'ir' ? 'Infrared' : 'Raman'} spectrum of ${molecule.name}`}
        >
          {/* Plot background */}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="#ffffff"
          />

          {/* Fingerprint Region (< 1500 cm^-1) */}
          {showFingerprint && (
            <g>
              <rect
                x={wnToX(1500)}
                y={pad.top}
                width={wnToX(MIN_WN) - wnToX(1500)}
                height={plotH}
                fill="rgba(241, 245, 249, 0.85)"
              />
              <line
                x1={wnToX(1500)}
                y1={pad.top}
                x2={wnToX(1500)}
                y2={pad.top + plotH}
                stroke="#cbd5e1"
                strokeDasharray="4 3"
                strokeWidth={1}
              />
              <text
                x={(wnToX(1500) + wnToX(MIN_WN)) / 2}
                y={pad.top + 13}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fill="#64748b"
              >
                Fingerprint Region (&lt; 1500 cm⁻¹)
              </text>
            </g>
          )}

          {/* A-Level Functional Group Region Guides */}
          {showALevelGuides &&
            kind === 'ir' &&
            A_LEVEL_GUIDES.map((g) => {
              const x1 = wnToX(g.max);
              const x2 = wnToX(g.min);
              return (
                <g key={g.label}>
                  <rect
                    x={x1}
                    y={pad.top}
                    width={Math.max(4, x2 - x1)}
                    height={plotH}
                    fill={g.color}
                  />
                  <text
                    x={(x1 + x2) / 2}
                    y={pad.top - 7}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#64748b"
                  >
                    {g.label}
                  </text>
                </g>
              );
            })}

          {/* Gridlines */}
          {yTicks.map((t) => (
            <g key={`y-${t}`}>
              <line
                x1={pad.left}
                y1={valToY(t)}
                x2={pad.left + plotW}
                y2={valToY(t)}
                stroke="#f1f5f9"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={valToY(t) + 3.5}
                textAnchor="end"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#64748b"
              >
                {t}
              </text>
            </g>
          ))}

          {xTicks.map((t) => (
            <g key={`x-${t}`}>
              <line
                x1={wnToX(t)}
                y1={pad.top}
                x2={wnToX(t)}
                y2={pad.top + plotH}
                stroke="#f1f5f9"
                strokeWidth={1}
              />
              <line
                x1={wnToX(t)}
                y1={pad.top + plotH}
                x2={wnToX(t)}
                y2={pad.top + plotH + 4}
                stroke="#94a3b8"
                strokeWidth={1}
              />
              <text
                x={wnToX(t)}
                y={pad.top + plotH + 16}
                textAnchor="middle"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#475569"
              >
                {t}
              </text>
            </g>
          ))}

          {/* Active Mode Shaded Band Highlight */}
          {activeMode && (
            <g>
              {(() => {
                const halfW = Math.max(24, (activeMode.fwhm * (kind === 'raman' ? 0.5 : 0.75)) / 2);
                const x1 = Math.max(pad.left, wnToX(Math.min(MAX_WN, activeMode.wavenumber + halfW)));
                const x2 = Math.min(pad.left + plotW, wnToX(Math.max(MIN_WN, activeMode.wavenumber - halfW)));
                return (
                  <>
                    <rect
                      x={x1}
                      y={pad.top}
                      width={Math.max(8, x2 - x1)}
                      height={plotH}
                      fill={isModeForbiddenHere ? 'rgba(148, 163, 184, 0.14)' : accentFill}
                    />
                    <line
                      x1={wnToX(activeMode.wavenumber)}
                      y1={pad.top}
                      x2={wnToX(activeMode.wavenumber)}
                      y2={pad.top + plotH}
                      stroke={isModeForbiddenHere ? '#94a3b8' : accentBandStroke}
                      strokeWidth={1.3}
                      strokeDasharray={isModeForbiddenHere ? '3 3' : 'none'}
                    />
                  </>
                );
              })()}
            </g>
          )}

          {/* Comparison Molecule Overlay Curve (Warm Amber Dashed) */}
          {comparisonPath && (
            <path
              d={comparisonPath}
              fill="none"
              stroke="#d97706"
              strokeWidth={1.6}
              strokeDasharray="5 3"
              opacity={0.85}
            />
          )}

          {/* Primary Spectrum Curve */}
          <path
            d={primaryPath}
            fill="none"
            stroke={primaryStroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />

          {/* Interactive Peak Hotspots & Labels */}
          {molecule.modes.map((m) => {
            const intensity = kind === 'ir' ? m.irIntensity : m.ramanIntensity;
            const isSelected = activeMode?.id === m.id;
            const isLocked = lockedModeId === m.id;
            const px = wnToX(m.wavenumber);
            const curveVal = getCurveValueAtWn(m.wavenumber);
            const py = valToY(curveVal);

            if (intensity <= 0.01) {
              // Show subtle forbidden indicator in degree mode or when active
              if (!isSelected && level !== 'degree') return null;
              return (
                <g key={`pk-${m.id}`} className="pointer-events-none">
                  <line
                    x1={px}
                    y1={pad.top + 6}
                    x2={px}
                    y2={pad.top + plotH - 6}
                    stroke={isSelected ? '#64748b' : '#cbd5e1'}
                    strokeWidth={isSelected ? 1.5 : 1}
                    strokeDasharray="3 3"
                  />
                  {isSelected && (
                    <g>
                      <rect
                        x={Math.min(pad.left + plotW - 148, Math.max(pad.left + 4, px - 72))}
                        y={pad.top + 20}
                        width={144}
                        height={22}
                        rx={4}
                        fill="#0f172a"
                      />
                      <text
                        x={Math.min(pad.left + plotW - 76, Math.max(pad.left + 76, px))}
                        y={pad.top + 34}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#ffffff"
                      >
                        {kind === 'ir' ? 'IR-Forbidden (Δμ=0)' : 'Raman-Forbidden'}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            return (
              <g key={`pk-${m.id}`}>
                <circle
                  cx={px}
                  cy={py}
                  r={isSelected ? 5.5 : 3.2}
                  fill={isSelected ? accentBandStroke : '#ffffff'}
                  stroke={accentBandStroke}
                  strokeWidth={isSelected ? 2 : 1.6}
                />
                {isLocked && (
                  <circle
                    cx={px}
                    cy={py}
                    r={9}
                    fill="none"
                    stroke={accentBandStroke}
                    strokeWidth={1.2}
                    strokeDasharray="2 2"
                  />
                )}
                {/* Subtle compact callout for selected peak */}
                {isSelected && (
                  <g className="pointer-events-none">
                    {(() => {
                      const labelText = `${m.bondGroup} · ${m.wavenumber} cm⁻¹`;
                      const boxW = Math.max(108, labelText.length * 6.4 + 16);
                      const bx = Math.min(
                        pad.left + plotW - boxW - 4,
                        Math.max(pad.left + 4, px - boxW / 2)
                      );
                      const by =
                        kind === 'ir' && irDisplayMode === 'transmittance'
                          ? Math.min(pad.top + plotH - 26, py + 10)
                          : Math.max(pad.top + 4, py - 30);
                      return (
                        <>
                          <rect
                            x={bx}
                            y={by}
                            width={boxW}
                            height={21}
                            rx={4}
                            fill="#0f172a"
                          />
                          <text
                            x={bx + boxW / 2}
                            y={by + 14}
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#ffffff"
                          >
                            {labelText}
                          </text>
                        </>
                      );
                    })()}
                  </g>
                )}
              </g>
            );
          })}

          {/* Live Hover Crosshair */}
          {cursorWn !== null && (
            <line
              x1={wnToX(cursorWn)}
              y1={pad.top}
              x2={wnToX(cursorWn)}
              y2={pad.top + plotH}
              stroke="#94a3b8"
              strokeWidth={1}
              strokeDasharray="2 2"
              className="pointer-events-none"
            />
          )}

          {/* Plot Axes Border */}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={1}
          />

          {/* Axis Titles */}
          <text
            x={pad.left + plotW / 2}
            y={viewH - 4}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight={500}
            fontFamily="Plus Jakarta Sans, sans-serif"
            fill="#475569"
          >
            {kind === 'ir' ? 'Wavenumber (cm⁻¹)' : 'Raman Shift (cm⁻¹)'}
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight={500}
            fontFamily="Plus Jakarta Sans, sans-serif"
            fill="#475569"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          >
            {kind === 'ir'
              ? irDisplayMode === 'transmittance'
                ? 'Transmittance (%)'
                : 'Absorbance (A)'
              : 'Raman Intensity'}
          </text>
        </svg>
      </div>
    </div>
  );
};
