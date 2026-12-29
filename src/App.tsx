import React, { useMemo, useState } from 'react';
import { Layers, Menu, Search, X } from 'lucide-react';
import { MOLECULE_MAP, MOLECULES } from './data/molecules';
import {
  CurriculumLevel,
  FunctionalClass,
  WorkspaceTab,
} from './types/spectroscopy';
import { IRRamanWorkbench } from './components/IRRamanWorkbench';
import { NMRWorkbench } from './components/NMRWorkbench';
import { MassSpecWorkbench } from './components/MassSpecWorkbench';
import { GCWorkbench } from './components/GCWorkbench';
import { SelectionRulesLab } from './components/SelectionRulesLab';
import { DataBookletDrawer } from './components/DataBookletDrawer';

const NAV_TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'ir-raman', label: 'IR & Raman' },
  { id: 'nmr', label: '¹H & ¹³C NMR' },
  { id: 'mass-spec', label: 'Mass Spec' },
  { id: 'gc', label: 'Gas Chromatography' },
  { id: 'selection-rules', label: 'Selection Rules' },
];

const CLASS_FILTERS: ('All' | FunctionalClass)[] = [
  'All',
  'Alcohol',
  'Carboxylic Acid',
  'Ketone',
  'Aldehyde',
  'Ester',
  'Alkene',
  'Aromatic',
  'Haloalkene',
  'Nitrile',
  'Amine',
  'Linear Reference',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('ir-raman');
  const [level, setLevel] = useState<CurriculumLevel>('degree');
  const [selectedId, setSelectedId] = useState<string>('ethanol');
  const [comparisonId, setComparisonId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<'All' | FunctionalClass>('All');
  const [isBookletOpen, setIsBookletOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const selectedMolecule = MOLECULE_MAP[selectedId] ?? MOLECULES[0];
  const comparisonMolecule =
    comparisonId && comparisonId !== selectedId ? MOLECULE_MAP[comparisonId] ?? null : null;

  const filteredMolecules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MOLECULES.filter((m) => {
      if (classFilter !== 'All' && m.functionalClass !== classFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.iupacName.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.condensedFormula.toLowerCase().includes(q) ||
        m.functionalClass.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, classFilter]);

  const handleToggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (id === selectedId) return;
    setComparisonId((prev) => (prev === id ? null : id));
    if (activeTab !== 'ir-raman') {
      setActiveTab('ir-raman');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('ir-raman');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          SpectraLab
        </a>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav
          aria-label="Spectroscopy workspaces"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-700 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsBookletOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Data Booklet
          </button>
        </div>
      </header>

      {/* Mobile Navigation Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="p-2 rounded-md border border-slate-200 text-slate-700 shrink-0"
          aria-label="Open molecule database"
        >
          <Menu className="w-4 h-4" />
        </button>
        {NAV_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Desktop Full-Width Sidebar + Stage Layout */}
      <div className="flex-1 flex min-h-0 max-w-[1600px] w-full mx-auto">
        {/* Left Molecule Database Sidebar */}
        <aside
          className={`${
            mobileSidebarOpen
              ? 'fixed inset-y-0 left-0 z-40 w-72 bg-white shadow-xl flex flex-col'
              : 'hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 bg-white border-r border-slate-200'
          }`}
        >
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">
                Organic Molecule Database ({MOLECULES.length})
              </h2>
              {mobileSidebarOpen && (
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1 text-slate-500 hover:text-slate-900"
                  aria-label="Close database"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, formula, group..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
              />
            </div>

            {/* Functional Group Filter Select */}
            <label className="block">
              <span className="sr-only">Filter by functional class</span>
              <select
                value={classFilter}
                onChange={(e) =>
                  setClassFilter(e.target.value as 'All' | FunctionalClass)
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
              >
                {CLASS_FILTERS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls === 'All' ? 'All Functional Classes' : cls}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Scrollable Molecule List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredMolecules.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No molecules match “{searchQuery}”.
              </div>
            ) : (
              filteredMolecules.map((mol) => {
                const isSelected = mol.id === selectedMolecule.id;
                const isCompared = mol.id === comparisonMolecule?.id;

                return (
                  <div
                    key={mol.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedId(mol.id);
                      setMobileSidebarOpen(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(mol.id);
                        setMobileSidebarOpen(false);
                      }
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-blue-50/80'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {mol.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-slate-700">{mol.formula}</span>
                        <span aria-hidden="true">·</span>
                        <span>{mol.functionalClass}</span>
                        {level === 'degree' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{mol.pointGroup}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {!isSelected && (
                      <button
                        type="button"
                        onClick={(e) => handleToggleCompare(mol.id, e)}
                        title={
                          isCompared
                            ? 'Remove overlay comparison'
                            : 'Overlay on IR & Raman spectrum for comparison'
                        }
                        className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors shrink-0 whitespace-nowrap inline-flex items-center gap-1 ${
                          isCompared
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                        }`}
                      >
                        <Layers className="w-3 h-3" />
                        <span>{isCompared ? 'Overlaying' : 'Compare'}</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Workspace Stage */}
        <main className="flex-1 min-w-0 p-4 lg:p-6 space-y-5">
          {/* Active Sample & Curriculum Level Bar (hidden on pure Selection Rules overview? Keep visible so level switch is always handy) */}
          <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {selectedMolecule.name}
                </h1>
                <span className="font-mono text-sm font-medium text-blue-800">
                  {selectedMolecule.condensedFormula}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{selectedMolecule.functionalClass}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Mᵣ {selectedMolecule.molarMass.toFixed(2)} g·mol⁻¹
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  bp {selectedMolecule.gc.boilingPointC.toFixed(1)} °C
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  Point group {selectedMolecule.pointGroup}
                </span>
                {level === 'degree' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      {selectedMolecule.centrosymmetric
                        ? 'Centrosymmetric (Mutual Exclusion)'
                        : 'Non-centrosymmetric'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Curriculum Level Switcher (A-Level vs Degree) */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                Curriculum Level:
              </span>
              <div
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-md"
                role="group"
                aria-label="Curriculum level"
              >
                <button
                  type="button"
                  onClick={() => setLevel('a-level')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    level === 'a-level'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  A-Level Chemistry
                </button>
                <button
                  type="button"
                  onClick={() => setLevel('degree')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    level === 'degree'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Undergraduate / Degree
                </button>
              </div>
            </div>
          </div>

          {/* Active Workspace Module */}
          {activeTab === 'ir-raman' && (
            <IRRamanWorkbench
              molecule={selectedMolecule}
              comparisonMolecule={comparisonMolecule}
              onClearComparison={() => setComparisonId(null)}
              level={level}
            />
          )}

          {activeTab === 'nmr' && (
            <NMRWorkbench molecule={selectedMolecule} level={level} />
          )}

          {activeTab === 'mass-spec' && (
            <MassSpecWorkbench molecule={selectedMolecule} level={level} />
          )}

          {activeTab === 'gc' && (
            <GCWorkbench
              selectedMolecule={selectedMolecule}
              onSelectMolecule={(id) => setSelectedId(id)}
              level={level}
            />
          )}

          {activeTab === 'selection-rules' && (
            <SelectionRulesLab
              level={level}
              onSelectMoleculeInWorkspace={(id) => {
                setSelectedId(id);
                setActiveTab('ir-raman');
              }}
            />
          )}
        </main>
      </div>

      {/* Reference Data Booklet Drawer */}
      <DataBookletDrawer
        isOpen={isBookletOpen}
        onClose={() => setIsBookletOpen(false)}
      />
    </div>
  );
}
