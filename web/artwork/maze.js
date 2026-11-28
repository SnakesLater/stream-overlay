// Wide-strip adaptation of ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
    name: 'maze', category: 'generative',
    note: 'a small maze to ponder, then a slow cell-by-cell solution',
    cols: 113, rows: 9, fps: 12, seconds: 40,
};
export const mazeTiming = { think: 8, step: 0.32, seconds: meta.seconds };
const MW = 28, MH = 3;
const L = 1, R = 2, U = 4, D = 8;
const JOIN = [' ', '╴', '╶', '─', '╵', '┘', '└', '┴', '╷', '┐', '┌', '┬', '│', '┤', '├', '┼'];
const PATH = { [L | R]: '━', [U | D]: '┃', [R | D]: '┏', [L | D]: '┓', [R | U]: '┗', [L | U]: '┛' };
function mulberry32(a) {
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// A perfect maze: all cells connected, one route between any two cells.
export function mazePlan(seed = 1009) {
    const random = mulberry32(seed), walls = new Uint8Array(MW * MH).fill(15);
    const seen = new Uint8Array(walls.length), parent = new Int16Array(walls.length).fill(-1);
    const stack = [0];
    seen[0] = 1;
    while (stack.length) {
        const c = stack.at(-1), x = c % MW, y = Math.floor(c / MW), choices = [];
        if (x > 0 && !seen[c - 1]) choices.push([c - 1, L, R]);
        if (x < MW - 1 && !seen[c + 1]) choices.push([c + 1, R, L]);
        if (y > 0 && !seen[c - MW]) choices.push([c - MW, U, D]);
        if (y < MH - 1 && !seen[c + MW]) choices.push([c + MW, D, U]);
        if (!choices.length) { stack.pop(); continue; }
        const [n, out, into] = choices[Math.floor(random() * choices.length)];
        walls[c] &= ~out;
        walls[n] &= ~into;
        parent[n] = c;
        seen[n] = 1;
        stack.push(n);
    }
    const way = [walls.length - 1];
    while (way.at(-1) !== 0) way.push(parent[way.at(-1)]);
    return { walls, way: way.reverse() };
}

const centre = n => [2 + 2 * Math.floor(n / MW), 2 + 4 * (n % MW)];
function picture(seed) {
    const { walls, way } = mazePlan(seed), { cols, rows } = meta;
    const H = new Uint8Array((MH + 1) * MW).fill(1), V = new Uint8Array(MH * (MW + 1)).fill(1);
    for (let n = 0; n < walls.length; n++) {
        const x = n % MW, y = Math.floor(n / MW);
        H[n] = (walls[n] & U) ? 1 : 0;
        V[y * (MW + 1) + x] = (walls[n] & L) ? 1 : 0;
    }
    V[0] = V[MH * (MW + 1) - 1] = 0;
    const grid = Array.from({ length: rows }, () => Array(cols).fill(' '));
    for (let y = 0; y <= MH; y++) for (let x = 0; x <= MW; x++) {
        const arms = (x > 0 && H[y * MW + x - 1] ? L : 0) |
            (x < MW && H[y * MW + x] ? R : 0) |
            (y > 0 && V[(y - 1) * (MW + 1) + x] ? U : 0) |
            (y < MH && V[y * (MW + 1) + x] ? D : 0);
        grid[1 + 2 * y][4 * x] = JOIN[arms];
        if (x < MW && H[y * MW + x]) for (let s = 1; s < 4; s++) grid[1 + 2 * y][4 * x + s] = '─';
        if (y < MH && V[y * (MW + 1) + x]) grid[2 + 2 * y][4 * x] = '│';
    }
    [...'START →'].forEach((ch, x) => grid[0][x] = ch);
    [...'→ EXIT'].forEach((ch, x) => grid[rows - 1][cols - 6 + x] = ch);
    grid[2][0] = '▶'; grid[2 * MH][cols - 1] = '▷';
    // Cache geometry once; frames only stamp the growing path prefix.
    const points = [[2, 0], ...way.map(centre), [2 * MH, cols - 1]], route = [];
    for (let step = 1; step < points.length; step++) {
        const [r0, c0] = points[step - 1], [r1, c1] = points[step];
        const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0);
        for (let r = r0, c = c0; r !== r1 || c !== c1;) {
            r += dr; c += dc;
            route.push({ r, c, step: step - 1, dr, dc });
        }
    }
    route.forEach((point, i) => {
        const next = route[i + 1] ?? point;
        const into = point.dc > 0 ? L : point.dc < 0 ? R : point.dr > 0 ? U : D;
        const out = next.dc > 0 ? R : next.dc < 0 ? L : next.dr > 0 ? D : U;
        point.glyph = PATH[into | out] ?? '━';
    });
    return { grid, way, route };
}

export default function maze({ seed = 1009 } = {}) {
    let visit = -1, cached;
    return time => {
        const n = Math.floor(Math.max(0, time) / meta.seconds), age = Math.max(0, time) % meta.seconds;
        if (n !== visit) { cached = picture((seed + n * 7919) >>> 0); visit = n; }
        const grid = cached.grid.map(row => row.slice());
        if (age >= mazeTiming.think) {
            const step = Math.floor((age - mazeTiming.think) / mazeTiming.step);
            for (const point of cached.route) {
                if (point.step > step) break;
                grid[point.r][point.c] = point.glyph;
            }
            if (step < cached.way.length) {
                const [r, c] = centre(cached.way[step]);
                grid[r][c] = '●';
            } else grid[2 * MH][meta.cols - 1] = '▶';
        }
        return grid.map(row => row.join('')).join('\n');
    };
}
