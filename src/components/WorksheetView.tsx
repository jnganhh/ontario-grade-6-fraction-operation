import { useState, useMemo } from 'react';
import { Check, Copy, Printer, RefreshCw, Code2 } from 'lucide-react';
import {
  type WorksheetConfig,
  computeOptimalSteps,
  formatFractionTex,
  formatMixedNumberTex,
  formatWorksheetLatex,
  generateWorksheetSet,
  getEffectiveFractions,
} from '../lib/fractionMath';
import { MathTex } from './MathTex';

interface WorksheetViewProps {
  projectorMode: boolean;
}

export function WorksheetView({ projectorMode }: WorksheetViewProps) {
  const [config, setConfig] = useState<WorksheetConfig>({
    count: 8,
    operations: 'mixed',
    difficulty: 'standard',
    includeWordProblems: true,
  });
  const [showAnswers, setShowAnswers] = useState(true);
  const [showLatexPreview, setShowLatexPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seed, setSeed] = useState(0);

  const problems = useMemo(() => {
    void seed;
    return generateWorksheetSet(config);
  }, [config, seed]);

  const title =
    config.operations === 'multiply'
      ? 'Grade 8 Fraction Multiplication & Cross-Cancellation'
      : config.operations === 'divide'
      ? 'Grade 8 Fraction Division & Cross-Cancellation'
      : 'Grade 8 Fraction Multiplication & Division — Simplifying First';

  const latexCode = useMemo(
    () => formatWorksheetLatex(problems, showAnswers, title),
    [problems, showAnswers, title]
  );

  const handleCopyLatex = async () => {
    try {
      await navigator.clipboard.writeText(latexCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setShowLatexPreview(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Teacher Controls (hidden during printing) */}
      <div className="no-print space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm text-slate-500">
              Teacher Tools · Ontario Grade 8 Mathematics (B2.5) · Printable & LaTeX Export
            </p>
            <h1
              className={`mt-1 font-bold tracking-tight text-slate-900 ${
                projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              Classroom worksheet generator
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>New Set</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLatex}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>LaTeX Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Copy LaTeX</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Configuration Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center gap-2">
            <label htmlFor="ws-count" className="text-xs font-semibold text-slate-600">
              Questions
            </label>
            <select
              id="ws-count"
              value={config.count}
              onChange={(e) => setConfig({ ...config, count: Number(e.target.value) })}
              className="h-9 px-2.5 rounded-md border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            >
              {[6, 8, 12, 16].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="ws-ops" className="text-xs font-semibold text-slate-600">
              Operations
            </label>
            <select
              id="ws-ops"
              value={config.operations}
              onChange={(e) =>
                setConfig({
                  ...config,
                  operations: e.target.value as WorksheetConfig['operations'],
                })
              }
              className="h-9 px-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
            >
              <option value="mixed">Mixed (× and ÷)</option>
              <option value="multiply">Multiplication only</option>
              <option value="divide">Division only</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="ws-diff" className="text-xs font-semibold text-slate-600">
              Difficulty
            </label>
            <select
              id="ws-diff"
              value={config.difficulty}
              onChange={(e) =>
                setConfig({
                  ...config,
                  difficulty: e.target.value as WorksheetConfig['difficulty'],
                })
              }
              className="h-9 px-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
            >
              <option value="foundational">Foundational</option>
              <option value="standard">Standard Grade 8</option>
              <option value="challenge">Challenge</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeWordProblems}
              onChange={(e) =>
                setConfig({ ...config, includeWordProblems: e.target.checked })
              }
              className="w-4 h-4 accent-sky-700 rounded cursor-pointer"
            />
            <span>Ontario word problems</span>
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnswers}
              onChange={(e) => setShowAnswers(e.target.checked)}
              className="w-4 h-4 accent-sky-700 rounded cursor-pointer"
            />
            <span>Answer key</span>
          </label>

          <button
            type="button"
            onClick={() => setShowLatexPreview((v) => !v)}
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-sky-800 hover:text-sky-900 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showLatexPreview ? 'Hide LaTeX Source' : 'View LaTeX Source'}</span>
          </button>
        </div>

        {/* Optional Copy-Ready LaTeX Drawer */}
        {showLatexPreview && (
          <div className="bg-slate-900 text-slate-100 rounded-xl p-5 overflow-x-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">
                Copy-ready LaTeX (compatible with Overleaf / amsmath)
              </span>
              <button
                type="button"
                onClick={handleCopyLatex}
                className="text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                {copied ? 'Copied' : 'Copy all'}
              </button>
            </div>
            <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap">
              {latexCode}
            </pre>
          </div>
        )}
      </div>

      {/* Printable Worksheet Sheet */}
      <article className="print-sheet bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              Ontario Mathematics · Grade 8 (Strand B2.5)
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">{title}</h2>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-600">
            <span>Name: _______________________</span>
            <span>Date: ____________</span>
          </div>
        </div>

        <p className="text-sm text-slate-600">
          <strong>Instructions:</strong> Simplify each expression by cancelling common factors
          before multiplying. For division questions, rewrite using the reciprocal first. Express
          all final answers in simplest form.
        </p>

        {/* Questions Grid */}
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          {problems.map((p, idx) => {
            const opTex = p.operation === 'multiply' ? '\\times' : '\\div';
            return (
              <li
                key={`${p.id}-${idx}`}
                className={`flex items-start gap-3 ${p.wordProblem ? 'md:col-span-2' : ''}`}
              >
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-500 mt-1">
                  {idx + 1}.
                </span>
                {p.wordProblem ? (
                  <div className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    <p>
                      {p.wordProblem.context} <strong>{p.wordProblem.question}</strong>
                    </p>
                    <div className="mt-4 h-12 border-b border-dashed border-slate-300" />
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-lg sm:text-xl text-slate-900">
                    <MathTex
                      tex={`\\dfrac{${p.n1}}{${p.d1}} ${opTex} \\dfrac{${p.n2}}{${p.d2}} =`}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Optional Answer Key */}
        {showAnswers && (
          <div className="pt-8 border-t border-slate-200 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Answer Key (with Common Factors Cancelled)
            </h3>
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3 text-sm text-slate-700">
              {problems.map((p, idx) => {
                const sol = computeOptimalSteps(p);
                const eff = getEffectiveFractions(p);
                const ansTex = formatFractionTex(sol.finalNum, sol.finalDen);
                const mixedTex = formatMixedNumberTex(sol.finalNum, sol.finalDen);
                const opTex = p.operation === 'multiply' ? '\\times' : '\\div';
                return (
                  <li key={`ans-${p.id}-${idx}`} className="flex items-baseline gap-2.5">
                    <span className="font-mono tabular-nums text-xs text-slate-400">
                      {idx + 1}.
                    </span>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <MathTex
                        tex={`\\dfrac{${p.n1}}{${p.d1}} ${opTex} \\dfrac{${p.n2}}{${p.d2}}${
                          p.operation === 'divide'
                            ? ` = \\dfrac{${eff.n1}}{${eff.d1}} \\times \\dfrac{${eff.n2}}{${eff.d2}}`
                            : ''
                        } = ${ansTex}${mixedTex ? ` = ${mixedTex}` : ''}`}
                      />
                      {p.wordProblem && (
                        <span className="text-slate-600">{p.wordProblem.unit}</span>
                      )}
                      {sol.steps.length > 0 && (
                        <span className="text-xs text-slate-500">
                          (cancelled ÷ {sol.steps.map((s) => s.factor).join(', ')})
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </article>
    </div>
  );
}
