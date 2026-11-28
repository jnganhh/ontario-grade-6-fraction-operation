export type Operation = 'multiply' | 'divide';

export type SlotId = 'n1' | 'd1' | 'n2' | 'd2';

export interface FractionProblem {
  id: string;
  n1: number;
  d1: number;
  n2: number;
  d2: number;
  operation: Operation;
  label?: string;
  category?: string;
  wordProblem?: {
    context: string;
    question: string;
    unit: string;
    setupHint: string;
  };
}

export interface CancellationStep {
  id: number;
  numSlot: 'n1' | 'n2';
  denSlot: 'd1' | 'd2';
  prevNum: number;
  prevDen: number;
  newNum: number;
  newDen: number;
  factor: number;
  colourIndex: number;
  kind: 'vertical' | 'diagonal';
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function getCommonFactors(a: number, b: number): number[] {
  const g = gcd(a, b);
  const factors: number[] = [];
  for (let i = 2; i <= g; i++) {
    if (g % i === 0) {
      factors.push(i);
    }
  }
  return factors;
}

export function getPrimeFactors(n: number): number[] {
  let value = Math.abs(Math.round(n));
  if (value <= 1) return [1];
  const factors: number[] = [];
  let divisor = 2;
  while (value >= divisor * divisor) {
    while (value % divisor === 0) {
      factors.push(divisor);
      value = value / divisor;
    }
    divisor++;
  }
  if (value > 1) {
    factors.push(value);
  }
  return factors;
}

export function simplifyFraction(num: number, den: number): { num: number; den: number; factor: number } {
  const g = gcd(num, den);
  return {
    num: num / g,
    den: den / g,
    factor: g,
  };
}

export function getEffectiveFractions(problem: FractionProblem): {
  n1: number;
  d1: number;
  n2: number;
  d2: number;
} {
  if (problem.operation === 'divide') {
    return {
      n1: problem.n1,
      d1: problem.d1,
      n2: problem.d2,
      d2: problem.n2,
    };
  }
  return {
    n1: problem.n1,
    d1: problem.d1,
    n2: problem.n2,
    d2: problem.d2,
  };
}

export interface AvailablePair {
  numSlot: 'n1' | 'n2';
  denSlot: 'd1' | 'd2';
  numVal: number;
  denVal: number;
  gcf: number;
  kind: 'vertical' | 'diagonal';
}

export function findAvailablePairs(values: Record<SlotId, number>): AvailablePair[] {
  const candidates: Array<{ numSlot: 'n1' | 'n2'; denSlot: 'd1' | 'd2'; kind: 'vertical' | 'diagonal' }> = [
    { numSlot: 'n1', denSlot: 'd2', kind: 'diagonal' },
    { numSlot: 'n2', denSlot: 'd1', kind: 'diagonal' },
    { numSlot: 'n1', denSlot: 'd1', kind: 'vertical' },
    { numSlot: 'n2', denSlot: 'd2', kind: 'vertical' },
  ];

  const available: AvailablePair[] = [];
  for (const c of candidates) {
    const numVal = values[c.numSlot];
    const denVal = values[c.denSlot];
    const g = gcd(numVal, denVal);
    if (g > 1) {
      available.push({
        numSlot: c.numSlot,
        denSlot: c.denSlot,
        numVal,
        denVal,
        gcf: g,
        kind: c.kind,
      });
    }
  }
  // Prefer larger GCFs, then diagonal pairs to reinforce cross-cancellation
  return available.sort((a, b) => {
    if (b.gcf !== a.gcf) return b.gcf - a.gcf;
    if (a.kind !== b.kind) return a.kind === 'diagonal' ? -1 : 1;
    return 0;
  });
}

export function formatFractionTex(num: number, den: number): string {
  if (den === 1) return `${num}`;
  return `\\dfrac{${num}}{${den}}`;
}

export function formatMixedNumberTex(num: number, den: number): string | null {
  if (den <= 1 || num <= den) return null;
  const whole = Math.floor(num / den);
  const rem = num % den;
  if (rem === 0) return `${whole}`;
  return `${whole}\\dfrac{${rem}}{${den}}`;
}

export function computeOptimalSteps(problem: FractionProblem): {
  flipped: boolean;
  steps: CancellationStep[];
  finalNum: number;
  finalDen: number;
  rawNum: number;
  rawDen: number;
  rawGcf: number;
} {
  const eff = getEffectiveFractions(problem);
  const rawNum = eff.n1 * eff.n2;
  const rawDen = eff.d1 * eff.d2;
  const rawGcf = gcd(rawNum, rawDen);

  const cur: Record<SlotId, number> = { ...eff };
  const steps: CancellationStep[] = [];
  let colourIndex = 0;

  while (true) {
    const pairs = findAvailablePairs(cur);
    if (pairs.length === 0) break;
    const best = pairs[0];
    const nextNum = best.numVal / best.gcf;
    const nextDen = best.denVal / best.gcf;
    steps.push({
      id: steps.length + 1,
      numSlot: best.numSlot,
      denSlot: best.denSlot,
      prevNum: best.numVal,
      prevDen: best.denVal,
      newNum: nextNum,
      newDen: nextDen,
      factor: best.gcf,
      colourIndex: colourIndex % 4,
      kind: best.kind,
    });
    cur[best.numSlot] = nextNum;
    cur[best.denSlot] = nextDen;
    colourIndex++;
  }

  return {
    flipped: problem.operation === 'divide',
    steps,
    finalNum: cur.n1 * cur.n2,
    finalDen: cur.d1 * cur.d2,
    rawNum,
    rawDen,
    rawGcf,
  };
}

export const CURATED_EXAMPLES: FractionProblem[] = [
  {
    id: 'classic-prompt',
    n1: 3,
    d1: 6,
    n2: 10,
    d2: 15,
    operation: 'multiply',
    label: '3/6 × 10/15',
    category: 'Classic multi-cancel',
  },
  {
    id: 'diagonal-clean',
    n1: 4,
    d1: 9,
    n2: 3,
    d2: 8,
    operation: 'multiply',
    label: '4/9 × 3/8',
    category: 'Diagonal pairs',
  },
  {
    id: 'division-flip',
    n1: 8,
    d1: 15,
    n2: 4,
    d2: 9,
    operation: 'divide',
    label: '8/15 ÷ 4/9',
    category: 'Flip, then cancel',
  },
  {
    id: 'chain-composite',
    n1: 12,
    d1: 25,
    n2: 15,
    d2: 16,
    operation: 'multiply',
    label: '12/25 × 15/16',
    category: 'Larger factors',
  },
  {
    id: 'improper-mixed',
    n1: 9,
    d1: 4,
    n2: 8,
    d2: 15,
    operation: 'multiply',
    label: '9/4 × 8/15',
    category: 'Mixed number result',
  },
  {
    id: 'division-larger',
    n1: 14,
    d1: 27,
    n2: 7,
    d2: 18,
    operation: 'divide',
    label: '14/27 ÷ 7/18',
    category: 'Division challenge',
  },
];

export type PracticeLevel = 1 | 2 | 3 | 4;

export const ONTARIO_WORD_PROBLEMS: FractionProblem[] = [
  {
    id: 'wp-maple-syrup',
    n1: 3,
    d1: 4,
    n2: 8,
    d2: 15,
    operation: 'multiply',
    category: 'Ontario Farm Market',
    wordProblem: {
      context: 'An Ottawa Valley sugar bush has 8/15 of a litre of pure maple syrup left in a pitcher. Maya uses 3/4 of that amount for a weekend pancake breakfast.',
      question: 'How many litres of maple syrup does Maya use? Give your answer in simplest form.',
      unit: 'L',
      setupHint: 'Finding "3/4 of 8/15 L" means multiplying 3/4 × 8/15.',
    },
  },
  {
    id: 'wp-bruce-trail',
    n1: 9,
    d1: 10,
    n2: 3,
    d2: 5,
    operation: 'divide',
    category: 'Bruce Trail Hike',
    wordProblem: {
      context: 'A Grade 8 outdoor education class plans to hike 9/10 of a kilometre along a section of the Bruce Trail, stopping to record tree species every 3/5 of a kilometre.',
      question: 'How many 3/5 km intervals fit into 9/10 km? Express your answer in simplest form.',
      unit: 'intervals',
      setupHint: 'To find how many 3/5 km segments fit inside 9/10 km, divide 9/10 ÷ 3/5 (then flip the second fraction!).',
    },
  },
  {
    id: 'wp-school-fundraiser',
    n1: 5,
    d1: 12,
    n2: 9,
    d2: 10,
    operation: 'multiply',
    category: 'Community Fundraiser',
    wordProblem: {
      context: 'A Sudbury middle school raises 9/10 of its $1,000 CAD library goal. Of the money raised, 5/12 is reserved for graphic novels and coding books.',
      question: 'What fraction of the original $1,000 CAD goal goes toward graphic novels and coding books?',
      unit: 'of goal',
      setupHint: 'Multiply the fraction reserved (5/12) by the fraction raised (9/10).',
    },
  },
  {
    id: 'wp-ribbon-crafts',
    n1: 14,
    d1: 15,
    n2: 7,
    d2: 10,
    operation: 'divide',
    category: 'Art Studio Measurement',
    wordProblem: {
      context: 'In art class, Noah has a piece of woven ribbon measuring 14/15 of a metre. Each bookmark requires 7/10 of a metre of ribbon.',
      question: 'How many full and partial bookmarks can Noah cut from the ribbon? Simplify completely.',
      unit: 'bookmarks',
      setupHint: 'Divide the total length (14/15 m) by the length per bookmark (7/10 m): 14/15 ÷ 7/10.',
    },
  },
  {
    id: 'wp-rain-barrel',
    n1: 6,
    d1: 25,
    n2: 15,
    d2: 16,
    operation: 'multiply',
    category: 'School Garden',
    wordProblem: {
      context: 'A school garden rain barrel in Kingston is 15/16 full. On a sunny afternoon, students use 6/25 of the water in the barrel to water the vegetable beds.',
      question: 'What fraction of a full rain barrel did the students use?',
      unit: 'of barrel',
      setupHint: 'Calculate 6/25 of 15/16 by multiplying 6/25 × 15/16 and cross-cancelling first.',
    },
  },
  {
    id: 'wp-bulk-oats',
    n1: 10,
    d1: 21,
    n2: 5,
    d2: 14,
    operation: 'divide',
    category: 'Home Economics Lab',
    wordProblem: {
      context: 'A bulk bin holds 10/21 of a kilogram of rolled oats. Each granola tray uses 5/14 of a kilogram of oats.',
      question: 'How many granola trays can be made from the oats in the bin? Write your answer in simplest form.',
      unit: 'trays',
      setupHint: 'Divide total mass (10/21 kg) by mass per tray (5/14 kg): 10/21 ÷ 5/14.',
    },
  },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generatePracticeProblem(level: PracticeLevel, previousId?: string): FractionProblem {
  if (level === 4) {
    const pool = ONTARIO_WORD_PROBLEMS.filter((p) => p.id !== previousId);
    return pick(pool.length > 0 ? pool : ONTARIO_WORD_PROBLEMS);
  }

  // Construct problems guaranteed to have satisfying common factors to cancel
  for (let attempt = 0; attempt < 40; attempt++) {
    let n1: number;
    let d1: number;
    let n2: number;
    let d2: number;
    const operation: Operation = level === 3 ? 'divide' : 'multiply';

    if (level === 1) {
      // Friendly factors (2, 3, 4, 5)
      const f1 = pick([2, 3, 4, 5]);
      const f2 = pick([1, 2, 3, 5]);
      const a = pick([1, 2, 3, 4]);
      const b = pick([2, 3, 5]);
      const c = pick([1, 2, 3, 5]);
      const d = pick([2, 3, 4, 5]);
      n1 = a * f1;
      d2 = d * f1;
      n2 = c * f2;
      d1 = b * f2;
      if (n1 === d1 || n2 === d2 || n1 > 18 || d1 > 20 || n2 > 18 || d2 > 20) continue;
      if (gcd(n1, d2) === 1 && gcd(n2, d1) === 1 && gcd(n1, d1) === 1) continue;
    } else if (level === 2) {
      // Multi-step composite cancellation up to 48
      const f1 = pick([3, 4, 5, 6, 7]);
      const f2 = pick([2, 3, 4, 5, 6]);
      const a = pick([2, 3, 4, 5]);
      const b = pick([3, 4, 5, 7]);
      const c = pick([2, 3, 5, 7]);
      const d = pick([3, 4, 5, 8]);
      n1 = a * f1;
      d2 = d * f1;
      n2 = c * f2;
      d1 = b * f2;
      if (n1 === d1 || n2 === d2 || n1 > 45 || d1 > 48 || n2 > 45 || d2 > 48) continue;
      if (n1 === d2 && n2 === d1) continue;
    } else {
      // Level 3: Division — build the post-flip multiplication first, then flip back to division
      const f1 = pick([2, 3, 4, 5, 6]);
      const f2 = pick([2, 3, 4, 5]);
      const a = pick([1, 2, 3, 4, 5]);
      const b = pick([2, 3, 5, 7]);
      const c = pick([2, 3, 4, 5]);
      const d = pick([2, 3, 5, 6]);
      const effN1 = a * f1;
      const effD2 = d * f1;
      const effN2 = c * f2;
      const effD1 = b * f2;
      n1 = effN1;
      d1 = effD1;
      // For division, n2/d2 flips to d2/n2 = effN2/effD2, so n2 = effD2 and d2 = effN2
      n2 = effD2;
      d2 = effN2;
      if (n1 === d1 || n2 === d2 || n1 > 36 || d1 > 36 || n2 > 36 || d2 > 36) continue;
    }

    const candidate: FractionProblem = {
      id: `gen-${level}-${n1}-${d1}-${n2}-${d2}-${randInt(100, 999)}`,
      n1,
      d1,
      n2,
      d2,
      operation,
    };

    const sol = computeOptimalSteps(candidate);
    if (sol.steps.length >= 1 && (sol.finalNum !== 1 || sol.finalDen !== 1)) {
      return candidate;
    }
  }

  return {
    id: `fallback-${Date.now()}`,
    n1: 6,
    d1: 15,
    n2: 10,
    d2: 9,
    operation: level === 3 ? 'divide' : 'multiply',
  };
}

export interface WorksheetConfig {
  count: number;
  operations: 'multiply' | 'divide' | 'mixed';
  difficulty: 'foundational' | 'standard' | 'challenge';
  includeWordProblems: boolean;
}

export function generateWorksheetSet(config: WorksheetConfig): FractionProblem[] {
  const results: FractionProblem[] = [];
  const seen = new Set<string>();

  const wpCount = config.includeWordProblems ? Math.min(2, Math.floor(config.count / 3)) : 0;
  const drillCount = config.count - wpCount;

  let guard = 0;
  while (results.length < drillCount && guard < 300) {
    guard++;
    let level: PracticeLevel;
    if (config.operations === 'divide') {
      level = 3;
    } else if (config.operations === 'multiply') {
      level = config.difficulty === 'foundational' ? 1 : 2;
    } else {
      const useDivide = results.length % 2 === 1;
      level = useDivide ? 3 : config.difficulty === 'foundational' ? 1 : 2;
    }

    const p = generatePracticeProblem(level);
    if (config.difficulty === 'challenge' && p.operation === 'multiply') {
      const maxVal = Math.max(p.n1, p.d1, p.n2, p.d2);
      if (maxVal < 15) continue;
    }
    const key = `${p.n1}/${p.d1}${p.operation}${p.n2}/${p.d2}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(p);
    }
  }

  if (wpCount > 0) {
    const filteredWps = ONTARIO_WORD_PROBLEMS.filter((wp) => {
      if (config.operations === 'multiply') return wp.operation === 'multiply';
      if (config.operations === 'divide') return wp.operation === 'divide';
      return true;
    });
    for (let i = 0; i < Math.min(wpCount, filteredWps.length); i++) {
      results.push(filteredWps[i]);
    }
  }

  return results;
}

export function formatWorksheetLatex(
  problems: FractionProblem[],
  includeAnswers: boolean,
  title: string
): string {
  const lines: string[] = [
    `% Grade 8 Mathematics (Ontario Curriculum — B2.5)`,
    `% ${title}`,
    `\\section*{${title}}`,
    `\\noindent \\textbf{Name:} \\rule{6cm}{0.4pt} \\hfill \\textbf{Date:} \\rule{3.5cm}{0.4pt}`,
    ``,
    `\\noindent \\textit{Instructions: Simplify by cancelling common factors before multiplying. For division, multiply by the reciprocal first. Express every final answer in simplest form.}`,
    ``,
    `\\begin{enumerate}`,
  ];

  problems.forEach((p) => {
    const op = p.operation === 'multiply' ? '\\times' : '\\div';
    if (p.wordProblem) {
      lines.push(`  \\item ${p.wordProblem.context} ${p.wordProblem.question}`);
    } else {
      lines.push(`  \\item $\\dfrac{${p.n1}}{${p.d1}} ${op} \\dfrac{${p.n2}}{${p.d2}} =$`);
    }
  });

  lines.push(`\\end{enumerate}`);

  if (includeAnswers) {
    lines.push(``);
    lines.push(`\\subsection*{Answer Key (with Common-Factor Cancellation)}`);
    lines.push(`\\begin{enumerate}`);
    problems.forEach((p) => {
      const sol = computeOptimalSteps(p);
      const eff = getEffectiveFractions(p);
      const op = p.operation === 'multiply' ? '\\times' : '\\div';
      const ansTex = formatFractionTex(sol.finalNum, sol.finalDen);
      const mixed = formatMixedNumberTex(sol.finalNum, sol.finalDen);
      const mixedPart = mixed ? ` = ${mixed}` : '';
      const unitPart = p.wordProblem ? ` \\text{ ${p.wordProblem.unit}}` : '';
      const flipPart =
        p.operation === 'divide'
          ? ` = \\dfrac{${eff.n1}}{${eff.d1}} \\times \\dfrac{${eff.n2}}{${eff.d2}}`
          : '';
      const factorsNote =
        sol.steps.length > 0
          ? ` \\quad \\text{(cancelled by ${sol.steps.map((s) => s.factor).join(', ')})}`
          : '';
      lines.push(
        `  \\item $\\dfrac{${p.n1}}{${p.d1}} ${op} \\dfrac{${p.n2}}{${p.d2}}${flipPart} = ${ansTex}${mixedPart}${unitPart}$${factorsNote}`
      );
    });
    lines.push(`\\end{enumerate}`);
  }

  return lines.join('\n');
}

// ============================================================================
// Addition & Subtraction + Mixed Operations (BEDMAS) Engine
// ============================================================================

export type AddSubOp = 'add' | 'subtract';
export type AnyOp = 'add' | 'subtract' | 'multiply' | 'divide';
export type BracketPlacement = 'none' | 'left' | 'right';

export interface FractionValue {
  num: number;
  den: number;
}

export interface AddSubProblem {
  id: string;
  n1: number;
  d1: number;
  n2: number;
  d2: number;
  operation: AddSubOp;
  label?: string;
  category?: string;
}

export interface MixedOpProblem {
  id: string;
  f1: FractionValue;
  op1: AnyOp;
  f2: FractionValue;
  op2: AnyOp;
  f3: FractionValue;
  brackets: BracketPlacement;
  label?: string;
  category?: string;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function simplifySignedFraction(num: number, den: number): FractionValue & { factor: number } {
  if (num === 0) return { num: 0, den: 1, factor: 1 };
  const sign = (num < 0 ? -1 : 1) * (den < 0 ? -1 : 1);
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const g = gcd(absN, absD);
  return {
    num: sign * (absN / g),
    den: absD / g,
    factor: g,
  };
}

export function formatSignedFractionTex(num: number, den: number): string {
  if (num === 0) return '0';
  const neg = num < 0 !== den < 0;
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const prefix = neg ? '-' : '';
  if (absD === 1) return `${prefix}${absN}`;
  return `${prefix}\\dfrac{${absN}}{${absD}}`;
}

export function formatSignedMixedTex(num: number, den: number): string | null {
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  if (absD <= 1 || absN <= absD) return null;
  const whole = Math.floor(absN / absD);
  const rem = absN % absD;
  const prefix = num < 0 !== den < 0 ? '-' : '';
  if (rem === 0) return `${prefix}${whole}`;
  return `${prefix}${whole}\\dfrac{${rem}}{${absD}}`;
}

export function opSymbol(op: AnyOp): string {
  switch (op) {
    case 'add':
      return '+';
    case 'subtract':
      return '−';
    case 'multiply':
      return '×';
    case 'divide':
      return '÷';
  }
}

export function opTex(op: AnyOp): string {
  switch (op) {
    case 'add':
      return '+';
    case 'subtract':
      return '-';
    case 'multiply':
      return '\\times';
    case 'divide':
      return '\\div';
  }
}

export function opName(op: AnyOp): string {
  switch (op) {
    case 'add':
      return 'addition';
    case 'subtract':
      return 'subtraction';
    case 'multiply':
      return 'multiplication';
    case 'divide':
      return 'division';
  }
}

export function evaluateTwoFractions(a: FractionValue, op: AnyOp, b: FractionValue): FractionValue {
  if (op === 'add') {
    const common = lcm(a.den, b.den);
    const num = a.num * (common / a.den) + b.num * (common / b.den);
    const s = simplifySignedFraction(num, common);
    return { num: s.num, den: s.den };
  }
  if (op === 'subtract') {
    const common = lcm(a.den, b.den);
    const num = a.num * (common / a.den) - b.num * (common / b.den);
    const s = simplifySignedFraction(num, common);
    return { num: s.num, den: s.den };
  }
  if (op === 'multiply') {
    const s = simplifySignedFraction(a.num * b.num, a.den * b.den);
    return { num: s.num, den: s.den };
  }
  // divide
  const s = simplifySignedFraction(a.num * b.den, a.den * b.num);
  return { num: s.num, den: s.den };
}

export function getFirstOperationInfo(problem: MixedOpProblem): {
  firstOpIndex: 1 | 2;
  bedmasLetter: 'B' | 'DM' | 'AS';
  reason: string;
} {
  if (problem.brackets === 'left') {
    return {
      firstOpIndex: 1,
      bedmasLetter: 'B',
      reason: 'Brackets always come first in BEDMAS — evaluate the expression inside the brackets first.',
    };
  }
  if (problem.brackets === 'right') {
    return {
      firstOpIndex: 2,
      bedmasLetter: 'B',
      reason: 'Brackets always come first in BEDMAS — evaluate the expression inside the brackets first.',
    };
  }

  const prec = (op: AnyOp) => (op === 'multiply' || op === 'divide' ? 2 : 1);
  const p1 = prec(problem.op1);
  const p2 = prec(problem.op2);

  if (p2 > p1) {
    return {
      firstOpIndex: 2,
      bedmasLetter: 'DM',
      reason: `In BEDMAS, ${opName(problem.op2)} comes before ${opName(problem.op1)} — evaluate the right pair first.`,
    };
  }
  if (p1 > p2) {
    return {
      firstOpIndex: 1,
      bedmasLetter: 'DM',
      reason: `In BEDMAS, ${opName(problem.op1)} comes before ${opName(problem.op2)} — evaluate the left pair first.`,
    };
  }
  if (p1 === 2) {
    return {
      firstOpIndex: 1,
      bedmasLetter: 'DM',
      reason: 'Division and multiplication have equal priority — work from left to right.',
    };
  }
  return {
    firstOpIndex: 1,
    bedmasLetter: 'AS',
    reason: 'Addition and subtraction have equal priority — work from left to right.',
  };
}

export function evaluateMixedExpression(problem: MixedOpProblem): {
  firstOpIndex: 1 | 2;
  step1Result: FractionValue;
  finalResult: FractionValue;
} {
  const { firstOpIndex } = getFirstOperationInfo(problem);
  if (firstOpIndex === 1) {
    const step1Result = evaluateTwoFractions(problem.f1, problem.op1, problem.f2);
    const finalResult = evaluateTwoFractions(step1Result, problem.op2, problem.f3);
    return { firstOpIndex, step1Result, finalResult };
  }
  const step1Result = evaluateTwoFractions(problem.f2, problem.op2, problem.f3);
  const finalResult = evaluateTwoFractions(problem.f1, problem.op1, step1Result);
  return { firstOpIndex, step1Result, finalResult };
}

export const CURATED_ADD_SUB_EXAMPLES: AddSubProblem[] = [
  {
    id: 'add-presimplify',
    n1: 4,
    d1: 6,
    n2: 5,
    d2: 10,
    operation: 'add',
    label: '4/6 + 5/10',
    category: 'Simplify vertically first',
  },
  {
    id: 'add-lcd-reduce',
    n1: 3,
    d1: 4,
    n2: 5,
    d2: 6,
    operation: 'add',
    label: '3/4 + 5/6',
    category: 'LCD & mixed result',
  },
  {
    id: 'sub-lcd-24',
    n1: 7,
    d1: 8,
    n2: 5,
    d2: 12,
    operation: 'subtract',
    label: '7/8 − 5/12',
    category: 'Find LCD (24)',
  },
  {
    id: 'sub-presimplify',
    n1: 9,
    d1: 12,
    n2: 2,
    d2: 8,
    operation: 'subtract',
    label: '9/12 − 2/8',
    category: 'Same denominator after reduce',
  },
  {
    id: 'add-final-cancel',
    n1: 2,
    d1: 15,
    n2: 4,
    d2: 10,
    operation: 'add',
    label: '2/15 + 4/10',
    category: 'Reduce twice',
  },
  {
    id: 'sub-simplify-end',
    n1: 11,
    d1: 12,
    n2: 5,
    d2: 12,
    operation: 'subtract',
    label: '11/12 − 5/12',
    category: 'Simplify final answer',
  },
];

export function generateAddSubProblem(previousId?: string): AddSubProblem {
  const denominators = [4, 6, 8, 9, 10, 12, 15, 16, 18];
  for (let attempt = 0; attempt < 40; attempt++) {
    const operation: AddSubOp = Math.random() < 0.55 ? 'add' : 'subtract';
    const d1 = pick(denominators);
    const d2 = pick(denominators);
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    if (d1 === d2 && gcd(n1, d1) === 1 && gcd(n2, d2) === 1) continue;
    // Ensure subtraction stays positive for clean Grade 8 focus
    if (operation === 'subtract' && n1 * d2 <= n2 * d1) continue;
    const id = `gen-as-${n1}-${d1}-${operation}-${n2}-${d2}-${randInt(10, 99)}`;
    if (id === previousId) continue;
    return {
      id,
      n1,
      d1,
      n2,
      d2,
      operation,
      category: operation === 'add' ? 'Random addition' : 'Random subtraction',
    };
  }
  return CURATED_ADD_SUB_EXAMPLES[0];
}

export const CURATED_MIXED_OP_EXAMPLES: MixedOpProblem[] = [
  {
    id: 'mix-bedmas-mul-first',
    f1: { num: 1, den: 4 },
    op1: 'add',
    f2: { num: 3, den: 6 },
    op2: 'multiply',
    f3: { num: 10, den: 15 },
    brackets: 'none',
    label: '1/4 + 3/6 × 10/15',
    category: 'Multiply before add',
  },
  {
    id: 'mix-brackets-then-mul',
    f1: { num: 1, den: 2 },
    op1: 'add',
    f2: { num: 1, den: 3 },
    op2: 'multiply',
    f3: { num: 9, den: 10 },
    brackets: 'left',
    label: '(1/2 + 1/3) × 9/10',
    category: 'Brackets first',
  },
  {
    id: 'mix-div-before-sub',
    f1: { num: 7, den: 8 },
    op1: 'subtract',
    f2: { num: 3, den: 5 },
    op2: 'divide',
    f3: { num: 9, den: 10 },
    brackets: 'none',
    label: '7/8 − 3/5 ÷ 9/10',
    category: 'Divide before subtract',
  },
  {
    id: 'mix-mul-then-sub',
    f1: { num: 5, den: 6 },
    op1: 'multiply',
    f2: { num: 9, den: 10 },
    op2: 'subtract',
    f3: { num: 1, den: 4 },
    brackets: 'none',
    label: '5/6 × 9/10 − 1/4',
    category: 'Cancel, then subtract',
  },
  {
    id: 'mix-brackets-sub-div',
    f1: { num: 5, den: 6 },
    op1: 'subtract',
    f2: { num: 1, den: 3 },
    op2: 'divide',
    f3: { num: 5, den: 8 },
    brackets: 'left',
    label: '(5/6 − 1/3) ÷ 5/8',
    category: 'Brackets + reciprocal',
  },
  {
    id: 'mix-left-to-right-dm',
    f1: { num: 4, den: 9 },
    op1: 'multiply',
    f2: { num: 3, den: 8 },
    op2: 'divide',
    f3: { num: 5, den: 12 },
    brackets: 'none',
    label: '4/9 × 3/8 ÷ 5/12',
    category: 'Left-to-right × and ÷',
  },
];

export function generateMixedOpProblem(previousId?: string): MixedOpProblem {
  const templates: Array<() => MixedOpProblem> = [
    // a/b + c/d × e/f (multiply first with cross-cancellation)
    () => {
      const mul = generatePracticeProblem(1);
      const d1 = pick([2, 3, 4, 6, 8]);
      const n1 = randInt(1, d1 - 1);
      return {
        id: `gen-mix-1-${Date.now()}-${randInt(10, 99)}`,
        f1: { num: n1, den: d1 },
        op1: 'add',
        f2: { num: mul.n1, den: mul.d1 },
        op2: 'multiply',
        f3: { num: mul.n2, den: mul.d2 },
        brackets: 'none',
        category: 'Multiply before add',
      };
    },
    // (a/b + c/d) × e/f (brackets first)
    () => {
      const d1 = pick([2, 3, 4, 6]);
      const d2 = pick([2, 3, 4, 6]);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const sum = evaluateTwoFractions({ num: n1, den: d1 }, 'add', { num: n2, den: d2 });
      const f3Num = pick([2, 3, 4, 6, 9]);
      const f3Den = sum.num * pick([1, 2]) || 6;
      return {
        id: `gen-mix-2-${Date.now()}-${randInt(10, 99)}`,
        f1: { num: n1, den: d1 },
        op1: 'add',
        f2: { num: n2, den: d2 },
        op2: 'multiply',
        f3: { num: Math.min(18, f3Num), den: Math.min(24, Math.max(2, f3Den)) },
        brackets: 'left',
        category: 'Brackets first',
      };
    },
    // a/b × c/d ÷ e/f (left-to-right DM)
    () => {
      const mul = generatePracticeProblem(1);
      const divDen = pick([4, 6, 8, 9, 10, 12]);
      const divNum = pick([2, 3, 4, 5, 6]);
      return {
        id: `gen-mix-3-${Date.now()}-${randInt(10, 99)}`,
        f1: { num: mul.n1, den: mul.d1 },
        op1: 'multiply',
        f2: { num: mul.n2, den: mul.d2 },
        op2: 'divide',
        f3: { num: divNum, den: divDen },
        brackets: 'none',
        category: 'Left-to-right × and ÷',
      };
    },
    // a/b − c/d ÷ e/f (division before subtraction, ensuring non-negative result)
    () => {
      const div = generatePracticeProblem(3);
      const q = evaluateTwoFractions({ num: div.n1, den: div.d1 }, 'divide', { num: div.n2, den: div.d2 });
      const d1 = pick([4, 6, 8, 10, 12]);
      const minN1 = Math.ceil((q.num * d1) / q.den) + 1;
      const n1 = Math.min(24, Math.max(minN1, 2));
      return {
        id: `gen-mix-4-${Date.now()}-${randInt(10, 99)}`,
        f1: { num: n1, den: d1 },
        op1: 'subtract',
        f2: { num: div.n1, den: div.d1 },
        op2: 'divide',
        f3: { num: div.n2, den: div.d2 },
        brackets: 'none',
        category: 'Divide before subtract',
      };
    },
  ];

  for (let i = 0; i < 15; i++) {
    const candidate = pick(templates)();
    if (candidate.id !== previousId) return candidate;
  }
  return CURATED_MIXED_OP_EXAMPLES[0];
}

export function formatMixedExpressionTex(p: MixedOpProblem): string {
  const f1Tex = formatSignedFractionTex(p.f1.num, p.f1.den);
  const f2Tex = formatSignedFractionTex(p.f2.num, p.f2.den);
  const f3Tex = formatSignedFractionTex(p.f3.num, p.f3.den);
  const o1 = opTex(p.op1);
  const o2 = opTex(p.op2);
  if (p.brackets === 'left') {
    return `\\left(${f1Tex} ${o1} ${f2Tex}\\right) ${o2} ${f3Tex}`;
  }
  if (p.brackets === 'right') {
    return `${f1Tex} ${o1} \\left(${f2Tex} ${o2} ${f3Tex}\\right)`;
  }
  return `${f1Tex} ${o1} ${f2Tex} ${o2} ${f3Tex}`;
}

