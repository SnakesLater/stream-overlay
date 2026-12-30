// Wide-strip adaptation of ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
    name: 'maze', category: 'generative',
    note: 'a branching maze with a timed solution reveal',
    cols: 1, rows: 1, fps: 12, seconds: 40, halftone: true,
    ground: '#07141d', palette: ['#91e4d3'],
};
export const mazeTiming = { think: 20, reveal: 16, seconds: meta.seconds };
export const MW = 63, MH = 7;
const L = 1, R = 2, U = 4, D = 8;
function mulberry32(a) {
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// A perfect maze: all cells connected, one route between any two cells.
function carve(random) {
    const walls = new Uint8Array(MW * MH).fill(15);
    const seen = new Uint8Array(walls.length), parent = new Int16Array(walls.length).fill(-1);
    const stack = [0];
    seen[0] = 1;
    while (stack.length) {
        // Occasionally extend an earlier branch to avoid a single dominant corridor.
        const index = random() < 0.055 ? Math.floor(random() * stack.length) : stack.length - 1;
        const c = stack[index], x = c % MW, y = Math.floor(c / MW), choices = [];
        if (x > 0 && !seen[c - 1]) choices.push([c - 1, L, R]);
        if (x < MW - 1 && !seen[c + 1]) choices.push([c + 1, R, L]);
        if (y > 0 && !seen[c - MW]) choices.push([c - MW, U, D]);
        if (y < MH - 1 && !seen[c + MW]) choices.push([c + MW, D, U]);
        if (!choices.length) { stack.splice(index, 1); continue; }
        const [n, out, into] = choices[Math.floor(random() * choices.length)];
        walls[c] &= ~out;
        walls[n] &= ~into;
        parent[n] = c;
        seen[n] = 1;
        stack.push(n);
    }
    const way = [walls.length - 1];
    while (way.at(-1) !== 0) way.push(parent[way.at(-1)]);
    return { walls, way: way.reverse(), parent };
}

// Count forks with a false trail long enough to follow around multiple bends.
function convincingForks({ way, parent }) {
    const solution = new Set(way);
    const forks = new Set();
    for (let cell = 0; cell < parent.length; cell++) {
        let current = cell, distance = 0, bends = 0, previousDirection = 0;
        while (!solution.has(current)) {
            const next = parent[current];
            const direction = next - current;
            if (previousDirection && previousDirection !== direction) bends++;
            previousDirection = direction;
            current = next;
            distance++;
        }
        if (distance >= 9 && bends >= 3) forks.add(current);
    }
    return forks.size;
}

export function mazePlan(seed = 1009) {
    const random = mulberry32(seed);
    let best, bestScore = -1;
    for (let attempt = 0; attempt < 24; attempt++) {
        const candidate = carve(random);
        const { way } = candidate;
        // Reward junctions as well as backtracking along the correct route.
        // A long corridor by itself makes an easy puzzle.
        const backtracks = way.filter((cell, i) => i && cell === way[i-1]-1).length;
        const score = Math.min(10, convincingForks(candidate)) + Math.min(1, backtracks/12)
            + Math.min(1, way.length/145);
        if (score > bestScore) {
            best = candidate;
            bestScore = score;
        }
        if (score >= 12) break;
    }
    return { walls: best.walls, way: best.way };
}

const pitch = 26, left = 108, top = 12;
const right = left + MW*pitch, bottom = top + MH*pitch;
const mint = '#89d9cc', gold = '#ffbf63', white = '#f1f8ed';
const centre = n => [left + pitch*(n%MW+.5), top + pitch*(Math.floor(n/MW)+.5)];

export function mazeState(time, length) {
    const age = time % meta.seconds;
    const remaining = Math.max(0, mazeTiming.think-age);
    const progress = Math.min(1, Math.max(0, (age-mazeTiming.think)/mazeTiming.reveal));
    return { remaining: Math.ceil(remaining), steps: Math.floor(progress*(length+1)) };
}

function drawWalls(ctx, walls) {
    ctx.strokeStyle = mint;
    ctx.lineWidth = 3;
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (let i=0; i<walls.length; i++) {
        const x=left+pitch*(i%MW), y=top+pitch*Math.floor(i/MW);
        if (walls[i]&U) { ctx.moveTo(x,y); ctx.lineTo(x+pitch,y); }
        if (i && (walls[i]&L)) { ctx.moveTo(x,y); ctx.lineTo(x,y+pitch); }
    }
    ctx.moveTo(right,top);
    ctx.lineTo(right,bottom-pitch);
    ctx.moveTo(left,bottom);
    ctx.lineTo(right,bottom);
    ctx.stroke();
}

export default function maze({seed=1009}={}) {
    let visit = -1, plan, path;
    const frame = () => ' ';
    frame.paint = (ctx,w,h,time) => {
        const n = Math.floor(time/meta.seconds);
        if (visit!==n) {
            visit=n;
            plan=mazePlan((seed+n*7919)>>>0);
            path=[[left,top+pitch/2], ...plan.way.map(centre), [right,bottom-pitch/2]];
        }
        const {remaining,steps} = mazeState(time,plan.way.length);
        const done = steps===path.length-1;
        ctx.save();
        ctx.scale(w/1854,h/206);
        drawWalls(ctx,plan.walls);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 22px monospace';
        ctx.fillStyle = gold;
        ctx.fillText('START',42,26);
        ctx.fillStyle = done ? gold : white;
        ctx.fillText('EXIT',1811,182);
        ctx.font = 'bold 20px monospace';
        ctx.fillStyle = mint;
        ctx.fillText(remaining ? 'TRACE IN' : done ? 'SOLVED' : 'TRACING',52,102);
        if (remaining) {
            ctx.fillStyle=white;
            ctx.font='bold 36px monospace';
            ctx.fillText(remaining+'s',52,143);
        }
        // Checkered flag by the only exit.
        ctx.fillStyle=done ? gold : mint;
        ctx.fillRect(1790,82,4,65);
        for (let y=0; y<4; y++) for (let x=0; x<6; x++)
            if ((x+y)%2===0) ctx.fillRect(1794+8*x,82+8*y,8,8);

        ctx.lineCap='round';
        ctx.lineJoin='round';
        ctx.strokeStyle=gold;
        ctx.lineWidth=7;
        ctx.beginPath();
        ctx.moveTo(left-22,top+pitch/2);
        for (let i=0;i<=steps;i++) ctx.lineTo(...path[i]);
        if (done) ctx.lineTo(right+20,bottom-pitch/2);
        ctx.stroke();
        ctx.fillStyle=remaining ? gold : white;
        ctx.beginPath();
        ctx.arc(...path[steps],7,0,2*Math.PI);
        ctx.fill();
        ctx.restore();
    };
    return frame;
}
