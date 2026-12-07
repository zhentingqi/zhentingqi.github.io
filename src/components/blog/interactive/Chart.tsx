'use client';

import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

/**
 * Charts a reader can point at: moving the pointer over one shows the numbers under it.
 * Two kinds, a line chart and a bar chart, drawn in SVG in the blog's own type and colors.
 * A chart is given its numbers as props; it does not fetch or compute anything.
 */

export interface Axis {
    min: number;
    max: number;
    ticks: number[];
    label?: string;
    /** A logarithmic axis (for values that span orders of magnitude). */
    log?: boolean;
    /** Printed after each tick and each value, such as "%". */
    suffix?: string;
    /** What to print at each tick instead of the number itself, such as "2M". */
    tickText?: string[];
}

export interface Series {
    name: string;
    /** Any CSS color; the blog's are `var(--crimson)`, `var(--ink)`, `var(--muted)`, `var(--c-blue)` ... */
    color: string;
    points: [number, number][];
    /** A line that holds its value until the next point, as a best-so-far curve does. */
    step?: boolean;
    dots?: 'circle' | 'square';
    dash?: string;
    width?: number;
    /** Drawn lightly and left out of the numbers on hover: a trend line, say. */
    light?: boolean;
    /** Half the height of the error bar at each point. */
    err?: number[];
    /** A shaded range around the line: [x, low, high]. */
    band?: [number, number, number][];
}

export interface Reference {
    y: number;
    label: string;
    color?: string;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A number as the charts print it: fixed decimals, or "2.6 × 10⁸" for the very large. */
export function show(value: number, digits = 1, scientific = false): string {
    if (!scientific) return value.toFixed(digits);
    const power = Math.floor(Math.log10(Math.abs(value)));
    const raised = [...String(power)].map((d) => SUPERSCRIPT[Number(d)] ?? d).join('');
    return `${(value / 10 ** power).toFixed(1)} × 10${raised}`;
}

interface Frame {
    width: number;
    height: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
}

function scale(axis: Axis, from: number, to: number) {
    const on = (v: number) => (axis.log ? Math.log10(v) : v);
    const [lo, hi] = [on(axis.min), on(axis.max)];
    // Rounded to a hundredth of a unit: a logarithm comes out a hair differently in Node and in
    // a browser, and the page drawn on the server has to match the one drawn in the browser.
    return (v: number) => Math.round((from + ((on(v) - lo) / (hi - lo)) * (to - from)) * 100) / 100;
}

/** The little box of numbers that follows the pointer. It keeps to the side the pointer is not on. */
function Tip({ at, title, rows, note }: { at: number; title: string; rows: { name: string; color: string; value: string }[]; note?: string }) {
    const onLeft = at > 0.56;
    return (
        <div className="chart-tip" style={onLeft ? { right: `${(1 - at) * 100}%`, marginRight: 12 } : { left: `${at * 100}%`, marginLeft: 12 }}>
            <p className="chart-tip-title">{title}</p>
            {rows.map((row) => (
                <p key={row.name} className="chart-tip-row">
                    <i style={{ background: row.color }} />
                    <span>{row.name}</span>
                    <b>{row.value}</b>
                </p>
            ))}
            {note && <p className="chart-tip-note">{note}</p>}
        </div>
    );
}

export function Legend({ items }: { items: { name: string; color: string; dash?: boolean }[] }) {
    return (
        <p className="chart-legend">
            {items.map((item) => (
                <span key={item.name}>
                    <i className={item.dash ? 'is-dashed' : undefined} style={{ color: item.color }} />
                    {item.name}
                </span>
            ))}
        </p>
    );
}

function Axes({ frame, x, y, xText }: { frame: Frame; x?: Axis; y: Axis; xText?: { at: number; text: string; tilt?: boolean }[] }) {
    const sy = scale(y, frame.height - frame.bottom, frame.top);
    const sx = x ? scale(x, frame.left, frame.width - frame.right) : undefined;
    const floor = frame.height - frame.bottom;
    return (
        <g>
            {y.ticks.map((tick) => (
                <g key={tick}>
                    <line className="chart-grid" x1={frame.left} x2={frame.width - frame.right} y1={sy(tick)} y2={sy(tick)} />
                    <text x={frame.left - 7} y={sy(tick)} textAnchor="end" dominantBaseline="central">
                        {y.log ? show(tick, 0, true).replace('1.0 × ', '') : tick}
                        {y.suffix}
                    </text>
                </g>
            ))}
            <line className="chart-axis" x1={frame.left} x2={frame.width - frame.right} y1={floor} y2={floor} />
            {x &&
                sx &&
                x.ticks.map((tick, i) => (
                    <g key={tick}>
                        <line className="chart-axis" x1={sx(tick)} x2={sx(tick)} y1={floor} y2={floor + 4} />
                        <text x={sx(tick)} y={floor + 16} textAnchor="middle">
                            {x.tickText?.[i] ?? `${tick}${x.suffix ?? ''}`}
                        </text>
                    </g>
                ))}
            {xText?.map(({ at, text, tilt }) => (
                <text key={text} x={at} y={floor + 15} textAnchor={tilt ? 'end' : 'middle'} transform={tilt ? `rotate(-32 ${at} ${floor + 15})` : undefined} className="chart-label">
                    {text}
                </text>
            ))}
            {x?.label && (
                <text x={(frame.left + frame.width - frame.right) / 2} y={frame.height - 4} textAnchor="middle">
                    {x.label}
                </text>
            )}
            {y.label && (
                <text x={12} y={(frame.top + floor) / 2} textAnchor="middle" transform={`rotate(-90 12 ${(frame.top + floor) / 2})`}>
                    {y.label}
                </text>
            )}
        </g>
    );
}

/** Where the pointer is across the chart, from 0 (its left edge) to 1, in the SVG's own units. */
function pointerX(event: PointerEvent<SVGSVGElement>, width: number) {
    const box = event.currentTarget.getBoundingClientRect();
    return ((event.clientX - box.left) / box.width) * width;
}

interface LineChartProps {
    x: Axis;
    y: Axis;
    series: Series[];
    references?: Reference[];
    /** What the x value is called in the box of numbers: "after 18 tasks" is `{ before: 'after', after: 'tasks' }`. */
    xWords?: { before?: string; after?: string };
    digits?: number;
    width?: number;
    height?: number;
    /** A heading over the chart, when several charts share a figure. */
    title?: ReactNode;
    legend?: boolean;
}

export function LineChart({ x, y, series, references = [], xWords = {}, digits = 1, width = 560, height = 330, title, legend = true }: LineChartProps) {
    const [hover, setHover] = useState<number | null>(null);
    const frame: Frame = { width, height, left: y.label ? 52 : 40, right: 12, top: 10, bottom: x.label ? 44 : 26 };
    const sx = scale(x, frame.left, width - frame.right);
    const sy = scale(y, height - frame.bottom, frame.top);
    const floor = height - frame.bottom;

    const listed = series.filter((s) => !s.light);
    const stepped = listed.some((s) => s.step);
    // On a chart of points the pointer snaps to the nearest x that has data; on stepped curves it moves freely.
    const stops = [...new Set(listed.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b);

    const valueAt = (s: Series, at: number): number | undefined => {
        if (s.step) {
            const reached = s.points.filter((p) => p[0] <= at);
            const last = s.points[s.points.length - 1];
            return reached.length && at <= last[0] ? reached[reached.length - 1][1] : undefined;
        }
        return s.points.find((p) => p[0] === at)?.[1];
    };

    const move = (event: PointerEvent<SVGSVGElement>) => {
        const px = pointerX(event, width);
        const at = x.min + ((px - frame.left) / (width - frame.right - frame.left)) * (x.max - x.min);
        if (at < x.min - (x.max - x.min) * 0.04 || at > x.max + (x.max - x.min) * 0.04) return setHover(null);
        const clamped = Math.min(x.max, Math.max(x.min, at));
        setHover(stepped ? Math.round(clamped) : stops.reduce((best, stop) => (Math.abs(stop - clamped) < Math.abs(best - clamped) ? stop : best), stops[0]));
    };

    const path = (s: Series) =>
        s.points
            .map(([px, py], i) => {
                if (i === 0) return `M${sx(px).toFixed(1)} ${sy(py).toFixed(1)}`;
                return s.step ? `H${sx(px).toFixed(1)}V${sy(py).toFixed(1)}` : `L${sx(px).toFixed(1)} ${sy(py).toFixed(1)}`;
            })
            .join('');

    const rows =
        hover === null
            ? []
            : listed.flatMap((s) => {
                  const value = valueAt(s, hover);
                  if (value === undefined) return [];
                  const index = s.points.findIndex((p) => p[0] === hover);
                  const spread = s.err && index >= 0 && s.err[index] ? ` ± ${show(s.err[index], digits)}` : '';
                  return [{ name: s.name, color: s.color, value: `${show(value, digits)}${spread}${y.suffix ?? ''}` }];
              });
    for (const ref of references) if (hover !== null) rows.push({ name: ref.label, color: ref.color ?? 'var(--muted)', value: `${show(ref.y, digits)}${y.suffix ?? ''}` });

    return (
        <div className="chart-box">
            {title && <p className="chart-title">{title}</p>}
            {legend && <Legend items={[...listed.map((s) => ({ name: s.name, color: s.color })), ...references.map((r) => ({ name: r.label, color: r.color ?? 'var(--muted)', dash: true }))]} />}
            <div className="chart-wrap">
                <svg className={`chart ${width > 600 ? 'chart-wide' : 'chart-small'}`} viewBox={`0 0 ${width} ${height}`} onPointerMove={move} onPointerLeave={() => setHover(null)} role="img">
                    <Axes frame={frame} x={x} y={y} />
                    {references.map((ref) => (
                        <line key={ref.label} x1={frame.left} x2={width - frame.right} y1={sy(ref.y)} y2={sy(ref.y)} stroke={ref.color ?? 'var(--muted)'} strokeWidth={1.2} strokeDasharray="5 4" />
                    ))}
                    {series.map((s) => (
                        <g key={s.name} style={{ color: s.color }} opacity={s.light ? 0.9 : 1}>
                            {s.band && (
                                <path
                                    d={`M${s.band.map(([bx, , high]) => `${sx(bx).toFixed(1)} ${sy(high).toFixed(1)}`).join('L')}L${[...s.band]
                                        .reverse()
                                        .map(([bx, low]) => `${sx(bx).toFixed(1)} ${sy(low).toFixed(1)}`)
                                        .join('L')}Z`}
                                    fill="currentColor"
                                    opacity={0.1}
                                />
                            )}
                            {s.err?.map((half, i) =>
                                half ? (
                                    <path
                                        key={i}
                                        d={`M${sx(s.points[i][0])} ${sy(s.points[i][1] + half)}V${sy(s.points[i][1] - half)}M${sx(s.points[i][0]) - 4} ${sy(s.points[i][1] + half)}h8M${sx(s.points[i][0]) - 4} ${sy(s.points[i][1] - half)}h8`}
                                        stroke="currentColor"
                                        strokeWidth={1}
                                        opacity={0.55}
                                        fill="none"
                                    />
                                ) : null,
                            )}
                            <path className="chart-line" d={path(s)} strokeWidth={s.width ?? 1.75} strokeDasharray={s.dash} />
                            {s.dots &&
                                s.points.map(([px, py]) =>
                                    s.dots === 'square' ? (
                                        <rect key={px} x={sx(px) - 2.6} y={sy(py) - 2.6} width={5.2} height={5.2} className="chart-dot" />
                                    ) : (
                                        <circle key={px} cx={sx(px)} cy={sy(py)} r={width < 220 ? 2.1 : 3} className="chart-dot" />
                                    ),
                                )}
                        </g>
                    ))}
                    {hover !== null && (
                        <g pointerEvents="none">
                            <line className="chart-marker" x1={sx(hover)} x2={sx(hover)} y1={frame.top} y2={floor} />
                            {listed.map((s) => {
                                const value = valueAt(s, hover);
                                return value === undefined ? null : <circle key={s.name} cx={sx(hover)} cy={sy(value)} r={4.4} fill={s.color} stroke="var(--paper)" strokeWidth={1.6} />;
                            })}
                        </g>
                    )}
                </svg>
                {hover !== null && rows.length > 0 && <Tip at={sx(hover) / width} title={[xWords.before, `${hover}${x.suffix ?? ''}`, xWords.after].filter(Boolean).join(' ')} rows={rows} />}
            </div>
        </div>
    );
}

export interface Bars {
    name: string;
    color: string;
    /** One value per group; a gap is `null`. */
    values: (number | null)[];
    /** A different color for some bars of this set, by group. */
    colors?: (string | undefined)[];
}

interface BarChartProps {
    groups: string[];
    bars: Bars[];
    y: Axis;
    digits?: number;
    /** Print values as "2.6 × 10⁸". */
    scientific?: boolean;
    /** Print each value over its bar. */
    labels?: boolean;
    /** Tilt the names under the bars, when they are long. */
    tilt?: boolean;
    /** A line added to the box of numbers for a group. */
    notes?: (string | undefined)[];
    /** The legend, when it is not simply the list of bar sets. */
    legend?: { name: string; color: string }[] | false;
    width?: number;
    height?: number;
    title?: ReactNode;
    /** A group set apart from the rest by a gap, such as an average: its index. */
    apart?: number;
}

export function BarChart({ groups, bars, y, digits = 1, scientific, labels, tilt, notes, legend, width = 560, height = 320, title, apart }: BarChartProps) {
    const [hover, setHover] = useState<number | null>(null);
    const box = useRef<HTMLDivElement>(null);
    const frame: Frame = { width, height, left: y.label ? 52 : 40, right: 10, top: labels ? 20 : 10, bottom: tilt ? 78 : 30 };
    const sy = scale(y, height - frame.bottom, frame.top);
    const floor = height - frame.bottom;
    const inner = width - frame.left - frame.right;
    const gap = apart !== undefined ? 0.6 : 0;
    const slot = inner / (groups.length + gap);
    const start = (g: number) => frame.left + slot * (g + (apart !== undefined && g >= apart ? gap : 0));
    const band = slot * (bars.length > 1 ? 0.76 : 0.62);
    const each = band / bars.length;
    const say = (v: number) => `${show(v, digits, scientific)}${y.suffix ?? ''}`;

    const move = (event: PointerEvent<SVGSVGElement>) => {
        const px = pointerX(event, width);
        const found = groups.findIndex((_, g) => px >= start(g) && px < start(g) + slot);
        setHover(found >= 0 ? found : null);
    };

    return (
        <div className="chart-box" ref={box}>
            {title && <p className="chart-title">{title}</p>}
            {legend !== false && (legend || bars.length > 1) && <Legend items={legend || bars.map((b) => ({ name: b.name, color: b.color }))} />}
            <div className="chart-wrap">
                <svg className={`chart ${width > 600 ? 'chart-wide' : 'chart-small'}`} viewBox={`0 0 ${width} ${height}`} onPointerMove={move} onPointerLeave={() => setHover(null)} role="img">
                    {hover !== null && <rect x={start(hover) + slot * 0.04} y={frame.top} width={slot * 0.92} height={floor - frame.top} fill="var(--ink)" opacity={0.05} />}
                    <Axes frame={frame} y={y} xText={groups.map((name, g) => ({ at: start(g) + slot / 2 + (tilt ? 6 : 0), text: name, tilt }))} />
                    {bars.map((set, b) =>
                        set.values.map((value, g) => {
                            if (value === null) return null;
                            const left = start(g) + (slot - band) / 2 + each * b;
                            const top = sy(Math.max(value, y.min));
                            const color = set.colors?.[g] ?? set.color;
                            return (
                                <g key={`${b}-${g}`}>
                                    <rect x={left + 0.75} y={top} width={Math.max(1, each - 1.5)} height={Math.max(0, floor - top)} fill={color} opacity={hover === null || hover === g ? 1 : 0.55} />
                                    {labels && (
                                        <text x={left + each / 2} y={top - 5} textAnchor="middle" className="chart-label" style={{ fontSize: 11 }}>
                                            {show(value, digits, scientific)}
                                        </text>
                                    )}
                                </g>
                            );
                        }),
                    )}
                </svg>
                {hover !== null && (
                    <Tip
                        at={(start(hover) + slot / 2) / width}
                        title={groups[hover]}
                        rows={bars.flatMap((set) => (set.values[hover] === null ? [] : [{ name: set.name, color: set.colors?.[hover] ?? set.color, value: say(set.values[hover] as number) }]))}
                        note={notes?.[hover]}
                    />
                )}
            </div>
        </div>
    );
}

export interface Trail {
    name: string;
    color: string;
    /** The points in order, each [x, y]. */
    points: [number, number][];
    /** What each point stands for, such as "8 agents"; shown on hover. */
    labels?: (string | undefined)[];
    width?: number;
    /** A larger dot, for the trail the chart is about. */
    bold?: boolean;
}

interface TrailChartProps {
    x: Axis;
    y: Axis;
    trails: Trail[];
    /** How the two numbers of a point are named and printed on hover. */
    xName: string;
    yName: string;
    xShow?: (value: number) => string;
    digits?: number;
    width?: number;
    height?: number;
    title?: ReactNode;
    legend?: boolean;
}

/**
 * Lines whose points do not share x values, such as accuracy against compute, where every
 * method spends a different amount. Pointing near a point shows that point alone.
 */
export function TrailChart({ x, y, trails, xName, yName, xShow = (v) => String(v), digits = 1, width = 420, height = 320, title, legend = true }: TrailChartProps) {
    const [hover, setHover] = useState<[number, number] | null>(null);
    const frame: Frame = { width, height, left: y.label ? 52 : 40, right: 14, top: 10, bottom: x.label ? 44 : 26 };
    const sx = scale(x, frame.left, width - frame.right);
    const sy = scale(y, height - frame.bottom, frame.top);

    const move = (event: PointerEvent<SVGSVGElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        const px = ((event.clientX - box.left) / box.width) * width;
        const py = ((event.clientY - box.top) / box.height) * height;
        let best: [number, number] | null = null;
        let nearest = 46 ** 2; // further than this from every point, nothing is shown
        trails.forEach((trail, t) =>
            trail.points.forEach(([vx, vy], i) => {
                const gap = (sx(vx) - px) ** 2 + (sy(vy) - py) ** 2;
                if (gap < nearest) [nearest, best] = [gap, [t, i]];
            }),
        );
        setHover(best);
    };

    const picked = hover ? trails[hover[0]] : null;
    const point = picked && hover ? picked.points[hover[1]] : null;
    return (
        <div className="chart-box">
            {title && <p className="chart-title">{title}</p>}
            {legend && <Legend items={trails.map((trail) => ({ name: trail.name, color: trail.color }))} />}
            <div className="chart-wrap">
                <svg className={`chart ${width > 600 ? 'chart-wide' : 'chart-small'}`} viewBox={`0 0 ${width} ${height}`} onPointerMove={move} onPointerLeave={() => setHover(null)} role="img">
                    <Axes frame={frame} x={x} y={y} />
                    {trails.map((trail, t) => (
                        <g key={trail.name} style={{ color: trail.color }} opacity={picked && picked !== trail ? 0.45 : 1}>
                            <path className="chart-line" d={`M${trail.points.map(([vx, vy]) => `${sx(vx).toFixed(1)} ${sy(vy).toFixed(1)}`).join('L')}`} strokeWidth={trail.width ?? (trail.bold ? 2.6 : 1.6)} />
                            {trail.points.map(([vx, vy], i) => (
                                <circle key={i} cx={sx(vx)} cy={sy(vy)} r={hover?.[0] === t && hover[1] === i ? 5.4 : trail.bold ? 4 : 3} fill="currentColor" stroke="var(--paper)" strokeWidth={1.2} />
                            ))}
                        </g>
                    ))}
                </svg>
                {picked && point && hover && (
                    <Tip
                        at={sx(point[0]) / width}
                        title={[picked.name, picked.labels?.[hover[1]]].filter(Boolean).join(', ')}
                        rows={[
                            { name: yName, color: picked.color, value: `${show(point[1], digits)}${y.suffix ?? ''}` },
                            { name: xName, color: picked.color, value: xShow(point[0]) },
                        ]}
                    />
                )}
            </div>
        </div>
    );
}
