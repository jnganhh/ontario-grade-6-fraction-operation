import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Lightbulb,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  CURATED_MIXED_OP_EXAMPLES,
  type AnyOp,
  type BracketPlacement,
  type FractionProblem,
  type FractionValue,
  type MixedOpProblem,
  evaluateMixedExpression,
  formatMixedExpressionTex,
  formatSignedFractionTex,
  formatSignedMixedTex,
  generateMixedOpProblem,
  getFirstOperationInfo,
  lcm,
  opName,
  opSymbol,
  opTex,
  simplifySignedFraction,
} from '../lib/fractionMath';
import { useWorkbench } from '../hooks/useWorkbench';
import { FractionWorkbench } from './FractionWorkbench';
import { MathTex } from './MathTex';

interface MixedOpsViewProps {
  projectorMode: boolean;
}

type MixedPhase = 'pick-first' | 'solve-step1' | 'solve-step2' | 'complete';

interface FeedbackMsg {
  tone: 'info' | 'success' | 'warning';
  title: string;
  detail: string;
}

function clampPos(raw: string, fallback: number): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(1, Math.min(36, n));
}

/**
 * Interactive sub-step evaluator for a 2-fraction operation inside BEDMAS.
 * - For × and ÷ (with positive numerators): uses the full interactive Cross-Cancellation FractionWorkbench!
 * - For + and − (or signed/zero operands): provides interactive LCD & simplification scaffolding.
 */
function StepPairEvaluator({
  stepLabel,
  left,
  op,
  right,
  projectorMode,
  onComplete,
}: {
  stepLabel: string;
  left: FractionValue;
  op: AnyOp;
  right: FractionValue;
  projectorMode: boolean;
  onComplete: (result: FractionValue) => void;
}) {
  const isMulDivPositive =
    (op === 'multiply' || op === 'divide') &&
    left.num > 0 &&
    right.num > 0;

  // Build synthetic FractionProblem for the cross-cancellation workbench
  const syntheticProblem = useMemo<FractionProblem>(
    () => ({
      id: `sub-${stepLabel}-${left.num}-${left.den}-${op}-${right.num}-${right.den}`,
      n1: Math.max(1, Math.abs(left.num)),
      d1: left.den,
      n2: Math.max(1, Math.abs(right.num)),
      d2: right.den,
      operation: op === 'divide' ? 'divide' : 'multiply',
    }),
    [stepLabel, left.num, left.den, op, right.num, right.den]
  );

  const wb = useWorkbench(syntheticProblem);

  // Add/Sub interactive mini-state
  const [converted, setConverted] = useState(false);
  const [combined, setCombined] = useState(false);

  useEffect(() => {
    setConverted(left.den === right.den);
    setCombined(false);
  }, [stepLabel, left.num, left.den, op, right.num, right.den]);

  if (isMulDivPositive) {
    const prodNum = wb.currentValues.n1 * wb.currentValues.n2;
    const prodDen = wb.currentValues.d1 * wb.currentValues.d2;
    const simp = simplifySignedFraction(prodNum, prodDen);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">{stepLabel}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={wb.requestHint}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hint
            </button>
            <button
              type="button"
              onClick={wb.autoStep}
              disabled={wb.multiplied}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                wb.multiplied
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-sky-700 text-white hover:bg-sky-800 cursor-pointer'
              }`}
            >
              Auto-Step
            </button>
          </div>
        </div>

        <FractionWorkbench
          problem={syntheticProblem}
          wb={wb}
          projectorMode={projectorMode}
          mode="explore"
        />

        {wb.flipped && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onComplete({ num: simp.num, den: simp.den })}
              className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                wb.isFullyCancelled || wb.multiplied
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <span>
                Use Simplified Result ({simp.den === 1 ? simp.num : `${simp.num}/${simp.den}`})
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Signed / Zero × or ÷ fallback OR standard + / − interactive evaluator
  if (op === 'multiply' || op === 'divide') {
    const rawN = op === 'multiply' ? left.num * right.num : left.num * right.den;
    const rawD = op === 'multiply' ? left.den * right.den : left.den * right.num;
    const simp = simplifySignedFraction(rawN, rawD);
    return (
      <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
        <p className="text-sm font-semibold text-slate-900">{stepLabel}</p>
        <div className="text-center py-2 text-lg">
          <MathTex
            tex={`${formatSignedFractionTex(left.num, left.den)} ${opTex(
              op
            )} ${formatSignedFractionTex(right.num, right.den)} = ${formatSignedFractionTex(
              simp.num,
              simp.den
            )}`}
          />
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onComplete({ num: simp.num, den: simp.den })}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            <span>Apply Result</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // Interactive + / - mini-solver
  const sLeft = simplifySignedFraction(left.num, left.den);
  const sRight = simplifySignedFraction(right.num, right.den);
  const commonDen = lcm(sLeft.den, sRight.den);
  const m1 = commonDen / sLeft.den;
  const m2 = commonDen / sRight.den;
  const sn1 = sLeft.num * m1;
  const sn2 = sRight.num * m2;
  const combinedNum = op === 'add' ? sn1 + sn2 : sn1 - sn2;
  const finalSimp = simplifySignedFraction(combinedNum, commonDen);

  return (
    <div className="p-5 sm:p-6 rounded-xl bg-white border border-slate-200 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <p className="text-sm font-semibold text-slate-900">{stepLabel}</p>
        <span className="text-xs text-slate-500">
          LCD of {sLeft.den} and {sRight.den} is{' '}
          <strong className="font-mono text-slate-800">{commonDen}</strong>
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 py-2 overflow-x-auto">
        <div className={projectorMode ? 'text-2xl' : 'text-lg sm:text-xl'}>
          <MathTex
            tex={`${formatSignedFractionTex(left.num, left.den)} ${opTex(
              op
            )} ${formatSignedFractionTex(right.num, right.den)}${
              sLeft.factor > 1 || sRight.factor > 1
                ? ` = ${formatSignedFractionTex(sLeft.num, sLeft.den)} ${opTex(
                    op
                  )} ${formatSignedFractionTex(sRight.num, sRight.den)}`
                : ''
            }`}
          />
        </div>

        {!converted && (
          <button
            type="button"
            onClick={() => setConverted(true)}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Convert to Common Denominator ({commonDen})</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        )}

        {converted && (
          <div className="w-full p-4 rounded-lg bg-sky-50/60 border border-sky-200/80 flex flex-col items-center gap-3">
            <MathTex
              tex={`\\dfrac{${sn1}}{${commonDen}} ${opTex(op)} \\dfrac{${sn2}}{${commonDen}} = \\dfrac{${sn1} ${opTex(
                op
              )} ${sn2}}{${commonDen}}`}
              className={projectorMode ? 'text-xl' : 'text-base sm:text-lg'}
            />
            {!combined ? (
              <button
                type="button"
                onClick={() => setCombined(true)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 cursor-pointer whitespace-nowrap"
              >
                <span>
                  {op === 'add' ? 'Add' : 'Subtract'} & Simplify ({sn1} {opSymbol(op)} {sn2})
                </span>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-3 pt-2 border-t border-sky-200/70 w-full">
                <div className="text-emerald-900 font-semibold">
                  <MathTex
                    tex={`${formatSignedFractionTex(combinedNum, commonDen)}${
                      finalSimp.factor > 1
                        ? ` \\xrightarrow{\\div ${finalSimp.factor}} ${formatSignedFractionTex(
                            finalSimp.num,
                            finalSimp.den
                          )}`
                        : ''
                    }`}
                    className={projectorMode ? 'text-xl' : 'text-lg'}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onComplete({ num: finalSimp.num, den: finalSimp.den })}
                  className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    Use Result (
                    {finalSimp.den === 1
                      ? finalSimp.num
                      : `${finalSimp.num}/${finalSimp.den}`}
                    )
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function MixedOpsView({ projectorMode }: MixedOpsViewProps) {
  const [problem, setProblem] = useState<MixedOpProblem>(CURATED_MIXED_OP_EXAMPLES[0]);
  const [phase, setPhase] = useState<MixedPhase>('pick-first');
  const [step1Result, setStep1Result] = useState<FractionValue | null>(null);
  const [finalResult, setFinalResult] = useState<FractionValue | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMsg>({
    tone: 'info',
    title: 'Step 1: Which operation comes first?',
    detail:
      'Follow BEDMAS (Brackets, Exponents, Division & Multiplication left-to-right, Addition & Subtraction left-to-right). Click the operator that must be evaluated first.',
  });

  const firstInfo = useMemo(() => getFirstOperationInfo(problem), [problem]);
  const fullEval = useMemo(() => evaluateMixedExpression(problem), [problem]);

  useEffect(() => {
    setPhase('pick-first');
    setStep1Result(null);
    setFinalResult(null);
    setFeedback({
      tone: 'info',
      title: 'Step 1: Which operation comes first?',
      detail:
        'Click the operator (+, −, ×, or ÷) inside the expression that must be evaluated first according to BEDMAS.',
    });
  }, [problem]);

  const handlePickOperator = (clickedIndex: 1 | 2) => {
    if (phase !== 'pick-first') return;
    if (clickedIndex === firstInfo.firstOpIndex) {
      setPhase('solve-step1');
      const activeOp = clickedIndex === 1 ? problem.op1 : problem.op2;
      setFeedback({
        tone: 'success',
        title: `Correct — ${opName(activeOp)} goes first!`,
        detail: firstInfo.reason,
      });
    } else {
      const wrongOp = clickedIndex === 1 ? problem.op1 : problem.op2;
      setFeedback({
        tone: 'warning',
        title: `Not ${opName(wrongOp)} first — check BEDMAS`,
        detail: firstInfo.reason,
      });
    }
  };

  const handleStep1Done = (res: FractionValue) => {
    setStep1Result(res);
    setPhase('solve-step2');
    const remainingOp = firstInfo.firstOpIndex === 1 ? problem.op2 : problem.op1;
    setFeedback({
      tone: 'success',
      title: `Step 1 complete → ${res.den === 1 ? res.num : `${res.num}/${res.den}`}`,
      detail: `Substitute that simplified result back into the expression and evaluate the final ${opName(
        remainingOp
      )}.`,
    });
  };

  const handleStep2Done = (res: FractionValue) => {
    setFinalResult(res);
    setPhase('complete');
    const mixed = formatSignedMixedTex(res.num, res.den);
    setFeedback({
      tone: 'success',
      title: 'Mixed-operation expression solved!',
      detail: mixed
        ? `Following BEDMAS and simplifying at each step leads cleanly to ${
            res.den === 1 ? res.num : `${res.num}/${res.den}`
          } (or ${Math.floor(Math.abs(res.num) / res.den)} and ${
            Math.abs(res.num) % res.den
          }/${res.den} as a mixed number).`
        : `Following BEDMAS and simplifying along the way keeps the numbers small and arrives cleanly at ${
            res.den === 1 ? res.num : `${res.num}/${res.den}`
          }.`,
    });
  };

  const handleAutoStep = () => {
    if (phase === 'pick-first') {
      handlePickOperator(firstInfo.firstOpIndex);
      return;
    }
    if (phase === 'solve-step1') {
      handleStep1Done(fullEval.step1Result);
      return;
    }
    if (phase === 'solve-step2') {
      handleStep2Done(fullEval.finalResult);
    }
  };

  const handleHint = () => {
    if (phase === 'pick-first') {
      setFeedback({
        tone: 'info',
        title: 'BEDMAS Hint',
        detail: firstInfo.reason,
      });
      return;
    }
    if (phase === 'solve-step1') {
      const activeOp = firstInfo.firstOpIndex === 1 ? problem.op1 : problem.op2;
      setFeedback({
        tone: 'info',
        title: `Hint for Step 1 (${opName(activeOp)})`,
        detail:
          activeOp === 'divide'
            ? 'Flip the second fraction to its reciprocal first, cancel any common factors, then multiply across.'
            : activeOp === 'multiply'
            ? 'Look vertically and diagonally for common factors to cancel before multiplying.'
            : 'Find the least common denominator, convert both fractions, then combine and simplify.',
      });
      return;
    }
    if (phase === 'solve-step2') {
      const remOp = firstInfo.firstOpIndex === 1 ? problem.op2 : problem.op1;
      setFeedback({
        tone: 'info',
        title: `Hint for Step 2 (${opName(remOp)})`,
        detail:
          remOp === 'multiply' || remOp === 'divide'
            ? 'Remember to simplify by cancelling common factors before multiplying across!'
            : 'Convert to the least common denominator, combine the numerators, and reduce if a common factor remains.',
      });
    }
  };

  const updateFrac = (
    key: 'f1' | 'f2' | 'f3',
    part: 'num' | 'den',
    raw: string
  ) => {
    const val = clampPos(raw, problem[key][part]);
    setProblem({
      ...problem,
      id: `custom-mix-${key}-${part}-${val}-${Date.now()}`,
      [key]: { ...problem[key], [part]: val },
      label: undefined,
      category: 'Custom BEDMAS',
    });
  };

  const updateOp = (key: 'op1' | 'op2', value: AnyOp) => {
    setProblem({
      ...problem,
      id: `custom-mix-${key}-${value}-${Date.now()}`,
      [key]: value,
      label: undefined,
      category: 'Custom BEDMAS',
    });
  };

  const updateBrackets = (brackets: BracketPlacement) => {
    setProblem({
      ...problem,
      id: `custom-mix-br-${brackets}-${Date.now()}`,
      brackets,
      label: undefined,
    });
  };

  const step1Left = firstInfo.firstOpIndex === 1 ? problem.f1 : problem.f2;
  const step1Right = firstInfo.firstOpIndex === 1 ? problem.f2 : problem.f3;
  const step1Op = firstInfo.firstOpIndex === 1 ? problem.op1 : problem.op2;

  const step2Left = firstInfo.firstOpIndex === 1 ? step1Result! : problem.f1;
  const step2Right = firstInfo.firstOpIndex === 1 ? problem.f3 : step1Result!;
  const step2Op = firstInfo.firstOpIndex === 1 ? problem.op2 : problem.op1;

  const renderFractionDisplay = (f: FractionValue, highlight: boolean) => (
    <span
      className={`inline-flex items-center px-2.5 py-1.5 rounded-lg border transition-colors ${
        highlight
          ? 'bg-sky-50 border-sky-300 text-sky-950'
          : 'bg-slate-50/70 border-slate-200 text-slate-900'
      } ${projectorMode ? 'text-2xl' : 'text-lg sm:text-xl'}`}
    >
      <MathTex tex={formatSignedFractionTex(f.num, f.den)} />
    </span>
  );

  const renderOpButton = (idx: 1 | 2, op: AnyOp) => {
    const isClickable = phase === 'pick-first';
    const isChosenFirst = phase !== 'pick-first' && firstInfo.firstOpIndex === idx;
    return (
      <button
        type="button"
        onClick={() => handlePickOperator(idx)}
        disabled={!isClickable}
        className={`min-w-[48px] min-h-[48px] px-3 py-2 rounded-lg font-display font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          projectorMode ? 'text-3xl min-w-[56px] min-h-[56px]' : 'text-2xl'
        } ${
          isClickable
            ? 'bg-white border-2 border-slate-300 text-slate-900 hover:border-sky-600 hover:bg-sky-50 hover:text-sky-800 cursor-pointer'
            : isChosenFirst
            ? 'bg-sky-700 text-white border-2 border-sky-700 cursor-default'
            : 'bg-slate-100 text-slate-500 border border-slate-200 cursor-default'
        }`}
        aria-label={`Choose operation ${idx}: ${opName(op)}`}
      >
        {opSymbol(op)}
      </button>
    );
  };

  const finalMixed = finalResult
    ? formatSignedMixedTex(finalResult.num, finalResult.den)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs sm:text-sm text-slate-500">
          Grade 8 Mathematics · Ontario Curriculum B2.5 & B2.6 · Mixed Operations (BEDMAS)
        </p>
        <h1
          className={`mt-1 font-bold tracking-tight text-slate-900 ${
            projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          Apply BEDMAS and simplify at every step
        </h1>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Stage */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Interactive Expression Banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs sm:text-sm text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className={phase === 'pick-first' ? 'font-semibold text-sky-800' : ''}>
                  01. Choose First Operation
                </span>
                <span aria-hidden="true">·</span>
                <span className={phase === 'solve-step1' ? 'font-semibold text-sky-800' : ''}>
                  02. Evaluate Step 1
                </span>
                <span aria-hidden="true">·</span>
                <span className={phase === 'solve-step2' ? 'font-semibold text-sky-800' : ''}>
                  03. Evaluate Step 2
                </span>
              </div>
              <span className="font-mono text-xs text-slate-500">
                {problem.category ?? 'Order of Operations'}
              </span>
            </div>

            {/* Interactive 3-Fraction Expression */}
            <div className="py-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {problem.brackets === 'left' && (
                <span className="text-4xl font-light text-slate-400 select-none">(</span>
              )}
              {renderFractionDisplay(
                problem.f1,
                phase === 'solve-step1' && firstInfo.firstOpIndex === 1
              )}
              {renderOpButton(1, problem.op1)}
              {problem.brackets === 'right' && (
                <span className="text-4xl font-light text-slate-400 select-none">(</span>
              )}
              {renderFractionDisplay(problem.f2, phase === 'solve-step1')}
              {problem.brackets === 'left' && (
                <span className="text-4xl font-light text-slate-400 select-none">)</span>
              )}
              {renderOpButton(2, problem.op2)}
              {renderFractionDisplay(
                problem.f3,
                phase === 'solve-step1' && firstInfo.firstOpIndex === 2
              )}
              {problem.brackets === 'right' && (
                <span className="text-4xl font-light text-slate-400 select-none">)</span>
              )}
            </div>

            {/* Collapsed 2-Fraction Expression after Step 1 */}
            <AnimatePresence>
              {step1Result && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
                >
                  <span className="text-sm font-medium text-slate-500 mr-1">After Step 1 =</span>
                  {renderFractionDisplay(step2Left, firstInfo.firstOpIndex === 1)}
                  <span className="font-display font-bold text-2xl text-slate-800">
                    {opSymbol(step2Op)}
                  </span>
                  {renderFractionDisplay(step2Right, firstInfo.firstOpIndex === 2)}

                  {finalResult && (
                    <>
                      <span className="font-display font-bold text-2xl text-slate-400">=</span>
                      <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-lg sm:text-xl">
                        <MathTex
                          tex={`${formatSignedFractionTex(finalResult.num, finalResult.den)}${
                            finalMixed ? ` = ${finalMixed}` : ''
                          }`}
                        />
                      </span>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Formative Feedback Bar */}
            <div
              role="status"
              aria-live="polite"
              className={`p-4 rounded-lg border flex items-start gap-3 ${
                feedback.tone === 'success'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : feedback.tone === 'warning'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <div className="mt-0.5 shrink-0" aria-hidden="true">
                {feedback.tone === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                ) : feedback.tone === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-700" />
                ) : (
                  <Info className="w-5 h-5 text-sky-700" />
                )}
              </div>
              <div className="text-sm">
                <p className="font-semibold">{feedback.title}</p>
                <p className="mt-0.5 text-slate-700 leading-relaxed">{feedback.detail}</p>
              </div>
            </div>
          </div>

          {/* Active Interactive Sub-Step Area */}
          <AnimatePresence mode="wait">
            {phase === 'solve-step1' && (
              <motion.div
                key="sub-step-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <StepPairEvaluator
                  stepLabel={`Step 1 Active Pair (${opName(step1Op)})`}
                  left={step1Left}
                  op={step1Op}
                  right={step1Right}
                  projectorMode={projectorMode}
                  onComplete={handleStep1Done}
                />
              </motion.div>
            )}

            {phase === 'solve-step2' && step1Result && (
              <motion.div
                key="sub-step-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <StepPairEvaluator
                  stepLabel={`Step 2 Final Pair (${opName(step2Op)})`}
                  left={step2Left}
                  op={step2Op}
                  right={step2Right}
                  projectorMode={projectorMode}
                  onComplete={handleStep2Done}
                />
              </motion.div>
            )}

            {phase === 'complete' && finalResult && (
              <motion.div
                key="complete-summary"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="text-base font-semibold text-slate-900">
                  Complete Step-by-Step Solution
                </h2>
                <div className="space-y-3 text-sm sm:text-base overflow-x-auto">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-slate-400 w-14 shrink-0">Original</span>
                    <MathTex tex={formatMixedExpressionTex(problem)} />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-slate-400 w-14 shrink-0">Step 1</span>
                    <MathTex
                      tex={`= ${formatSignedFractionTex(step2Left.num, step2Left.den)} ${opTex(
                        step2Op
                      )} ${formatSignedFractionTex(step2Right.num, step2Right.den)}`}
                    />
                  </div>
                  <div className="flex items-center gap-3 text-emerald-900 font-semibold">
                    <span className="font-mono text-xs text-emerald-700 w-14 shrink-0">Final</span>
                    <MathTex
                      tex={`= ${formatSignedFractionTex(finalResult.num, finalResult.den)}${
                        finalMixed ? ` = ${finalMixed}` : ''
                      }`}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Control & Concept Deck */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {/* BEDMAS Reference Guide */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">BEDMAS Order Guide</h2>
            <ol className="space-y-2 text-xs sm:text-sm">
              {[
                {
                  key: 'B',
                  label: 'Brackets',
                  desc: 'Evaluate operations inside ( ) first',
                  active: firstInfo.bedmasLetter === 'B',
                },
                {
                  key: 'E',
                  label: 'Exponents',
                  desc: 'Powers and square roots',
                  active: false,
                },
                {
                  key: 'DM',
                  label: 'Division & Multiplication',
                  desc: 'Left to right — cancel common factors!',
                  active: firstInfo.bedmasLetter === 'DM',
                },
                {
                  key: 'AS',
                  label: 'Addition & Subtraction',
                  desc: 'Left to right — use LCD after × and ÷',
                  active: firstInfo.bedmasLetter === 'AS',
                },
              ].map((row) => (
                <li
                  key={row.key}
                  className={`flex items-start gap-2.5 p-2 rounded-lg transition-colors ${
                    row.active ? 'bg-sky-50 text-sky-950' : 'text-slate-600'
                  }`}
                >
                  <span
                    className={`font-mono font-bold w-6 shrink-0 ${
                      row.active ? 'text-sky-700' : 'text-slate-400'
                    }`}
                  >
                    {row.key}
                  </span>
                  <div>
                    <span className={row.active ? 'font-semibold text-slate-900' : 'font-medium'}>
                      {row.label}
                    </span>
                    <p className="text-xs text-slate-500">{row.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Step Controls */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Step Controls</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleHint}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={handleAutoStep}
                disabled={phase === 'complete'}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  phase === 'complete'
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-sky-700 text-white hover:bg-sky-800 cursor-pointer'
                }`}
              >
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Next Step</span>
              </button>
              <button
                type="button"
                onClick={() => setProblem({ ...problem, id: `${problem.id}-r-${Date.now()}` })}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setProblem(generateMixedOpProblem(problem.id))}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Random</span>
              </button>
            </div>
          </div>

          {/* Custom Mixed Expression Builder */}
          <div className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Build Custom Expression</h2>

            {/* Bracket Placement */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              {(
                [
                  { id: 'none', label: 'No ( )' },
                  { id: 'left', label: '(A · B) · C' },
                  { id: 'right', label: 'A · (B · C)' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateBrackets(b.id)}
                  className={`min-h-[34px] px-2 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    problem.brackets === b.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Compact 3-Fraction + 2-Operator Grid */}
            <div className="flex items-center justify-between gap-1.5">
              {(['f1', 'f2', 'f3'] as const).map((fKey, i) => (
                <div key={fKey} className="contents">
                  <div className="flex flex-col items-center gap-1">
                    <input
                      aria-label={`Fraction ${i + 1} numerator`}
                      type="number"
                      min={1}
                      max={36}
                      value={problem[fKey].num}
                      onChange={(e) => updateFrac(fKey, 'num', e.target.value)}
                      className="w-11 h-8 text-center font-mono tabular-nums text-xs font-semibold rounded border border-slate-300 bg-white"
                    />
                    <div className="w-11 h-0.5 bg-slate-800" aria-hidden="true" />
                    <input
                      aria-label={`Fraction ${i + 1} denominator`}
                      type="number"
                      min={1}
                      max={36}
                      value={problem[fKey].den}
                      onChange={(e) => updateFrac(fKey, 'den', e.target.value)}
                      className="w-11 h-8 text-center font-mono tabular-nums text-xs font-semibold rounded border border-slate-300 bg-white"
                    />
                  </div>
                  {i < 2 && (
                    <select
                      aria-label={`Operator ${i + 1}`}
                      value={i === 0 ? problem.op1 : problem.op2}
                      onChange={(e) => updateOp(i === 0 ? 'op1' : 'op2', e.target.value as AnyOp)}
                      className="h-9 px-1 rounded border border-slate-300 bg-white font-bold text-sm text-slate-900 cursor-pointer"
                    >
                      <option value="add">+</option>
                      <option value="subtract">−</option>
                      <option value="multiply">×</option>
                      <option value="divide">÷</option>
                    </select>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Curated Grade 8 Mixed Operations Examples */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Grade 8 Examples</h2>
            <div className="space-y-2">
              {CURATED_MIXED_OP_EXAMPLES.map((ex) => {
                const isActive =
                  problem.f1.num === ex.f1.num &&
                  problem.f1.den === ex.f1.den &&
                  problem.f2.num === ex.f2.num &&
                  problem.f2.den === ex.f2.den &&
                  problem.f3.num === ex.f3.num &&
                  problem.f3.den === ex.f3.den &&
                  problem.op1 === ex.op1 &&
                  problem.op2 === ex.op2 &&
                  problem.brackets === ex.brackets;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setProblem(ex)}
                    className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-mono tabular-nums font-semibold text-xs sm:text-sm text-slate-900">
                      {ex.label}
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">{ex.category}</span>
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
