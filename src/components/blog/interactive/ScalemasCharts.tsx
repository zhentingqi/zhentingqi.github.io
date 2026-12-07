'use client';

import type { ReactNode } from 'react';
import FigureShell from '@/components/blog/FigureShell';
import { BarChart, LineChart, TrailChart, type Trail } from './Chart';

/**
 * The charts of the ScaleMAS post. A post uses one by name:
 * `<ScalemasChart name="scaling">caption</ScalemasChart>`.
 *
 * Where the numbers come from. The two tables are the paper's own figures in the text (its
 * Table 2, and the N = 8 comparison in its ablation of the citation weight). The points of
 * the other charts were read off the redrawn figures already used in the collective
 * intelligence post (the paper's Figures 1, 7 and 11); where the paper states a value in its
 * text, that value is used, and the rest are good to about half a point of accuracy and a few
 * percent in tokens.
 */

const RED = 'var(--crimson)';
const GREY = 'var(--c-grey)';
const PALE = 'var(--c-pale)';
const BLUE = 'var(--c-blue)';
const TEAL = 'var(--c-teal)';
const VIOLET = 'var(--c-violet)';
/** The crimson of ScaleMAS, lighter for smaller groups. */
const shade = (percent: number) => `color-mix(in srgb, var(--crimson) ${percent}%, var(--paper))`;

const M = 1e6;
const tokens = (value: number) => (value >= 10 * M ? `${(value / M).toFixed(0)}M tokens` : `${(value / M).toFixed(1)}M tokens`);
const sizes = (list: number[]) => list.map((n) => (n === 1 ? '1 agent' : `${n} agents`));
const trail = (name: string, color: string, points: [number, number][], agents?: number[], bold = false): Trail => ({
    name,
    color,
    points: points.map(([millions, accuracy]) => [millions * M, accuracy]),
    labels: agents ? sizes(agents) : undefined,
    bold,
});
const ALL = [1, 2, 4, 8, 16];
const FROM_TWO = [2, 4, 8, 16];

function Scaling() {
    return (
        <div className="chart-row" style={{ ['--columns' as string]: 2 }}>
            <TrailChart
                title="Deep research (BrowseComp-Plus)"
                x={{ min: 1.6 * M, max: 130 * M, ticks: [2 * M, 5 * M, 10 * M, 20 * M, 50 * M, 100 * M], tickText: ['2M', '5M', '10M', '20M', '50M', '100M'], log: true, label: 'Tokens per example' }}
                y={{ min: 10, max: 70, ticks: [10, 30, 50, 70], suffix: '%' }}
                trails={[
                    trail('Shared context (DeLM)', TEAL, [[2.04, 16], [4.11, 23], [8.23, 22], [15.42, 24], [20.93, 26.0]], ALL),
                    trail('Message passing (MAD)', BLUE, [[5.6, 30], [13.73, 32], [34.89, 32], [48.5, 28]], FROM_TWO),
                    trail('Parallel agents (ReAct)', GREY, [[5.96, 24], [12.02, 30], [25.11, 38.0], [51.3, 46], [100.5, 52]], ALL),
                    trail('ScaleMAS', RED, [[3.13, 38.1], [6.2, 46], [10.93, 55.1], [19.55, 60.0], [35.49, 65.3]], ALL, true),
                ]}
                xName="Compute"
                yName="Accuracy"
                xShow={tokens}
                width={356}
                height={320}
            />
            <TrailChart
                title="Theorem proving (FATE-M)"
                x={{ min: 0.25 * M, max: 30 * M, ticks: [0.5 * M, M, 2 * M, 5 * M, 10 * M, 20 * M], tickText: ['500k', '1M', '2M', '5M', '10M', '20M'], log: true, label: 'Tokens per example' }}
                y={{ min: 0, max: 60, ticks: [0, 20, 40, 60], suffix: '%' }}
                trails={[
                    trail('Shared context (DeLM)', TEAL, [[3.31, 8], [6.61, 20], [12.0, 28], [23.65, 38]]),
                    trail('Message passing (MAD)', BLUE, [[0.97, 24], [2.18, 38], [4.49, 50], [6.2, 48]], FROM_TWO),
                    trail('Parallel agents (ReAct)', GREY, [[1.07, 18], [1.97, 26], [4.13, 36.0], [8.01, 40], [17.94, 47]], ALL),
                    trail('ScaleMAS', RED, [[0.33, 24.0], [0.66, 34], [1.35, 42.0], [2.67, 49.0], [10.07, 56.0]], ALL, true),
                ]}
                xName="Compute"
                yName="Accuracy"
                xShow={tokens}
                width={356}
                height={320}
            />
        </div>
    );
}

function Resilience() {
    const away = [0, 0.2, 0.4, 0.6, 0.8];
    const line = (values: number[]): [number, number][] => away.map((p, i) => [p, values[i]]);
    const from = (first: number, values: number[]): [number, number][] => values.map((value, i) => [first + i, value]);
    return (
        <div className="chart-row" style={{ ['--columns' as string]: 2 }}>
            <LineChart
                title="Agents drop out at random (FATE-M)"
                x={{ min: 0, max: 0.8, ticks: away, label: 'Chance an agent is away from a step' }}
                y={{ min: 0, max: 50, ticks: [0, 10, 20, 30, 40, 50], suffix: '%' }}
                series={[
                    { name: 'Coordinator (AOrchestra)', color: VIOLET, points: line([29, 11, 6, 9, 0]), dots: 'square' },
                    { name: 'ScaleMAS, 1 agent', color: shade(32), points: line([24, 28, 24, 20, 2]), dots: 'circle' },
                    { name: 'ScaleMAS, 2 agents', color: shade(52), points: line([34, 36, 38, 22, 6]), dots: 'circle' },
                    { name: 'ScaleMAS, 4 agents', color: shade(76), points: line([42, 44, 44, 34, 10]), dots: 'circle' },
                    { name: 'ScaleMAS, 8 agents', color: RED, points: line([49, 48, 46, 38, 22]), dots: 'circle', width: 2.4 },
                ]}
                xWords={{ before: 'Away with probability' }}
                digits={0}
                width={356}
                height={320}
            />
            <LineChart
                title="One agent always fails (Contradiction Audit x4)"
                x={{ min: 1, max: 8, ticks: [1, 2, 3, 4, 5, 6, 7, 8], label: 'Agents in the group' }}
                y={{ min: 0, max: 20, ticks: [0, 5, 10, 15, 20], suffix: '%' }}
                series={[
                    { name: 'DeLM, all healthy', color: TEAL, points: from(1, [0.9, 2.5, 1.9, 0.9, 2.5, 2.8, 3.4]), dots: 'circle' },
                    { name: 'DeLM, one always fails', color: TEAL, points: from(2, [0.3, 0.3, 0.0, 0.6, 0.3, 0.6, 0.6]), dots: 'square', dash: '5 4' },
                    { name: 'ScaleMAS, all healthy', color: RED, points: from(1, [4.1, 5.3, 12.5, 10.0, 14.4, 15.6, 19.4]), dots: 'circle', width: 2.4 },
                    { name: 'ScaleMAS, one always fails', color: RED, points: from(2, [4.4, 6.0, 11.0, 11.6, 16.3, 16.3, 19.4]), dots: 'square', dash: '5 4' },
                ]}
                xWords={{ after: 'agents' }}
                width={356}
                height={320}
            />
        </div>
    );
}

function CitationWeight() {
    return (
        <BarChart
            groups={['BrowseComp-Plus', 'FATE-M', 'Contradiction Audit x4']}
            bars={[
                { name: 'Lexical relevance alone (BM25)', color: GREY, values: [40.8, 42.0, 9.7] },
                { name: 'Relevance plus citation weight', color: RED, values: [60.0, 49.0, 23.1] },
            ]}
            y={{ min: 0, max: 70, ticks: [0, 20, 40, 60], suffix: '%' }}
            labels
            width={700}
            height={300}
        />
    );
}

function Communication() {
    return (
        <BarChart
            groups={['BrowseComp-Plus', 'FATE-M', 'SWE-bench Verified', 'Contradiction Audit x4']}
            bars={[
                { name: 'No substrate (independent ReAct)', color: PALE, values: [38.0, 36.0, 68.0, 8.1] },
                { name: 'Private substrate', color: GREY, values: [46.8, 38.0, 71.6, 6.6] },
                { name: 'ScaleMAS', color: RED, values: [55.1, 42.0, 80.0, 10.0] },
            ]}
            y={{ min: 0, max: 90, ticks: [0, 30, 60, 90], suffix: '%' }}
            labels
            width={700}
            height={320}
        />
    );
}

const CHARTS = { scaling: Scaling, resilience: Resilience, 'citation-weight': CitationWeight, communication: Communication };

export default function ScalemasChart({ name, wide, numbered, children }: { name: keyof typeof CHARTS; wide?: boolean; numbered?: boolean; children?: ReactNode }) {
    const Chart = CHARTS[name];
    return (
        <FigureShell caption={children} wide={wide} numbered={numbered}>
            <Chart />
        </FigureShell>
    );
}
