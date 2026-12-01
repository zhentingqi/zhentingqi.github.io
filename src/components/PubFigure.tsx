'use client';

import { memo, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { DEFAULT_VIEW, H, W, fitView, floorRing, gridLines, makeView, middle, shadowOf, visibleFaces, type Dot, type Item, type Line, type P2, type Scene, type Sheet, type Solid, type V3, type View } from '@/lib/figure-kit';
import { SCENES } from '@/lib/figure-scenes';

/**
 * A small abstract drawing for a paper, built only from points, lines, planes and solids and
 * drawn as a pencil sketch of a scene in perspective: a ruled floor running off into the
 * distance, thin graphite lines drawn twice and run a little past the corners, shade built
 * from hatching, shadows hatched on the floor, and one thing picked out in red pencil.
 *
 * The drawings are code, not image files, so they take the site's colors and follow the light
 * and dark themes. The scenes are in lib/figure-scenes.ts, keyed by the paper's BibTeX key, and
 * the pieces they are made of are in lib/figure-kit.ts. This file only puts a scene on paper.
 */

const PAPER = 'var(--line-soft)';
const LEAD = 'color-mix(in srgb, var(--ink) 76%, var(--line-soft))';
const RED = 'var(--crimson)';

// ---------------------------------------------------------------------------------------------
// The hand: lines that waver, and areas filled with strokes.
// ---------------------------------------------------------------------------------------------

/** Numbers that look random but are the same every time, so a drawing never changes between visits. */
function dice(seed: number) {
    let a = seed | 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const spot = ([x, y]: P2) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const closed = (shape: P2[]) => `M${shape.map(spot).join('L')}Z`;
const edges = <T,>(shape: T[]): [T, T][] => shape.map((p, i) => [p, shape[(i + 1) % shape.length]]);

/**
 * A line through the points as a hand would draw it: it wavers by up to `sway`, and with `over`
 * it runs a little past both ends.
 */
function byHand(through: P2[], sway: number, roll: () => number, stride: number, over: number): string {
    const path: P2[] = [];
    for (let i = 0; i < through.length - 1; i++) {
        const [ax, ay] = through[i];
        const [bx, by] = through[i + 1];
        const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / stride));
        for (let k = i === 0 ? 0 : 1; k <= steps; k++) path.push([ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps]);
    }
    if (path.length < 2) return '';
    if (over) {
        const stretch = (end: P2, next: P2): P2 => {
            const length = Math.hypot(end[0] - next[0], end[1] - next[1]) || 1;
            const by = over * (0.4 + roll());
            return [end[0] + ((end[0] - next[0]) / length) * by, end[1] + ((end[1] - next[1]) / length) * by];
        };
        path[0] = stretch(path[0], path[1]);
        path[path.length - 1] = stretch(path[path.length - 1], path[path.length - 2]);
    }
    const shaky = path.map(([x, y], i): P2 => {
        const hold = i === 0 || i === path.length - 1 ? 0.35 : 1;
        return [x + (roll() - 0.5) * 2 * sway * hold, y + (roll() - 0.5) * 2 * sway * hold];
    });
    if (shaky.length === 2) return `M${spot(shaky[0])}L${spot(shaky[1])}`;
    let d = `M${spot(shaky[0])}`;
    for (let i = 1; i < shaky.length - 1; i++) {
        const next = shaky[i + 1];
        const to: P2 = i === shaky.length - 2 ? next : [(shaky[i][0] + next[0]) / 2, (shaky[i][1] + next[1]) / 2];
        d += `Q${spot(shaky[i])} ${spot(to)}`;
    }
    return d;
}

/** Parallel strokes across a shape, about `gap` apart, at `angle`. */
function strokesAcross(shape: P2[], angle: number, gap: number, roll: () => number): [P2, P2][] {
    const along: P2 = [Math.cos(angle), Math.sin(angle)];
    const across: P2 = [-Math.sin(angle), Math.cos(angle)];
    const where = shape.map((p) => p[0] * across[0] + p[1] * across[1]);
    const end = Math.max(...where);
    const lines: [P2, P2][] = [];
    for (let o = Math.min(...where) + gap * (0.3 + roll() * 0.5); o < end; o += gap * (0.8 + roll() * 0.4)) {
        const hits: P2[] = [];
        shape.forEach((a, i) => {
            const b = shape[(i + 1) % shape.length];
            const da = where[i] - o;
            const db = where[(i + 1) % shape.length] - o;
            if (da < 0 !== db < 0) hits.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
        });
        if (hits.length >= 2) {
            hits.sort((p, q) => p[0] * along[0] + p[1] * along[1] - (q[0] * along[0] + q[1] * along[1]));
            lines.push([hits[0], hits[hits.length - 1]]);
        }
    }
    return lines;
}

// ---------------------------------------------------------------------------------------------
// Putting a scene on paper.
// ---------------------------------------------------------------------------------------------

interface Pencil {
    view: View;
    roll: () => number;
    /** A hand-drawn line through points of the picture. */
    hand: (through: P2[], sway?: number, over?: number, stride?: number) => string;
}

// These are plain functions, not components: every stroke takes its waver from the one pencil,
// in order, so a drawing comes out the same however often it is worked out.

/** The outline of a shape, drawn twice as a sketcher does: once firmly, once lightly beside it. */
function outlined(pencil: Pencil, shape: [P2, P2][], color: string, dashed?: boolean) {
    return (
        <g fill="none" stroke={color} strokeLinecap="round" strokeDasharray={dashed ? '1.7 1.5' : undefined}>
            <path d={shape.map((edge) => pencil.hand(edge, 0.2, dashed ? 0.3 : 1.2, 14)).join('')} strokeWidth={0.5} />
            {!dashed && <path d={shape.map((edge) => pencil.hand(edge, 0.3, 1.6, 14)).join('')} strokeWidth={0.35} opacity={0.5} />}
        </g>
    );
}

function hatched(pencil: Pencil, lines: [P2, P2][], color: string, opacity = 0.85) {
    if (!lines.length) return null;
    return <path d={lines.map((stroke) => pencil.hand(stroke, 0.1, 0, 16)).join('')} fill="none" stroke={color} strokeWidth={0.32} strokeLinecap="round" opacity={opacity} />;
}

function drawSolid(pencil: Pencil, solid: Solid, key: number) {
    const { view, roll } = pencil;
    const color = solid.red ? RED : LEAD;
    const fade = (1 - view.haze(middle(solid.faces.flat())) * 0.55).toFixed(2);

    if (solid.ghost) {
        // Every edge once, whichever faces share it.
        const seen = new Set<string>();
        const all = solid.faces.flatMap((face) => edges(face)).filter(([a, b]) => {
            const name = [a, b]
                .map((p) => p.map((n) => n.toFixed(2)).join(','))
                .sort()
                .join('|');
            return seen.has(name) ? false : (seen.add(name), true);
        });
        return (
            <g key={key} opacity={fade}>
                {outlined(pencil, all.map(([a, b]) => [view.at(a), view.at(b)]), color, true)}
            </g>
        );
    }

    const faces = visibleFaces(view, solid);
    // The less a face is turned to the light, the closer its hatching; the darkest is crossed.
    const hatching = faces.flatMap(({ at, lit }) => [
        ...(lit > 0.7 ? [] : strokesAcross(at, -0.95, lit > 0.3 ? 2.5 : 1.25, roll)),
        ...(lit > 0.3 ? [] : strokesAcross(at, 0.5, 2.6, roll)),
    ]);
    return (
        <g key={key} opacity={fade}>
            <path d={faces.map(({ at }) => closed(at)).join('')} fill={PAPER} />
            {hatched(pencil, hatching, color)}
            {outlined(pencil, faces.flatMap(({ at }) => edges(at)), color)}
        </g>
    );
}

function drawSheet(pencil: Pencil, sheet: Sheet, key: number) {
    const { view, roll } = pencil;
    const color = sheet.red ? RED : LEAD;
    const shape = sheet.at.map(view.at);
    const rules: [P2, P2][] = [];
    if (sheet.cells && sheet.at.length === 4) {
        const [a, b, c, d] = sheet.at;
        const part = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        const [cols, rows] = sheet.cells;
        for (let i = 1; i < cols; i++) rules.push([view.at(part(a, b, i / cols)), view.at(part(d, c, i / cols))]);
        for (let i = 1; i < rows; i++) rules.push([view.at(part(a, d, i / rows)), view.at(part(b, c, i / rows))]);
    }
    return (
        <g key={key} opacity={(1 - view.haze(middle(sheet.at)) * 0.55).toFixed(2)}>
            {!sheet.clear && <path d={closed(shape)} fill={PAPER} />}
            {sheet.shade ? hatched(pencil, strokesAcross(shape, -0.95, sheet.shade, roll), color, sheet.faint ? 0.5 : 0.8) : null}
            {rules.length > 0 && <path d={rules.map((rule) => pencil.hand(rule, 0.15, 0.5)).join('')} fill="none" stroke={color} strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />}
            <g opacity={sheet.faint ? 0.55 : 1}>{outlined(pencil, edges(shape), color, sheet.dashed)}</g>
        </g>
    );
}

function drawLine(pencil: Pencil, line: Line, key: number) {
    const { view } = pencil;
    const fade = 1 - view.haze(middle(line.through)) * 0.55;
    return (
        <path
            key={key}
            d={pencil.hand(line.through.map(view.at), 0.2, 0, 7)}
            fill="none"
            stroke={line.red ? RED : LEAD}
            strokeWidth={line.red ? 0.55 : 0.45}
            strokeLinecap="round"
            strokeDasharray={line.dashed ? '1.7 1.5' : undefined}
            opacity={(fade * (line.faint ? 0.5 : 1)).toFixed(2)}
        />
    );
}

function drawDot(pencil: Pencil, dot: Dot, key: number) {
    const { view } = pencil;
    const color = dot.red ? RED : LEAD;
    const fade = (1 - view.haze(dot.at) * 0.6).toFixed(2);
    const paint = dot.hollow ? { fill: PAPER, stroke: color, strokeWidth: 0.45 } : { fill: color };
    const [x, y] = view.at(dot.at);
    // Nothing is drawn for a dot that falls outside the picture.
    if (x < -4 || x > W + 4 || y < -4 || y > H + 4) return null;
    if (dot.flat) return <polygon key={key} points={floorRing(view, dot.at[0], dot.at[2], dot.r, dot.r < 0.09 ? 8 : 14).map(spot).join(' ')} opacity={fade} {...paint} />;
    return <circle key={key} cx={x.toFixed(1)} cy={y.toFixed(1)} r={Math.max(0.5, (view.focal * dot.r) / view.depth(dot.at)).toFixed(2)} opacity={fade} {...paint} />;
}

/** When a thing is drawn: the floor first, then far things before near ones. */
function order(view: View, item: Item): [number, number] {
    const layer = item.under ? -1 : item.over ? 1 : 0;
    switch (item.kind) {
        case 'solid':
            return [layer, view.depth(middle(item.faces.flat()))];
        case 'sheet':
            return [layer, view.depth(middle(item.at))];
        case 'line':
            // A line is drawn just after the nearest thing it touches, so it lies over that thing.
            return [item.floor ? -2 : layer, Math.min(...item.through.map(view.depth)) - 0.5];
        case 'dot':
            return [item.flat ? -2 : layer, view.depth(item.at) - 0.5];
    }
}

function Sketch({ scene, id, seed }: { scene: Scene; id: string; seed: number }): ReactElement {
    const items = scene.items.flat();
    const options = { ...DEFAULT_VIEW, ...scene.view };
    const view = scene.fit === false ? makeView(options) : fitView(options, items);
    const roll = dice(seed);
    const pencil: Pencil = { view, roll, hand: (through, sway = 0.22, over = 0, stride = 7) => byHand(through, sway, roll, stride, over) };

    const shadows = items.flatMap((item) => {
        if (item.kind === 'solid' && !item.ghost && item.shadow !== false) return [shadowOf(view, item.faces.flat())];
        if (item.kind === 'sheet' && item.shadow) return [shadowOf(view, item.at)];
        return [];
    });
    const placed = items
        .map((item, index) => ({ item, index, at: order(view, item) }))
        .sort((p, q) => p.at[0] - q.at[0] || q.at[1] - p.at[1] || p.index - q.index);

    return (
        <>
            <defs>
                <linearGradient id={`${id}-fog`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor: PAPER, stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: PAPER, stopOpacity: 0 }} />
                </linearGradient>
                {/* Specks of bare paper, which break every stroke up the way graphite catches on its grain. */}
                <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
                    <feTurbulence type="fractalNoise" baseFrequency={1.5} numOctaves={2} seed={4} result="noise" />
                    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.1 0 0 0 -0.85" result="specks" />
                    <feComposite in="SourceGraphic" in2="specks" operator="in" />
                </filter>
            </defs>

            {/* The floor: ruled lines that fade into the distance, then the shadows lying on it. */}
            <path d={gridLines(view).map((rule) => pencil.hand(rule, 0.2, 0, 70)).join('')} fill="none" stroke={LEAD} strokeWidth={0.3} opacity={0.42} />
            <rect width={W} height={H * 0.5} fill={`url(#${id}-fog)`} />
            {hatched(
                pencil,
                shadows.flatMap((shadow) => strokesAcross(shadow, 0.14, 1.35, roll)),
                LEAD,
                0.6,
            )}

            {placed.map(({ item, index }) => {
                switch (item.kind) {
                    case 'solid':
                        return drawSolid(pencil, item, index);
                    case 'sheet':
                        return drawSheet(pencil, item, index);
                    case 'line':
                        return drawLine(pencil, item, index);
                    case 'dot':
                        return drawDot(pencil, item, index);
                }
            })}

            <rect width={W} height={H} fill={PAPER} filter={`url(#${id}-grain)`} />
        </>
    );
}

/** A number made from a paper's key, so each drawing has its own unsteady hand. */
const seedOf = (key: string) => [...key].reduce((sum, letter) => (Math.imul(sum, 31) + letter.charCodeAt(0)) | 0, 7);

function PubFigure({ id, className }: { id: string; className?: string }) {
    // The same drawing can be on the page twice, so the names its filters go by must differ.
    const unique = useId().replace(/[^a-zA-Z0-9]/g, '');
    const frame = useRef<SVGSVGElement>(null);
    const [near, setNear] = useState(false);
    const scene = SCENES[id];

    // A drawing is thousands of strokes, so it is not part of the page as it is sent: it is worked
    // out in the browser, and only once its place comes near the window. A paper in a tab that
    // is not open never costs anything.
    useEffect(() => {
        const svg = frame.current;
        if (!svg || near) return;
        const watcher = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) setNear(true);
            },
            { rootMargin: '400px 0px' },
        );
        watcher.observe(svg);
        return () => watcher.disconnect();
    }, [near]);

    if (!scene) return null;
    return (
        <svg ref={frame} viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" focusable="false">
            {near && (
                <g style={{ animation: 'route-fade 0.6s ease-out backwards' }}>
                    <Sketch scene={scene()} id={`fig-${unique}`} seed={seedOf(id)} />
                </g>
            )}
        </svg>
    );
}

// Working a drawing out takes a moment, and nothing about it changes while the page is open.
export default memo(PubFigure);
