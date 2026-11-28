import { useMemo } from 'react';
import { Lightbulb, Play, RotateCcw, Undo2 } from 'lucide-react';
import {
  CURATED_EXAMPLES,
  type FractionProblem,
  type Operation,
  computeOptimalSteps,
  formatFractionTex,
  formatMixedNumberTex,
  getEffectiveFractions,
} from '../lib/fractionMath';
import { useWorkbench } from '../hooks/useWorkbench';
import { FractionWorkbench, PAIR_STYLES } from './FractionWorkbench';
import { MathTex } from './MathTex';

interface ExploreViewProps {
  problem: FractionProblem;
  onChangeProblem: (next: FractionProblem) => void;
  projectorMode: boolean;
}

function clampFractionNumber(raw: string, fallback: number): number {
  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(1, Math.min(99, parsed));
}

export function ExploreView({
  problem,
  onChangeProblem,
  projectorMode,
}: ExploreViewProps) {
  const wb = useWorkbench(problem);

  const comparison = useMemo(() => computeOptimalSteps(problem), [problem]);
  const eff = useMemo(() => getEffectiveFractions(problem), [problem]);
  const finalMixed = formatMixedNumberTex(comparison.finalNum, comparison.finalDen);

  const updateField = (field: 'n1' | 'd1' | 'n2' | 'd2', value: string) => {
    const nextVal = clampFractionNumber(value, problem[field]);
    onChangeProblem({
      ...problem,
      id: `custom-${field}-${nextVal}-${Date.now()}`,
      [field]: nextVal,
      label: undefined,
      category: 'Custom expression',
    });
  };

  const setOperation = (op: Operation) => {
    if (op === problem.operation) return;
    onChangeProblem({
      ...problem,
      id: `custom-op-${op}-${Date.now()}`,
      operation: op,
      label: undefined,
    });
  };

  const canUndo =
    wb.multiplied ||
    wb.steps.length > 0 ||
    (problem.operation === 'divide' && wb.flipped);

  return (
    <div className="space-y-6">
      {/* Concise Contextual Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs sm:text-sm text-slate-500">
            Grade 8 Mathematics · Ontario Curriculum B2.5 · Cross-Cancellation Workbench
          </p>
          <h1
            className={`mt-1 font-bold tracking-tight text-slate-900 ${
              projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            Cancel common factors before multiplying
          </h1>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout (65% Stage / 35% Control & Concept Deck) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Primary Stage */}
        <div className="lg:col-span-8 space-y-6">
          <FractionWorkbench
            problem={problem}
            wb={wb}
            projectorMode={projectorMode}
            mode="explore"
          />

          {/* Side-by-Side Proof: Multiply First vs Cancel First */}
          <section
            aria-labelledby="compare-methods-heading"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <h2
                id="compare-methods-heading"
                className="text-base sm:text-lg font-semibold text-slate-900"
              >
                Compare Both Methods
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Largest intermediate number drops from{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  {Math.max(comparison.rawNum, comparison.rawDen)}
                </span>{' '}
                to{' '}
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  {Math.max(comparison.finalNum, comparison.finalDen)}
                </span>
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Method 1: Multiply First */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-500">
                  01. Multiply first, simplify later
                </p>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 overflow-x-auto">
                  <MathTex
                    tex={`\\dfrac{${eff.n1}}{${eff.d1}} \\times \\dfrac{${eff.n2}}{${eff.d2}} = \\dfrac{${comparison.rawNum}}{${comparison.rawDen}}${
                      comparison.rawGcf > 1
                        ? ` \\xrightarrow{\\div ${comparison.rawGcf}} ${formatFractionTex(
                            comparison.finalNum,
                            comparison.finalDen
                          )}`
                        : ''
                    }`}
                    className={projectorMode ? 'text-lg' : 'text-sm sm:text-base'}
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {comparison.rawGcf > 1
                    ? `Produces larger numbers (${comparison.rawNum} and ${comparison.rawDen}) that require finding a common factor of ${comparison.rawGcf} at the end.`
                    : 'No common factors exist here, so both methods give the exact same numbers.'}
                </p>
              </div>

              {/* Method 2: Cancel First */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-sky-800">
                  02. Cancel common factors first
                </p>
                <div className="p-4 rounded-lg bg-sky-50/50 border border-sky-200/80 overflow-x-auto">
                  <MathTex
                    tex={
                      comparison.steps.length > 0
                        ? `\\text{Cancel by } ${comparison.steps
                            .map((s) => s.factor)
                            .join(',\\;')} \\implies ${formatFractionTex(
                            comparison.finalNum,
                            comparison.finalDen
                          )}${finalMixed ? ` = ${finalMixed}` : ''}`
                        : `\\dfrac{${eff.n1}}{${eff.d1}} \\times \\dfrac{${eff.n2}}{${eff.d2}} = ${formatFractionTex(
                            comparison.finalNum,
                            comparison.finalDen
                          )}`
                    }
                    className={projectorMode ? 'text-lg' : 'text-sm sm:text-base'}
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Dividing out small factors early keeps mental arithmetic quick and guarantees the
                  final product is already in simplest form.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right / Control & Concept Deck */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {/* Deck Section 1: Expression Builder */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Build Expression</h2>

            {/* Operation Segmented Toggle */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4"
              role="group"
              aria-label="Choose fraction operation"
            >
              <button
                type="button"
                onClick={() => setOperation('multiply')}
                className={`min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  problem.operation === 'multiply'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                × Multiply
              </button>
              <button
                type="button"
                onClick={() => setOperation('divide')}
                className={`min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  problem.operation === 'divide'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ÷ Divide
              </button>
            </div>

            {/* Direct Fraction Number Inputs */}
            <div className="flex items-center justify-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <label htmlFor="input-n1" className="sr-only">
                  First numerator
                </label>
                <input
                  id="input-n1"
                  type="number"
                  min={1}
                  max={99}
                  value={problem.n1}
                  onChange={(e) => updateField('n1', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
                <div className="w-16 h-0.5 bg-slate-800" aria-hidden="true" />
                <label htmlFor="input-d1" className="sr-only">
                  First denominator
                </label>
                <input
                  id="input-d1"
                  type="number"
                  min={1}
                  max={99}
                  value={problem.d1}
                  onChange={(e) => updateField('d1', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <span className="text-2xl font-bold text-slate-500 select-none">
                {problem.operation === 'multiply' ? '×' : '÷'}
              </span>

              <div className="flex flex-col items-center gap-1.5">
                <label htmlFor="input-n2" className="sr-only">
                  Second numerator
                </label>
                <input
                  id="input-n2"
                  type="number"
                  min={1}
                  max={99}
                  value={problem.n2}
                  onChange={(e) => updateField('n2', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
                <div className="w-16 h-0.5 bg-slate-800" aria-hidden="true" />
                <label htmlFor="input-d2" className="sr-only">
                  Second denominator
                </label>
                <input
                  id="input-d2"
                  type="number"
                  min={1}
                  max={99}
                  value={problem.d2}
                  onChange={(e) => updateField('d2', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>
          </div>

          {/* Deck Section 2: Step Controls */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Step Controls</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={wb.requestHint}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={wb.autoStep}
                disabled={wb.multiplied}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  wb.multiplied
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-sky-700 text-white hover:bg-sky-800 cursor-pointer'
                }`}
              >
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Next Step</span>
              </button>
              <button
                type="button"
                onClick={wb.undo}
                disabled={!canUndo}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                  canUndo
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                    : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Undo2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={wb.reset}
                disabled={!canUndo}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                  canUndo
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                    : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Deck Section 3: Cancellation Log */}
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Cancellation Log</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {wb.steps.length} {wb.steps.length === 1 ? 'step' : 'steps'}
              </span>
            </div>

            {wb.steps.length === 0 && !(problem.operation === 'divide' && wb.flipped) ? (
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Your cancellation steps will appear here as you simplify numerator and denominator
                pairs.
              </p>
            ) : (
              <ol className="space-y-2.5 text-sm">
                {problem.operation === 'divide' && wb.flipped && (
                  <li className="flex items-start gap-2.5 text-slate-700">
                    <span className="font-mono tabular-nums text-xs text-slate-400 mt-0.5">
                      00.
                    </span>
                    <span>
                      Flipped <MathTex tex={`\\div \\frac{${problem.n2}}{${problem.d2}}`} /> to{' '}
                      <MathTex tex={`\\times \\frac{${problem.d2}}{${problem.n2}}`} />
                    </span>
                  </li>
                )}
                {wb.steps.map((step, i) => {
                  const style = PAIR_STYLES[step.colourIndex % 4];
                  return (
                    <li key={step.id} className="flex items-start gap-2.5 text-slate-800">
                      <span className="font-mono tabular-nums text-xs text-slate-400 mt-0.5">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <div className="leading-snug">
                        <span className={`font-semibold ${style.text}`}>
                          Divided by {step.factor}
                        </span>{' '}
                        <span className="text-slate-500">({step.kind})</span>
                        <div className="font-mono tabular-nums text-xs text-slate-600 mt-0.5">
                          {step.prevNum} → {step.newNum} and {step.prevDen} → {step.newDen}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Deck Section 4: Curated Grade 8 Examples */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Grade 8 Examples</h2>
            <div className="grid grid-cols-2 gap-2">
              {CURATED_EXAMPLES.map((ex) => {
                const isActive =
                  problem.n1 === ex.n1 &&
                  problem.d1 === ex.d1 &&
                  problem.n2 === ex.n2 &&
                  problem.d2 === ex.d2 &&
                  problem.operation === ex.operation;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChangeProblem(ex)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-mono tabular-nums font-semibold text-sm text-slate-900">
                      {ex.label}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">{ex.category}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
