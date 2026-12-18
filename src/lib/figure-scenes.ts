/**
 * One scene per paper, keyed by the paper's BibTeX key. Each is an abstract picture of what
 * the paper is about, built from the pieces in figure-kit.ts: solids, sheets, lines and dots on
 * a floor. One thing in each scene is red: the thing the paper turns on.
 *
 * To add a drawing for a new paper, add a scene under its key. Positions are in floor units
 * (the grid lines are one apart); about x -4 to 4 and z -2 to 5 is in view, up to a height of
 * about 3.5.
 */
import { arcPoints, box, dot, footprint, frame, hop, line, loop, mark, prism, pyramid, sheet, table, tile, wall, type Item, type Scene, type V3 } from './figure-kit';

const v = (x: number, y: number, z: number): V3 => [x, y, z];
type XZ = [number, number];

/** The four corners of a level rectangle. */
const rect = (x: number, z: number, w: number, d: number, y: number): V3[] => [v(x - w / 2, y, z - d / 2), v(x + w / 2, y, z - d / 2), v(x + w / 2, y, z + d / 2), v(x - w / 2, y, z + d / 2)];

export const SCENES: Record<string, () => Scene> = {
    // Agents bid for the right to act: every agent raises a bid, and the highest one acts on the task.
    mpt2026: () => {
        const seats: [number, number, number][] = [
            [-3.2, 0.4, 1.1],
            [-1.9, 2.9, 1.9],
            [0.5, 3.6, 0.8],
            [2.7, 2.2, 2.7],
            [3.2, -0.4, 1.4],
            [0.9, -1.5, 0.6],
            [-1.6, -1.2, 1.6],
        ];
        return {
            items: [
                seats.flatMap(([x, z, bid], i) => {
                    const red = i === 3;
                    return [box(x, z, 0.6, 0.6, 0.5, { red }), line([v(x, 0.5, z), v(x, 0.5 + bid, z)], { red }), dot(v(x, 0.5 + bid, z), { red, r: 0.1 })];
                }),
                footprint(0.4, 1.0, 0.9, 0.9),
                hop(v(2.7, 3.2, 2.2), v(0.4, 0, 1.0), 0.5, { red: true }),
            ],
        };
    },

    // Agents around a shared store of linked messages. Each reads only a little of it; one message is cited by many.
    scalemas2026: () => {
        const y = 0.18;
        const notes: XZ[] = [
            [-1.5, 0.3],
            [-0.6, 1.6],
            [0.3, 0.3],
            [1.1, 1.8],
            [1.8, 0.5],
            [-1.3, 2.1],
            [0.4, 2.3],
            [2.0, 2.0],
            [-0.1, 1.0],
        ];
        const at = (i: number) => v(notes[i][0], y, notes[i][1]);
        const cites: [number, number][] = [
            [0, 8],
            [1, 8],
            [2, 8],
            [3, 8],
            [6, 8],
            [4, 3],
            [5, 1],
            [7, 3],
        ];
        const agents: [number, number, number][] = [
            [-3.4, 0.2, 0],
            [-2.7, 3.8, 5],
            [0.5, 4.3, 6],
            [3.5, 3.1, 7],
            [3.8, 0.1, 4],
            [1.3, -1.9, 2],
        ];
        return {
            items: [
                box(0.2, 1.2, 4.4, 2.9, y, { under: true }),
                cites.map(([a, b]) => line([at(a), at(b)])),
                notes.map((_, i) => dot(at(i), i === 8 ? { red: true, r: 0.12 } : { r: 0.07 })),
                agents.flatMap(([x, z, reads]) => [box(x, z, 0.55, 0.55, 0.7), hop(v(x, 0.7, z), at(reads), 0.5, { faint: true })]),
                footprint(-1.5, -1.9, 0.55, 0.55),
            ],
        };
    },

    // A market floor. Each agent's wealth is the height of its column; payments fly between them;
    // one has gone bankrupt and left an empty square. Nothing in the middle directs the rest.
    eom2026: () => {
        const tall = v(0.5, 3.4, 0.5);
        const cols: [number, number, number][] = [
            [-1.5, -0.5, 1.5],
            [2.5, 1.5, 0.95],
            [-0.5, 3.5, 2.1],
            [1.5, -1.5, 0.45],
            [-3.5, 2.5, 0.7],
            [3.5, 4.5, 1.4],
        ];
        const poor: XZ[] = [
            [-0.5, -1.5],
            [3.5, -0.5],
            [-2.5, 1.5],
            [1.5, 2.5],
        ];
        const top = (i: number) => v(cols[i][0], cols[i][2], cols[i][1]);
        const floor = (i: number) => v(poor[i][0], 0, poor[i][1]);
        const pay = (from: V3, to: V3, lift: number, along: number): Item[] => {
            const path = arcPoints(from, to, lift);
            return [line(path), dot(path[Math.round(along * 24)], { red: true, r: 0.08 })];
        };
        return {
            items: [
                box(0.5, 0.5, 0.64, 0.64, 3.4, { red: true }),
                cols.map(([x, z, h]) => box(x, z, 0.54, 0.54, h)),
                poor.map(([x, z]) => mark(x, z)),
                footprint(-3.5, -0.5, 0.54, 0.54),
                pay(top(0), tall, 0.9, 0.5),
                pay(top(1), tall, 0.8, 0.52),
                pay(floor(0), top(3), 0.9, 0.55),
                pay(floor(1), top(1), 1.0, 0.5),
                pay(floor(2), top(0), 0.9, 0.45),
                pay(top(2), floor(3), 0.8, 0.6),
            ],
        };
    },

    // Search from both ends: candidates fan out forward from the start, sub-goals fan out backward
    // from the goal, and one route joins them.
    bes2026: () => {
        const start: XZ = [-3.7, 1];
        const goal: XZ = [3.8, 1];
        const f1: XZ[] = [
            [-2.0, -0.6],
            [-2.0, 0.6],
            [-1.9, 1.8],
            [-2.0, 3.0],
        ];
        const f2: XZ[] = [
            [-0.5, -1.0],
            [-0.4, 0.2],
            [-0.3, 1.3],
            [-0.4, 2.4],
            [-0.5, 3.4],
        ];
        const b1: XZ[] = [
            [2.2, -0.2],
            [2.3, 1.1],
            [2.2, 2.4],
        ];
        const b2: XZ[] = [
            [1.0, -0.6],
            [1.0, 0.5],
            [1.1, 1.5],
            [1.0, 2.8],
        ];
        const on = ([x, z]: XZ) => v(x, 0, z);
        const trail = (a: XZ, b: XZ, dashed = false) => line([on(a), on(b)], { floor: true, dashed });
        const pairs = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, i] as [number, number]).concat(Array.from({ length: n }, (_, i) => [i, i + 1] as [number, number]));
        return {
            items: [
                box(start[0], start[1], 0.7, 0.7, 0.8),
                box(goal[0], goal[1], 0.8, 0.8, 1.5, { red: true }),
                f1.map((p) => trail(start, p)),
                pairs(4).map(([a, b]) => trail(f1[a], f2[b])),
                b1.map((p) => trail(goal, p, true)),
                pairs(3).map(([a, b]) => trail(b1[a], b2[b], true)),
                [...f1, ...f2].map(([x, z]) => mark(x, z, { r: 0.11 })),
                [...b1, ...b2].map(([x, z]) => mark(x, z, { r: 0.12, hollow: true })),
                hop(v(start[0], 0.8, start[1]), on(f1[2]), 0.4, { red: true }),
                hop(on(f1[2]), on(f2[2]), 0.45, { red: true }),
                hop(on(f2[2]), on(b2[2]), 0.45, { red: true }),
                hop(on(b2[2]), on(b1[1]), 0.45, { red: true }),
                hop(on(b1[1]), v(goal[0], 1.5, goal[1]), 0.5, { red: true }),
            ],
        };
    },

    // Self-evolution climbs and then levels off; training with an oracle (the broken line) keeps
    // climbing. The red line is the gap that stays.
    qi2026generalizationgap: () => {
        const xs = [-3, -1.8, -0.6, 0.6, 1.8, 3.0];
        const self = [0.5, 1.0, 1.4, 1.65, 1.8, 1.85];
        const oracle = [0.5, 1.2, 1.9, 2.5, 3.0, 3.4];
        const z = 0.8;
        return {
            items: [
                xs.map((x, i) => box(x, z, 0.55, 0.55, self[i])),
                line(
                    xs.map((x, i) => v(x, oracle[i], z)),
                    { dashed: true },
                ),
                xs.slice(1).map((x, i) => dot(v(x, oracle[i + 1], z), { hollow: true, r: 0.08 })),
                line([v(3, 1.85, z), v(3, 3.4, z)], { red: true }),
                dot(v(3, 1.85, z), { red: true }),
                dot(v(3, 3.4, z), { red: true }),
            ],
        };
    },

    // A large codebase (the stacked block) inside scaffolding, and the agent working on it from the scaffold.
    wang2025confucius: () => {
        const [x, z] = [0.3, 1.3];
        return {
            items: [
                [0, 0.88, 1.76].map((y) => box(x, z, 2.1, 2.1, 0.8, { y })),
                frame(x, z, 3.3, 3.3, 3.0),
                [1.0, 2.0].map((y) => loop(rect(x, z, 3.3, 3.3, y))),
                tile(-1.0, -0.35, 0.9, 0.5, 2.0),
                box(-1.0, -0.35, 0.32, 0.32, 0.32, { y: 2.0, red: true }),
            ],
        };
    },

    // Four stages of training, one after another, and the path a model takes through them
    // (or, on the broken line, past one of them).
    evolm2025: () => {
        const stages: [number, number, number, number][] = [
            [-3.2, 1.8, 2.3, 0.35],
            [-1.2, 1.5, 1.9, 0.85],
            [0.7, 1.2, 1.5, 1.45],
            [2.5, 0.9, 1.1, 2.15],
        ];
        const tops = stages.map(([x, , , h]) => v(x, h, 1));
        return {
            items: [
                stages.map(([x, w, d, h]) => box(x, 1, w, d, h)),
                [0, 1, 2].map((i) => hop(tops[i], tops[i + 1], 0.35)),
                hop(tops[1], tops[3], 1.0, { dashed: true, faint: true }),
                tops.slice(0, 3).map((p) => dot(p)),
                dot(tops[3], { red: true, r: 0.12 }),
            ],
        };
    },

    // Two small models reason toward each other: one proposes paths, the other checks them back,
    // and the path both agree on is kept.
    'mutual-reasoning2025': () => {
        const a = v(-2.7, 0.9, 1);
        const b = v(2.9, 0.9, 1);
        const agreed = arcPoints(a, b, 1.9);
        return {
            items: [
                box(-2.7, 1, 0.8, 0.8, 0.9),
                box(2.9, 1, 0.8, 0.8, 0.9),
                line(agreed, { red: true }),
                hop(a, b, 1.1, { side: -1.2 }),
                hop(a, b, 0.9, { side: 1.3 }),
                hop(b, a, 0.3, { side: -0.5, dashed: true }),
                hop(b, a, 0.2, { side: 0.6, dashed: true }),
                [6, 12, 18].map((i) => dot(agreed[i], { red: true })),
                dot(arcPoints(a, b, 1.1, -1.2)[12]),
                dot(arcPoints(a, b, 0.9, 1.3)[9]),
            ],
        };
    },

    // One instruction goes into a closed store of data, and its contents spill out onto the floor.
    'data-extraction-rag2025': () => {
        const spill = arcPoints(v(-0.9, 1.0, 0.55), v(2.2, 0, 1.3), 0.5);
        const beans: XZ[] = [
            [1.9, 1.0],
            [2.4, 1.6],
            [2.7, 0.8],
            [3.1, 1.5],
            [2.2, 2.1],
            [3.4, 2.3],
            [1.5, 1.7],
            [3.0, 0.3],
            [3.7, 1.1],
        ];
        return {
            items: [
                box(-2.0, 1.6, 2.4, 2.1, 2.3),
                wall(-1.4, 0.54, -0.4, 0.54, 0.5, { y: 0.75, shade: 1.0 }),
                box(3.0, -1.2, 0.5, 0.5, 0.5),
                hop(v(3.0, 0.5, -1.2), v(-0.9, 1.0, 0.54), 0.9, { red: true }),
                [5, 9, 13, 17, 21].map((i) => dot(spill[i], { r: 0.08 })),
                beans.map(([x, z]) => mark(x, z, { r: 0.1 })),
            ],
        };
    },

    // As problems get harder (left to right) performance on seen and unseen data come apart and
    // meet again; the red line is where they are furthest apart.
    'quantifying-generalization2025': () => {
        const xs = [-3.3, -2.3, -1.3, -0.3, 0.7, 1.7, 2.7, 3.6];
        const seen = [2.5, 2.45, 2.35, 2.2, 2.0, 1.7, 1.35, 1.1];
        const unseen = [2.5, 2.2, 1.7, 1.15, 0.8, 0.65, 0.6, 0.58];
        const [near, far] = [0.4, 1.5];
        const ribbon = (h: number[], shade?: number) => xs.slice(0, -1).map((x, i) => sheet([v(x, h[i], near), v(xs[i + 1], h[i + 1], near), v(xs[i + 1], h[i + 1], far), v(x, h[i], far)], { shade }));
        return {
            items: [
                ribbon(unseen, 2.2),
                ribbon(seen),
                line([v(0.7, 0.8, near - 0.03), v(0.7, 2.0, near - 0.03)], { red: true }),
                dot(v(0.7, 0.8, near - 0.03), { red: true }),
                dot(v(0.7, 2.0, near - 0.03), { red: true }),
                xs.map((x) => mark(x, near - 0.5, { r: 0.08 })),
                [near, far].flatMap((z) => [line([v(3.6, 0, z), v(3.6, 0.58, z)], { faint: true }), line([v(-3.3, 0, z), v(-3.3, 2.5, z)], { faint: true })]),
            ],
        };
    },

    // A chain of steps toward the goal. One step leads nowhere; the chain goes back and takes another way.
    satori2025: () => {
        const stones: [number, number, number][] = [
            [-3.5, 0.2, 0.12],
            [-2.3, 1.3, 0.25],
            [-1.0, 0.5, 0.4],
            [0.2, 1.7, 0.55],
            [1.6, 0.9, 0.7],
            [2.8, 1.9, 0.85],
        ];
        const top = (i: number) => v(stones[i][0], stones[i][2], stones[i][1]);
        const dead = v(0.1, 0, 3.6);
        return {
            items: [
                stones.map(([x, z, h]) => box(x, z, 0.62, 0.62, h)),
                footprint(0.1, 3.6, 0.62, 0.62),
                [0, 1, 2, 3, 4].map((i) => hop(top(i), top(i + 1), 0.45)),
                hop(top(3), dead, 0.6, { dashed: true }),
                hop(dead, top(3), 0.25, { dashed: true, faint: true, side: 0.5 }),
                box(3.9, 0.7, 0.6, 0.6, 1.4, { red: true }),
                hop(top(5), v(3.9, 1.4, 0.7), 0.5, { red: true }),
                dot(arcPoints(top(1), top(2), 0.45)[12]),
            ],
        };
    },

    // Cells of a table are combined by a small tree of logic, and what the tree concludes becomes a line of text.
    loft2023: () => {
        const y = 0.14;
        const cells = [v(-2.68, y, 0.4), v(-0.98, y, 1.2), v(-0.12, y, 2.0)];
        const node = v(-1.8, 1.5, 0.8);
        const root = v(-1.0, 2.5, 1.3);
        return {
            items: [
                table(-1.4, 1.2, 3.4, 2.4, 4, 3),
                line([cells[0], node]),
                line([cells[1], node]),
                line([node, root]),
                line([cells[2], root]),
                cells.map((p) => dot(p)),
                dot(node, { hollow: true, r: 0.11 }),
                dot(root, { red: true, r: 0.12 }),
                box(3.0, 0.3, 1.7, 0.24, 0.1),
                box(2.9, 1.0, 1.4, 0.24, 0.1),
                box(3.1, 1.7, 1.9, 0.24, 0.1),
                hop(root, v(2.2, 0.1, 1.0), 0.5, { red: true }),
            ],
        };
    },

    // Prompts are picked out of a pool and laid on top of the model, like a pillow.
    pillow2023: () => {
        const pool = [-3.7, -2.9, -2.1].flatMap((x) => [-0.2, 0.6, 1.4].map((z): XZ => [x, z]));
        const taken = [4, 6];
        const flights = taken.map((i, n) => arcPoints(v(pool[i][0], 0.08, pool[i][1]), v(2.0, 2.42, 1.2), 1.0 + n * 0.4));
        return {
            items: [
                pool.map(([x, z], i) => (taken.includes(i) ? footprint(x, z, 0.6, 0.6) : box(x, z, 0.6, 0.6, 0.08))),
                box(2.0, 1.2, 1.5, 1.5, 1.9),
                box(2.0, 1.2, 1.75, 1.75, 0.2, { y: 1.96 }),
                box(2.0, 1.2, 1.75, 1.75, 0.2, { y: 2.22, red: true }),
                flights.map((path) => line(path, { dashed: true, faint: true })),
                tile(flights[0][10][0], flights[0][10][2], 0.6, 0.6, flights[0][10][1]),
                tile(flights[1][15][0], flights[1][15][2], 0.6, 0.6, flights[1][15][1], { red: true }),
            ],
        };
    },

    // A question looks down on a table, and only the part of the table it asks about is picked out.
    qtsumm2023: () => {
        const y = 0.14;
        const query = v(-0.9, 2.9, 0.2);
        const asked = rect(0.66, 1.2, 1.84, 1.5, y + 0.01);
        return {
            items: [
                table(0.2, 1.2, 4.6, 3.0, 5, 4),
                sheet(asked, { red: true, clear: true, shade: 2.4 }),
                asked.map((p) => line([query, p], { dashed: true })),
                dot(query, { red: true, r: 0.13 }),
                box(3.9, -1.3, 1.5, 0.26, 0.1),
                hop(v(1.58, y, 0.45), v(3.4, 0.1, -1.3), 0.5),
            ],
        };
    },

    // Examples with wrong labels (the red rings) are stopped at a screen; the clean ones pass and fall into order.
    safer2023: () => {
        const noisy: XZ[] = [
            [-2.4, 0.2],
            [-1.2, 2.4],
            [-3.2, 2.8],
        ];
        const clean: XZ[] = [
            [-3.4, 0.9],
            [-2.6, 1.8],
            [-1.6, 0.6],
            [-0.9, 1.5],
            [-2.0, 3.0],
            [-1.0, -0.6],
            [-3.0, -0.5],
        ];
        const sorted = [1.3, 2.1, 2.9].flatMap((x) => [0.2, 1.0, 1.8].map((z): XZ => [x, z]));
        return {
            items: [
                wall(0.2, -1.4, 0.2, 3.6, 1.5, { shade: 3 }),
                clean.map(([x, z]) => mark(x, z)),
                noisy.map(([x, z]) => mark(x, z, { hollow: true, red: true, r: 0.16 })),
                sorted.map(([x, z]) => mark(x, z)),
                hop(v(-0.9, 0, 1.5), v(1.3, 0, 1.0), 1.9),
                hop(v(-1.6, 0, 0.6), v(1.3, 0, 0.2), 1.9, { faint: true }),
                hop(v(-2.4, 0, 0.2), v(0.2, 0.7, 0.25), 0.5, { red: true, dashed: true }),
                box(4.0, 1.0, 0.7, 0.7, 1.1),
            ],
        };
    },

    // A robot arm and the future it imagines, frame by frame (left to right is later). Each frame
    // holds where the cup will be in space, not only how it looks; the red line is that motion,
    // which the arm's action must agree with. The broken line is a candidate that does not.
    s4ndbox2027: () => {
        const xs = [-1.3, 0.1, 1.5, 2.9];
        // Where the cup is in each frame: its depth and its height off the floor.
        const path: [number, number][] = [
            [1.7, 0],
            [1.3, 0.8],
            [1.0, 1.3],
            [0.8, 0.7],
        ];
        const drift: [number, number][] = [
            [1.7, 0],
            [2.0, 1.1],
            [2.3, 1.8],
            [2.5, 2.0],
        ];
        const at = ([z, y]: [number, number], i: number) => v(xs[i], y + 0.2, z);
        const hand = v(-2.2, 1.3, 1.7);
        return {
            items: [
                xs.map((x) => wall(x, -0.2, x, 3.2, 2.6, { clear: true, faint: true })),
                path.map(([z, y], i) => box(xs[i], z, 0.4, 0.4, 0.4, { y })),
                line(path.map(at), { red: true }),
                path.map((p, i) => dot(at(p, i), { red: true, r: 0.07 })),
                line(drift.map(at), { dashed: true }),
                box(-3.4, 1.0, 0.9, 0.9, 0.35),
                box(-3.4, 1.0, 0.32, 0.32, 1.9, { y: 0.35 }),
                line([v(-3.4, 2.25, 1.0), v(-2.6, 2.1, 1.4), hand]),
                dot(hand, { r: 0.1 }),
                hop(hand, at(path[0], 0), 0.3),
            ],
        };
    },

    // Memory kept as a filesystem: folders for the kinds of memory, each a stack of files. The
    // agent finds a short text record (red) and follows it back to the picture it was written from.
    mfm2027: () => {
        const root: XZ = [-0.3, -1.2];
        const folders: [number, number, number][] = [
            [-3.0, 1.2, 4],
            [-1.5, 1.6, 3],
            [0.0, 1.8, 5],
            [1.5, 1.6, 2],
            [3.0, 1.2, 3],
        ];
        const files = (x: number, z: number, n: number, red = -1) =>
            Array.from({ length: n }, (_, i) => tile(x, z, 0.8, 0.6, 0.12 + 0.16 * i, { red: i === red, shade: i === n - 1 && i !== red ? 1.4 : undefined }));
        const record = v(0.0, 0.12 + 0.16 * 4, 1.8);
        const pictures: XZ[] = [
            [-1.1, 3.9],
            [0.4, 4.1],
            [1.9, 3.9],
        ];
        const picture = (i: number) => v(pictures[i][0], 0.9, pictures[i][1]);
        return {
            items: [
                mark(root[0], root[1], { r: 0.16 }),
                folders.map(([x, z]) => line([v(root[0], 0, root[1]), v(x, 0, z - 0.4)], { floor: true })),
                folders.flatMap(([x, z, n], i) => files(x, z, n, i === 2 ? n - 1 : -1)),
                pictures.map(([x, z]) => wall(x - 0.55, z, x + 0.55, z, 1.1, { y: 0.35, shade: 2.2 })),
                hop(record, picture(1), 0.5, { red: true }),
                hop(v(folders[1][0], 0.5, folders[1][1]), picture(0), 0.5, { faint: true }),
                hop(v(folders[3][0], 0.45, folders[3][1]), picture(2), 0.5, { faint: true }),
                box(-2.4, -1.4, 0.6, 0.6, 0.8),
                hop(v(-2.4, 0.8, -1.4), record, 0.7, { dashed: true }),
            ],
        };
    },

    // The positions of a drafted block of tokens. A fixed schedule (the broken line) weights them
    // by position alone; here the weight goes to the position that is holding acceptance back.
    dpace2026: () => {
        const weights = [0.7, 0.9, 1.2, 1.7, 2.6, 1.6, 1.1, 0.8];
        const xs = weights.map((_, i) => -3.15 + 0.9 * i);
        return {
            items: [
                box(0, 2.7, 7.6, 0.7, 0.3),
                xs.map((x, i) => box(x, 1, 0.5, 0.5, weights[i], { red: i === 4 })),
                line(
                    xs.map((x, i) => v(x, 2.9 * Math.pow(0.84, i), 1)),
                    { dashed: true },
                ),
            ],
        };
    },

    // From a pile of web documents: the start of a document, and two possible endings. The true
    // ending is preferred (it stands higher), with no human labels involved.
    rewardscaling2026: () => ({
        items: [
            [0, 1, 2, 3, 4].map((i) => box(-2.9 + 0.07 * (i % 2), 2.6 - 0.05 * i, 1.9, 1.3, 0.14, { y: i * 0.2 })),
            box(-0.7, 0.3, 1.7, 0.42, 0.16),
            box(2.3, 1.5, 0.9, 0.9, 1.2),
            box(2.3, 1.5, 1.5, 0.42, 0.16, { y: 1.2, red: true }),
            box(2.6, -1.0, 1.5, 0.42, 0.16),
            hop(v(-2.9, 1.0, 2.0), v(-1.2, 0.16, 0.3), 0.5, { faint: true }),
            hop(v(0.1, 0.16, 0.3), v(1.7, 1.36, 1.5), 0.7, { red: true }),
            hop(v(0.1, 0.16, 0.3), v(1.9, 0.16, -1.0), 0.4, { dashed: true }),
        ],
    }),

    // A gym of sealed rooms. Each holds its own data and an agent that must work from it.
    dsgym2026: () => {
        const rooms = [-2.7, 0.2, 3.1].flatMap((x) => [0, 2.9].map((z): XZ => [x, z]));
        return {
            items: rooms.flatMap(([x, z], i) => [frame(x, z, 1.8, 1.8, 1.5), box(x - 0.25, z + 0.2, 0.9, 0.6, 0.12), box(x + 0.4, z - 0.35, 0.3, 0.3, 0.45, { red: i === 2 })]),
        };
    },

    // A strong model learns from a weak one. Of the weak model's good properties, some carry over
    // to the strong one and one falls short.
    generalizingtrust2026: () => {
        const weak = v(-2.7, 0.8, 0.6);
        return {
            items: [
                box(-2.7, 0.6, 0.7, 0.7, 0.8),
                box(1.9, 1.3, 1.7, 1.7, 2.3),
                hop(weak, v(1.5, 2.3, 0.9), 1.0, { red: true }),
                hop(weak, v(2.3, 2.3, 1.7), 1.3),
                hop(weak, v(0.2, 0, -1.4), 0.9, { dashed: true }),
                dot(v(1.5, 2.3, 0.9), { red: true, r: 0.11 }),
                dot(v(2.3, 2.3, 1.7)),
                mark(0.2, -1.4, { hollow: true }),
            ],
        };
    },

    // The small drafter no longer keeps a cache of its own (the empty outline); it reads straight
    // from the large model's, and drafts several tokens at once.
    hspec2026: () => {
        const layers = [0, 1, 2, 3, 4, 5].map((i) => i * 0.36);
        const drafter = v(2.7, 0.6, 0.3);
        return {
            items: [
                layers.map((y) => box(-1.7, 1.5, 2.0, 1.6, 0.24, { y })),
                box(2.7, 0.3, 0.6, 0.6, 0.6),
                box(2.7, 2.3, 1.0, 0.9, 1.4, { ghost: true }),
                hop(drafter, v(-0.7, layers[5] + 0.12, 0.9), 0.9, { red: true }),
                hop(drafter, v(-0.7, layers[3] + 0.12, 0.9), 0.5),
                hop(drafter, v(-0.7, layers[1] + 0.12, 0.9), 0.2),
                [0, 1, 2, 3, 4].map((i) => mark(1.6 + 0.5 * i, -1.3, { r: 0.1 })),
                hop(drafter, v(1.6, 0, -1.3), 0.3, { faint: true }),
            ],
        };
    },

    // A population as far as the eye can see: one simulated person at every point, a few of them answering.
    matraix2026: () => {
        const people: Item[] = [];
        for (let x = -6; x <= 6; x++) for (let z = -2; z <= 8; z++) people.push(mark(x + 0.5, z + 0.5, { r: 0.07 }));
        const answers: [number, number, number][] = [
            [-1.5, 0.5, 0.6],
            [1.5, -0.5, 0.9],
            [3.5, 2.5, 0.7],
            [-0.5, 3.5, 1.3],
            [-3.5, 2.5, 0.8],
            [2.5, 5.5, 1.0],
            [-2.5, -1.5, 0.4],
        ];
        return {
            items: [people, answers.map(([x, z, h]) => box(x, z, 0.3, 0.3, h)), box(0.5, 1.5, 0.34, 0.34, 2.0, { red: true })],
            fit: false,
        };
    },

    // The floor plan of a chip, as an architect's model: cores, caches, memory and one accelerator.
    archeval2026: () => {
        const y = 0.14;
        return {
            items: [
                box(0.2, 1.2, 5.4, 3.9, y, { under: true }),
                box(-1.4, 0.4, 1.4, 1.2, 0.6, { y }),
                box(-1.5, 2.3, 1.7, 0.9, 0.3, { y }),
                box(0.9, 2.0, 1.5, 1.5, 1.0, { y, red: true }),
                [1.6, 2.05, 2.5].map((x) => box(x, 0.1, 0.3, 1.3, 0.5, { y })),
                box(0.2, 0.0, 0.7, 0.6, 0.25, { y }),
                line([v(-1.4, y, 1.0), v(-1.4, y, 1.85)]),
                line([v(-0.65, y, 2.3), v(0.15, y, 2.3)]),
                line([v(0.55, y, 0.0), v(1.45, y, 0.0)]),
                Array.from({ length: 13 }, (_, i) => line([v(-2.2 + 0.4 * i, 0, -0.75), v(-2.2 + 0.4 * i, 0, -1.1)], { floor: true })),
                Array.from({ length: 9 }, (_, i) => line([v(-2.5, 0, -0.4 + 0.4 * i), v(-2.85, 0, -0.4 + 0.4 * i)], { floor: true })),
            ],
        };
    },

    // Models of different kinds on one shared base, working with one another in many pairings.
    moco2026: () => {
        const y = 0.16;
        const cube = v(-1.7, y + 0.8, 0.2);
        const cone = v(1.5, y + 1.2, 0);
        const hex = v(-0.4, y + 1.5, 2.4);
        const tall = v(2.3, y + 2.0, 2.3);
        const slab = v(-2.1, y + 0.3, 2.3);
        return {
            items: [
                box(0.2, 1.2, 5.6, 3.8, y, { under: true }),
                box(-1.7, 0.2, 0.8, 0.8, 0.8, { y }),
                pyramid(1.5, 0, 1.0, 1.2, { y }),
                prism(-0.4, 2.4, 0.55, 6, 1.5, { y }),
                box(2.3, 2.3, 0.6, 0.6, 2.0, { y, red: true }),
                box(-2.1, 2.3, 1.0, 0.7, 0.3, { y }),
                hop(cube, cone, 0.6),
                hop(cone, tall, 0.5),
                hop(tall, hex, 0.5, { red: true }),
                hop(hex, cube, 0.5),
                hop(slab, hex, 0.6),
                hop(cube, tall, 1.3, { dashed: true, faint: true }),
            ],
        };
    },

    // Candidates evolve generation by generation (far to near): the better ones are kept and
    // refined, until one answer stands.
    satoriswe2025: () => {
        const gens: [number, number][][] = [
            [
                [-3, 0.4],
                [-1.5, 0.7],
                [0, 0.5],
                [1.5, 0.9],
                [3, 0.6],
            ],
            [
                [-1.8, 1.0],
                [0, 1.4],
                [1.8, 1.2],
            ],
            [
                [-0.9, 1.8],
                [0.9, 2.1],
            ],
            [[0, 2.6]],
        ];
        const zs = [4.2, 2.5, 0.8, -0.9];
        const kept: [number, number, number][] = [
            [0, 1, 0],
            [0, 1, 1],
            [0, 3, 1],
            [0, 3, 2],
            [1, 1, 0],
            [1, 1, 1],
            [1, 2, 1],
            [2, 1, 0],
            [2, 0, 0],
        ];
        return {
            items: [
                gens.flatMap((gen, g) => gen.map(([x, h]) => box(x, zs[g], 0.5, 0.5, h, { red: g === 3 }))),
                kept.map(([g, from, to]) => line([v(gens[g][from][0], 0, zs[g]), v(gens[g + 1][to][0], 0, zs[g + 1])], { floor: true })),
            ],
        };
    },

    // An energy landscape. Every candidate solution rests somewhere on it; the correct one lies lowest.
    eorm2025: () => {
        const height = (x: number, z: number) => 1.55 + 0.3 * Math.sin(x * 1.1) * Math.cos(z * 0.9) - 1.2 * Math.exp(-((x - 0.8) ** 2 + (z - 1.3) ** 2) / 0.8);
        const on = (x: number, z: number, above = 0) => v(x, height(x, z) + above, z);
        const span = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
        const others: XZ[] = [
            [-2.4, 0.4],
            [-1.0, 2.6],
            [2.6, 2.4],
            [2.3, 0.1],
        ];
        return {
            items: [
                span(-0.5, 3.1, 9).map((z) => line(span(-3.4, 3.4, 26).map((x) => on(x, z)))),
                span(-3.4, 3.4, 13).map((x) => line(span(-0.5, 3.1, 16).map((z) => on(x, z)))),
                others.map(([x, z]) => dot(on(x, z, 0.09), { r: 0.1 })),
                dot(on(0.8, 1.3, 0.1), { red: true, r: 0.13 }),
            ],
            view: { look: [0.35, 1.15, 0.9] },
        };
    },

    // The layers of a model, each with an adapter beside it. The adapters are not all one size:
    // some have been cut back (the empty outlines) and one has grown.
    elalora2025: () => {
        const layers = [0, 1, 2, 3, 4].map((i) => i * 0.62);
        const now = [0.7, 1.7, 1.1, 2.4, 0.5];
        const was = [1.5, 0, 0, 0, 1.6];
        const bar = (length: number, y: number, look: { red?: boolean; ghost?: boolean }) => box(-0.38 + length / 2, 0.5, length, 0.34, 0.14, { y: y + 0.04, ...look });
        return {
            items: [
                layers.map((y) => box(-1.6, 1.2, 2.2, 1.8, 0.22, { y })),
                layers.map((y, i) => bar(now[i], y, { red: i === 3 })),
                layers.flatMap((y, i) => (was[i] ? [bar(was[i], y, { ghost: true })] : [])),
                (
                    [
                        [-2.7, 0.3],
                        [-2.7, 2.1],
                        [-0.5, 2.1],
                    ] as XZ[]
                ).map(([x, z]) => line([v(x, 0, z), v(x, layers[4] + 0.22, z)], { faint: true })),
            ],
        };
    },

    // Left alone, reasoning wanders (the broken line on the floor). Stepping in at a few points
    // keeps it on a short, direct line to the answer.
    mutis2025: () => {
        const gates = [-1.9, 0.3, 2.3];
        return {
            items: [
                gates.map((x) => loop([v(x, 0, 0.2), v(x, 0, 2.0), v(x, 1.5, 2.0), v(x, 1.5, 0.2)])),
                mark(-3.9, 1.1),
                line([v(-3.9, 0, 1.1), v(-1.9, 0.75, 1.1), v(0.3, 0.75, 1.1), v(2.3, 0.75, 1.1), v(3.8, 0.9, 1.1)], { red: true }),
                gates.map((x) => dot(v(x, 0.75, 1.1), { red: true })),
                box(3.9, 1.1, 0.6, 0.6, 0.9, { red: true }),
                line([v(-3.9, 0, 1.1), v(-3.0, 0, 3.2), v(-1.6, 0, 3.9), v(-0.4, 0, 2.9), v(0.2, 0, -1.2), v(1.4, 0, -1.8), v(2.6, 0, -0.6), v(3.0, 0, 2.9), v(3.9, 0, 1.5)], { dashed: true, floor: true }),
            ],
        };
    },

    // Models seated at a round table. Each speaks with its own confidence (its height), and what
    // they settle on hangs over the middle of the table.
    roundtable2026: () => {
        const confidence = [0.6, 1.2, 0.8, 1.6, 0.5, 1.0, 1.3];
        const consensus = v(0.2, 2.1, 1.2);
        const seats = confidence.map((h, i): [number, number, number] => {
            const angle = (i / confidence.length) * Math.PI * 2 + 0.3;
            return [0.2 + Math.cos(angle) * 2.9, 1.2 + Math.sin(angle) * 2.4, h];
        });
        return {
            items: [
                prism(0.2, 1.2, 1.5, 12, 0.6),
                seats.map(([x, z, h]) => box(x, z, 0.5, 0.5, h)),
                seats.map(([x, z, h]) => line([v(x, h, z), consensus])),
                line([consensus, v(0.2, 0.6, 1.2)], { dashed: true, red: true }),
                dot(consensus, { red: true, r: 0.14 }),
            ],
        };
    },

    // The same sample at three magnifications, one above another. The red bar is the scale the
    // picture has to be read at.
    morphbench2026: () => {
        const onBig = rect(0.3, 1.1, 1.1, 0.85, 0.02);
        const mid = rect(0.5, 1.1, 2.4, 1.8, 1.25);
        const onMid = rect(0.7, 1.05, 0.5, 0.4, 1.26);
        const small = rect(0.8, 1.0, 1.1, 0.85, 2.45);
        return {
            items: [
                tile(0.2, 1.2, 4.6, 3.4, 0.01, { shade: 2.8, under: true }),
                loop(onBig, { dashed: true, floor: true }),
                onBig.map((p, i) => line([p, mid[i]], { faint: true })),
                sheet(mid, { shade: 1.9, shadow: true }),
                loop(onMid, { dashed: true }),
                onMid.map((p, i) => line([p, small[i]], { faint: true })),
                sheet(small, { shade: 1.3 }),
                line([v(-1.9, 0, -0.85), v(-0.3, 0, -0.85)], { red: true, floor: true }),
                [-1.9, -0.3].map((x) => line([v(x, 0, -0.7), v(x, 0, -1.0)], { red: true, floor: true })),
            ],
            view: { look: [0.35, 1.15, 0.9] },
        };
    },

    // Premises on the ground, and the conclusion they hold up together.
    folio2024: () => {
        const premises: XZ[] = [
            [-2.7, 0.3],
            [-1.0, 2.3],
            [1.0, -0.1],
            [2.9, 1.9],
        ];
        const left = v(-1.7, 1.6, 1.2);
        const right = v(1.8, 1.6, 0.9);
        const up = v(0.1, 2.8, 1.0);
        return {
            items: [
                premises.map(([x, z]) => box(x, z, 0.6, 0.6, 0.6)),
                premises.map(([x, z], i) => line([v(x, 0.6, z), i < 2 ? left : right])),
                line([left, up]),
                line([right, up]),
                dot(left, { hollow: true, r: 0.11 }),
                dot(right, { hollow: true, r: 0.11 }),
                box(0.1, 1.0, 0.5, 0.5, 0.5, { y: 2.8, red: true }),
            ],
        };
    },

    // Many chains of reasoning, each written by a person, strung from the premises to the conclusion.
    'p-folio2024': () => {
        // Each string: where it hangs (z), how high it is tied, how far it sags, how many steps are on it.
        const strings: [number, number, number, number][] = [
            [0.35, 1.3, -0.3, 5],
            [0.8, 1.0, -0.9, 7],
            [1.25, 1.4, -0.5, 6],
            [1.7, 0.9, -1.1, 8],
            [2.15, 1.2, -0.6, 6],
        ];
        return {
            items: [
                box(-3.5, 1.25, 0.5, 2.5, 1.6),
                box(3.6, 1.25, 0.5, 2.5, 1.6, { red: true }),
                strings.flatMap(([z, tied, sag, steps]) => {
                    const path = arcPoints(v(-3.25, tied, z), v(3.35, tied, z), sag);
                    return [line(path), ...Array.from({ length: steps }, (_, i) => dot(path[Math.round(((i + 1) / (steps + 1)) * 24)], { r: 0.07 }))];
                }),
            ],
        };
    },

    // A person who cannot leave their square or reach the high shelf, and a helper that brings them what is on it.
    'constrained-human-ai-cooperation2024': () => {
        const thing = v(2.7, 2.44, 2.3);
        const helper = v(0.6, 1.2, 0.1);
        const person = v(-2.3, 0.8, 0.6);
        return {
            items: [
                box(2.7, 2.3, 0.5, 0.5, 2.2),
                box(2.7, 2.3, 1.3, 1.0, 0.12, { y: 2.2 }),
                dot(thing, { red: true, r: 0.13 }),
                box(-2.3, 0.6, 0.6, 0.6, 0.8),
                footprint(-2.3, 0.6, 2.3, 2.3),
                box(0.6, 0.1, 0.6, 0.6, 1.2),
                hop(thing, helper, 0.7),
                hop(helper, person, 0.7, { red: true }),
                dot(arcPoints(helper, person, 0.7)[11], { red: true }),
            ],
        };
    },

    // The steps of a model's thinking, leading to its answer. One step is lifted out and changed,
    // to see whether the answer changes with it.
    'faithful-thinking-drafts2025': () => {
        const xs = [-3.3, -1.8, -0.3, 1.2];
        const lifted = 1.0;
        const top = (i: number) => v(xs[i], (i === 2 ? lifted : 0) + 0.14, 1);
        return {
            items: [
                [0, 1, 3].map((i) => box(xs[i], 1, 1.0, 1.4, 0.14)),
                box(xs[2], 1, 1.0, 1.4, 0.14, { y: lifted, red: true }),
                footprint(xs[2], 1, 1.0, 1.4),
                rect(xs[2], 1, 1.0, 1.4, 0).map(([x, , z]) => line([v(x, 0, z), v(x, lifted, z)], { dashed: true, faint: true })),
                box(3.3, 1, 0.8, 0.8, 1.5),
                box(3.3, 2.7, 0.8, 0.8, 0.8, { ghost: true }),
                [0, 1, 2].map((i) => hop(top(i), top(i + 1), 0.4)),
                hop(top(3), v(3.3, 1.5, 1), 0.6),
                hop(top(3), v(3.3, 0.8, 2.7), 0.5, { dashed: true }),
            ],
        };
    },

    // An open frame built over a table, with the modules that reason about the table slotted into it.
    openrt2023: () => ({
        items: [
            table(0.2, 1.2, 3.6, 2.6, 4, 3),
            frame(0.2, 1.2, 4.8, 3.6, 2.4),
            [-1.3, 0.2, 1.7].flatMap((x, i) => [box(x, -0.6, 0.42, 0.42, 0.42, { y: 2.4, red: i === 1 }), line([v(x, 2.4, -0.6), v(x, 0.14, 0.3)], { dashed: true, faint: true })]),
        ],
    }),

    // A model holds its own answer up to three standards, as to a mirror, and takes back the judgment.
    'self-criticism2023': () => {
        const top = v(-1.7, 1.5, 0.9);
        const standards = [0.7, 1.3, 1.9].map((y) => v(2.3, y, 1.1));
        return {
            items: [
                box(-1.7, 0.9, 1.2, 1.2, 1.5),
                wall(2.3, -0.3, 2.3, 2.5, 2.5, { shade: 3.2 }),
                box(3.9, 0.9, 1.2, 1.2, 1.5, { ghost: true }),
                hop(top, standards[2], 0.7, { side: -0.6 }),
                hop(standards[0], top, 0.2, { side: 0.7, red: true }),
                standards.map((p, i) => dot(p, { red: i === 0, r: 0.1 })),
            ],
        };
    },

    // Examples made from a table flow into the model while it is being trained, and leave a layer of skill in it.
    reastap2022: () => {
        const path = arcPoints(v(-2.2, 0.14, 1.0), v(1.6, 1.05, 1.2), 1.1);
        return {
            items: [
                table(-2.7, 1.0, 2.6, 2.0, 3, 3),
                box(2.5, 1.2, 1.7, 1.7, 0.9),
                box(2.5, 1.2, 1.7, 1.7, 0.3, { y: 0.9, red: true }),
                box(2.5, 1.2, 1.7, 1.7, 1.1, { y: 1.2 }),
                line(path, { dashed: true, faint: true }),
                [5, 10, 15, 20].map((i) => tile(path[i][0], path[i][2], 0.42, 0.34, path[i][1])),
            ],
        };
    },

    // A table whose cells have been disturbed: some lifted out of place, one pushed aside, two swapped.
    robut2023: () => {
        const xs = [-1.9, -0.75, 0.4, 1.55];
        const zs = [-0.4, 0.75, 1.9, 3.05];
        const cell = (i: number, j: number): Item | Item[] => {
            const [x, z] = [xs[i], zs[j]];
            const raise = i === 1 && j === 1 ? 0.9 : i === 3 && j === 2 ? 0.5 : 0;
            if (raise) {
                return [
                    footprint(x, z, 1, 1),
                    ...rect(x, z, 1, 1, 0).map(([px, , pz]) => line([v(px, 0, pz), v(px, raise, pz)], { dashed: true, faint: true })),
                    box(x, z, 1, 1, 0.1, { y: raise, red: raise > 0.6 }),
                ];
            }
            if (i === 2 && j === 0) return [footprint(x, z, 1, 1), box(x + 0.45, z - 0.5, 1, 1, 0.1)];
            return box(x, z, 1, 1, 0.1);
        };
        return {
            items: [
                xs.flatMap((_, i) => zs.map((_, j) => cell(i, j))).flat(),
                hop(v(xs[0], 0.1, zs[3]), v(xs[2], 0.1, zs[3]), 0.7),
                hop(v(xs[2], 0.1, zs[3]), v(xs[0], 0.1, zs[3]), 0.3, { dashed: true }),
            ],
        };
    },
};
