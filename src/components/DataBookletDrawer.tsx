import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  A_LEVEL_IR_BANDS,
  COMMON_MS_FRAGMENTS,
  NMR_REFERENCE_BANDS,
} from '../data/referenceData';

interface DataBookletDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DataBookletDrawer: React.FC<DataBookletDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const [section, setSection] = useState<'ir' | 'nmr' | 'ms'>('ir');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-label="Spectroscopy Data Booklet"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Spectroscopy Data Booklet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              A-Level &amp; undergraduate reference tables for IR, NMR, and Mass Spectrometry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close data booklet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 py-3 border-b border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
            {(
              [
                { id: 'ir', label: 'IR Absorptions' },
                { id: 'nmr', label: '¹H & ¹³C NMR' },
                { id: 'ms', label: 'MS Fragments' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  section === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reference Table Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {section === 'ir' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Bond</th>
                  <th className="py-2 px-3 font-medium">Wavenumber (cm⁻¹)</th>
                  <th className="py-2 pl-3 font-medium">Appearance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {A_LEVEL_IR_BANDS.map((b) => (
                  <tr key={b.bond}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {b.bond}
                      <div className="text-[11px] font-normal text-slate-500">
                        {b.compoundClass}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-blue-800 whitespace-nowrap">
                      {b.rangeMin}–{b.rangeMax}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-600">{b.appearance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {section === 'nmr' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold text-indigo-800 mb-2">
                  ¹H NMR Chemical Shifts (δ, ppm)
                </h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Proton Environment</th>
                      <th className="py-2 px-3 font-medium">Range (ppm)</th>
                      <th className="py-2 pl-3 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {NMR_REFERENCE_BANDS.filter((r) => r.type === '1H').map((r) => (
                      <tr key={r.environment}>
                        <td className="py-2 pr-3 font-mono text-slate-900">{r.environment}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-indigo-700 whitespace-nowrap">
                          {r.rangeMin.toFixed(1)}–{r.rangeMax.toFixed(1)}
                        </td>
                        <td className="py-2 pl-3 text-slate-600">{r.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-violet-800 mb-2">
                  ¹³C NMR Chemical Shifts (δ, ppm)
                </h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Carbon Environment</th>
                      <th className="py-2 px-3 font-medium">Range (ppm)</th>
                      <th className="py-2 pl-3 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {NMR_REFERENCE_BANDS.filter((r) => r.type === '13C').map((r) => (
                      <tr key={r.environment}>
                        <td className="py-2 pr-3 font-mono text-slate-900">{r.environment}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-violet-700 whitespace-nowrap">
                          {r.rangeMin}–{r.rangeMax}
                        </td>
                        <td className="py-2 pl-3 text-slate-600">{r.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'ms' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">m/z</th>
                  <th className="py-2 px-3 font-medium">Ion Formula</th>
                  <th className="py-2 pl-3 font-medium">Typical Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMMON_MS_FRAGMENTS.map((f) => (
                  <tr key={f.mz}>
                    <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold text-rose-700">
                      {f.mz}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-900 whitespace-nowrap">
                      {f.formula}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-600">{f.origin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
