/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowLeft, Monitor, Minimize2 } from 'lucide-react';
import { CURATED_EXAMPLES, type FractionProblem } from './lib/fractionMath';
import { ExploreView } from './components/ExploreView';
import { AddSubtractView } from './components/AddSubtractView';
import { MixedOpsView } from './components/MixedOpsView';
import { PracticeView } from './components/PracticeView';
import { WhyItWorksView } from './components/WhyItWorksView';
import { WorksheetView } from './components/WorksheetView';

type TabId = 'mul-div' | 'add-sub' | 'mixed-ops' | 'practice' | 'worksheet';
type MulDivSubTab = 'workbench' | 'concepts';

const NAV_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'mul-div', label: 'Multiply & Divide' },
  { id: 'add-sub', label: 'Add & Subtract' },
  { id: 'mixed-ops', label: 'Mixed Ops' },
  { id: 'practice', label: 'Practice' },
  { id: 'worksheet', label: 'Worksheet' },
];

const VALID_TABS: TabId[] = ['mul-div', 'add-sub', 'mixed-ops', 'practice', 'worksheet'];

function getInitialTab(): TabId {
  if (typeof window === 'undefined') return 'mul-div';
  const param = new URLSearchParams(window.location.search).get('tab') as TabId | null;
  return param && VALID_TABS.includes(param) ? param : 'mul-div';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [mulDivSubTab, setMulDivSubTab] = useState<MulDivSubTab>('workbench');
  const [exploreProblem, setExploreProblem] = useState<FractionProblem>(CURATED_EXAMPLES[0]);
  const [projectorMode, setProjectorMode] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract (Brand · 5 concise links · 1 primary utility action) */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('mul-div');
              setMulDivSubTab('workbench');
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded"
          >
            CancelLab
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded ${
                    active
                      ? 'text-slate-950 font-semibold after:absolute after:inset-x-0 after:-bottom-[21px] after:h-0.5 after:bg-sky-700'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Back to Hub + primary utility action */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://jnganhh.github.io/marcus-hub/"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Hub</span>
            </a>
            <button
              type="button"
              onClick={() => setProjectorMode((p) => !p)}
              aria-pressed={projectorMode}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                projectorMode
                  ? 'bg-sky-700 text-white hover:bg-sky-800'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {projectorMode ? (
                <>
                  <Minimize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Standard View</span>
                </>
              ) : (
                <>
                  <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Projector View</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Narrow Tablet Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[38px] px-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                  active
                    ? 'border-sky-700 text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Stage */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 ${
          projectorMode ? 'max-w-[1400px]' : 'max-w-7xl'
        }`}
      >
        {activeTab === 'mul-div' && (
          <div className="space-y-6">
            {/* Workspace sub-switch for Multiply & Divide: Workbench vs Why It Works */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
              role="tablist"
              aria-label="Multiply and divide tools"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mulDivSubTab === 'workbench'}
                onClick={() => setMulDivSubTab('workbench')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  mulDivSubTab === 'workbench'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cancellation Workbench
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mulDivSubTab === 'concepts'}
                onClick={() => setMulDivSubTab('concepts')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  mulDivSubTab === 'concepts'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Why It Works
              </button>
            </div>

            {mulDivSubTab === 'workbench' ? (
              <ExploreView
                problem={exploreProblem}
                onChangeProblem={setExploreProblem}
                projectorMode={projectorMode}
              />
            ) : (
              <WhyItWorksView projectorMode={projectorMode} />
            )}
          </div>
        )}

        {activeTab === 'add-sub' && <AddSubtractView projectorMode={projectorMode} />}
        {activeTab === 'mixed-ops' && <MixedOpsView projectorMode={projectorMode} />}
        {activeTab === 'practice' && <PracticeView projectorMode={projectorMode} />}
        {activeTab === 'worksheet' && <WorksheetView projectorMode={projectorMode} />}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>CancelLab · Grade 8 Fraction Operations (Ontario Curriculum B2.5 & B2.6)</span>
          <span>SI Metric Units · Canadian Dollars (CAD)</span>
        </div>
      </footer>
    </div>
  );
}
