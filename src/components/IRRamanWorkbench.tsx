import React, { useEffect, useState } from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import {
  CurriculumLevel,
  MoleculeEntry,
  VibrationalMode,
} from '../types/spectroscopy';
import { VibrationalSpectrumChart } from './VibrationalSpectrumChart';
import { MoleculeVisualizer } from './MoleculeVisualizer';

interface IRRamanWorkbenchProps {
  molecule: MoleculeEntry;
  comparisonMolecule: MoleculeEntry | null;
  onClearComparison: () => void;
  level: CurriculumLevel;
}

type LayoutMode = 'stacked' | 'side-by-side' | 'ir-only' | 'raman-only';

export const IRRamanWorkbench: React.FC<IRRamanWorkbenchProps> = ({
  molecule,
  comparisonMolecule,
  onClearComparison,
  level,
}) => {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('stacked');
  const [irDisplayMode, setIrDisplayMode] = useState<'transmittance' | 'absorbance'>('transmittance');
  const [showFingerprint, setShowFingerprint] = useState(true);
  const [showALevelGuides, setShowALevelGuides] = useState(true);

  const [hoveredMode, setHoveredMode] = useState<VibrationalMode | null>(null);
  const [lockedMode, setLockedMode] = useState<VibrationalMode | null>(molecule.modes[0] ?? null);

  // Reset locked mode when switching molecules so the molecule immediately demonstrates its flagship vibration
  useEffect(() => {
    setLockedMode(molecule.modes[0] ?? null);
    setHoveredMode(null);
  }, [molecule.id]);

  const activeMode = hoveredMode ?? lockedMode;

  const handleToggleLock = (mode: VibrationalMode) => {
    setLockedMode((prev) => (prev?.id === mode.id ? null : mode));
  };

  return (
    <div className="space-y-4">
      {/* Compact Chart View Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Spectrum Layout Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(
            [
              { id: 'stacked', label: 'Stacked IR + Raman' },
              { id: 'side-by-side', label: 'Side-by-Side' },
              { id: 'ir-only', label: 'IR Only' },
              { id: 'raman-only', label: 'Raman Only' },
            ] as { id: LayoutMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLayoutMode(opt.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                layoutMode === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Display toggles */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {layoutMode !== 'raman-only' && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setIrDisplayMode('transmittance')}
                className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  irDisplayMode === 'transmittance'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                %T
              </button>
              <button
                type="button"
                onClick={() => setIrDisplayMode('absorbance')}
                className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  irDisplayMode === 'absorbance'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Abs
              </button>
            </div>
          )}

          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showFingerprint}
              onChange={(e) => setShowFingerprint(e.target.checked)}
              className="accent-blue-700 rounded"
            />
            <span>Fingerprint Region</span>
          </label>

          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showALevelGuides}
              onChange={(e) => setShowALevelGuides(e.target.checked)}
              className="accent-blue-700 rounded"
            />
            <span>A-Level Bands</span>
          </label>

          {comparisonMolecule && (
            <button
              type="button"
              onClick={onClearComparison}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-900 whitespace-nowrap"
            >
              <span>Comparing: {comparisonMolecule.name}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage: Spectra Canvas + Live Molecular Vibration Stage */}
      {layoutMode === 'side-by-side' ? (
        <div className="space-y-4">
          {/* Side-by-Side IR & Raman Spectra */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <VibrationalSpectrumChart
              kind="ir"
              molecule={molecule}
              comparisonMolecule={comparisonMolecule}
              activeMode={activeMode}
              lockedModeId={lockedMode?.id ?? null}
              onHoverMode={setHoveredMode}
              onToggleLockMode={handleToggleLock}
              irDisplayMode={irDisplayMode}
              showFingerprint={showFingerprint}
              showALevelGuides={showALevelGuides}
              level={level}
              height={260}
            />
            <VibrationalSpectrumChart
              kind="raman"
              molecule={molecule}
              comparisonMolecule={comparisonMolecule}
              activeMode={activeMode}
              lockedModeId={lockedMode?.id ?? null}
              onHoverMode={setHoveredMode}
              onToggleLockMode={handleToggleLock}
              showFingerprint={showFingerprint}
              showALevelGuides={false}
              level={level}
              height={260}
            />
          </div>

          {/* Molecule Stage + Side-by-Side IR vs Raman Rules Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5">
              <MoleculeVisualizer
                molecule={molecule}
                activeMode={activeMode}
                level={level}
              />
            </div>
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  IR vs Raman Side-by-Side Rules — {molecule.name} ({molecule.pointGroup})
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {molecule.centrosymmetric
                    ? `${molecule.name} has a centre of inversion (i), so it obeys the Rule of Mutual Exclusion: no vibrational band can appear in both the IR and Raman spectra.`
                    : `${molecule.name} lacks a centre of inversion, so vibrational modes may appear at identical wavenumbers in both IR and Raman — though polar bonds dominate IR while symmetrical / π-rich bonds dominate Raman.`}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-blue-800">Infrared Selection Rule</div>
                  <div className="font-mono text-slate-800">∂μ / ∂Q ≠ 0 (Dipole Change)</div>
                  <p className="text-slate-600 leading-relaxed">
                    Absorbs IR photons directly when atomic motion alters the molecular dipole moment. Strongest for polar asymmetric bonds (O–H, C=O, C–O, C–Cl).
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-teal-800">Raman Selection Rule</div>
                  <div className="font-mono text-slate-800">∂α / ∂Q ≠ 0 (Polarizability Change)</div>
                  <p className="text-slate-600 leading-relaxed">
                    Inelastic scattering of monochromatic laser light when vibration distorts the electron cloud. Strongest for symmetrical stretches (C=C, C–C, ring breathing).
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-800 mb-1.5">
                  {level === 'a-level' ? 'A-Level Key Observations' : 'Degree-Level Insights'}
                </div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {(level === 'a-level'
                    ? molecule.aLevelKeyFeatures
                    : molecule.degreeKeyFeatures
                  ).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-slate-400 shrink-0">0{idx + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 7 columns: Spectra */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
            {layoutMode !== 'raman-only' && (
              <VibrationalSpectrumChart
                kind="ir"
                molecule={molecule}
                comparisonMolecule={comparisonMolecule}
                activeMode={activeMode}
                lockedModeId={lockedMode?.id ?? null}
                onHoverMode={setHoveredMode}
                onToggleLockMode={handleToggleLock}
                irDisplayMode={irDisplayMode}
                showFingerprint={showFingerprint}
                showALevelGuides={showALevelGuides}
                level={level}
                height={layoutMode === 'ir-only' ? 320 : 225}
              />
            )}
            {layoutMode !== 'ir-only' && (
              <VibrationalSpectrumChart
                kind="raman"
                molecule={molecule}
                comparisonMolecule={comparisonMolecule}
                activeMode={activeMode}
                lockedModeId={lockedMode?.id ?? null}
                onHoverMode={setHoveredMode}
                onToggleLockMode={handleToggleLock}
                showFingerprint={showFingerprint}
                showALevelGuides={false}
                level={level}
                height={layoutMode === 'raman-only' ? 320 : 225}
              />
            )}
          </div>

          {/* Right 5 columns: Live Animated Molecule Stage */}
          <div className="lg:col-span-5 xl:col-span-4">
            <MoleculeVisualizer
              molecule={molecule}
              activeMode={activeMode}
              level={level}
            />
          </div>
        </div>
      )}

      {/* Interactive Vibrational Mode Table & Study Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Vibrational Modes &amp; Peak Assignments
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hover any row to highlight the spectrum and animate the vibration; click to lock.
              </p>
            </div>
            {lockedMode && (
              <button
                type="button"
                onClick={() => setLockedMode(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock ({lockedMode.wavenumber} cm⁻¹)</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Wavenumber</th>
                  <th className="py-2.5 px-3">Bond / Mode</th>
                  {level === 'degree' && <th className="py-2.5 px-3">Symmetry</th>}
                  <th className="py-2.5 px-3">IR (Δμ)</th>
                  <th className="py-2.5 px-3">Raman (Δα)</th>
                  <th className="py-2.5 px-4 text-right">Pin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {molecule.modes.map((mode) => {
                  const isActive = activeMode?.id === mode.id;
                  const isLocked = lockedMode?.id === mode.id;
                  return (
                    <tr
                      key={mode.id}
                      onMouseEnter={() => setHoveredMode(mode)}
                      onMouseLeave={() => setHoveredMode(null)}
                      onClick={() => handleToggleLock(mode)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {mode.wavenumber} cm⁻¹
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">{mode.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {mode.bondGroup}
                          {mode.isFingerprint ? ' · Fingerprint' : ''}
                        </div>
                      </td>
                      {level === 'degree' && (
                        <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {mode.symmetrySpecies}
                        </td>
                      )}
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            mode.irActivity === 'Forbidden'
                              ? 'text-slate-400'
                              : 'text-blue-700 font-medium'
                          }
                        >
                          {mode.irActivity === 'Forbidden'
                            ? '✕ Forbidden'
                            : `✓ ${mode.irActivity}`}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            mode.ramanActivity === 'Forbidden'
                              ? 'text-slate-400'
                              : 'text-teal-700 font-medium'
                          }
                        >
                          {mode.ramanActivity === 'Forbidden'
                            ? '✕ Forbidden'
                            : `✓ ${mode.ramanActivity}`}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <span
                          className={`inline-flex items-center justify-center p-1 rounded ${
                            isLocked ? 'text-blue-700' : 'text-slate-300'
                          }`}
                          aria-label={isLocked ? 'Locked mode' : 'Click to lock mode'}
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Contextual Study Notes for Current Curriculum Level */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {level === 'a-level'
                ? 'A-Level Interpretation Guide'
                : 'Degree-Level Spectroscopy Notes'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {molecule.summary}
            </p>
            <ul className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700 leading-relaxed">
              {(level === 'a-level'
                ? molecule.aLevelKeyFeatures
                : molecule.degreeKeyFeatures
              ).map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-slate-400 shrink-0">0{idx + 1}.</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-400">Permanent Dipole</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {molecule.dipoleMomentDebye.toFixed(2)} D
              </div>
            </div>
            <div>
              <div className="text-slate-400">Boiling Point</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {molecule.gc.boilingPointC.toFixed(1)} °C
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
