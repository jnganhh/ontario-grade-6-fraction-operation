import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  type AvailablePair,
  type CancellationStep,
  type FractionProblem,
  type SlotId,
  findAvailablePairs,
  gcd,
  getCommonFactors,
  getEffectiveFractions,
} from '../lib/fractionMath';

export interface WorkbenchFeedback {
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail: string;
}

export interface SlotHistoryItem {
  value: number;
  createdByColour?: number;
  createdByFactor?: number;
  struckByColour?: number;
  struckByFactor?: number;
}

export interface SelectedPairInfo {
  numSlot: 'n1' | 'n2';
  denSlot: 'd1' | 'd2';
  numVal: number;
  denVal: number;
  factors: number[];
  gcf: number;
  kind: 'vertical' | 'diagonal';
}

export function isNumerator(slot: SlotId): slot is 'n1' | 'n2' {
  return slot === 'n1' || slot === 'n2';
}

export function useWorkbench(problem: FractionProblem) {
  const [flipped, setFlipped] = useState<boolean>(problem.operation === 'multiply');
  const [steps, setSteps] = useState<CancellationStep[]>([]);
  const [selectedSlots, setSelectedSlots] = useState<SlotId[]>([]);
  const [feedback, setFeedback] = useState<WorkbenchFeedback | null>(null);
  const [hintPair, setHintPair] = useState<AvailablePair | null>(null);
  const [multiplied, setMultiplied] = useState<boolean>(false);
  const [showPrimes, setShowPrimes] = useState<boolean>(false);

  // Reset whenever problem identity or values change
  useEffect(() => {
    setFlipped(problem.operation === 'multiply');
    setSteps([]);
    setSelectedSlots([]);
    setHintPair(null);
    setMultiplied(false);
    setFeedback(
      problem.operation === 'divide'
        ? {
            tone: 'info',
            title: 'Step 1: Multiply by the reciprocal',
            detail:
              'Before cancelling any common factors, change division to multiplication and flip the second fraction.',
          }
        : {
            tone: 'info',
            title: 'Select a numerator and a denominator to cancel',
            detail:
              'Click one top number and one bottom number (vertically or diagonally) that share a common factor greater than 1.',
          }
    );
  }, [problem.id, problem.n1, problem.d1, problem.n2, problem.d2, problem.operation]);

  const baseValues = useMemo<Record<SlotId, number>>(() => {
    if (problem.operation === 'divide' && !flipped) {
      return {
        n1: problem.n1,
        d1: problem.d1,
        n2: problem.n2,
        d2: problem.d2,
      };
    }
    return getEffectiveFractions(problem);
  }, [problem, flipped]);

  const { currentValues, slotTrails } = useMemo(() => {
    const cur: Record<SlotId, number> = { ...baseValues };
    const trails: Record<SlotId, SlotHistoryItem[]> = {
      n1: [{ value: baseValues.n1 }],
      d1: [{ value: baseValues.d1 }],
      n2: [{ value: baseValues.n2 }],
      d2: [{ value: baseValues.d2 }],
    };

    for (const step of steps) {
      const numTrail = trails[step.numSlot];
      const denTrail = trails[step.denSlot];
      numTrail[numTrail.length - 1] = {
        ...numTrail[numTrail.length - 1],
        struckByColour: step.colourIndex,
        struckByFactor: step.factor,
      };
      denTrail[denTrail.length - 1] = {
        ...denTrail[denTrail.length - 1],
        struckByColour: step.colourIndex,
        struckByFactor: step.factor,
      };
      numTrail.push({
        value: step.newNum,
        createdByColour: step.colourIndex,
        createdByFactor: step.factor,
      });
      denTrail.push({
        value: step.newDen,
        createdByColour: step.colourIndex,
        createdByFactor: step.factor,
      });
      cur[step.numSlot] = step.newNum;
      cur[step.denSlot] = step.newDen;
    }

    return { currentValues: cur, slotTrails: trails };
  }, [baseValues, steps]);

  const availablePairs = useMemo(() => {
    if (!flipped) return [];
    return findAvailablePairs(currentValues);
  }, [flipped, currentValues]);

  const isFullyCancelled = flipped && availablePairs.length === 0;

  const selectedPair = useMemo<SelectedPairInfo | null>(() => {
    if (!flipped || selectedSlots.length !== 2) return null;
    const [a, b] = selectedSlots;
    const numSlot = isNumerator(a) ? a : isNumerator(b) ? b : null;
    const denSlot = !isNumerator(a) ? a : !isNumerator(b) ? b : null;
    if (!numSlot || !denSlot) return null;

    const numVal = currentValues[numSlot];
    const denVal = currentValues[denSlot];
    const factors = getCommonFactors(numVal, denVal);
    if (factors.length === 0) return null;

    const kind =
      (numSlot === 'n1' && denSlot === 'd1') || (numSlot === 'n2' && denSlot === 'd2')
        ? 'vertical'
        : 'diagonal';

    return {
      numSlot,
      denSlot,
      numVal,
      denVal,
      factors,
      gcf: gcd(numVal, denVal),
      kind,
    };
  }, [flipped, selectedSlots, currentValues]);

  const flipReciprocal = useCallback(() => {
    if (problem.operation !== 'divide' || flipped) return;
    setFlipped(true);
    setSelectedSlots([]);
    setHintPair(null);
    setFeedback({
      tone: 'success',
      title: 'Reciprocal applied',
      detail: `Dividing by ${problem.n2}/${problem.d2} is equivalent to multiplying by ${problem.d2}/${problem.n2}. Now look for common factors to cancel.`,
    });
  }, [problem, flipped]);

  const applyPairCancellation = useCallback(
    (numSlot: 'n1' | 'n2', denSlot: 'd1' | 'd2', factor: number) => {
      if (!flipped) return;
      const prevNum = currentValues[numSlot];
      const prevDen = currentValues[denSlot];
      if (factor <= 1 || prevNum % factor !== 0 || prevDen % factor !== 0) return;

      const newNum = prevNum / factor;
      const newDen = prevDen / factor;
      const kind =
        (numSlot === 'n1' && denSlot === 'd1') || (numSlot === 'n2' && denSlot === 'd2')
          ? 'vertical'
          : 'diagonal';
      const g = gcd(prevNum, prevDen);

      const newStep: CancellationStep = {
        id: steps.length + 1,
        numSlot,
        denSlot,
        prevNum,
        prevDen,
        newNum,
        newDen,
        factor,
        colourIndex: steps.length % 4,
        kind,
      };

      const nextSteps = [...steps, newStep];
      setSteps(nextSteps);
      setSelectedSlots([]);
      setHintPair(null);
      setMultiplied(false);

      const nextValues: Record<SlotId, number> = {
        ...currentValues,
        [numSlot]: newNum,
        [denSlot]: newDen,
      };
      const remaining = findAvailablePairs(nextValues);

      if (remaining.length === 0) {
        setFeedback({
          tone: 'success',
          title: `Cancelled by ${factor} — ready to multiply`,
          detail: `Divided ${prevNum} and ${prevDen} by ${factor} to get ${newNum} and ${newDen}. No common factors remain!`,
        });
      } else if (factor < g) {
        setFeedback({
          tone: 'info',
          title: `Cancelled by ${factor} (partial factor)`,
          detail: `${prevNum} ÷ ${factor} = ${newNum} and ${prevDen} ÷ ${factor} = ${newDen}. You can still divide ${newNum} and ${newDen} further (their greatest common factor was ${g}).`,
        });
      } else {
        setFeedback({
          tone: 'success',
          title: `Cancelled ${kind === 'diagonal' ? 'diagonally' : 'vertically'} by ${factor}`,
          detail: `${prevNum} ÷ ${factor} = ${newNum} and ${prevDen} ÷ ${factor} = ${newDen}. Keep checking for remaining common factors.`,
        });
      }
    },
    [flipped, currentValues, steps]
  );

  const selectSlot = useCallback(
    (slot: SlotId) => {
      if (multiplied) setMultiplied(false);

      if (!flipped) {
        setFeedback({
          tone: 'warning',
          title: 'Flip the second fraction first',
          detail:
            'In division, never cancel before multiplying by the reciprocal. Click "Flip to Reciprocal" to rewrite the division as multiplication.',
        });
        return;
      }

      if (selectedSlots.includes(slot)) {
        setSelectedSlots(selectedSlots.filter((s) => s !== slot));
        return;
      }

      if (selectedSlots.length === 0 || selectedSlots.length === 2) {
        setSelectedSlots([slot]);
        setHintPair(null);
        const role = isNumerator(slot) ? 'numerator (top)' : 'denominator (bottom)';
        const needed = isNumerator(slot) ? 'denominator (bottom)' : 'numerator (top)';
        setFeedback({
          tone: 'info',
          title: `Selected ${currentValues[slot]} (${role})`,
          detail: `Now select a ${needed} that shares a common factor with ${currentValues[slot]}.`,
        });
        return;
      }

      const first = selectedSlots[0];
      if (isNumerator(first) && isNumerator(slot)) {
        setSelectedSlots([slot]);
        setFeedback({
          tone: 'warning',
          title: 'Cannot cancel two numerators together',
          detail: `Both ${currentValues[first]} and ${currentValues[slot]} are numerators (top). Cancelling works because dividing a top and a bottom by the same factor divides by 1. Pick a bottom number next.`,
        });
        return;
      }

      if (!isNumerator(first) && !isNumerator(slot)) {
        setSelectedSlots([slot]);
        setFeedback({
          tone: 'warning',
          title: 'Cannot cancel two denominators together',
          detail: `Both ${currentValues[first]} and ${currentValues[slot]} are denominators (bottom). Always pair one top number with one bottom number.`,
        });
        return;
      }

      const numSlot = isNumerator(first) ? first : (slot as 'n1' | 'n2');
      const denSlot = !isNumerator(first) ? first : (slot as 'd1' | 'd2');
      const numVal = currentValues[numSlot];
      const denVal = currentValues[denSlot];
      const factors = getCommonFactors(numVal, denVal);

      if (factors.length === 0) {
        setSelectedSlots([]);
        setFeedback({
          tone: 'warning',
          title: `No common factor for ${numVal} and ${denVal}`,
          detail: `${numVal} and ${denVal} share no common factor greater than 1. Try another numerator–denominator pair.`,
        });
        return;
      }

      setSelectedSlots([first, slot]);
      setHintPair(null);
      setFeedback({
        tone: 'info',
        title: `Common factor found for ${numVal} and ${denVal}`,
        detail:
          factors.length === 1
            ? `Choose ÷ ${factors[0]} below to simplify this pair.`
            : `Choose a common factor below (${factors.map((f) => `÷ ${f}`).join(', ')}) — dividing by the greatest common factor (${factors[factors.length - 1]}) saves steps.`,
      });
    },
    [flipped, selectedSlots, currentValues, multiplied]
  );

  const requestHint = useCallback(() => {
    if (!flipped) {
      setFeedback({
        tone: 'info',
        title: 'Hint: Flip the second fraction',
        detail: `Rewrite ÷ ${problem.n2}/${problem.d2} as × ${problem.d2}/${problem.n2} using the Flip to Reciprocal button.`,
      });
      return;
    }

    if (availablePairs.length > 0) {
      const best = availablePairs[0];
      setHintPair(best);
      setSelectedSlots([]);
      setFeedback({
        tone: 'info',
        title: `Hint: Look ${best.kind === 'diagonal' ? 'diagonally' : 'vertically'} at ${best.numVal} and ${best.denVal}`,
        detail: `Both ${best.numVal} and ${best.denVal} are divisible by ${best.gcf}. Click both numbers to cancel out this common factor.`,
      });
      return;
    }

    setHintPair(null);
    setFeedback({
      tone: 'success',
      title: 'Hint: All common factors are cancelled',
      detail: `Multiply straight across: (${currentValues.n1} × ${currentValues.n2}) over (${currentValues.d1} × ${currentValues.d2}).`,
    });
  }, [flipped, problem, availablePairs, currentValues]);

  const autoStep = useCallback(() => {
    if (!flipped) {
      flipReciprocal();
      return;
    }
    if (availablePairs.length > 0) {
      const best = availablePairs[0];
      applyPairCancellation(best.numSlot, best.denSlot, best.gcf);
      return;
    }
    setMultiplied(true);
    setFeedback({
      tone: 'success',
      title: 'Simplified product complete',
      detail: `Multiplying across gives ${currentValues.n1 * currentValues.n2}/${currentValues.d1 * currentValues.d2}, already in simplest form.`,
    });
  }, [flipped, flipReciprocal, availablePairs, applyPairCancellation, currentValues]);

  const undo = useCallback(() => {
    setSelectedSlots([]);
    setHintPair(null);
    if (multiplied) {
      setMultiplied(false);
      return;
    }
    if (steps.length > 0) {
      setSteps((prev) => prev.slice(0, -1));
      setFeedback({
        tone: 'info',
        title: 'Last cancellation undone',
        detail: 'Select any numerator and denominator to try a different cancellation order.',
      });
      return;
    }
    if (problem.operation === 'divide' && flipped) {
      setFlipped(false);
      setFeedback({
        tone: 'info',
        title: 'Returned to original division expression',
        detail: 'Click Flip to Reciprocal to rewrite division as multiplication.',
      });
    }
  }, [multiplied, steps.length, problem.operation, flipped]);

  const reset = useCallback(() => {
    setFlipped(problem.operation === 'multiply');
    setSteps([]);
    setSelectedSlots([]);
    setHintPair(null);
    setMultiplied(false);
    setFeedback(
      problem.operation === 'divide'
        ? {
            tone: 'info',
            title: 'Reset to Step 1: Multiply by the reciprocal',
            detail: 'Click Flip to Reciprocal before cancelling common factors.',
          }
        : {
            tone: 'info',
            title: 'Workspace reset',
            detail: 'Select one numerator and one denominator to begin cancelling common factors.',
          }
    );
  }, [problem.operation]);

  const multiplyAcross = useCallback(() => {
    if (!flipped) {
      setFeedback({
        tone: 'warning',
        title: 'Flip to reciprocal first',
        detail: 'Rewrite the division expression as multiplication before multiplying across.',
      });
      return;
    }
    setSelectedSlots([]);
    setHintPair(null);
    setMultiplied(true);
    if (availablePairs.length > 0) {
      setFeedback({
        tone: 'warning',
        title: 'Multiplied early — common factors remained',
        detail: `You can still simplify ${currentValues.n1 * currentValues.n2}/${currentValues.d1 * currentValues.d2}, or click Undo to finish cancelling first.`,
      });
    } else {
      setFeedback({
        tone: 'success',
        title: 'Simplest form reached',
        detail: `Because all common factors were cancelled first, ${currentValues.n1 * currentValues.n2}/${currentValues.d1 * currentValues.d2} needs no further reduction.`,
      });
    }
  }, [flipped, availablePairs.length, currentValues]);

  return {
    flipped,
    steps,
    selectedSlots,
    selectedPair,
    feedback,
    hintPair,
    multiplied,
    showPrimes,
    setShowPrimes,
    baseValues,
    currentValues,
    slotTrails,
    availablePairs,
    isFullyCancelled,
    flipReciprocal,
    selectSlot,
    applyPairCancellation,
    requestHint,
    autoStep,
    undo,
    reset,
    multiplyAcross,
  };
}
