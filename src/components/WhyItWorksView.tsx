import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, Grid } from 'lucide-react';
import {
  formatFractionTex,
  gcd,
  simplifyFraction,
} from '../lib/fractionMath';
import { MathTex } from './MathTex';

interface WhyItWorksViewProps {
  projectorMode: boolean;
}

const SWAP_PRESETS = [
  { label: '3/6 × 10/15', n1: 3, d1: 6, n2: 10, d2: 15 },
  { label: '4/9 × 3/8', n1: 4, d1: 9, n2: 3, d2: 8 },
  { label: '6/25 × 15/16', n1: 6, d1: 25, n2: 15, d2: 16 },
];

export function WhyItWorksView({ projectorMode }: WhyItWorksViewProps) {
  // Interactive Proof 1: Commutative Denominator Swap
  const [presetIdx, setPresetIdx] = useState(0);
  const [swapped, setSwapped] = useState(false);

  // Interactive Proof 2: Area Grid Regrouping
  const [aNum, setANum] = useState(2);
  const [aDen, setADen] = useState(3);
  const [bNum, setBNum] = useState(3);
  const [bDen, setBDen] = useState(4);
  const [regrouped, setRegrouped] = useState(false);

  const preset = SWAP_PRESETS[presetIdx];
  const leftDen = swapped ? preset.d2 : preset.d1;
  const rightDen = swapped ? preset.d1 : preset.d2;
  const leftSimp = simplifyFraction(preset.n1, leftDen);
  const rightSimp = simplifyFraction(preset.n2, rightDen);
  const finalSimp = simplifyFraction(preset.n1 * preset.n2, preset.d1 * preset.d2);

  // Area model calculations
  const totalCells = aDen * bDen;
  const shadedCells = aNum * bNum;
  const areaGcf = gcd(shadedCells, totalCells);
  const simpNum = shadedCells / areaGcf;
  const simpDen = totalCells / areaGcf;

  // Compute clean SVG grid coordinates
  const svgWidth = 420;
  const svgHeight = 280;
  const padX = 48;
  const padY = 38;
  const gridW = svgWidth - padX * 2;
  const gridH = svgHeight - padY * 2;
  const cellW = gridW / aDen;
  const cellH = gridH / bDen;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs sm:text-sm text-slate-500">
          Conceptual Understanding · Visual Proofs for Grade 8
        </p>
        <h1
          className={`mt-1 font-bold tracking-tight text-slate-900 ${
            projectorMode ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          Why does cross-cancelling always work?
        </h1>
      </div>

      {/* Proof 1: Commutative Rearrangement */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
              01. Swapping Denominators Changes Nothing
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Because multiplication is commutative (<MathTex tex="a \times b = b \times a" />),
              switching the two denominators creates the exact same product — turning diagonal pairs
              into ordinary vertical fractions.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            {SWAP_PRESETS.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setPresetIdx(idx);
                  setSwapped(false);
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-md font-mono tabular-nums text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  presetIdx === idx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="py-8 flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
            {/* Left Fraction */}
            <div className="flex flex-col items-center">
              <div
                className={`w-20 h-14 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-200 font-mono tabular-nums font-bold text-slate-900 ${
                  projectorMode ? 'text-4xl w-24 h-16' : 'text-3xl'
                }`}
              >
                {preset.n1}
              </div>
              <div className="w-24 h-1 bg-slate-900 rounded-full my-2.5" aria-hidden="true" />
              <motion.div
                layout
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                key={`left-den-${leftDen}`}
                className={`w-20 h-14 flex items-center justify-center rounded-lg border font-mono tabular-nums font-bold ${
                  projectorMode ? 'text-4xl w-24 h-16' : 'text-3xl'
                } ${
                  swapped
                    ? 'bg-sky-50 border-sky-300 text-sky-800'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                {leftDen}
              </motion.div>
              <div className="mt-3 text-xs sm:text-sm text-slate-600 font-medium min-h-[28px]">
                {leftSimp.factor > 1 ? (
                  <span className="text-sky-800">
                    Reduces by ÷ {leftSimp.factor} →{' '}
                    <MathTex tex={formatFractionTex(leftSimp.num, leftSimp.den)} />
                  </span>
                ) : (
                  <span>No vertical factor</span>
                )}
              </div>
            </div>

            <span className="text-3xl font-bold text-slate-400 select-none">×</span>

            {/* Right Fraction */}
            <div className="flex flex-col items-center">
              <div
                className={`w-20 h-14 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-200 font-mono tabular-nums font-bold text-slate-900 ${
                  projectorMode ? 'text-4xl w-24 h-16' : 'text-3xl'
                }`}
              >
                {preset.n2}
              </div>
              <div className="w-24 h-1 bg-slate-900 rounded-full my-2.5" aria-hidden="true" />
              <motion.div
                layout
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                key={`right-den-${rightDen}`}
                className={`w-20 h-14 flex items-center justify-center rounded-lg border font-mono tabular-nums font-bold ${
                  projectorMode ? 'text-4xl w-24 h-16' : 'text-3xl'
                } ${
                  swapped
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                {rightDen}
              </motion.div>
              <div className="mt-3 text-xs sm:text-sm text-slate-600 font-medium min-h-[28px]">
                {rightSimp.factor > 1 ? (
                  <span className="text-rose-800">
                    Reduces by ÷ {rightSimp.factor} →{' '}
                    <MathTex tex={formatFractionTex(rightSimp.num, rightSimp.den)} />
                  </span>
                ) : (
                  <span>No vertical factor</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSwapped((s) => !s)}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{swapped ? 'Restore Original Order' : 'Swap Denominators'}</span>
          </button>

          <div className="mt-6 p-4 rounded-lg bg-slate-50 border border-slate-200 text-center text-sm text-slate-700 max-w-2xl">
            <MathTex
              tex={`\\dfrac{${preset.n1}}{${preset.d1}} \\times \\dfrac{${preset.n2}}{${preset.d2}} = \\dfrac{${preset.n1} \\times ${preset.n2}}{${preset.d1} \\times ${preset.d2}} = \\dfrac{${preset.n1} \\times ${preset.n2}}{${preset.d2} \\times ${preset.d1}} = \\dfrac{${preset.n1}}{${preset.d2}} \\times \\dfrac{${preset.n2}}{${preset.d1}} = ${formatFractionTex(
                finalSimp.num,
                finalSimp.den
              )}`}
            />
          </div>
        </div>
      </section>

      {/* Proof 2: Interactive Area Model & Regrouping */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="pb-5 border-b border-slate-100">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
            02. Visual Area Model & Regrouping
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            See how cancelling a common factor of{' '}
            <span className="font-mono font-semibold text-slate-900">{areaGcf}</span> corresponds to
            grouping every <span className="font-mono font-semibold text-slate-900">{areaGcf}</span>{' '}
            small grid rectangles into one larger equal part of the whole square.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Interactive SVG Area Grid */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full max-w-[480px] h-auto"
              role="img"
              aria-label={`Area model showing ${aNum}/${aDen} times ${bNum}/${bDen} equals ${shadedCells}/${totalCells}, simplified to ${simpNum}/${simpDen}`}
            >
              {/* Top label for first fraction */}
              <text
                x={padX + (aNum * cellW) / 2}
                y={22}
                textAnchor="middle"
                className="fill-sky-800 text-xs font-mono font-semibold"
              >
                {aNum}/{aDen} width
              </text>
              {/* Left label for second fraction */}
              <text
                x={20}
                y={padY + (bNum * cellH) / 2}
                textAnchor="middle"
                transform={`rotate(-90 20 ${padY + (bNum * cellH) / 2})`}
                className="fill-teal-800 text-xs font-mono font-semibold"
              >
                {bNum}/{bDen} height
              </text>

              {/* Base white rectangle */}
              <rect
                x={padX}
                y={padY}
                width={gridW}
                height={gridH}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2"
              />

              {/* Individual cells */}
              {Array.from({ length: bDen }).map((_, row) =>
                Array.from({ length: aDen }).map((__, col) => {
                  const index = row * aDen + col;
                  const inFirst = col < aNum;
                  const inSecond = row < bNum;
                  const inOverlap = inFirst && inSecond;

                  // When regrouped, fill the first `shadedCells` cells sequentially so students see the exact fraction of the whole!
                  const fill = regrouped
                    ? index < shadedCells
                      ? '#0284C7'
                      : '#F8FAFC'
                    : inOverlap
                    ? '#0284C7'
                    : inFirst
                    ? '#E0F2FE'
                    : inSecond
                    ? '#CCFBF1'
                    : '#F8FAFC';

                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={padX + col * cellW}
                      y={padY + row * cellH}
                      width={cellW}
                      height={cellH}
                      fill={fill}
                      stroke="#94A3B8"
                      strokeWidth={regrouped && areaGcf > 1 ? '0.6' : '1'}
                      className="transition-colors duration-200"
                    />
                  );
                })
              )}

              {/* Highlighted simplified blocks overlay when regrouped */}
              {regrouped && areaGcf > 1 && (
                <g>
                  {Array.from({ length: simpDen }).map((_, blockIdx) => {
                    const startFrac = blockIdx / simpDen;
                    const blockW = gridW / simpDen;
                    const isFilled = blockIdx < simpNum;
                    return (
                      <rect
                        key={`group-${blockIdx}`}
                        x={padX + startFrac * gridW}
                        y={padY}
                        width={blockW}
                        height={gridH}
                        fill={isFilled ? 'rgba(2, 132, 199, 0.85)' : 'rgba(248, 250, 252, 0.85)'}
                        stroke="#0F172A"
                        strokeWidth="2"
                      />
                    );
                  })}
                </g>
              )}

              {/* Outer crisp border */}
              <rect
                x={padX}
                y={padY}
                width={gridW}
                height={gridH}
                fill="none"
                stroke="#0F172A"
                strokeWidth="2"
              />
            </svg>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
              <span>
                <strong className="text-sky-700">Solid blue</strong>: Overlap ({shadedCells} of{' '}
                {totalCells} cells)
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Simplest form:{' '}
                <strong className="font-mono text-slate-900">
                  {simpNum}/{simpDen}
                </strong>
              </span>
            </div>
          </div>

          {/* Sliders & Regroup Toggle */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-center">
              <MathTex
                tex={`\\dfrac{${aNum}}{${aDen}} \\times \\dfrac{${bNum}}{${bDen}} = \\dfrac{${shadedCells}}{${totalCells}}${
                  areaGcf > 1
                    ? ` = \\dfrac{${simpNum}}{${simpDen}} \\; (\\div ${areaGcf})`
                    : ' \\; (\\text{already simplest})'
                }`}
                className={projectorMode ? 'text-xl' : 'text-base sm:text-lg'}
              />
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs sm:text-sm font-medium text-slate-700 mb-1">
                  <label htmlFor="slider-a-num">First Numerator</label>
                  <span className="font-mono tabular-nums text-sky-800">
                    {aNum} / {aDen}
                  </span>
                </div>
                <input
                  id="slider-a-num"
                  type="range"
                  min={1}
                  max={aDen}
                  value={aNum}
                  onChange={(e) => setANum(Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs sm:text-sm font-medium text-slate-700 mb-1">
                  <label htmlFor="slider-a-den">First Denominator (Columns)</label>
                  <span className="font-mono tabular-nums text-slate-900">{aDen} cols</span>
                </div>
                <input
                  id="slider-a-den"
                  type="range"
                  min={2}
                  max={8}
                  value={aDen}
                  onChange={(e) => {
                    const nextDen = Number(e.target.value);
                    setADen(nextDen);
                    if (aNum > nextDen) setANum(nextDen);
                  }}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs sm:text-sm font-medium text-slate-700 mb-1">
                  <label htmlFor="slider-b-num">Second Numerator</label>
                  <span className="font-mono tabular-nums text-teal-800">
                    {bNum} / {bDen}
                  </span>
                </div>
                <input
                  id="slider-b-num"
                  type="range"
                  min={1}
                  max={bDen}
                  value={bNum}
                  onChange={(e) => setBNum(Number(e.target.value))}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs sm:text-sm font-medium text-slate-700 mb-1">
                  <label htmlFor="slider-b-den">Second Denominator (Rows)</label>
                  <span className="font-mono tabular-nums text-slate-900">{bDen} rows</span>
                </div>
                <input
                  id="slider-b-den"
                  type="range"
                  min={2}
                  max={8}
                  value={bDen}
                  onChange={(e) => {
                    const nextDen = Number(e.target.value);
                    setBDen(nextDen);
                    if (bNum > nextDen) setBNum(nextDen);
                  }}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRegrouped((r) => !r)}
              className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                regrouped
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-sky-700 text-white hover:bg-sky-800'
              }`}
            >
              <Grid className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {regrouped
                  ? 'Show Original Grid Overlap'
                  : `Regroup into Simplest Form (${simpNum}/${simpDen})`}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
