// Wide-strip adaptation of ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
    name: "train",
    category: "objects",
    note: "a steam train crossing on its track, smoke puffing behind",
    cols: 416,
    rows: 28,
    fps: 15,
};
// The train side on as blocks of [top row, left column, lines]. Spaces are see-through.
const S = String.raw;
const PARTS = [
    [14, 0, [
            S ` ________________ `,
            S `/________________\ `,
            S `| __  __  __  __ | `,
            S `||  ||  ||  ||  || `,
            S `||__||__||__||__|| `,
            S `|________________|=`,
            S ` |=|=|      |=|=|  `,
        ]],
    [15, 19, [
            S `  _.-^^^^-._  `,
            S ` |^^^^^^^^^^| `,
            S ` |          | `,
            S ` |          | `,
            S ` |__________|=`,
            S `  |=|=||=|=|  `,
        ]],
    [9, 33, [
            S `                           _____ `,
            S `                           \   / `,
            S ` _________      .-.  _      | |  `,
            S ` \_______/_____/   \| |_____| |__[]`,
            S `  | ___ |  ||      ||      ||    \ `,
            S `  ||   ||  ||      ||      ||     )`,
            S `  ||___||  ||      ||      ||     )`,
            S `  |     |__||______||______||____/ `,
            S `  |_____|=========================[]`,
            S `  | |                             |\ `,
            S `  |_|                       ____  |\\ `,
            S `                           |____| |\\\ `,
            S `                                  | \\\ `,
            S `                                  |__\\\ `,
        ]],
];
const LEN = 73; // the train's length, rear buffer to the tip of the cowcatcher
const RAIL = 23;
const SPEED = 26; // columns a second
const DRIVE = [42, 52]; // the coupled wheels' centre columns
const SMALL = [3, 6, 12, 15, 22, 25, 28, 31]; // the small wheels' columns
const CROSS = 58; // where the main rod meets the crosshead, mid stroke
const CYL = 60; // the back of the cylinder
const STACK = 62; // the chimney's column
const RIM = 2.5; // the driving wheels' radius, in rows
const LIFE = 5.5; // seconds the smoke lasts
const WIND = 2.4; // columns a second it drifts back
const SMOKE = " .:-=+*"; // thin to thick
// A driving wheel: the rim, then the spokes square on and an eighth of a turn on.
const WHEEL = [S `  .---.  `, S ` /     \ `, S `|  (o)  |`, S ` \     / `, S `  '---'  `];
const SPOKES = [[S `    |    `, S ` --   -- `, S `    |    `], [S `   \ /   `, S `         `, S `   / \   `]];
const hash = (x, y) => {
    let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
export default function train() {
    const { cols, rows } = meta;
    const SPAN = cols + LEN + 1; // a lap: in from the left, across and out
    const X0 = LEN - 16; // at t = 0 the engine and tender are in, the coach coming
    const out = new Array(cols * rows);
    const put = (r, c, ch) => {
        if (r >= 0 && r < rows && c >= 0 && c < cols)
            out[r * cols + c] = ch;
    };
    const text = (r, c, s) => [...s].forEach((ch, i) => ch !== " " && put(r, c + i, ch));
    const left = (t) => Math.floor((((X0 + SPEED * t) % SPAN) + SPAN) % SPAN) - LEN; // the train's left edge
    const OMEGA = SPEED / (2 * RIM); // radians a second the wheels turn
    const BEAT = Math.PI / 2 / OMEGA; // four beats to a turn
    // The track and the ballast under it, which never move.
    const track = [];
    for (let c = 0; c < cols; c++) {
        track.push([RAIL, c, "="], [RAIL + 1, c, c % 3 ? "_" : "|"]);
        const h = hash(c, 5);
        track.push([RAIL + 2, c, h < 0.16 ? ":" : h < 0.34 ? "," : h < 0.44 ? "'" : h < 0.7 ? "." : " "]);
    }
    // Depth layers share one continuous skyline. Keep the track and engine
    // in the foreground, with the open valley behind the drifting smoke.
    const valley = new Array(cols * rows).fill(" ");
    const ink = new Uint8Array(cols * rows).fill(2);
    const mark = (x, y, text, tint = 2) => {
        for (const ch of text) {
            if (x >= 0 && x < cols && y >= 0 && y < RAIL) {
                valley[y*cols+x] = ch;
                ink[y*cols+x] = tint;
            }
            x++;
        }
    };
    for (let x=0; x<cols; x++) {
        const y = Math.round(10 + 2.5*Math.sin(x*.06) + 2*Math.sin(x*.14) + Math.sin(x*.35));
        mark(x, y, "_.-_"[x%4]);
        if (hash(x,11)>.65) mark(x, Math.floor(hash(x,10)*7), hash(x,5)>.95 ? "+" : "·", 0);
        for (let r=y+1; r<RAIL; r++)
            if (hash(x,r)>.86) mark(x,r,r>16 ? ":" : "·");
    }
    for (let x=2; x<cols; x+=5+Math.floor(hash(x,12)*5)) {
        const h=2+Math.floor(hash(x,8)*4);
        for (let r=0;r<h;r++) {
            const w=Math.floor(r*.74);
            mark(x-w-1,RAIL-h+r-2,"/"+":".repeat(2*w+1)+"\\");
        }
        mark(x,RAIL-2,"|"); mark(x,RAIL-1,"|");
    }
    for (const x of [80,192,323,391]) {
        for(let y=14;y<RAIL;y++) mark(x,y,"|");
        mark(x-2,14,"--+--"); mark(x-1,15,"[o]",1);
    }
    // A passing station, with a ticket office, an overhanging platform
    // roof and lit fanlights. Reappears exactly when the train clears it.
    const station = [
        "          __/\\__          ____      ",
        "         /  /\\  \\________|__|___    ",
        "  ______/__/  \\__\\______________\\_  ",
        " /__________()___________________\\ ",
        "   |   ||           ||    ||   |   ",
        "   |   || [] []  _  || [] ||   |   ",
        "   |   || [] [] | | || [] ||   |   ",
        "   |___||_______|_|_||____||___|   ",
        "==================================",
    ];
    station.forEach((line,i)=>mark(247,RAIL-station.length+i,line,0));
    for(const x of [257,260,270]) mark(x,RAIL-4,"▀▀",1);
    const dens = new Float32Array(cols * rows);
    return (t, {color}={}) => {
        out.fill(" ");
        const ox = left(t);
        // Smoke: let go from the stack, left where it was let go, rising, swelling
        // and thinning as it drifts back on the wind.
        dens.fill(0);
        for (let k = Math.ceil((t - LIFE) / BEAT); k * BEAT <= t; k++) {
            const age = t - k * BEAT, u = age / LIFE;
            const x = left(k * BEAT) + STACK - WIND * age + 0.8 * Math.sin(k * 1.7);
            const y = 8.4 - 7.2 * (1 - Math.exp(-age / 2)) + 0.5 * Math.sin(k * 2.9);
            const rad = 1.5 + 0.75 * age ** 0.8, w = (1 - u) ** 1.2;
            for (let r = Math.floor(y - rad); r <= y + rad; r++)
                for (let c = Math.floor(x - 2 * rad); c <= x + 2 * rad; c++) {
                    if (r < 0 || r >= rows || c < 0 || c >= cols)
                        continue;
                    const dx = (c + 0.5 - x) / 2 / rad, dy = (r + 0.5 - y) / rad, q = dx * dx + dy * dy;
                    if (q >= 1)
                        continue;
                    // Lit from above, so each billow keeps its round top where it overlaps the last.
                    const v = w * Math.sqrt(1 - q) * (0.6 - 0.4 * dy - 0.1 * dx);
                    const j = r * cols + c;
                    if (v > dens[j])
                        dens[j] = v;
                }
        }
        for (let k = 0; k < cols * rows; k++) {
            const v = dens[k];
            if (v > 0.08)
                out[k] = SMOKE[Math.min(SMOKE.length - 1, Math.ceil(v * 7))];
        }
        for (const [r, c, ch] of track)
            put(r, c, ch);
        for (const [r0, c0, lines] of PARTS)
            lines.forEach((s, i) => text(r0 + i, ox + c0, s));
        // The wheels turn as far as they roll.
        const a = OMEGA * t;
        const eighth = Math.floor(a / (Math.PI / 4)) % 2;
        for (const c of DRIVE) {
            WHEEL.forEach((s, i) => text(RAIL - 5 + i, ox + c - 4, s));
            SPOKES[eighth].forEach((s, i) => text(RAIL - 4 + i, ox + c - 4, s));
        }
        const roll = Math.floor((SPEED * t) / 1.4) % 2;
        for (const c of SMALL) {
            text(RAIL - 2, ox + c - 1, ".-.");
            text(RAIL - 1, ox + c - 1, roll ? "(+)" : "(x)");
        }
        // The crank pins go round together with the rod between them, and the main
        // rod runs on to the crosshead. Rods pass behind the rims and the hubs.
        const hub = RAIL - 3, dr = -Math.round(1.2 * Math.sin(a));
        const dc = Math.round((dr ? 2.4 : 3) * Math.cos(a)), pr = hub + dr;
        const free = (r, c) => DRIVE.every((d) => Math.abs(c - d) !== (r === hub ? 4 : 3) && (r !== hub || Math.abs(c - d) > 1));
        for (let c = DRIVE[0] + dc; c <= DRIVE[1] + dc; c++)
            if (free(pr, c))
                put(pr, ox + c, c === DRIVE[0] + dc || c === DRIVE[1] + dc ? "o" : "=");
        const x0 = DRIVE[1] + dc, xh = CROSS + Math.round(Math.cos(a));
        for (let c = x0 + 1; c < xh; c++) {
            const r = Math.round(pr + ((hub - pr) * (c - x0)) / (xh - x0));
            if (free(r, c))
                put(r, ox + c, r === pr ? "=" : "-");
        }
        put(hub, ox + xh, "#");
        for (let c = xh + 1; c < CYL; c++)
            put(hub, ox + c, "=");
        // Mask the distant linework behind the carriage windows and the
        // boiler. The surrounding sky and gaps behind the smoke stay open.
        for (let k=0; k<out.length; k++) {
            const dx=k%cols-ox, y=Math.floor(k/cols);
            const covered=dx>=0 && dx<LEN && y<RAIL && y>=(dx<33?14:12);
            if (out[k]===" " && !covered) {
                out[k]=valley[k];
                if (color) color[k]=ink[k];
            } else if (color) color[k]=y>RAIL ? 2 : y===RAIL || y<11 ? 0 : 1;
        }
        for (const x of [2,6,10,14,37,38,39]) put(x<20 ? 17 : 14,ox+x,"▀");
        const lines = [];
        for (let r = 0; r < rows; r++)
            lines.push(out.slice(r * cols, (r + 1) * cols).join(""));
        return lines.join("\n");
    };
}
