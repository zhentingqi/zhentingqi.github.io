/**
 * The parts a paper's drawing is built from. A drawing is a small scene in space: solids,
 * flat sheets, lines and dots standing on or floating over a floor. This file has the pieces
 * and the geometry (where a point of the scene lands in the picture, which faces are seen and
 * how they are lit). How the scene is put on paper, as a pencil sketch, is in
 * components/PubFigure.tsx; the scenes themselves are in figure-scenes.ts.
 *
 * Axes: x runs to the right, y up, z away from the viewer. The floor is y = 0 and its grid
 * lines are one unit apart.
 */

export type P2 = [number, number];
export type V3 = [number, number, number];

/** The size of a drawing: the shape of a post's picture in the Blogs gallery. */
export const W = 240;
export const H = 126;

// ---------------------------------------------------------------------------------------------
// The pieces.
// ---------------------------------------------------------------------------------------------

export interface Look {
    /** Drawn in the accent color. Each scene has one such thing, or a few that belong together. */
    red?: boolean;
    /** Drawn with a broken line. */
    dashed?: boolean;
    /** Drawn lightly. */
    faint?: boolean;
    /** Drawn before the other things, as something they stand on. */
    under?: boolean;
    /** Drawn after the other things. */
    over?: boolean;
}

/** A closed body. Only the faces turned to the eye are drawn; it throws a shadow. */
export interface Solid extends Look {
    kind: 'solid';
    faces: V3[][];
    /** Only its edges, as a broken outline: something absent, removed or imagined. */
    ghost?: boolean;
    shadow?: boolean;
}

/** A flat piece seen from either side. */
export interface Sheet extends Look {
    kind: 'sheet';
    at: V3[];
    /** Hatched, the strokes this far apart. */
    shade?: number;
    /** Ruled into this many columns and rows, like a table. `at` must have four corners. */
    cells?: [number, number];
    /** Nothing behind it is hidden. */
    clear?: boolean;
    shadow?: boolean;
}

export interface Line extends Look {
    kind: 'line';
    through: V3[];
    /** Lying on the floor, under everything that stands on it. */
    floor?: boolean;
}

export interface Dot extends Look {
    kind: 'dot';
    at: V3;
    /** Its radius, in floor units. */
    r: number;
    /** A ring instead of a filled dot. */
    hollow?: boolean;
    /** Lying flat on the floor instead of hanging in the air. */
    flat?: boolean;
}

export type Item = Solid | Sheet | Line | Dot;

export interface Scene {
    items: (Item | Item[])[];
    /** Changes to where the scene is looked at from. */
    view?: Partial<ViewOptions>;
    /** Set to false for a scene that is meant to run past the edges of the picture. */
    fit?: boolean;
}

type Corner = [number, number];

/** A body with a flat top and bottom standing on `foot` (corners on the floor, x and z). */
function upright(foot: Corner[], h: number, y: number, look: Look & { ghost?: boolean; shadow?: boolean }): Solid {
    const low = foot.map(([x, z]): V3 => [x, y, z]);
    const high = foot.map(([x, z]): V3 => [x, y + h, z]);
    const sides = foot.map((_, i) => {
        const j = (i + 1) % foot.length;
        return [low[i], low[j], high[j], high[i]];
    });
    return { kind: 'solid', faces: [...sides, high], ...look };
}

type SolidLook = Look & { y?: number; ghost?: boolean; shadow?: boolean };

/** A box: the middle of its foot, its width (along x), depth (along z) and height. `y` lifts it off the floor. */
export function box(x: number, z: number, w: number, d: number, h: number, { y = 0, ...look }: SolidLook = {}): Solid {
    return upright(
        [
            [x - w / 2, z - d / 2],
            [x + w / 2, z - d / 2],
            [x + w / 2, z + d / 2],
            [x - w / 2, z + d / 2],
        ],
        h,
        y,
        look,
    );
}

/** An upright body with `n` equal sides, `r` from its middle to a corner. */
export function prism(x: number, z: number, r: number, n: number, h: number, { y = 0, ...look }: SolidLook = {}): Solid {
    const foot = Array.from({ length: n }, (_, i): Corner => {
        const angle = ((i + 0.5) / n) * Math.PI * 2;
        return [x + Math.cos(angle) * r, z + Math.sin(angle) * r];
    });
    return upright(foot, h, y, look);
}

/** A pyramid on a square foot `s` wide. */
export function pyramid(x: number, z: number, s: number, h: number, { y = 0, ...look }: SolidLook = {}): Solid {
    const foot: V3[] = [
        [x - s / 2, y, z - s / 2],
        [x + s / 2, y, z - s / 2],
        [x + s / 2, y, z + s / 2],
        [x - s / 2, y, z + s / 2],
    ];
    const tip: V3 = [x, y + h, z];
    return { kind: 'solid', faces: foot.map((p, i) => [p, foot[(i + 1) % 4], tip]), ...look };
}

type SheetLook = Look & { shade?: number; cells?: [number, number]; clear?: boolean; shadow?: boolean };

export const sheet = (at: V3[], look: SheetLook = {}): Sheet => ({ kind: 'sheet', at, ...look });

/** A level sheet: its middle, width, depth and height above the floor. */
export const tile = (x: number, z: number, w: number, d: number, y: number, look: SheetLook = {}): Sheet =>
    sheet(
        [
            [x - w / 2, y, z - d / 2],
            [x + w / 2, y, z - d / 2],
            [x + w / 2, y, z + d / 2],
            [x - w / 2, y, z + d / 2],
        ],
        look,
    );

/** An upright sheet standing on the floor line from (x0, z0) to (x1, z1). */
export const wall = (x0: number, z0: number, x1: number, z1: number, h: number, look: SheetLook & { y?: number } = {}): Sheet => {
    const { y = 0, ...rest } = look;
    return sheet(
        [
            [x0, y, z0],
            [x1, y, z1],
            [x1, y + h, z1],
            [x0, y + h, z0],
        ],
        rest,
    );
};

type LineLook = Look & { floor?: boolean };

export const line = (through: V3[], look: LineLook = {}): Line => ({ kind: 'line', through, ...look });

/** A closed line. */
export const loop = (through: V3[], look: LineLook = {}): Line => line([...through, through[0]], look);

const between = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * The path of something thrown from one point to another. It rises `lift` above the straight
 * line (a negative lift makes it hang like a string) and bows `side` away from it along z.
 */
export function arcPoints(from: V3, to: V3, lift: number, side = 0, steps = 24): V3[] {
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const [x, y, z] = between(from, to, t);
        const bulge = 4 * t * (1 - t);
        return [x, y + lift * bulge, z + side * bulge] as V3;
    });
}

export const hop = (from: V3, to: V3, lift: number, look: LineLook & { side?: number } = {}): Line => {
    const { side = 0, ...rest } = look;
    return line(arcPoints(from, to, lift, side), rest);
};

type DotLook = Look & { r?: number; hollow?: boolean };

export const dot = (at: V3, { r = 0.09, ...look }: DotLook = {}): Dot => ({ kind: 'dot', at, r, ...look });

/** A dot lying on the floor. */
export const mark = (x: number, z: number, { r = 0.13, ...look }: DotLook = {}): Dot => ({ kind: 'dot', at: [x, 0, z], r, flat: true, ...look });

/** The outline of a square on the floor: where something stood, or may not leave. */
export const footprint = (x: number, z: number, w: number, d: number, look: LineLook = {}): Line =>
    loop(
        [
            [x - w / 2, 0, z - d / 2],
            [x + w / 2, 0, z - d / 2],
            [x + w / 2, 0, z + d / 2],
            [x - w / 2, 0, z + d / 2],
        ],
        { dashed: true, floor: true, ...look },
    );

/** The twelve edges of a box and nothing else: an open frame. */
export function frame(x: number, z: number, w: number, d: number, h: number, look: LineLook & { y?: number } = {}): Line[] {
    const { y = 0, ...rest } = look;
    const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    const ring = (at: number): V3[] => [
        [x0, at, z0],
        [x1, at, z0],
        [x1, at, z1],
        [x0, at, z1],
    ];
    const low = ring(y);
    const high = ring(y + h);
    return [...low.map((p, i) => line([p, low[(i + 1) % 4]], rest)), ...high.map((p, i) => line([p, high[(i + 1) % 4]], rest)), ...low.map((p, i) => line([p, high[i]], rest))];
}

/** A table lying on the floor: a thin slab ruled into cells. */
export function table(x: number, z: number, w: number, d: number, cols: number, rows: number, h = 0.14): Item[] {
    return [box(x, z, w, d, h, { under: true }), tile(x, z, w, d, h, { cells: [cols, rows], clear: true, under: true })];
}

// ---------------------------------------------------------------------------------------------
// The view: where the scene is looked at from.
// ---------------------------------------------------------------------------------------------

export interface ViewOptions {
    /** How far the scene is turned about the vertical, in radians. */
    yaw: number;
    /** How steeply it is looked down on, in radians. */
    pitch: number;
    /** How far away the eye is. Smaller means stronger perspective. */
    dist: number;
    /** Zoom. */
    focal: number;
    /** The point of the scene that lands in the middle of the picture. */
    look: V3;
    /** Where the fog starts and where it is thickest, as distances from the eye. */
    fog: [number, number];
    /** The direction the light travels in. */
    light: V3;
    /** Moves the whole picture sideways and down, in the picture's own units. */
    shift?: P2;
}

export const DEFAULT_VIEW: ViewOptions = {
    yaw: 0.6,
    pitch: 0.5,
    dist: 11.5,
    focal: 205,
    look: [0.35, 1.0, 0.7],
    fog: [10.5, 21],
    light: [0.62, -1, -0.34],
};

export function makeView({ yaw, pitch, dist, focal, look, fog, light, shift = [0, 0] }: ViewOptions) {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    /** Turns a direction of the scene into the eye's own axes: right, up, away. */
    const turn = ([x, y, z]: V3): V3 => {
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        return [x1, y * cp + z1 * sp, z1 * cp - y * sp];
    };
    const eye = (p: V3): V3 => {
        const [x, y, z] = turn([p[0] - look[0], p[1] - look[1], p[2] - look[2]]);
        return [x, y, z + dist];
    };
    const flat = ([x, y, d]: V3): P2 => [W / 2 + shift[0] + (focal * x) / d, H / 2 + shift[1] - (focal * y) / d];
    const length = Math.hypot(...light);
    const towardLight: V3 = [-light[0] / length, -light[1] / length, -light[2] / length];
    return {
        turn,
        eye,
        flat,
        focal,
        towardLight,
        /** Where a point of the scene lands in the picture. */
        at: (p: V3) => flat(eye(p)),
        /** How far a point is from the eye. */
        depth: (p: V3) => eye(p)[2],
        /** How much the fog hides a point, from 0 to 1. */
        haze: (p: V3) => Math.min(1, Math.max(0, (eye(p)[2] - fog[0]) / (fog[1] - fog[0]))),
        /** Where the shadow of a point falls on the floor. */
        shadow: ([x, y, z]: V3): V3 => [x - (light[0] / light[1]) * y, 0, z - (light[2] / light[1]) * y],
    };
}

export type View = ReturnType<typeof makeView>;

// ---------------------------------------------------------------------------------------------
// Geometry.
// ---------------------------------------------------------------------------------------------

export const middle = (list: V3[]): V3 => {
    const sum = list.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]);
    return [sum[0] / list.length, sum[1] / list.length, sum[2] / list.length];
};

/** The direction a face looks in, pointing away from `inside`. */
function facing(face: V3[], inside: V3): V3 {
    const [a, b, c] = face;
    const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    const out = (a[0] - inside[0]) * n[0] + (a[1] - inside[1]) * n[1] + (a[2] - inside[2]) * n[2] >= 0 ? 1 : -1;
    return [(n[0] * out) / length, (n[1] * out) / length, (n[2] * out) / length];
}

/** The faces of a solid that are turned to the eye, each with how far it faces the light (0 to 1). */
export function visibleFaces(view: View, solid: Solid): { at: P2[]; lit: number }[] {
    const inside = middle(solid.faces.flat());
    return solid.faces.flatMap((face) => {
        const normal = facing(face, inside);
        const center = view.eye(middle(face));
        const toward = view.turn(normal);
        if (toward[0] * center[0] + toward[1] * center[1] + toward[2] * center[2] >= 0) return [];
        const lit = Math.max(0, normal[0] * view.towardLight[0] + normal[1] * view.towardLight[1] + normal[2] * view.towardLight[2]);
        return [{ at: face.map(view.at), lit }];
    });
}

/** Every point of a thing. */
export function pointsOf(item: Item): V3[] {
    switch (item.kind) {
        case 'solid':
            return item.faces.flat();
        case 'sheet':
            return item.at;
        case 'line':
            return item.through;
        case 'dot':
            return [item.at];
    }
}

/**
 * The view that shows a whole scene as large as the picture allows: the scene is looked at as
 * asked, then zoomed and moved so that it fills the picture up to its margins.
 */
export function fitView(options: ViewOptions, items: Item[]): View {
    const first = makeView(options);
    const seen = items.flatMap(pointsOf).map(first.at);
    if (!seen.length) return first;
    const [left, right] = [Math.min(...seen.map((p) => p[0])), Math.max(...seen.map((p) => p[0]))];
    const [top, bottom] = [Math.min(...seen.map((p) => p[1])), Math.max(...seen.map((p) => p[1]))];
    const [side, above, below] = [16, 15, 11];
    const zoom = Math.min(1.5, Math.max(0.7, Math.min((W - 2 * side) / (right - left || 1), (H - above - below) / (bottom - top || 1))));
    // Zooming keeps the middle of the picture where it is, so the scene is moved back to the middle after.
    const target: P2 = [W / 2, above + (H - above - below) / 2];
    const moved: P2 = [W / 2 + ((left + right) / 2 - W / 2) * zoom, H / 2 + ((top + bottom) / 2 - H / 2) * zoom];
    return makeView({ ...options, focal: options.focal * zoom, shift: [target[0] - moved[0], target[1] - moved[1]] });
}

/** The outline around a set of points (their convex hull). */
export function outline(list: P2[]): P2[] {
    const sorted = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (source: P2[]) => {
        const hull: P2[] = [];
        for (const p of source) {
            while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
            hull.push(p);
        }
        return hull.slice(0, -1);
    };
    return [...half(sorted), ...half(sorted.reverse())];
}

/** The outline of the shadow that a set of points throws on the floor. */
export const shadowOf = (view: View, list: V3[]): P2[] => outline(list.map((p) => view.at(view.shadow(p))));

/** The part of a straight line that is in front of the eye, or nothing if it is all behind. */
function visibleLine(view: View, from: V3, to: V3, near = 1.5): [P2, P2] | null {
    let a = view.eye(from);
    let b = view.eye(to);
    if (a[2] < near && b[2] < near) return null;
    if (a[2] < near) a = between(b, a, (b[2] - near) / (b[2] - a[2]));
    else if (b[2] < near) b = between(a, b, (a[2] - near) / (a[2] - b[2]));
    return [view.flat(a), view.flat(b)];
}

/** The part of a line of the picture that is inside its edges (with a little to spare), or nothing. */
function insidePicture([a, b]: [P2, P2], spare = 4): [P2, P2] | null {
    let [from, to] = [0, 1];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    // For each edge: how far the line moves toward it, and how far its start is from it.
    for (const [move, room] of [
        [-dx, a[0] + spare],
        [dx, W + spare - a[0]],
        [-dy, a[1] + spare],
        [dy, H + spare - a[1]],
    ]) {
        if (move === 0) {
            if (room < 0) return null;
        } else if (move < 0) from = Math.max(from, room / move);
        else to = Math.min(to, room / move);
    }
    if (from >= to) return null;
    return [
        [a[0] + dx * from, a[1] + dy * from],
        [a[0] + dx * to, a[1] + dy * to],
    ];
}

/** The lines of the square grid on the floor, running off into the distance. */
export function gridLines(view: View, reach = 16): [P2, P2][] {
    const lines: [P2, P2][] = [];
    for (let k = -reach; k <= reach; k++) {
        for (const [from, to] of [
            [[k, 0, -reach], [k, 0, reach]],
            [[-reach, 0, k], [reach, 0, k]],
        ] as [V3, V3][]) {
            const seen = visibleLine(view, from, to);
            const kept = seen && insidePicture(seen);
            if (kept) lines.push(kept);
        }
    }
    return lines;
}

/** A circle lying on the floor, as it lands in the picture. */
export function floorRing(view: View, x: number, z: number, r: number, sides = 14): P2[] {
    return Array.from({ length: sides }, (_, i) => {
        const angle = (i / sides) * Math.PI * 2;
        return view.at([x + Math.cos(angle) * r, 0, z + Math.sin(angle) * r]);
    });
}
