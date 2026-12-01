'use client';

import type { ReactNode } from 'react';
import FigureShell from '@/components/blog/FigureShell';
import { BarChart, Legend, LineChart, type Series } from './Chart';
import { EOM } from './eomData';

/**
 * The charts and tables of the Economy of Minds post, redrawn so that pointing at them shows
 * the numbers. A post uses one by name: `<EomChart name="kernels">caption</EomChart>`.
 * The numbers are in eomData.ts, with a note on where each came from.
 */

const RED = 'var(--crimson)';
const INK = 'var(--ink)';
const GREY = 'var(--c-grey)';
const PALE = 'var(--c-pale)';
const tasks = (n: number) => Array.from({ length: n }, (_, i) => i * 5);
const pair = (xs: readonly number[], ys: readonly number[]): [number, number][] => xs.map((x, i) => [x, ys[i]]);

function MathTable() {
    return (
        <BarChart
            title="MATH accuracy"
            groups={['Llama-3.1-8B', 'Gemma-2-9B']}
            bars={[
                { name: 'Partial agents, initial', color: PALE, values: [15.9, 4.2] },
                { name: 'Partial agents, trained (EoM)', color: RED, values: [57.0, 45.1] },
                { name: 'Complete agent*', color: GREY, values: [51.9, 44.3] },
            ]}
            y={{ min: 0, max: 60, ticks: [0, 20, 40, 60], suffix: '%' }}
            labels
            width={356}
            height={280}
        />
    );
}

function EdpTable() {
    return (
        <BarChart
            title="Accelerator design, average EDP (lower is better)"
            groups={['DOSA', 'Complete agent', 'EoM']}
            bars={[{ name: 'Average EDP', color: GREY, values: [80.2, 43.1, 39.3], colors: [PALE, GREY, RED] }]}
            notes={[undefined, 'Gemma-4-31B-it', 'Gemma-4-31B-it']}
            y={{ min: 0, max: 90, ticks: [0, 30, 60, 90] }}
            labels
            legend={false}
            width={356}
            height={280}
        />
    );
}

function Finance() {
    const d = EOM.finance;
    return (
        <LineChart
            title="(a) Finance-Agent-Bench"
            x={{ min: 0, max: 30, ticks: [0, 6, 12, 18, 24, 30], label: 'Training tasks' }}
            y={{ min: 25, max: 65, ticks: [25, 35, 45, 55, 65], suffix: '%' }}
            series={[
                { name: 'GEA', color: GREY, points: pair(d.x, d.gea), dots: 'circle' },
                { name: 'EoM', color: RED, points: pair(d.x, d.eom), err: [...d.eomErr], dots: 'circle', width: 2.4 },
            ]}
            references={[
                { y: d.debate, label: 'Debate', color: 'var(--c-green)' },
                { y: d.react, label: 'ReAct' },
            ]}
            xWords={{ before: 'After', after: 'tasks' }}
            width={290}
            height={300}
        />
    );
}

function Frontier() {
    const color = { ref: PALE, gea: GREY, eom: RED };
    return (
        <BarChart
            title="(b) FrontierScience-Research"
            groups={EOM.frontier.map((bar) => bar[0])}
            bars={[{ name: 'Accuracy', color: PALE, values: EOM.frontier.map((bar) => bar[1]), colors: EOM.frontier.map((bar) => color[bar[2]]) }]}
            legend={[
                { name: 'References', color: PALE },
                { name: 'GEA (Gemini-3-Flash)', color: GREY },
                { name: 'EoM (Gemini-3-Flash)', color: RED },
            ]}
            y={{ min: 0, max: 30, ticks: [0, 10, 20, 30], suffix: '%' }}
            labels
            tilt
            width={290}
            height={300}
        />
    );
}

function CloudCast() {
    const d = EOM.cloudcast;
    return (
        <LineChart
            title="(c) CloudCast (cost, lower is better)"
            x={{ min: 0, max: 400, ticks: [0, 100, 200, 300, 400], label: 'Wall-clock minutes' }}
            y={{ min: 600, max: 1100, ticks: [600, 700, 800, 900, 1000, 1100] }}
            series={[
                { name: 'OpenEvolve (1 run)', color: GREY, points: d.openevolve.map(([t, v]) => [t, v]), step: true, width: 2 },
                { name: 'EoM (3 runs)', color: RED, points: d.eom.map(([t, v]) => [t, v]), band: d.band.map(([t, lo, hi]) => [t, lo, hi]), step: true, width: 2.4 },
            ]}
            references={[
                { y: d.seed, label: 'Seed program' },
                { y: d.bestOfN, label: 'Best of 30', color: 'var(--c-green)' },
            ]}
            xWords={{ before: 'At', after: 'min' }}
            digits={0}
            width={290}
            height={300}
        />
    );
}

function Ablations() {
    return (
        <div className="chart-row" style={{ ['--columns' as string]: 2 }}>
            <BarChart
                title="MATH"
                groups={['Complete', 'Large rent (×10)', 'Small reward (×0.2)', 'Large reward (×4)', 'Original']}
                bars={[
                    { name: 'Mean', color: GREY, values: [51.9, 41.8, 39.0, 40.9, 43.9], colors: [PALE, GREY, GREY, GREY, 'var(--c-rose)'] },
                    { name: 'Best', color: INK, values: [51.9, 47.0, 44.0, 47.0, 57.0], colors: [PALE, INK, INK, INK, RED] },
                ]}
                legend={[
                    { name: 'Mean', color: GREY },
                    { name: 'Best', color: INK },
                    { name: 'Full system', color: RED },
                ]}
                y={{ min: 0, max: 70, ticks: [0, 20, 40, 60], suffix: '%' }}
                labels
                tilt
                width={356}
                height={320}
            />
            <BarChart
                title="Finance-Agent-Bench"
                groups={['Complete', 'w/o auction', 'w/o exploration', 'w/o exploitation', 'Full']}
                bars={[
                    { name: 'Mean', color: GREY, values: [45.0, 48.0, 26.0, 33.5, 52.5], colors: [PALE, GREY, GREY, GREY, 'var(--c-rose)'] },
                    { name: 'Best', color: INK, values: [45.0, 58.5, 40.0, 60.0, 65.0], colors: [PALE, INK, INK, INK, RED] },
                ]}
                legend={[
                    { name: 'Mean', color: GREY },
                    { name: 'Best', color: INK },
                    { name: 'Full system', color: RED },
                ]}
                y={{ min: 0, max: 70, ticks: [0, 20, 40, 60], suffix: '%' }}
                labels
                tilt
                width={356}
                height={320}
            />
        </div>
    );
}

function Kernels() {
    const d = EOM.kernels;
    return (
        <BarChart
            groups={d.map((kernel) => kernel[0])}
            bars={[
                { name: 'DOSA', color: PALE, values: d.map((kernel) => kernel[1]) },
                { name: 'ReAct', color: GREY, values: d.map((kernel) => kernel[2]) },
                { name: 'EoM', color: RED, values: d.map((kernel) => kernel[3]) },
            ]}
            notes={d.map((kernel) => `EoM is ${kernel[4]}× below DOSA`)}
            y={{ min: 5e6, max: 1e9, ticks: [1e7, 1e8, 1e9], log: true, label: 'Best EDP (μJ·cycles)' }}
            scientific
            apart={8}
            width={860}
            height={330}
        />
    );
}

function Levels() {
    const xs = tasks(21);
    return (
        <>
            <Legend
                items={[
                    { name: 'Llama-3.1-8B', color: 'var(--c-blue)' },
                    { name: 'Gemma-2-9B', color: 'var(--c-orange)' },
                ]}
            />
            <div className="chart-row" style={{ ['--columns' as string]: 5 }}>
                {EOM.levels.map((level, i) => {
                    const series: Series[] = [
                        { name: 'Llama trend', color: 'var(--c-blue)', points: pair(xs, level.llamaTrend), light: true, width: 2.6 },
                        { name: 'Gemma trend', color: 'var(--c-orange)', points: pair(xs, level.gemmaTrend), light: true, width: 2.6 },
                        { name: 'Llama-3.1-8B', color: 'var(--c-blue)', points: pair(xs, level.llama), width: 0.7, dots: 'circle' },
                        { name: 'Gemma-2-9B', color: 'var(--c-orange)', points: pair(xs, level.gemma), width: 0.7, dots: 'circle' },
                    ];
                    return (
                        <LineChart
                            key={i}
                            title={`Level ${i + 1}`}
                            x={{ min: 0, max: 100, ticks: [0, 50, 100] }}
                            y={{ min: 0, max: 100, ticks: [0, 50, 100], suffix: '%' }}
                            series={series}
                            xWords={{ before: 'After', after: 'tasks' }}
                            digits={0}
                            legend={false}
                            width={166}
                            height={200}
                        />
                    );
                })}
            </div>
            <p className="chart-foot">Number of training tasks (curriculum from Level 1 to Level 5). Thick lines are the trend.</p>
        </>
    );
}

function Curriculum() {
    const d = EOM.curriculum;
    const xs = tasks(21);
    return (
        <LineChart
            x={{ min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100], label: 'Number of training tasks' }}
            y={{ min: 0, max: 60, ticks: [0, 20, 40, 60], suffix: '%' }}
            series={[
                { name: 'Reversed trend', color: GREY, points: pair(xs, d.reversedTrend), light: true, width: 2.6, dash: '6 4' },
                { name: 'Curriculum trend', color: RED, points: pair(xs, d.curriculumTrend), light: true, width: 2.6 },
                { name: 'Reversed (hard to easy)', color: GREY, points: pair(xs, d.reversed), width: 0.7, dots: 'square' },
                { name: 'Curriculum (easy to hard)', color: RED, points: pair(xs, d.curriculum), width: 0.7, dots: 'circle' },
            ]}
            xWords={{ before: 'After', after: 'tasks' }}
            digits={0}
            width={352}
            height={300}
        />
    );
}

function Generalist() {
    const d = EOM.generalist;
    const xs = Array.from({ length: 30 }, (_, i) => i);
    const line = (name: keyof typeof d, color: string, extra: Partial<Series> = {}): Series => ({ name, color, points: pair(xs, d[name]), width: 1.5, ...extra });
    return (
        <LineChart
            x={{ min: 0, max: 29, ticks: [0, 5, 10, 15, 20, 25], label: 'Number of tasks' }}
            y={{ min: 0, max: 8, ticks: [0, 2, 4, 6, 8], label: 'Number of agents' }}
            series={[
                line('Edgar', 'var(--c-teal)'),
                line('Answer', 'var(--c-green)'),
                line('Tavily', 'var(--c-orange)'),
                line('ParseHTML', 'var(--c-blue)'),
                line('RetrieveInfo', 'var(--c-pink)'),
                line('Generalist', RED, { width: 2.6, dots: 'circle' }),
            ]}
            xWords={{ before: 'After task' }}
            digits={2}
            width={352}
            height={300}
        />
    );
}

const CHARTS = {
    'table-1': () => (
        <div className="chart-row" style={{ ['--columns' as string]: 2 }}>
            <MathTable />
            <EdpTable />
        </div>
    ),
    performance: () => (
        <div className="chart-row" style={{ ['--columns' as string]: 3 }}>
            <Finance />
            <Frontier />
            <CloudCast />
        </div>
    ),
    'table-2': Ablations,
    kernels: Kernels,
    levels: Levels,
    curriculum: Curriculum,
    generalist: Generalist,
};

export default function EomChart({ name, wide, numbered, children }: { name: keyof typeof CHARTS; wide?: boolean; numbered?: boolean; children?: ReactNode }) {
    const Chart = CHARTS[name];
    return (
        <FigureShell caption={children} wide={wide} numbered={numbered}>
            <Chart />
        </FigureShell>
    );
}
