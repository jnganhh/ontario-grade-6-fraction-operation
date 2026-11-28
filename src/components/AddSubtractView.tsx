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
  CURATED_ADD_SUB_EXAMPLES,
  type AddSubOp,
  type AddSubProblem,
  formatSignedFractionTex,
  formatSignedMixedTex,
  gcd,
  generateAddSubProblem,
  getCommonFactors,
  lcm,
  simplifySignedFraction,
} from '../lib/fractionMath';
import { MathTex } from './MathTex';

interface AddSubtractViewProps {
  projectorMode: boolean;
}

type AddSubStage = 'simplify' | 'lcd' | 'combine' | 'done';
type SlotKey = 'n1' | 'd1' | 'n2' | 'd2';

interface FeedbackState {
  tone: 'info' | 'success' | 'warning';
  title: string;
  detail: string;
}

function clampInput(raw: string, fallback: number): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(1, Math.min(48, n));
}

export function AddSubtractView({ projectorMode }: AddSubtractViewProps) {
  const [problem, setProblem] = useState<AddSubProblem>(CURATED_ADD_SUB_EXAMPLES[0]);
  const [n1, setN1] = useState(problem.n1);
  const [d1, setD1] = useState(problem.d1);
  const [n2, setN2] = useState(problem.n2);
  const [d2, setD2] = useState(problem.d2);

  const [stage, setStage] = useState<AddSubStage>('simplify');
  const [selectedSlot, setSelectedSlot] = useState<SlotKey | null>(null);
  const [chosenLcd, setChosenLcd] = useState<number | null>(null);
  const [finalReduced, setFinalReduced] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>({
    tone: 'info',
    title: 'Step 1: Check for vertical simplification first',
    detail:
      'Before finding a common denominator, check if either fraction can be reduced on its own (top and bottom of the same fraction). Never cross-cancel diagonally across + or −.',
  });

  // Reset local interactive state whenever the selected problem changes
  useEffect(() => {
    setN1(problem.n1);
    setD1(problem.d1);
    setN2(problem.n2);
    setD2(problem.d2);
    setSelectedSlot(null);
    setChosenLcd(null);
    setFinalReduced(false);

    const g1 = gcd(problem.n1, problem.d1);
    const g2 = gcd(problem.n2, problem.d2);
    if (g1 > 1 || g2 > 1) {
      setStage('simplify');
      setFeedback({
        tone: 'info',
        title: 'Step 1: Simplify vertically first (optional shortcut)',
        detail: `Notice ${
          g1 > 1 && g2 > 1
            ? 'both fractions can be reduced vertically'
            : g1 > 1
            ? `${problem.n1}/${problem.d1} can be reduced vertically`
            : `${problem.n2}/${problem.d2} can be reduced vertically`
        } before finding the common denominator. Click a fraction's top and bottom to reduce it, or move ahead to find the LCD.`,
      });
    } else if (problem.d1 === problem.d2) {
      setChosenLcd(problem.d1);
      setStage('combine');
      setFeedback({
        tone: 'info',
        title: 'Denominators already match!',
        detail: `Both fractions already have denominator ${problem.d1}. Combine the numerators directly and check if the final fraction simplifies.`,
      });
    } else {
      setStage('lcd');
      setFeedback({
        tone: 'info',
        title: 'Step 2: Choose a common denominator',
        detail: `Both fractions are already in simplest form. Find the least common denominator (LCD) of ${problem.d1} and ${problem.d2}.`,
      });
    }
  }, [problem]);

  const g1 = gcd(n1, d1);
  const g2 = gcd(n2, d2);
  const originalLcd = lcm(problem.d1, problem.d2);
  const currentLcd = lcm(d1, d2);

  // Common denominator candidate buttons (LCD + 2 distractor / larger multiples)
  const lcdChoices = useMemo(() => {
    const exact = lcm(d1, d2);
    const set = new Set<number>([exact]);
    const prod = d1 * d2;
    if (prod !== exact && prod <= exact * 4) set.add(prod);
    else set.add(exact * 2);

    // Add realistic distractors (sum of denominators, max denominator)
    const sumDen = d1 + d2;
    if (!set.has(sumDen)) set.add(sumDen);
    const maxDen = Math.max(d1, d2);
    if (!set.has(maxDen)) set.add(maxDen);
    if (set.size < 4) set.add(exact + Math.min(d1, d2));

    return Array.from(set).sort((a, b) => a - b);
  }, [d1, d2]);

  const activeDen = chosenLcd ?? currentLcd;
  const mult1 = activeDen / d1;
  const mult2 = activeDen / d2;
  const scaledN1 = n1 * mult1;
  const scaledN2 = n2 * mult2;
  const rawCombinedNum = problem.operation === 'add' ? scaledN1 + scaledN2 : scaledN1 - scaledN2;
  const simplifiedFinal = simplifySignedFraction(rawCombinedNum, activeDen);
  const finalCommonFactors =
    rawCombinedNum === 0 ? [] : getCommonFactors(Math.abs(rawCombinedNum), activeDen);
  const needsFinalSimplify = !finalReduced && finalCommonFactors.length > 0;

  const handleSlotClick = (slot: SlotKey) => {
    if (stage !== 'simplify') return;

    if (!selectedSlot) {
      setSelectedSlot(slot);
      return;
    }

    if (selectedSlot === slot) {
      setSelectedSlot(null);
      return;
    }

    const firstIsLeft = selectedSlot === 'n1' || selectedSlot === 'd1';
    const secondIsLeft = slot === 'n1' || slot === 'd1';
    const firstIsTop = selectedSlot === 'n1' || selectedSlot === 'n2';
    const secondIsTop = slot === 'n1' || slot === 'n2';

    // Core Grade 8 misconception check: diagonal cross-cancelling across + or -
    if (firstIsLeft !== secondIsLeft && firstIsTop !== secondIsTop) {
      setSelectedSlot(null);
      setFeedback({
        tone: 'warning',
        title: 'Cannot cross-cancel diagonally across + or −',
        detail:
          'Cross-cancelling diagonally only works for multiplication! For addition and subtraction, you may only simplify a fraction vertically (its own numerator and denominator), then convert to a common denominator.',
      });
      return;
    }

    if (firstIsTop === secondIsTop) {
      setSelectedSlot(slot);
      setFeedback({
        tone: 'warning',
        title: 'Pick one top and one bottom from the same fraction',
        detail:
          'To simplify vertically, select the numerator and denominator of the same fraction.',
      });
      return;
    }

    // Valid vertical pair!
    const isLeft = firstIsLeft;
    const num = isLeft ? n1 : n2;
    const den = isLeft ? d1 : d2;
    const g = gcd(num, den);

    if (g === 1) {
      setSelectedSlot(null);
      setFeedback({
        tone: 'info',
        title: `${num}/${den} is already in lowest terms`,
        detail: `${num} and ${den} share no common factor greater than 1.`,
      });
      return;
    }

    const nextN = num / g;
    const nextD = den / g;
    if (isLeft) {
      setN1(nextN);
      setD1(nextD);
    } else {
      setN2(nextN);
      setD2(nextD);
    }
    setSelectedSlot(null);

    const otherG = isLeft ? gcd(n2, d2) : gcd(n1, d1);
    const nextD1 = isLeft ? nextD : d1;
    const nextD2 = isLeft ? d2 : nextD;
    const nextLcd = lcm(nextD1, nextD2);

    if (otherG === 1) {
      if (nextD1 === nextD2) {
        setChosenLcd(nextD1);
        setStage('combine');
        setFeedback({
          tone: 'success',
          title: `Reduced ${num}/${den} by ÷ ${g} → ${nextN}/${nextD}`,
          detail: `Even better — both fractions now share the same denominator (${nextD1})! You can combine the numerators directly.`,
        });
      } else {
        setStage('lcd');
        setFeedback({
          tone: 'success',
          title: `Reduced ${num}/${den} by ÷ ${g} → ${nextN}/${nextD}`,
          detail:
            nextLcd < originalLcd
              ? `Great shortcut! Simplifying vertically shrank the LCD from ${originalLcd} down to ${nextLcd}. Now select the common denominator.`
              : `Great! Both fractions are now simplified vertically. Select the least common denominator of ${nextD1} and ${nextD2}.`,
        });
      }
    } else {
      setFeedback({
        tone: 'success',
        title: `Reduced ${num}/${den} by ÷ ${g} → ${nextN}/${nextD}`,
        detail: 'Nice! Check the other fraction — it can also be reduced vertically before finding the LCD.',
      });
    }
  };

  const handleChooseLcd = (candidate: number) => {
    if (candidate % d1 !== 0 || candidate % d2 !== 0) {
      setFeedback({
        tone: 'warning',
        title: `${candidate} is not a common multiple of ${d1} and ${d2}`,
        detail: `A common denominator must be evenly divisible by both ${d1} and ${d2}. Look at the shared multiples below.`,
      });
      return;
    }

    setChosenLcd(candidate);
    setStage('combine');
    if (candidate === currentLcd) {
      setFeedback({
        tone: 'success',
        title: `LCD = ${candidate} selected`,
        detail: `Scale each fraction so both denominators equal ${candidate}: multiply the first by ${
          candidate / d1
        }/${candidate / d1} and the second by ${candidate / d2}/${candidate / d2}.`,
      });
    } else {
      setFeedback({
        tone: 'info',
        title: `Common denominator ${candidate} works (LCD was ${currentLcd})`,
        detail: `${candidate} is a valid common denominator — you will just have an extra simplification step at the end.`,
      });
    }
  };

  const handleCombine = () => {
    if (finalCommonFactors.length === 0) {
      setFinalReduced(true);
      setStage('done');
      setFeedback({
        tone: 'success',
        title: 'Solved in simplest form!',
        detail: `${scaledN1} ${problem.operation === 'add' ? '+' : '−'} ${scaledN2} = ${rawCombinedNum}, giving ${
          rawCombinedNum === 0 ? '0' : `${rawCombinedNum}/${activeDen}`
        }, which is already in lowest terms.`,
      });
    } else {
      setStage('done');
      setFeedback({
        tone: 'info',
        title: 'Numerators combined — one final simplification step!',
        detail: `${rawCombinedNum}/${activeDen} can still be reduced. Divide both numerator and denominator by ${simplifiedFinal.factor}.`,
      });
    }
  };

  const handleFinalSimplify = () => {
    setFinalReduced(true);
    setFeedback({
      tone: 'success',
      title: `Simplified by ÷ ${simplifiedFinal.factor} to lowest terms!`,
      detail: `${rawCombinedNum}/${activeDen} reduces cleanly to ${
        simplifiedFinal.den === 1
          ? simplifiedFinal.num
          : `${simplifiedFinal.num}/${simplifiedFinal.den}`
      }.`,
    });
  };

  const handleAutoStep = () => {
    if (stage === 'simplify') {
      if (g1 > 1) {
        setN1(n1 / g1);
        setD1(d1 / g1);
        const nextD1 = d1 / g1;
        if (gcd(n2, d2) === 1) {
          if (nextD1 === d2) {
            setChosenLcd(nextD1);
            setStage('combine');
          } else {
            setStage('lcd');
          }
        }
        setFeedback({
          tone: 'success',
          title: `Simplified ${n1}/${d1} vertically by ÷ ${g1}`,
          detail: `Divided top and bottom by ${g1} to get ${n1 / g1}/${d1 / g1}.`,
        });
        return;
      }
      if (g2 > 1) {
        setN2(n2 / g2);
        setD2(d2 / g2);
        const nextD2 = d2 / g2;
        if (d1 === nextD2) {
          setChosenLcd(d1);
          setStage('combine');
        } else {
          setStage('lcd');
        }
        setFeedback({
          tone: 'success',
          title: `Simplified ${n2}/${d2} vertically by ÷ ${g2}`,
          detail: `Divided top and bottom by ${g2} to get ${n2 / g2}/${d2 / g2}.`,
        });
        return;
      }
      if (d1 === d2) {
        setChosenLcd(d1);
        setStage('combine');
      } else {
        setStage('lcd');
      }
      return;
    }

    if (stage === 'lcd') {
      handleChooseLcd(currentLcd);
      return;
    }

    if (stage === 'combine') {
      handleCombine();
      return;
    }

    if (stage === 'done' && needsFinalSimplify) {
      handleFinalSimplify();
    }
  };

  const handleHint = () => {
    if (stage === 'simplify') {
      if (g1 > 1) {
        setFeedback({
          tone: 'info',
          title: `Hint: Simplify ${n1}/${d1} vertically`,
          detail: `Click ${n1} and then ${d1} to divide both by ${g1} before finding the common denominator.`,
        });
        return;
      }
      if (g2 > 1) {
        setFeedback({
          tone: 'info',
          title: `Hint: Simplify ${n2}/${d2} vertically`,
          detail: `Click ${n2} and then ${d2} to divide both by ${g2} before finding the common denominator.`,
        });
        return;
      }
    }
    if (stage === 'lcd') {
      setFeedback({
        tone: 'info',
        title: `Hint: Look for the smallest number in both multiples lists`,
        detail: `The smallest number divisible by both ${d1} and ${d2} is ${currentLcd}.`,
      });
      return;
    }
    if (stage === 'combine') {
      setFeedback({
        tone: 'info',
        title: 'Hint: Keep the denominator, combine the numerators',
        detail: `Compute ${scaledN1} ${problem.operation === 'add' ? '+' : '−'} ${scaledN2} over ${activeDen}.`,
      });
      return;
    }
    if (needsFinalSimplify) {
      setFeedback({
        tone: 'info',
        title: `Hint: Divide by the GCF (${simplifiedFinal.factor})`,
        detail: `Both ${Math.abs(rawCombinedNum)} and ${activeDen} are divisible by ${simplifiedFinal.factor}.`,
      });
    }
  };

  const updateProblemField = (field: 'n1' | 'd1' | 'n2' | 'd2', raw: string) => {
    const val = clampInput(raw, problem[field]);
    setProblem({
      ...problem,
      id: `custom-as-${field}-${val}-${Date.now()}`,
      [field]: val,
      label: undefined,
      category: 'Custom expression',
    });
  };

  const setOperation = (op: AddSubOp) => {
    if (op === problem.operation) return;
    setProblem({
      ...problem,
      id: `custom-as-op-${op}-${Date.now()}`,
      operation: op,
      label: undefined,
    });
  };

  const multiples1 = useMemo(
    () => Array.from({ length: 6 }, (_, i) => d1 * (i + 1)),
    [d1]
  );
  const multiples2 = useMemo(
    () => Array.from({ length: 6 }, (_, i) => d2 * (i + 1)),
    [d2]
  );

  const opChar = problem.operation === 'add' ? '+' : '−';
  const opLatex = problem.operation === 'add' ? '+' : '-';
  const finalMixed = formatSignedMixedTex(simplifiedFinal.num, simplifiedFinal.den);

  const renderSlotBtn = (slot: SlotKey, value: number, label: string) => {
    const isSelected = selectedSlot === slot;
    const canInteract = stage === 'simplify';
    return (
      <button
        type="button"
        onClick={() => handleSlotClick(slot)}
        disabled={!canInteract}
        className={`min-w-[68px] min-h-[52px] px-4 py-2 rounded-lg font-mono tabular-nums font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          projectorMode
            ? 'text-4xl min-w-[92px] min-h-[68px]'
            : 'text-3xl'
        } ${
          !canInteract
            ? 'bg-slate-50 text-slate-900 border border-slate-200 cursor-default'
            : isSelected
            ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-200 cursor-pointer'
            : 'bg-white text-slate-900 border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 cursor-pointer'
        }`}
        aria-label={label}
      >
        {value}
      </button>
    );
  };

  // Visual bar segments (capped at 24 segments for crisp legibility)
  const showVisualBars = activeDen <= 24 && scaledN1 <= activeDen * 2 && scaledN2 <= activeDen * 2;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs sm:text-sm text-slate-500">
          Grade 8 Mathematics · Ontario Curriculum B2.5 · Fraction Addition & Subtraction
        </p>
        <h1
          className={`mt-1 font-bold tracking-tight text-slate-900 ${
            projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          Simplify vertically, find the LCD, then combine
        </h1>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Stage */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
            {/* Progress Stepper Metadata (Zero Pills) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs sm:text-sm text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className={stage === 'simplify' ? 'font-semibold text-sky-800' : ''}>
                  01. Vertical Simplify
                </span>
                <span aria-hidden="true">·</span>
                <span className={stage === 'lcd' ? 'font-semibold text-sky-800' : ''}>
                  02. Find LCD
                </span>
                <span aria-hidden="true">·</span>
                <span className={stage === 'combine' ? 'font-semibold text-sky-800' : ''}>
                  03. Combine
                </span>
                <span aria-hidden="true">·</span>
                <span className={stage === 'done' ? 'font-semibold text-emerald-700' : ''}>
                  04. Final Simplify
                </span>
              </div>
              {originalLcd !== currentLcd && (
                <span className="font-medium text-emerald-700">
                  LCD reduced: {originalLcd} → {currentLcd}
                </span>
              )}
            </div>

            {/* Interactive Fraction Pair Display */}
            <div className="py-4 flex flex-col items-center gap-6">
              <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9">
                {/* First Fraction */}
                <div className="flex flex-col items-center">
                  {renderSlotBtn('n1', n1, `First numerator ${n1}`)}
                  <div
                    className={`my-2 bg-slate-900 rounded-full ${
                      projectorMode ? 'h-1.5 w-28' : 'h-1 w-20'
                    }`}
                    aria-hidden="true"
                  />
                  {renderSlotBtn('d1', d1, `First denominator ${d1}`)}
                  {stage === 'simplify' && g1 > 1 && (
                    <span className="mt-2 text-xs font-medium text-sky-800">
                      Can divide by {g1}
                    </span>
                  )}
                </div>

                {/* + / - Symbol */}
                <span
                  className={`font-display font-bold text-slate-900 select-none ${
                    projectorMode ? 'text-5xl' : 'text-4xl'
                  }`}
                >
                  {opChar}
                </span>

                {/* Second Fraction */}
                <div className="flex flex-col items-center">
                  {renderSlotBtn('n2', n2, `Second numerator ${n2}`)}
                  <div
                    className={`my-2 bg-slate-900 rounded-full ${
                      projectorMode ? 'h-1.5 w-28' : 'h-1 w-20'
                    }`}
                    aria-hidden="true"
                  />
                  {renderSlotBtn('d2', d2, `Second denominator ${d2}`)}
                  {stage === 'simplify' && g2 > 1 && (
                    <span className="mt-2 text-xs font-medium text-sky-800">
                      Can divide by {g2}
                    </span>
                  )}
                </div>
              </div>

              {/* Stage 1 Action: Skip / Proceed to LCD */}
              {stage === 'simplify' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlot(null);
                    if (d1 === d2) {
                      setChosenLcd(d1);
                      setStage('combine');
                    } else {
                      setStage('lcd');
                      setFeedback({
                        tone: 'info',
                        title: `Step 2: Choose a common denominator for ${d1} and ${d2}`,
                        detail: 'Pick the smallest shared multiple below to keep the arithmetic easy.',
                      });
                    }
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Continue to Common Denominator</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}

              {/* Stage 2: Interactive Multiples & LCD Selector */}
              <AnimatePresence>
                {stage === 'lcd' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="w-full max-w-2xl p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
                  >
                    <div className="space-y-2 text-xs sm:text-sm font-mono tabular-nums">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans font-semibold text-slate-600 w-28 shrink-0">
                          Multiples of {d1}:
                        </span>
                        {multiples1.map((m) => (
                          <span
                            key={`m1-${m}`}
                            className={`px-2 py-0.5 rounded ${
                              m === currentLcd
                                ? 'bg-sky-100 text-sky-900 font-bold'
                                : 'text-slate-700'
                            }`}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans font-semibold text-slate-600 w-28 shrink-0">
                          Multiples of {d2}:
                        </span>
                        {multiples2.map((m) => (
                          <span
                            key={`m2-${m}`}
                            className={`px-2 py-0.5 rounded ${
                              m === currentLcd
                                ? 'bg-sky-100 text-sky-900 font-bold'
                                : 'text-slate-700'
                            }`}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-800">
                        Select the common denominator:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {lcdChoices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => handleChooseLcd(choice)}
                            className="min-w-[56px] min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono tabular-nums text-sm font-semibold hover:border-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Stage 3 & 4: Equivalent Fractions + Combination + Final Simplify */}
              <AnimatePresence>
                {(stage === 'combine' || stage === 'done') && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-2xl space-y-5"
                  >
                    {/* Equivalent Fraction Conversion Strip */}
                    <div className="p-5 rounded-xl bg-sky-50/50 border border-sky-200/80 flex flex-col items-center gap-4 overflow-x-auto">
                      <div className="text-xs font-semibold text-sky-900">
                        Equivalent fractions with denominator {activeDen}
                      </div>
                      <MathTex
                        tex={`\\dfrac{${n1}${mult1 > 1 ? ` \\times ${mult1}` : ''}}{${d1}${
                          mult1 > 1 ? ` \\times ${mult1}` : ''
                        }} ${opLatex} \\dfrac{${n2}${mult2 > 1 ? ` \\times ${mult2}` : ''}}{${d2}${
                          mult2 > 1 ? ` \\times ${mult2}` : ''
                        }} = \\dfrac{${scaledN1}}{${activeDen}} ${opLatex} \\dfrac{${scaledN2}}{${activeDen}}`}
                        className={projectorMode ? 'text-xl' : 'text-base sm:text-lg'}
                      />

                      {stage === 'combine' && (
                        <button
                          type="button"
                          onClick={handleCombine}
                          className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            {problem.operation === 'add' ? 'Add' : 'Subtract'} Numerators ({scaledN1}{' '}
                            {opChar} {scaledN2})
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Visual Equal-Part Bar Model */}
                    {showVisualBars && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <p className="text-xs font-medium text-slate-600">
                          Visual alignment: each whole is divided into{' '}
                          <strong className="font-mono text-slate-900">{activeDen}</strong> equal
                          parts
                        </p>
                        {[
                          {
                            label: `${scaledN1}/${activeDen}`,
                            count: scaledN1,
                            colour: 'bg-sky-600',
                          },
                          {
                            label: `${scaledN2}/${activeDen}`,
                            count: scaledN2,
                            colour: 'bg-teal-600',
                          },
                        ].map((bar, barIdx) => (
                          <div key={barIdx} className="flex items-center gap-3">
                            <span className="w-14 text-right font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0">
                              {bar.label}
                            </span>
                            <div
                              className="flex-1 grid gap-0.5 h-6"
                              style={{
                                gridTemplateColumns: `repeat(${Math.max(
                                  activeDen,
                                  bar.count
                                )}, minmax(0, 1fr))`,
                              }}
                              aria-label={`${bar.count} out of ${activeDen} equal parts shaded`}
                            >
                              {Array.from({ length: Math.max(activeDen, bar.count) }).map(
                                (_, segIdx) => (
                                  <div
                                    key={segIdx}
                                    className={`rounded-[2px] border border-slate-300/70 ${
                                      segIdx < bar.count ? bar.colour : 'bg-white'
                                    }`}
                                  />
                                )
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Final Result & Final Simplification Step */}
                    {stage === 'done' && (
                      <div className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col items-center gap-3">
                        <div className="text-xs font-semibold text-emerald-900">
                          {needsFinalSimplify
                            ? 'Combined Fraction (Simplify to Finish)'
                            : 'Final Answer in Simplest Form'}
                        </div>
                        <div className={projectorMode ? 'text-2xl' : 'text-lg sm:text-xl'}>
                          <MathTex
                            tex={`\\dfrac{${scaledN1} ${opLatex} ${scaledN2}}{${activeDen}} = ${formatSignedFractionTex(
                              rawCombinedNum,
                              activeDen
                            )}${
                              finalReduced && simplifiedFinal.factor > 1
                                ? ` \\xrightarrow{\\div ${simplifiedFinal.factor}} ${formatSignedFractionTex(
                                    simplifiedFinal.num,
                                    simplifiedFinal.den
                                  )}`
                                : ''
                            }${
                              finalReduced && finalMixed ? ` = ${finalMixed}` : ''
                            }`}
                          />
                        </div>

                        {needsFinalSimplify && (
                          <button
                            type="button"
                            onClick={handleFinalSimplify}
                            className="mt-1 min-h-[42px] px-5 py-2 rounded-lg bg-emerald-700 text-white font-mono text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Divide top & bottom by {simplifiedFinal.factor} (GCF)
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Formative Feedback Banner */}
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

          {/* Key Concept Rule Comparison */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              When Can You Simplify Before Adding or Subtracting?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
              <div>
                <p className="font-semibold text-emerald-800 mb-1">
                  Allowed: Vertical Simplification
                </p>
                <p>
                  You can always simplify an individual fraction on its own (e.g.,{' '}
                  <MathTex tex="\frac{4}{6} = \frac{2}{3}" /> and{' '}
                  <MathTex tex="\frac{5}{10} = \frac{1}{2}" />
                  ). This shrinks the least common denominator from 30 down to 6!
                </p>
              </div>
              <div>
                <p className="font-semibold text-rose-800 mb-1">
                  Not Allowed: Diagonal Cross-Cancelling
                </p>
                <p>
                  Never cancel a numerator from one fraction with a denominator from another across
                  a <MathTex tex="+" /> or <MathTex tex="-" /> sign — that changes the values of the
                  terms being added or subtracted.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Control & Concept Deck */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {/* Expression Builder */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Build Expression</h2>
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4"
              role="group"
              aria-label="Choose addition or subtraction"
            >
              <button
                type="button"
                onClick={() => setOperation('add')}
                className={`min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  problem.operation === 'add'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + Add
              </button>
              <button
                type="button"
                onClick={() => setOperation('subtract')}
                className={`min-h-[40px] px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  problem.operation === 'subtract'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                − Subtract
              </button>
            </div>

            <div className="flex items-center justify-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <input
                  aria-label="First numerator"
                  type="number"
                  min={1}
                  max={48}
                  value={problem.n1}
                  onChange={(e) => updateProblemField('n1', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <div className="w-16 h-0.5 bg-slate-800" aria-hidden="true" />
                <input
                  aria-label="First denominator"
                  type="number"
                  min={1}
                  max={48}
                  value={problem.d1}
                  onChange={(e) => updateProblemField('d1', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <span className="text-2xl font-bold text-slate-500 select-none">{opChar}</span>

              <div className="flex flex-col items-center gap-1.5">
                <input
                  aria-label="Second numerator"
                  type="number"
                  min={1}
                  max={48}
                  value={problem.n2}
                  onChange={(e) => updateProblemField('n2', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <div className="w-16 h-0.5 bg-slate-800" aria-hidden="true" />
                <input
                  aria-label="Second denominator"
                  type="number"
                  min={1}
                  max={48}
                  value={problem.d2}
                  onChange={(e) => updateProblemField('d2', e.target.value)}
                  className="w-16 h-10 text-center font-mono tabular-nums font-semibold text-base rounded-md border border-slate-300 bg-white text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>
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
                disabled={stage === 'done' && !needsFinalSimplify}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  stage === 'done' && !needsFinalSimplify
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
                onClick={() => setProblem(generateAddSubProblem(problem.id))}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Random</span>
              </button>
            </div>
          </div>

          {/* Curated Examples */}
          <div className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Grade 8 Examples</h2>
            <div className="grid grid-cols-2 gap-2">
              {CURATED_ADD_SUB_EXAMPLES.map((ex) => {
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
                    onClick={() => setProblem(ex)}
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
