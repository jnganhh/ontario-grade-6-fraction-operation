import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeftRight,
  CheckCircle2,
  AlertTriangle,
  Info,
  Layers,
  ArrowRight,
} from 'lucide-react';
import {
  type FractionProblem,
  type SlotId,
  formatFractionTex,
  formatMixedNumberTex,
  getPrimeFactors,
  simplifyFraction,
} from '../lib/fractionMath';
import { type useWorkbench, type SlotHistoryItem, isNumerator } from '../hooks/useWorkbench';
import { MathTex } from './MathTex';

// Colour-blind-friendly cancellation pair palette (always paired with explicit ÷ factor text)
export const PAIR_STYLES = [
  {
    text: 'text-sky-700',
    bg: 'bg-sky-50',
    border: 'border-sky-300',
    slash: '#0284C7',
    tag: 'text-sky-700',
  },
  {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    border: 'border-rose-300',
    slash: '#BE123C',
    tag: 'text-rose-700',
  },
  {
    text: 'text-violet-700',
    bg: 'bg-violet-50',
    border: 'border-violet-300',
    slash: '#7C3AED',
    tag: 'text-violet-700',
  },
  {
    text: 'text-teal-700',
    bg: 'bg-teal-50',
    border: 'border-teal-300',
    slash: '#0F766E',
    tag: 'text-teal-700',
  },
] as const;

interface FractionWorkbenchProps {
  problem: FractionProblem;
  wb: ReturnType<typeof useWorkbench>;
  projectorMode: boolean;
  mode: 'explore' | 'practice';
}

interface PrimeSelection {
  slot: SlotId;
  index: number;
  prime: number;
}

function StruckValue({
  item,
  projectorMode,
}: {
  item: SlotHistoryItem;
  projectorMode: boolean;
}) {
  const style =
    item.struckByColour !== undefined ? PAIR_STYLES[item.struckByColour % 4] : PAIR_STYLES[0];
  return (
    <span
      className={`relative inline-flex items-center justify-center font-mono tabular-nums text-slate-400 select-none ${
        projectorMode ? 'text-2xl px-1.5' : 'text-lg px-1'
      }`}
      aria-label={`${item.value} cancelled by dividing by ${item.struckByFactor}`}
    >
      <span>{item.value}</span>
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 40 32"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <motion.line
          x1="4"
          y1="28"
          x2="36"
          y2="4"
          stroke={style.slash}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </span>
  );
}

export function FractionWorkbench({
  problem,
  wb,
  projectorMode,
  mode,
}: FractionWorkbenchProps) {
  const [selectedPrime, setSelectedPrime] = useState<PrimeSelection | null>(null);

  const handlePrimeClick = (slot: SlotId, index: number, prime: number) => {
    if (!wb.flipped || prime === 1) return;
    if (
      selectedPrime &&
      selectedPrime.slot === slot &&
      selectedPrime.index === index
    ) {
      setSelectedPrime(null);
      return;
    }

    if (!selectedPrime) {
      setSelectedPrime({ slot, index, prime });
      return;
    }

    const sameSide =
      (isNumerator(selectedPrime.slot) && isNumerator(slot)) ||
      (!isNumerator(selectedPrime.slot) && !isNumerator(slot));

    if (sameSide) {
      setSelectedPrime({ slot, index, prime });
      return;
    }

    if (selectedPrime.prime !== prime) {
      setSelectedPrime({ slot, index, prime });
      return;
    }

    const numSlot = isNumerator(selectedPrime.slot)
      ? selectedPrime.slot
      : (slot as 'n1' | 'n2');
    const denSlot = !isNumerator(selectedPrime.slot)
      ? selectedPrime.slot
      : (slot as 'd1' | 'd2');

    wb.applyPairCancellation(numSlot, denSlot, prime);
    setSelectedPrime(null);
  };

  const renderSlot = (slot: SlotId, position: 'top' | 'bottom') => {
    const trail = wb.slotTrails[slot];
    const currentItem = trail[trail.length - 1];
    const struckItems = trail.slice(0, -1);
    const isSelected = wb.selectedSlots.includes(slot);
    const isHinted =
      wb.hintPair !== null &&
      (wb.hintPair.numSlot === slot || wb.hintPair.denSlot === slot);
    const createdStyle =
      currentItem.createdByColour !== undefined
        ? PAIR_STYLES[currentItem.createdByColour % 4]
        : null;

    if (wb.showPrimes && wb.flipped) {
      const primes = getPrimeFactors(currentItem.value);
      return (
        <div
          className={`flex flex-wrap items-center justify-center gap-1.5 min-h-[56px] px-2 py-1.5 rounded-lg border transition-colors ${
            isHinted
              ? 'border-amber-400 bg-amber-50/60'
              : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          {primes.map((p, idx) => {
            const activePrime =
              selectedPrime?.slot === slot && selectedPrime?.index === idx;
            const matchingPartner =
              selectedPrime !== null &&
              selectedPrime.prime === p &&
              isNumerator(selectedPrime.slot) !== isNumerator(slot);

            return (
              <span key={`${slot}-${idx}-${p}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <span className="text-slate-400 font-semibold select-none">×</span>
                )}
                <button
                  type="button"
                  onClick={() => handlePrimeClick(slot, idx, p)}
                  disabled={p === 1}
                  className={`min-w-[40px] min-h-[40px] px-2.5 py-1 rounded-md font-mono tabular-nums font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    projectorMode ? 'text-2xl min-w-[48px] min-h-[48px]' : 'text-lg'
                  } ${
                    p === 1
                      ? 'bg-transparent text-slate-400 cursor-default'
                      : activePrime
                      ? 'bg-sky-600 text-white shadow-sm'
                      : matchingPartner
                      ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-500 hover:bg-emerald-100 cursor-pointer'
                      : 'bg-white text-slate-900 border border-slate-300 hover:border-sky-500 hover:bg-sky-50 cursor-pointer'
                  }`}
                  aria-label={`Prime factor ${p} in ${position === 'top' ? 'numerator' : 'denominator'}`}
                >
                  {p}
                </button>
              </span>
            );
          })}
        </div>
      );
    }

    const activeButton = (
      <button
        type="button"
        onClick={() => wb.selectSlot(slot)}
        className={`relative min-w-[76px] min-h-[56px] px-4 py-2 rounded-lg font-mono tabular-nums font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          projectorMode
            ? 'text-5xl min-w-[104px] min-h-[76px] px-5'
            : 'text-3xl sm:text-4xl'
        } ${
          isSelected
            ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-200'
            : isHinted
            ? 'bg-amber-50 text-amber-900 border-2 border-amber-500'
            : createdStyle
            ? `${createdStyle.bg} ${createdStyle.text} border ${createdStyle.border} hover:brightness-95`
            : 'bg-white text-slate-900 border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50'
        }`}
        aria-pressed={isSelected}
        aria-label={`${position === 'top' ? 'Numerator' : 'Denominator'} value ${currentItem.value}`}
      >
        <span>{currentItem.value}</span>
        {currentItem.createdByFactor !== undefined && !isSelected && (
          <span
            className={`block text-[11px] font-sans font-medium leading-none mt-1 ${
              createdStyle ? createdStyle.tag : 'text-slate-500'
            }`}
          >
            ÷ {currentItem.createdByFactor}
          </span>
        )}
      </button>
    );

    const struckRow =
      struckItems.length > 0 ? (
        <div className="flex items-center justify-center gap-1.5">
          {struckItems.map((item, idx) => (
            <StruckValue key={`${slot}-struck-${idx}`} item={item} projectorMode={projectorMode} />
          ))}
        </div>
      ) : null;

    // For numerators, new cancelled quotients rise neatly above the struck original;
    // for denominators, new quotients sit neatly below the struck original (just like handwritten work!)
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 min-h-[88px]">
        {position === 'top' ? (
          <>
            {activeButton}
            {struckRow}
          </>
        ) : (
          <>
            {struckRow}
            {activeButton}
          </>
        )}
      </div>
    );
  };

  const productNum = wb.currentValues.n1 * wb.currentValues.n2;
  const productDen = wb.currentValues.d1 * wb.currentValues.d2;
  const simplifiedProduct = simplifyFraction(productNum, productDen);
  const mixedTex = formatMixedNumberTex(productNum, productDen);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7">
      {/* Stage Top Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
          <span className="font-medium text-slate-700">
            {problem.operation === 'divide' ? 'Division' : 'Multiplication'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {!wb.flipped
              ? 'Step 1 of 3: Flip to reciprocal'
              : wb.isFullyCancelled
              ? 'All common factors cancelled'
              : `${wb.availablePairs.length} cancellable ${
                  wb.availablePairs.length === 1 ? 'pair' : 'pairs'
                } remaining`}
          </span>
        </div>

        {/* Interactive Prime Factor Lens Toggle */}
        <button
          type="button"
          onClick={() => {
            wb.setShowPrimes(!wb.showPrimes);
            setSelectedPrime(null);
          }}
          disabled={!wb.flipped}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
            !wb.flipped
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : wb.showPrimes
              ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{wb.showPrimes ? 'Hide Prime Factors' : 'Show Prime Factors'}</span>
        </button>
      </div>

      {/* Main Interactive Fraction Canvas */}
      <div className="py-8 sm:py-10 flex flex-col items-center justify-center">
        {/* Original Division Reminder Banner when Flipped */}
        {problem.operation === 'divide' && wb.flipped && (
          <div className="mb-6 flex items-center gap-2 text-xs sm:text-sm text-slate-500">
            <span>Original:</span>
            <MathTex
              tex={`\\dfrac{${problem.n1}}{${problem.d1}} \\div \\dfrac{${problem.n2}}{${problem.d2}}`}
              className="text-slate-700"
            />
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-medium">
              Flipped to × {problem.d2}/{problem.n2}
            </span>
          </div>
        )}

        {/* Fraction Pair + Operator */}
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          {/* First Fraction */}
          <div className="flex flex-col items-center">
            {renderSlot('n1', 'top')}
            <div
              className={`my-2.5 bg-slate-900 rounded-full ${
                projectorMode ? 'h-1.5 w-32 sm:w-40' : 'h-1 w-24 sm:w-28'
              }`}
              aria-hidden="true"
            />
            {renderSlot('d1', 'bottom')}
          </div>

          {/* Operation Symbol */}
          <div className="flex flex-col items-center justify-center px-1">
            <motion.span
              key={wb.flipped ? 'mul' : 'div'}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className={`font-display font-bold select-none ${
                projectorMode ? 'text-5xl' : 'text-4xl'
              } ${wb.flipped ? 'text-slate-900' : 'text-amber-700'}`}
              aria-label={wb.flipped ? 'multiplied by' : 'divided by'}
            >
              {wb.flipped ? '×' : '÷'}
            </motion.span>
          </div>

          {/* Second Fraction (Animates smoothly on Reciprocal Flip!) */}
          <motion.div
            key={`second-${wb.flipped ? 'flipped' : 'orig'}`}
            initial={
              problem.operation === 'divide' && wb.flipped
                ? { rotateX: 90, opacity: 0.4 }
                : false
            }
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
          >
            {renderSlot('n2', 'top')}
            <div
              className={`my-2.5 bg-slate-900 rounded-full ${
                projectorMode ? 'h-1.5 w-32 sm:w-40' : 'h-1 w-24 sm:w-28'
              }`}
              aria-hidden="true"
            />
            {renderSlot('d2', 'bottom')}
          </motion.div>

          {/* Product Preview in Explore Mode when Multiplied */}
          <AnimatePresence>
            {mode === 'explore' && wb.multiplied && (
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-5 sm:gap-7"
              >
                <span
                  className={`font-display font-bold text-slate-400 ${
                    projectorMode ? 'text-5xl' : 'text-4xl'
                  }`}
                >
                  =
                </span>

                <div className="flex flex-col items-center px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-medium text-emerald-800 mb-1.5">
                    {wb.currentValues.n1} × {wb.currentValues.n2} over {wb.currentValues.d1} ×{' '}
                    {wb.currentValues.d2}
                  </div>
                  <div
                    className={`font-mono font-bold text-emerald-900 ${
                      projectorMode ? 'text-4xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    <MathTex tex={formatFractionTex(productNum, productDen)} />
                    {mixedTex && (
                      <span className="ml-3 text-emerald-700 font-normal">
                        <MathTex tex={`= ${mixedTex}`} />
                      </span>
                    )}
                  </div>
                  {simplifiedProduct.factor > 1 && (
                    <div className="mt-2 text-xs text-amber-800 font-medium">
                      Can still reduce by ÷ {simplifiedProduct.factor} →{' '}
                      <MathTex
                        tex={formatFractionTex(simplifiedProduct.num, simplifiedProduct.den)}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Prime Factor Mode Helper Caption */}
        {wb.showPrimes && wb.flipped && (
          <p className="mt-5 text-xs sm:text-sm text-slate-600 text-center max-w-lg">
            Click any prime factor in a numerator and a matching prime factor in a denominator to
            cancel them out (<MathTex tex="\frac{p}{p} = 1" />).
          </p>
        )}

        {/* Contextual Action Bar Directly Below Fractions */}
        <div className="mt-7 w-full max-w-xl flex flex-col items-center gap-4">
          {/* Action 1: Flip to Reciprocal (Division only, before flip) */}
          {problem.operation === 'divide' && !wb.flipped && (
            <button
              type="button"
              onClick={wb.flipReciprocal}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-sky-700 text-white font-semibold text-sm sm:text-base hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Flip to Reciprocal (× {problem.d2}/{problem.n2})</span>
            </button>
          )}

          {/* Action 2: Common Factor Picker when a valid pair is selected */}
          <AnimatePresence>
            {wb.selectedPair && !wb.showPrimes && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.16 }}
                className="w-full p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row items-center justify-between gap-3"
              >
                <div className="text-sm text-slate-800 text-center sm:text-left">
                  <span className="font-semibold">
                    Divide {wb.selectedPair.numVal} and {wb.selectedPair.denVal} by:
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {wb.selectedPair.factors.map((f) => {
                    const isGcf = f === wb.selectedPair!.gcf;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() =>
                          wb.applyPairCancellation(
                            wb.selectedPair!.numSlot,
                            wb.selectedPair!.denSlot,
                            f
                          )
                        }
                        className={`min-h-[40px] px-4 py-2 rounded-lg font-mono tabular-nums text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                          isGcf
                            ? 'bg-sky-700 text-white hover:bg-sky-800'
                            : 'bg-white text-slate-800 border border-slate-300 hover:border-sky-500 hover:bg-sky-50'
                        }`}
                      >
                        ÷ {f}
                        {isGcf && wb.selectedPair!.factors.length > 1 ? ' (GCF)' : ''}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action 3: Multiply Across button in Explore Mode */}
          {mode === 'explore' && wb.flipped && !wb.multiplied && !wb.selectedPair && (
            <button
              type="button"
              onClick={wb.multiplyAcross}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                wb.isFullyCancelled
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>
                {wb.isFullyCancelled
                  ? 'Multiply Across to Finish'
                  : 'Multiply Across Now'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Formative Feedback Bar (High contrast, icon + explicit text, zero thick left border) */}
      {wb.feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-2 p-4 rounded-lg border flex items-start gap-3 ${
            wb.feedback.tone === 'success'
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : wb.feedback.tone === 'warning'
              ? 'bg-amber-50/80 border-amber-200 text-amber-950'
              : wb.feedback.tone === 'error'
              ? 'bg-rose-50/80 border-rose-200 text-rose-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="mt-0.5 shrink-0" aria-hidden="true">
            {wb.feedback.tone === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            ) : wb.feedback.tone === 'warning' || wb.feedback.tone === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-amber-700" />
            ) : (
              <Info className="w-5 h-5 text-sky-700" />
            )}
          </div>
          <div className="min-w-0">
            <p className={`font-semibold ${projectorMode ? 'text-base' : 'text-sm'}`}>
              {wb.feedback.title}
            </p>
            <p
              className={`mt-0.5 text-slate-700 leading-relaxed ${
                projectorMode ? 'text-base' : 'text-sm'
              }`}
            >
              {wb.feedback.detail}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
