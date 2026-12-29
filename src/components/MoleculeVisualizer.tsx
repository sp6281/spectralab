import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  CurriculumLevel,
  ElementSymbol,
  MoleculeEntry,
  VibrationalMode,
} from '../types/spectroscopy';

interface MoleculeVisualizerProps {
  molecule: MoleculeEntry;
  activeMode: VibrationalMode | null;
  highlightedAtomIds?: string[];
  level: CurriculumLevel;
  showDipoleDefault?: boolean;
  showPolarizabilityDefault?: boolean;
  compact?: boolean;
}

const ELEMENT_STYLES: Record<
  ElementSymbol,
  { fill: string; stroke: string; text: string; radius: number }
> = {
  C: { fill: '#1e293b', stroke: '#0f172a', text: '#ffffff', radius: 13 },
  H: { fill: '#f8fafc', stroke: '#64748b', text: '#334155', radius: 9.5 },
  O: { fill: '#dc2626', stroke: '#991b1b', text: '#ffffff', radius: 13 },
  N: { fill: '#2563eb', stroke: '#1d4ed8', text: '#ffffff', radius: 13 },
  Cl: { fill: '#16a34a', stroke: '#15803d', text: '#ffffff', radius: 15 },
};

export const MoleculeVisualizer: React.FC<MoleculeVisualizerProps> = ({
  molecule,
  activeMode,
  highlightedAtomIds = [],
  level,
  showDipoleDefault = true,
  showPolarizabilityDefault = true,
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [amplitude, setAmplitude] = useState(1.0);
  const [showDipole, setShowDipole] = useState(showDipoleDefault);
  const [showPolarizability, setShowPolarizability] = useState(showPolarizabilityDefault);
  const [phase, setPhase] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || !activeMode) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }

    // Scale visual oscillation frequency gently with wavenumber (higher cm^-1 vibrates faster!)
    const freqFactor = 2.6 + (activeMode.wavenumber / 3600) * 3.4;

    const tick = (now: number) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      setPhase((prev) => (prev + dt * freqFactor * speed) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };

    lastTimeRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, activeMode, speed]);

  // Harmonic normal coordinate Q(t) = sin(phase)
  const q = activeMode ? Math.sin(phase) * amplitude : 0;

  // Compute displaced atom coordinates
  const atomPositions = new Map<string, { x: number; y: number; zScale: number }>();
  for (const atom of molecule.atoms) {
    const disp = activeMode?.displacements[atom.id];
    const isOop = activeMode?.outOfPlaneAtomIds?.includes(atom.id) ?? false;
    atomPositions.set(atom.id, {
      x: atom.x + (disp ? disp.dx * q : 0),
      y: atom.y + (disp ? disp.dy * q : 0),
      zScale: isOop ? 1 + 0.22 * q : 1,
    });
  }

  // Compute molecular centroid for polarizability ellipsoid & dipole origin
  const cx =
    molecule.atoms.reduce((sum, a) => sum + a.x, 0) / Math.max(1, molecule.atoms.length);
  const cy =
    molecule.atoms.reduce((sum, a) => sum + a.y, 0) / Math.max(1, molecule.atoms.length);

  // Polarizability ellipsoid radii deformed by Q(t)
  const getPolarizabilityRadii = () => {
    const baseRx = 104;
    const baseRy = 66;
    if (!activeMode || activeMode.polarizabilityMode === 'none') {
      return { rx: baseRx, ry: baseRy, skew: 0, active: false };
    }
    switch (activeMode.polarizabilityMode) {
      case 'breathing':
        return { rx: baseRx + 16 * q, ry: baseRy + 12 * q, skew: 0, active: true };
      case 'elongate-x':
        return { rx: baseRx + 22 * q, ry: baseRy - 8 * q, skew: 0, active: true };
      case 'elongate-y':
        return { rx: baseRx - 8 * q, ry: baseRy + 18 * q, skew: 0, active: true };
      case 'shear':
        return { rx: baseRx + 10 * q, ry: baseRy + 6 * q, skew: 12 * q, active: true };
      default:
        return { rx: baseRx, ry: baseRy, skew: 0, active: false };
    }
  };

  const ell = getPolarizabilityRadii();
  const dipoleDelta = activeMode?.dipoleDelta ?? null;
  const hasDipoleMotion = Boolean(dipoleDelta && activeMode && activeMode.irActivity !== 'Forbidden');

  const renderBond = (fromId: string, toId: string, order: 1 | 2 | 3 | 1.5, idx: number) => {
    const p1 = atomPositions.get(fromId);
    const p2 = atomPositions.get(toId);
    if (!p1 || !p2) return null;

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const isActive = activeMode?.activeBondIndices.includes(idx) ?? false;
    const strokeColor = isActive ? '#1d4ed8' : '#64748b';
    const strokeWidth = isActive ? 3.2 : 2.2;

    if (order === 1) {
      return (
        <line
          key={`b-${idx}`}
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      );
    }

    if (order === 2) {
      const off = 3.6;
      return (
        <g key={`b-${idx}`}>
          <line
            x1={p1.x + nx * off}
            y1={p1.y + ny * off}
            x2={p2.x + nx * off}
            y2={p2.y + ny * off}
            stroke={strokeColor}
            strokeWidth={strokeWidth - 0.3}
            strokeLinecap="round"
          />
          <line
            x1={p1.x - nx * off}
            y1={p1.y - ny * off}
            x2={p2.x - nx * off}
            y2={p2.y - ny * off}
            stroke={strokeColor}
            strokeWidth={strokeWidth - 0.3}
            strokeLinecap="round"
          />
        </g>
      );
    }

    if (order === 3) {
      const off = 4.6;
      return (
        <g key={`b-${idx}`}>
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={strokeColor}
            strokeWidth={strokeWidth - 0.4}
            strokeLinecap="round"
          />
          <line
            x1={p1.x + nx * off}
            y1={p1.y + ny * off}
            x2={p2.x + nx * off}
            y2={p2.y + ny * off}
            stroke={strokeColor}
            strokeWidth={strokeWidth - 0.6}
            strokeLinecap="round"
          />
          <line
            x1={p1.x - nx * off}
            y1={p1.y - ny * off}
            x2={p2.x - nx * off}
            y2={p2.y - ny * off}
            stroke={strokeColor}
            strokeWidth={strokeWidth - 0.6}
            strokeLinecap="round"
          />
        </g>
      );
    }

    // 1.5 aromatic bond
    const off = 3.6;
    return (
      <g key={`b-${idx}`}>
        <line
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <line
          x1={p1.x + nx * off}
          y1={p1.y + ny * off}
          x2={p2.x + nx * off}
          y2={p2.y + ny * off}
          stroke={strokeColor}
          strokeWidth={1.7}
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 truncate">
            Molecular Vibration Stage
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {activeMode
              ? `${activeMode.name} · ${activeMode.wavenumber} cm⁻¹`
              : 'Hover any spectral peak to animate its normal mode'}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            disabled={!activeMode}
            title={isPlaying ? 'Pause vibration' : 'Play vibration'}
            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            aria-label={isPlaying ? 'Pause vibration' : 'Play vibration'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setPhase(0)}
            disabled={!activeMode}
            title="Reset to equilibrium geometry"
            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            aria-label="Reset geometry"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        className={`relative bg-slate-50/70 flex items-center justify-center overflow-hidden ${
          compact ? 'h-48' : 'h-60'
        }`}
      >
        {/* Subtle coordinate grid backdrop */}
        <svg
          viewBox="0 0 320 220"
          className="w-full h-full max-w-[360px] select-none"
          role="img"
          aria-label={`Animated molecular structure of ${molecule.name}`}
        >
          <defs>
            <pattern id="mol-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="0.6"
              />
            </pattern>
            <marker
              id="dipole-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="#1d4ed8" />
            </marker>
          </defs>

          <rect width="320" height="220" fill="url(#mol-grid)" />

          {/* Polarizability Ellipsoid (Raman) */}
          {showPolarizability && activeMode && (
            <g
              transform={`translate(${cx}, ${cy}) rotate(${ell.skew})`}
              opacity={ell.active ? 0.9 : 0.35}
            >
              <ellipse
                cx={0}
                cy={0}
                rx={Math.max(30, ell.rx)}
                ry={Math.max(24, ell.ry)}
                fill={ell.active ? 'rgba(13, 148, 136, 0.08)' : 'rgba(148, 163, 184, 0.05)'}
                stroke={ell.active ? '#0d9488' : '#94a3b8'}
                strokeWidth={ell.active ? 1.5 : 1}
                strokeDasharray={ell.active ? '5 3' : '3 4'}
              />
            </g>
          )}

          {/* Inversion Centre Marker (i) for Centrosymmetric molecules in Degree Mode */}
          {level === 'degree' && molecule.centrosymmetric && (
            <g transform={`translate(${cx}, ${cy})`}>
              <circle cx={0} cy={0} r={4} fill="none" stroke="#d97706" strokeWidth={1.5} />
              <circle cx={0} cy={0} r={1.5} fill="#d97706" />
              <text
                x={7}
                y={-5}
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fontStyle="italic"
                fill="#b45309"
              >
                i
              </text>
            </g>
          )}

          {/* Bonds */}
          <g>
            {molecule.bonds.map((bond, idx) =>
              renderBond(bond.from, bond.to, bond.order, idx)
            )}
          </g>

          {/* Equilibrium ghost dots & displacement vectors when vibrating */}
          {activeMode &&
            molecule.atoms.map((atom) => {
              const disp = activeMode.displacements[atom.id];
              if (!disp || (disp.dx === 0 && disp.dy === 0)) return null;
              return (
                <circle
                  key={`eq-${atom.id}`}
                  cx={atom.x}
                  cy={atom.y}
                  r={2.2}
                  fill="#94a3b8"
                  opacity={0.45}
                />
              );
            })}

          {/* Atoms */}
          {molecule.atoms.map((atom) => {
            const pos = atomPositions.get(atom.id) ?? { x: atom.x, y: atom.y, zScale: 1 };
            const style = ELEMENT_STYLES[atom.element];
            const isHighlighted = highlightedAtomIds.includes(atom.id);
            const r = style.radius * pos.zScale;

            return (
              <g key={atom.id} transform={`translate(${pos.x}, ${pos.y})`}>
                {isHighlighted && (
                  <circle
                    cx={0}
                    cy={0}
                    r={r + 6}
                    fill="rgba(67, 56, 202, 0.16)"
                    stroke="#4338ca"
                    strokeWidth={1.8}
                  />
                )}
                <circle
                  cx={0}
                  cy={0}
                  r={r}
                  fill={style.fill}
                  stroke={isHighlighted ? '#4338ca' : style.stroke}
                  strokeWidth={isHighlighted ? 2.2 : 1.5}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fontSize={atom.element === 'Cl' ? '9.5' : atom.element === 'H' ? '8.5' : '10'}
                  fontWeight={600}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={style.text}
                >
                  {atom.element}
                </text>
              </g>
            );
          })}

          {/* Oscillating Dipole Moment Vector (IR) */}
          {showDipole && hasDipoleMotion && dipoleDelta && (
            <g>
              {Math.hypot(dipoleDelta.dx * q, dipoleDelta.dy * q) > 3 && (
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx + dipoleDelta.dx * q * 1.45}
                  y2={cy + dipoleDelta.dy * q * 1.45}
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  markerEnd="url(#dipole-arrow)"
                />
              )}
            </g>
          )}
        </svg>

        {/* Subtle corner physics legend (clean unboxed text) */}
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-slate-500 pointer-events-none">
          <span>
            {molecule.pointGroup}
            {molecule.centrosymmetric ? ' · Centrosymmetric (i)' : ' · Non-centrosymmetric'}
          </span>
          {activeMode && (
            <span className="tabular-nums">
              Q(t) = {(q >= 0 ? '+' : '') + q.toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {/* Controls & Mode Physics Inspector */}
      <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
        {/* Overlay Toggles & Sliders */}
        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
          <label className="flex flex-col gap-1 text-xs text-slate-600">
            <span className="flex justify-between">
              <span>Speed</span>
              <span className="font-mono tabular-nums text-slate-900">{speed.toFixed(1)}×</span>
            </span>
            <input
              type="range"
              min={0.3}
              max={2.2}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="accent-blue-700 h-1.5 bg-slate-200 rounded cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-600">
            <span className="flex justify-between">
              <span>Amplitude</span>
              <span className="font-mono tabular-nums text-slate-900">{Math.round(amplitude * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.4}
              max={1.5}
              step={0.1}
              value={amplitude}
              onChange={(e) => setAmplitude(parseFloat(e.target.value))}
              className="accent-blue-700 h-1.5 bg-slate-200 rounded cursor-pointer"
            />
          </label>

          <div className="col-span-2 flex items-center gap-4 pt-0.5 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDipole}
                onChange={(e) => setShowDipole(e.target.checked)}
                className="accent-blue-700 rounded"
              />
              <span>Dipole vector (Δμ)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPolarizability}
                onChange={(e) => setShowPolarizability(e.target.checked)}
                className="accent-teal-600 rounded"
              />
              <span>Polarizability (Δα)</span>
            </label>
          </div>
        </div>

        {/* Active Mode Selection-Rule & Pedagogical Explanation */}
        {activeMode ? (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-slate-900 text-sm">
                {activeMode.bondGroup} · {activeMode.wavenumber} cm⁻¹
              </span>
              {level === 'degree' && (
                <span className="font-mono text-slate-500">
                  Symmetry: {activeMode.symmetrySpecies}
                </span>
              )}
            </div>

            {/* IR vs Raman activity readout (explicit text + symbol, never hue-only) */}
            <div className="grid grid-cols-2 gap-2 py-2 border-y border-slate-100 font-mono text-[11px]">
              <div>
                <div className="text-slate-400">IR Activity (∂μ/∂Q)</div>
                <div
                  className={`font-semibold mt-0.5 ${
                    activeMode.irActivity === 'Forbidden'
                      ? 'text-slate-400'
                      : 'text-blue-700'
                  }`}
                >
                  {activeMode.irActivity === 'Forbidden'
                    ? '✕ Forbidden (Δμ = 0)'
                    : `✓ ${activeMode.irActivity} (Δμ ≠ 0)`}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Raman Activity (∂α/∂Q)</div>
                <div
                  className={`font-semibold mt-0.5 ${
                    activeMode.ramanActivity === 'Forbidden'
                      ? 'text-slate-400'
                      : 'text-teal-700'
                  }`}
                >
                  {activeMode.ramanActivity === 'Forbidden'
                    ? '✕ Forbidden (Δα = 0)'
                    : `✓ ${activeMode.ramanActivity} (Δα ≠ 0)`}
                </div>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed">
              {level === 'a-level' ? activeMode.aLevelNote : activeMode.degreeNote}
            </p>
          </div>
        ) : (
          <div className="text-xs text-slate-500 leading-relaxed">
            <p className="font-medium text-slate-700 mb-1">Interactive Peak Coupling</p>
            Move your cursor across the IR or Raman spectrum — or hover any row in the vibrational modes table — to highlight the band and animate the atoms in real time.
          </div>
        )}
      </div>
    </div>
  );
};
