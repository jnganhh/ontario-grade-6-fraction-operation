import { useState, useMemo, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  RotateCcw,
  Undo2,
  HelpCircle,
} from 'lucide-react';
import {
  type FractionProblem,
  type PracticeLevel,
  computeOptimalSteps,
  formatFractionTex,
  formatMixedNumberTex,
  gcd,
  generatePracticeProblem,
  simplifyFraction,
} from '../lib/fractionMath';
import { useWorkbench } from '../hooks/useWorkbench';
import { FractionWorkbench } from './FractionWorkbench';
import { MathTex } from './MathTex';

interface PracticeViewProps {
  projectorMode: boolean;
}

const LEVEL_TABS: Array<{ level: PracticeLevel; label: string; description: string }> = [
  { level: 1, label: 'Level 1: Basics', description: 'Friendly common factors (multiplication)' },
  { level: 2, label: 'Level 2: Multi-Step', description: 'Larger composite factors up to 48' },
  { level: 3, label: 'Level 3: Division', description: 'Flip to reciprocal, then cancel' },
  { level: 4, label: 'Level 4: Word Problems', description: 'Ontario metric & CAD contexts' },
];

interface AnswerVerdict {
  status: 'correct' | 'not-simplified' | 'forgot-flip' | 'incorrect';
  title: string;
  detail: string;
}

export function PracticeView({ projectorMode }: PracticeViewProps) {
  const [level, setLevel] = useState<PracticeLevel>(1);
  const [problem, setProblem] = useState<FractionProblem>(() => generatePracticeProblem(1));
  const [numInput, setNumInput] = useState('');
  const [denInput, setDenInput] = useState('');
  const [verdict, setVerdict] = useState<AnswerVerdict | null>(null);
  const [showWordHint, setShowWordHint] = useState(false);

  // Session progress (clean unboxed metrics)
  const [completed, setCompleted] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedCurrent, setSolvedCurrent] = useState(false);

  const wb = useWorkbench(problem);
  const solution = useMemo(() => computeOptimalSteps(problem), [problem]);

  const loadNewProblem = (nextLevel: PracticeLevel) => {
    const next = generatePracticeProblem(nextLevel, problem.id);
    setProblem(next);
    setNumInput('');
    setDenInput('');
    setVerdict(null);
    setShowWordHint(false);
    setSolvedCurrent(false);
  };

  const handleLevelChange = (nextLevel: PracticeLevel) => {
    setLevel(nextLevel);
    loadNewProblem(nextLevel);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const userNum = parseInt(numInput.trim(), 10);
    const userDen = denInput.trim() === '' ? 1 : parseInt(denInput.trim(), 10);

    if (Number.isNaN(userNum) || Number.isNaN(userDen) || userNum <= 0 || userDen <= 0) {
      setVerdict({
        status: 'incorrect',
        title: 'Enter positive whole numbers',
        detail:
          'Type a positive whole number for both the numerator (top) and denominator (bottom). For a whole-number answer, enter 1 as the denominator.',
      });
      return;
    }

    if (!solvedCurrent) {
      setAttempts((a) => a + 1);
    }

    // Exact match in simplest form
    if (userNum === solution.finalNum && userDen === solution.finalDen) {
      if (!solvedCurrent) {
        setCompleted((c) => c + 1);
        setStreak((s) => s + 1);
        setSolvedCurrent(true);
      }
      const mixed = formatMixedNumberTex(solution.finalNum, solution.finalDen);
      setVerdict({
        status: 'correct',
        title: 'Correct — simplest form!',
        detail: mixed
          ? `Well done! Your answer is completely simplified (also equal to ${Math.floor(
              solution.finalNum / solution.finalDen
            )} and ${solution.finalNum % solution.finalDen}/${solution.finalDen} as a mixed number).`
          : wb.steps.length > 0
          ? `Well done! You cancelled common factors in ${wb.steps.length} ${
              wb.steps.length === 1 ? 'step' : 'steps'
            } and arrived cleanly at the simplest form.`
          : 'Well done! Your fraction is completely simplified.',
      });
      return;
    }

    // Equivalent fraction, but NOT simplified
    if (userNum * solution.finalDen === userDen * solution.finalNum) {
      const remainingGcf = gcd(userNum, userDen);
      setVerdict({
        status: 'not-simplified',
        title: 'Right value, but not yet in simplest form',
        detail: `${userNum}/${userDen} is equivalent to the answer, but both ${userNum} and ${userDen} can still be divided by ${remainingGcf}. Try cancelling that common factor!`,
      });
      return;
    }

    // Division diagnostic: did they multiply without flipping?
    if (problem.operation === 'divide') {
      const unflipped = simplifyFraction(problem.n1 * problem.n2, problem.d1 * problem.d2);
      if (userNum * unflipped.den === userDen * unflipped.num) {
        setStreak(0);
        setVerdict({
          status: 'forgot-flip',
          title: 'Remember to flip the second fraction',
          detail: `That is the product of multiplying without flipping. For division, rewrite ÷ ${problem.n2}/${problem.d2} as × ${problem.d2}/${problem.n2} first, then cancel and multiply.`,
        });
        return;
      }
    }

    setStreak(0);
    setVerdict({
      status: 'incorrect',
      title: 'Not quite — check your factors and multiplication',
      detail: wb.flipped
        ? `Check the numbers currently on your workbench: multiplying across gives (${wb.currentValues.n1} × ${wb.currentValues.n2}) over (${wb.currentValues.d1} × ${wb.currentValues.d2}). Use Hint if you want a nudge.`
        : 'Start by clicking "Flip to Reciprocal" on the workbench so you can cancel safely.',
    });
  };

  const accuracy = attempts > 0 ? Math.round((completed / attempts) * 100) : null;

  return (
    <div className="space-y-6">
      {/* Header + Unboxed Session Progress */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm text-slate-500">
            Guided Practice · Ontario Grade 8 Fraction Operations
          </p>
          <h1
            className={`mt-1 font-bold tracking-tight text-slate-900 ${
              projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            Practise cross-cancelling to simplest form
          </h1>
        </div>

        {/* Clean Unboxed Metadata Metrics (Zero Pills) */}
        <div className="flex items-center gap-3 text-sm text-slate-600 tabular-nums">
          <span>
            Solved <strong className="font-mono text-slate-900">{completed}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Streak <strong className="font-mono text-slate-900">{streak}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Accuracy{' '}
            <strong className="font-mono text-slate-900">
              {accuracy !== null ? `${accuracy}%` : '—'}
            </strong>
          </span>
        </div>
      </div>

      {/* Tier Selector (Interactive Segmented Buttons) */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit"
        role="tablist"
        aria-label="Practice difficulty levels"
      >
        {LEVEL_TABS.map((tab) => {
          const active = level === tab.level;
          return (
            <button
              key={tab.level}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleLevelChange(tab.level)}
              className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Two-Zone Practice Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Ontario Metric / CAD Word Problem Prompt Card (Level 4) */}
          {problem.wordProblem && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-2">
                <p className="text-xs font-medium text-sky-800">
                  {problem.category} · Real-World Application
                </p>
                <button
                  type="button"
                  onClick={() => setShowWordHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showWordHint ? 'Hide Setup Hint' : 'Setup Hint'}</span>
                </button>
              </div>
              <p
                className={`text-slate-800 leading-relaxed ${
                  projectorMode ? 'text-lg' : 'text-base'
                }`}
              >
                {problem.wordProblem.context}{' '}
                <strong className="font-semibold text-slate-950">
                  {problem.wordProblem.question}
                </strong>
              </p>
              {showWordHint && (
                <p className="mt-3 pt-3 border-t border-slate-100 text-sm text-sky-900">
                  {problem.wordProblem.setupHint}
                </p>
              )}
            </section>
          )}

          {/* Interactive Cancellation Workbench */}
          <FractionWorkbench
            problem={problem}
            wb={wb}
            projectorMode={projectorMode}
            mode="practice"
          />
        </div>

        {/* Right Deck: Student Final Answer Entry & Scaffolding */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <form onSubmit={handleSubmit} className="p-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your Simplest Form</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Cancel common factors on the left first, then enter the final simplified fraction.
              </p>
            </div>

            {/* Stacked Fraction Answer Inputs */}
            <div className="flex items-center justify-center gap-4 py-2">
              <div className="flex flex-col items-center gap-2">
                <label htmlFor="ans-num" className="text-xs font-medium text-slate-500">
                  Numerator
                </label>
                <input
                  id="ans-num"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="?"
                  value={numInput}
                  onChange={(e) => setNumInput(e.target.value)}
                  className="w-24 h-12 text-center font-mono tabular-nums text-xl font-bold rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
                <div className="w-24 h-1 bg-slate-900 rounded-full" aria-hidden="true" />
                <input
                  id="ans-den"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="1"
                  value={denInput}
                  onChange={(e) => setDenInput(e.target.value)}
                  className="w-24 h-12 text-center font-mono tabular-nums text-xl font-bold rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
                <label htmlFor="ans-den" className="text-xs font-medium text-slate-500">
                  Denominator
                </label>
              </div>
              {problem.wordProblem && (
                <span className="text-sm font-medium text-slate-600">
                  {problem.wordProblem.unit}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-sky-700 text-white font-semibold text-sm hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Check Answer
              </button>

              <button
                type="button"
                onClick={() => loadNewProblem(level)}
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  solvedCurrent
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{solvedCurrent ? 'Next Question' : 'Skip to New Question'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {/* Answer Verdict Callout */}
            {verdict && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-lg border flex items-start gap-3 ${
                  verdict.status === 'correct'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : verdict.status === 'not-simplified' || verdict.status === 'forgot-flip'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="mt-0.5 shrink-0" aria-hidden="true">
                  {verdict.status === 'correct' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-700" />
                  )}
                </div>
                <div className="text-sm">
                  <p className="font-semibold">{verdict.title}</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">{verdict.detail}</p>
                  {verdict.status === 'correct' && (
                    <div className="mt-2 pt-2 border-t border-emerald-200/80 font-mono text-emerald-900">
                      <MathTex
                        tex={`${formatFractionTex(problem.n1, problem.d1)} ${
                          problem.operation === 'multiply' ? '\\times' : '\\div'
                        } ${formatFractionTex(problem.n2, problem.d2)} = ${formatFractionTex(
                          solution.finalNum,
                          solution.finalDen
                        )}`}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </form>

          {/* Workbench Scaffolding Tools */}
          <div className="p-5">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">Workbench Tools</h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={wb.requestHint}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={wb.undo}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Undo2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={wb.reset}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
