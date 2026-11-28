// Wide-strip adaptation of ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
    name: "aurora",
    category: "nature",
    note: "an aurora curtain above snowy mountains, spruce and an icy lake",
    cols: 320,
    rows: 28,
    fps: 20,
};
// Dim to bright, in upright strokes. The curtain is light, not shade, so on
// paper it keeps the ramp and prints as a negative, like the stars.
const RAMP = " .:!|I";
const TAU = Math.PI * 2;
const HEM = 14; // the row the hem ripples about
const RIDGE = 22; // extra mountain-face rows beneath the expanded curtain
const WATER = 24; // a thin icy shore, then four rows of open water
const mulberry32 = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, y) => {
    let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export default function aurora() {
    const { cols, rows } = meta;
    const rand = mulberry32(5);
    // The treeline: spruces in stepped quarter blocks, a tier of branches
    // every two rows, each standing apart with sky between, on a low ridge.
    const land = new Array(cols * rows).fill(null);
    // Static ridges sit behind the foreground spruces. Snow follows the lit
    // shoulders; broken hatching gives the rock faces depth without animating
    // the terrain or adding work to the curtain's frame loop.
    const peaks = [[0, 16], [27, 13], [51, 16], [83, 11], [113, 16],
        [142, 12], [173, 17], [206, 12], [233, 15], [266, 10], [296, 15], [319, 13]].map(([x, y]) => [x, y + 2]);
    for (let p = 1; p < peaks.length; p++) {
        const [ax, ay] = peaks[p - 1], [bx, by] = peaks[p];
        for (let x = ax; x <= bx; x++) {
            const ridge = ay + (by - ay) * (x - ax) / (bx - ax);
            const top = Math.round(ridge);
            for (let y = top; y < RIDGE; y++) {
                const grain = hash(x, y);
                land[x + y * cols] = y === top ? (by < ay ? '╱' : '╲')
                    : y === top + 1 ? (grain > 0.18 ? '▀' : '^')
                    : (x + y * 3) % 11 < 2 ? (by < ay ? '/' : '\\')
                    : grain > 0.72 ? ':' : grain > 0.35 ? '.' : ' ';
            }
        }
    }
    for (let c = 0; c < cols; c++) {
        land[c + RIDGE * cols] = Math.sin(c * 0.13 + 1) > 0.3 ? "█" : "▄";
        land[c + (WATER - 1) * cols] = c % 17 < 3 ? '─' : '_';
    }
    for (let x = 1 + Math.floor(rand() * 2); x < cols - 1;) {
        const tall = 2 + Math.floor(rand() * 2.2 + rand() * rand() * 2.5); // 2 to 5 rows
        for (let k = 0; k < tall; k++) {
            const r = RIDGE - tall + k, half = 1 + (k >> 1);
            for (let c = x - half + 1; c <= x + half; c++) {
                if (c < 0 || c >= cols)
                    continue;
                const left = c === x - half + 1, right = c === x + half;
                land[c + r * cols] = left ? (k & 1 ? "▟" : "▗") : right ? (k & 1 ? "▙" : "▖") : "█";
            }
        }
        for (let c = x - (tall >> 1); c <= x + 1 + (tall >> 1); c++)
            if (c >= 0 && c < cols)
                land[c + RIDGE * cols] = "█";
        x += 2 + 2 * (tall >> 1) + 1 + Math.floor(rand() * 3);
    }
    // Stars, a few of them bright, each twinkling on its own beat.
    const stars = [];
    while (stars.length < 120) {
        const c = Math.floor(rand() * cols), r = Math.floor(rand() * rand() * (HEM + 2));
        stars.push({ k: c + r * cols, bright: rand() < 0.2, rate: 0.3 + rand() * 1.1, ph: rand() * TAU });
    }
    const field = new Float32Array(cols * rows);
    const out = new Array(cols * rows);
    const waterGrain = Float32Array.from({ length: (rows - WATER) * cols }, (_, k) => hash(k % cols, 90 + Math.floor(k / cols)));
    return (t) => {
        field.fill(0);
        for (let c = 0; c < cols; c++) {
            const x = c + 0.5;
            // The hem: a slow fold and a quicker ripple running along it.
            const y0 = HEM + 1.2 * Math.sin(x * 0.12 + t * 0.35) + 0.55 * Math.sin(x * 0.31 - t * 0.7 + 1);
            const slope = 1.2 * 0.12 * Math.cos(x * 0.12 + t * 0.35) + 0.55 * 0.31 * Math.cos(x * 0.31 - t * 0.7 + 1);
            // Light surges along the curtain but never leaves it, and gathers
            // where a fold is seen edge on.
            const lit = (0.62 + 0.4 * ease(noise(x * 0.07 - t * 0.25, 3.3))) * (1 + 0.9 * Math.min(1, Math.abs(slope) * 2));
            // Streaks stand on the hem, sliding along it, each fading as it rises.
            const ray = ease(Math.min(1, Math.max(0, (noise(x * 0.9 - t * 1.4, 7 + t * 0.3) - 0.3) / 0.45)));
            const height = 1.5 + 6.5 * ray * (0.6 + 0.6 * noise(x * 0.12 + t * 0.15, 11));
            for (let r = 0; r < WATER; r++) {
                const d = y0 - (r + 0.5); // rows above the hem
                // A bright hem, the streaks above it, and below it a glow that
                // settles on the treetops, striped like the streaks.
                const hem = Math.exp(-((Math.max(0, Math.abs(d) - 0.5) / (d > 0 ? 0.6 : 0.35)) ** 2));
                const v = Math.max(hem, d >= 0 ? (0.3 + 0.7 * ray) * Math.max(0, 1 - d / height) ** 1.4 : Math.exp(d / 1.5) * (0.4 + 0.4 * ray));
                field[c + r * cols] = lit * v;
            }
        }
        for (let k = 0; k < cols * rows; k++) {
            const b = field[k] - 0.12;
            out[k] = land[k] ?? (b > 0 ? RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(b * 5))] : " ");
        }
        for (const s of stars) {
            if (out[s.k] !== " ")
                continue;
            const tw = Math.sin(t * s.rate * TAU + s.ph);
            out[s.k] = s.bright ? (tw > 0.3 ? "+" : "*") : tw > -0.6 ? "." : " ";
        }
        // Reflect the existing curtain field on the same clock; small ripples
        // break the light into horizontal strokes without another simulation.
        for (let depth = 0; depth < rows - WATER; depth++) {
            const sky = Math.round(HEM - depth * 1.4);
            const shift = Math.round(Math.sin(t * 0.5 + depth) * (depth + 1));
            for (let c = 0; c < cols; c++) {
                const source = sky * cols + Math.max(0, Math.min(cols - 1, c + shift));
                const light = land[source] === null ? field[source] / (1 + depth * 0.3) : 0;
                const ripple = Math.sin(c * 0.19 - t * 0.7 + depth * 1.7);
                out[(WATER + depth) * cols + c] = light > 0.38 && ripple > 0.25 ? '─'
                    : light > 0.15 ? (ripple > 0.2 ? '-' : '.')
                    : waterGrain[depth * cols + c] > 0.94 ? '·' : ' ';
            }
        }
        const lines = [];
        for (let r = 0; r < rows; r++)
            lines.push(out.slice(r * cols, (r + 1) * cols).join(""));
        return lines.join("\n");
    };
}
