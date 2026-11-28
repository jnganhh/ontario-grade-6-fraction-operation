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
