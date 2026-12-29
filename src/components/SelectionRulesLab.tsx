import React, { useEffect, useState } from 'react';
import { MOLECULE_MAP } from '../data/molecules';
import { CurriculumLevel, MoleculeEntry, VibrationalMode } from '../types/spectroscopy';
import { MoleculeVisualizer } from './MoleculeVisualizer';
import { VibrationalSpectrumChart } from './VibrationalSpectrumChart';

interface SelectionRulesLabProps {
  level: CurriculumLevel;
  onSelectMoleculeInWorkspace: (id: string) => void;
}

const CASE_STUDY_IDS = ['co2', 'ethene', 'benzene', 'trans-dce', 'cis-dce'];

export const SelectionRulesLab: React.FC<SelectionRulesLabProps> = ({
  level,
  onSelectMoleculeInWorkspace,
}) => {
  const [caseId, setCaseId] = useState<string>('co2');
  const molecule: MoleculeEntry = MOLECULE_MAP[caseId] ?? MOLECULE_MAP['co2'];

  const [hoveredMode, setHoveredMode] = useState<VibrationalMode | null>(null);
  const [lockedMode, setLockedMode] = useState<VibrationalMode | null>(
    molecule.modes[0] ?? null
  );

  useEffect(() => {
    setLockedMode(molecule.modes[0] ?? null);
    setHoveredMode(null);
  }, [molecule.id]);

  const activeMode = hoveredMode ?? lockedMode;

  return (
    <div className="space-y-5">
      {/* Side-by-Side IR vs Raman Selection Rules Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            IR vs Raman Selection Rules — Side-by-Side Comparison
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">
            Infrared absorption and Raman scattering probe the same molecular vibrations through two fundamentally different light–matter interactions, yielding complementary spectral fingerprints.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                <th className="py-3 px-5 font-semibold text-slate-700 w-48">Principle</th>
                <th className="py-3 px-5 font-semibold text-blue-800">
                  Infrared (IR) Spectroscopy
                </th>
                <th className="py-3 px-5 font-semibold text-teal-800">
                  Raman Spectroscopy
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">Physical Mechanism</td>
                <td className="py-3 px-5">
                  Direct absorption of a polychromatic IR photon matching the vibrational energy gap (hν = ΔE).
                </td>
                <td className="py-3 px-5">
                  Inelastic scattering of a monochromatic laser photon (Stokes / anti-Stokes shift via virtual state).
                </td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">Gross Selection Rule</td>
                <td className="py-3 px-5">
                  <div className="font-mono font-semibold text-blue-800">∂μ / ∂Q ≠ 0</div>
                  <div className="text-slate-600 mt-0.5">
                    Vibration must change the permanent/instantaneous electric dipole moment.
                  </div>
                </td>
                <td className="py-3 px-5">
                  <div className="font-mono font-semibold text-teal-800">∂α / ∂Q ≠ 0</div>
                  <div className="text-slate-600 mt-0.5">
                    Vibration must change the molecular polarizability (electron cloud deformability).
                  </div>
                </td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">Specific Selection Rule</td>
                <td className="py-3 px-5 font-mono">
                  Δv = ±1 (harmonic); Δv = ±2, ±3 weak overtones (anharmonic); ΔJ = ±1
                </td>
                <td className="py-3 px-5 font-mono">
                  Δv = ±1 (harmonic); Δv = ±2 weak overtones; rotational ΔJ = 0, ±2
                </td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">Strongest Functional Bands</td>
                <td className="py-3 px-5">
                  Polar, asymmetric stretches &amp; bends: O–H, N–H, C=O, C–O, C–Cl, CO₂ ν₃.
                </td>
                <td className="py-3 px-5">
                  Non-polar, symmetric &amp; π-rich stretches: C=C, C≡C, C–C backbone, S–S, benzene ring breathing.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">Aqueous Samples (H₂O)</td>
                <td className="py-3 px-5">
                  Strong interference: water O–H absorbs intensely across IR.
                </td>
                <td className="py-3 px-5">
                  Ideal for aqueous solutions: water is a very weak Raman scatterer.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium text-slate-900">
                  Centrosymmetric Molecules (Rule of Mutual Exclusion)
                </td>
                <td className="py-3 px-5">
                  Only <span className="font-mono font-semibold">ungerade (u)</span> modes (antisymmetric to inversion i) are IR-active.
                </td>
                <td className="py-3 px-5">
                  Only <span className="font-mono font-semibold">gerade (g)</span> modes (symmetric to inversion i) are Raman-active.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Mutual Exclusion & Symmetry Case Studies */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Interactive Selection Rule Demonstrator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare centrosymmetric molecules (Mutual Exclusion holds) against cis-1,2-Dichloroethene (Mutual Exclusion broken).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {CASE_STUDY_IDS.map((id) => {
              const m = MOLECULE_MAP[id];
              if (!m) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCaseId(id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    caseId === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.name} ({m.pointGroup})
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Callout Banner (Zero thick left borders, crisp hairline container) */}
        <div className="border border-slate-200 bg-slate-50/70 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-slate-900">
              {molecule.name} · Point Group {molecule.pointGroup} ·{' '}
              {molecule.centrosymmetric
                ? 'Centrosymmetric (Inversion Centre i Present — Mutual Exclusion Active)'
                : 'Non-Centrosymmetric (No Inversion Centre — Simultaneous IR & Raman Allowed)'}
            </div>
            <p className="text-slate-600">{molecule.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectMoleculeInWorkspace(molecule.id)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Open in Main Workbench
          </button>
        </div>

        {/* Side-by-Side IR & Raman Spectra */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <VibrationalSpectrumChart
            kind="ir"
            molecule={molecule}
            comparisonMolecule={null}
            activeMode={activeMode}
            lockedModeId={lockedMode?.id ?? null}
            onHoverMode={setHoveredMode}
            onToggleLockMode={(m) => setLockedMode(m)}
            showFingerprint={true}
            showALevelGuides={false}
            level={level}
            height={230}
          />
          <VibrationalSpectrumChart
            kind="raman"
            molecule={molecule}
            comparisonMolecule={null}
            activeMode={activeMode}
            lockedModeId={lockedMode?.id ?? null}
            onHoverMode={setHoveredMode}
            onToggleLockMode={(m) => setLockedMode(m)}
            showFingerprint={true}
            showALevelGuides={false}
            level={level}
            height={230}
          />
        </div>

        {/* Animated Molecule + Mode-by-Mode Symmetry Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-5">
            <MoleculeVisualizer
              molecule={molecule}
              activeMode={activeMode}
              level="degree"
            />
          </div>

          <div className="lg:col-span-7 border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200">
              <h4 className="text-xs font-semibold text-slate-900">
                Normal Modes of {molecule.name} — Hover to Animate Δμ &amp; Δα
              </h4>
            </div>
            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
              {molecule.modes.map((m) => {
                const isActive = activeMode?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onMouseEnter={() => setHoveredMode(m)}
                    onMouseLeave={() => setHoveredMode(null)}
                    onClick={() => setLockedMode(m)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="font-semibold text-slate-900">
                        {m.name}
                        <span className="ml-2 font-mono font-normal text-slate-500">
                          ({m.symmetrySpecies})
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {m.wavenumber} cm⁻¹
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-4 font-mono text-[11px]">
                      <span
                        className={
                          m.irActivity === 'Forbidden'
                            ? 'text-slate-400'
                            : 'text-blue-700 font-medium'
                        }
                      >
                        IR: {m.irActivity === 'Forbidden' ? '✕ Forbidden' : `✓ ${m.irActivity}`}
                      </span>
                      <span
                        className={
                          m.ramanActivity === 'Forbidden'
                            ? 'text-slate-400'
                            : 'text-teal-700 font-medium'
                        }
                      >
                        Raman:{' '}
                        {m.ramanActivity === 'Forbidden'
                          ? '✕ Forbidden'
                          : `✓ ${m.ramanActivity}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {m.degreeNote}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
