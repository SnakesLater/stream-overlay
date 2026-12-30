(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // web/artwork/scene-ink.js
  var clear = /* @__PURE__ */ new Set([
    "dna helix",
    "three-body",
    "wind",
    "snake",
    "starlings",
    "hilbert curve",
    "pendulum wave",
    "bouncing balls",
    "voronoi"
  ]);
  var dim = /* @__PURE__ */ new Set(["train", "skyline", "lighthouse", "aurora", "synthwave", "woodland watch"]);
  var lights = {
    "snow train": [13, 16],
    // panes and their warm spill
    "edge orbit": [15, 18],
    // atmospheric rim
    "night highway": [26, 28],
    // roadside signs
    "prism city": [14, 15],
    // window and rail lights
    "aurora fjord": [6, 15],
    // curtains and the water below
    "storm plains": [37, 39],
    // lightning
    "desert night": [32, 35],
    // violet band of the Milky Way
    "varanasi ghats": [8, 15]
    // afterglow and reflections
  };
  var channels = (hex14) => [1, 3, 5].map((i) => parseInt(hex14.slice(i, i + 2), 16));
  var hex = (triplet) => "#" + triplet.map((n) => Math.min(255, Math.round(n)).toString(16).padStart(2, "0")).join("");
  function visitInks({ seed = 0, inks = [] } = {}) {
    const choices = inks.filter((s) => /^#[a-f0-9]{6}$/i.test(s) && Math.max(...channels(s)) >= 150);
    if (choices.length < 2) choices.push("#69f1da", "#ffc379", "#dc98ff", "#77ceff");
    const bright = (color) => hex(channels(color).map((v) => 74 + v * 0.71));
    return [bright(choices[seed % choices.length]), bright(choices[(seed + 1) % choices.length])];
  }
  function sceneForVisit(scene4, options) {
    const { meta: meta50 } = scene4, { name } = meta50;
    const range2 = lights[name];
    if (!range2 && !clear.has(name) && !dim.has(name)) return scene4;
    const [primary, accent] = visitInks(options);
    if (range2) {
      if (!options?.seed) return scene4;
      const tint2 = channels(primary);
      const palette2 = meta50.palette.map((ink, i) => {
        if (i < range2[0] || i > range2[1]) return ink;
        const rgb3 = channels(ink), level = Math.max(...rgb3) / Math.max(...tint2);
        return hex(rgb3.map((v, k) => 0.43 * v + 0.57 * level * tint2[k]));
      });
      return { ...scene4, meta: { ...meta50, palette: palette2 } };
    }
    const layered = ["train", "lighthouse", "skyline", "synthwave"].includes(name);
    const palette = name === "woodland watch" ? meta50.palette.map((v, i) => i === 0 ? primary : i === 6 ? accent : v) : layered ? [primary, accent, hex(channels(primary).map((value) => value * 0.7))] : [primary, accent];
    return {
      ...scene4,
      meta: { ...meta50, palette, ground: null, backing: dim.has(name) ? "#06131aca" : "" },
      default(settings) {
        const frame = scene4.default(settings);
        if (layered || name === "woodland watch") return frame;
        return (time, env) => {
          const text = frame(time, env);
          if (env?.color) {
            let i = 0;
            for (const ch of text) if (ch !== "\n") env.color[i++] = "\u25CF\u2022\u2726*@#\u2588".includes(ch) ? 1 : 0;
          }
          return text;
        };
      }
    };
  }

  // web/artwork/woodland-watch.js
  var woodland_watch_exports = {};
  __export(woodland_watch_exports, {
    default: () => woodlandWatch,
    meta: () => meta5
  });

  // node_modules/ascii.rest/dist/pieces/fox.js
  var meta = {
    name: "fox",
    category: "creatures",
    note: "a fox asleep on its tail, breathing, peeking now and then",
    cols: 47,
    rows: 16,
    fps: 10
  };
  var FOX = [
    "           /\\          /\\",
    "          /  \\        /  \\",
    "         /    `.____.'    \\",
    "        /                  \\",
    "       ;    `-'      `-'    ;",
    "        `.     \\    /     .'`-.._",
    "     _.-' `-.   \\../   .-'       ``-._",
    "  .-'        `-. \\/ .-'               `.",
    " /   _..--''``-.`--'.-''``--..__        \\",
    "|  .'   ,                       ``-.     |",
    "| (    (                            `.   |",
    "|  `.   `.                            \\  |",
    " \\   `-..__                            \\ |",
    "  `-..__   ``---...______________...----'"
  ];
  var OX = 2;
  var OY = 1;
  var LOOP = 12;
  var BREATH = 4;
  var SWELL = [[7, 38, "`-."], [8, 40, " \\"], [9, 41, " |"], [10, 41, " |"], [11, 41, " |"], [12, 41, " |"], [13, 40, "-'"]];
  var EYE = [4, 21];
  var PEEK = [
    [2.2, 2.5, "`o'", 0],
    [2.5, 3, "(o)", 0],
    [3, 3.5, "(o)", -1],
    [3.5, 4, "(o)", 1],
    [4, 4.3, "(o)", 0],
    [4.3, 4.6, "`o'", 0]
  ];
  var EAR = [[7, 7.2], [7.45, 7.65]];
  var Z_EVERY = 2;
  var Z_LIFE = 4;
  var Z_PATH = [[4, 31], [3, 32], [3, 33], [3, 34], [2, 35], [2, 36], [2, 37], [1, 38], [1, 39], [1, 40]];
  function fox() {
    const { cols: cols3, rows: rows3 } = meta;
    const awake = (u) => u >= PEEK[0][0] - 0.3 && u < PEEK[PEEK.length - 1][1] + 0.6;
    return (t) => {
      const u = (t % LOOP + LOOP) % LOOP;
      const grid = Array.from({ length: rows3 }, () => Array(cols3).fill(" "));
      const put = (r, c, s) => [...s].forEach((ch, i) => grid[OY + r][OX + c + i] = ch);
      FOX.forEach((line, r) => put(r, 0, line));
      const b = u % BREATH;
      if (b >= 0.6 && b < 2.4)
        for (const [r, c, s] of SWELL)
          put(r, c, s);
      const peek = PEEK.find(([a, z]) => u >= a && u < z);
      if (peek)
        put(EYE[0], EYE[1] - 1, " ".repeat(5)), put(EYE[0], EYE[1] + peek[3], peek[2]);
      if (EAR.some(([a, z]) => u >= a && u < z))
        put(0, 23, "/-");
      for (let k = -2; k <= Math.ceil(LOOP / Z_EVERY); k++) {
        const born = k * Z_EVERY, age = u - born;
        if (age < 0 || age >= Z_LIFE || awake((born % LOOP + LOOP) % LOOP))
          continue;
        const i = Math.floor(age / Z_LIFE * Z_PATH.length);
        const [r, c] = Z_PATH[i];
        grid[r][c] = i < 6 ? "z" : "Z";
      }
      return grid.map((row) => row.join("")).join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/owl.js
  var meta2 = {
    name: "owl",
    category: "creatures",
    note: "an owl on a branch, blinking slowly and turning its head",
    cols: 41,
    rows: 24,
    fps: 12
  };
  var LOOP2 = 12;
  var CX = 20;
  var TURNS = [[2, 2.5, 0, -2], [4.4, 5.1, -2, 0], [7.4, 7.9, 0, 2], [9.8, 10.5, 2, 0]];
  var BLINKS = [0.6, 6.1, 6.9, 11.2];
  var BLINK = 0.7;
  var HEADS = [
    {
      top: [
        "          /\\                 /\\",
        "         /  \\_.--'''''''--._/  \\",
        "        /                       \\"
      ],
      eyes: [[11, 0], [22, 0]],
      beak: 20
    },
    {
      top: [
        "           /\\                 /\\",
        "         _/  \\_.--'''''''--._/  \\",
        "        /                        |"
      ],
      eyes: [[12, 0], [24, 1]],
      beak: 22
    },
    {
      top: [
        "            /\\                  /|",
        "         _./  \\_.--''''''''--._/ |",
        "        /                        |"
      ],
      eyes: [[13, 0], [26, 1]],
      beak: 24
    }
  ];
  var EYES = [
    [" .----. ", "/ .--. \\", "| (@@) |", "\\ `--' /", " `----' "],
    [" .--. ", "/.--.\\", "|(@@)|", "\\`--'/", " `--' "]
  ];
  var HALF = [
    "       (\\",
    "      /  \\.",
    "     /  ( (\\",
    "    |  ( ( (|",
    "    |  ( ( ( \\",
    "    |  \\\\\\\\\\  \\",
    "    |  \\\\\\\\ \\  \\",
    "     \\  \\\\\\\\ \\  \\",
    "      \\  \\\\\\\\ \\  \\",
    "       `. \\\\\\\\ \\  `.",
    "         `-.\\\\\\ \\____"
  ];
  var FLIP = { "/": "\\", "\\": "/", "(": ")", ")": "(", "`": "'" };
  var BODY = HALF.map((l) => {
    l = l.padEnd(21);
    return l + [...l.slice(0, 20)].reverse().map((c) => FLIP[c] || c).join("");
  });
  var BRANCH = [
    "=-==-===-==-==-=====-=-=====-==-=-==-=-=)",
    " `-.__.-'~~`--.__.--'   `--.__.-'~`-.__/ "
  ];
  var STARS = [[2, 1], [5, 0], [1, 5], [37, 0], [39, 3], [36, 6], [39, 11]];
  var ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  var poseAt = (u) => {
    let p = 0;
    for (const [a, b, from, to] of TURNS)
      if (u >= a)
        p = from + (to - from) * ease((u - a) / (b - a));
    return Math.round(p);
  };
  var lidAt = (u) => {
    for (const s of BLINKS) {
      const d = u - s;
      if (d >= 0 && d < BLINK)
        return d < 0.3 ? ease(d / 0.25) : 1 - ease((d - 0.3) / (BLINK - 0.3));
    }
    return 0;
  };
  function owl() {
    const { cols: cols3, rows: rows3 } = meta2;
    const blank = () => Array.from({ length: rows3 }, () => new Array(cols3).fill(" "));
    const grid = blank();
    const put = (x, y, s) => {
      for (let i = 0; i < s.length; i++)
        if (x + i >= 0 && x + i < cols3)
          grid[y][x + i] = s[i];
    };
    BODY.forEach((l, j) => put(0, 9 + j, l));
    const span2 = (r, lo = 0, hi = cols3 - 1) => {
      let a = CX, b = CX;
      while (a > lo && grid[r][a - 1] === " ")
        a--;
      while (b < hi && grid[r][b + 1] === " ")
        b++;
      return [a, b];
    };
    for (let r = 10; r < 19; r++) {
      const gap = r < 13 ? 4 : r < 16 ? 3 : 2, off = r & 1 ? Math.floor(gap / 2) : 0;
      const [a, b] = span2(r);
      for (let c = a + 1; c < b; c++)
        if (((c - CX + off) % gap + gap) % gap === 0)
          grid[r][c] = "v";
    }
    for (let c = 10; c <= 30; c += 2)
      grid[9][c] = c & 2 ? "'" : "`";
    put(0, 20, BRANCH[0]);
    put(0, 21, BRANCH[1]);
    put(CX - 7, 20, "mm");
    put(CX + 6, 20, "mm");
    put(CX - 2, 21, "|||||");
    put(CX - 2, 22, "'''''");
    const base = grid.map((r) => r.slice());
    const mirror = (s) => [...s.padEnd(cols3)].reverse().map((c) => c === "`" ? c : FLIP[c] || c).join("");
    const pose = (k) => {
      const h = HEADS[Math.abs(k)];
      if (k >= 0)
        return h;
      const eyes = h.eyes.map(([x, e]) => [cols3 - x - EYES[e][0].length, e]).reverse();
      return { top: h.top.map(mirror), eyes, beak: cols3 - 1 - h.beak };
    };
    return (t) => {
      const u = (t % LOOP2 + LOOP2) % LOOP2;
      const head = pose(poseAt(u)), lid = lidAt(u);
      for (let r = 0; r < rows3; r++)
        for (let c = 0; c < cols3; c++)
          grid[r][c] = base[r][c];
      STARS.forEach(([c, r], i) => grid[r][c] = Math.sin(u * (2 * Math.PI / LOOP2) * (i % 3 + 1) + i * 2) > 0.6 ? "+" : ".");
      head.top.forEach((l, j) => [...l].forEach((c, i) => c !== " " && (grid[1 + j][i] = c)));
      for (let r = 4; r < 9; r++)
        grid[r][7] = "|", grid[r][33] = "|";
      const [[x0, e0], [x1, e1]] = head.eyes;
      const eyeAt = (r, c) => r >= 4 && c >= x0 && c < x1 + EYES[e1][0].length && (r > 4 || c < x0 + EYES[e0][0].length || c >= x1);
      for (let r = 3; r < 9; r++) {
        const [a, b] = span2(r, 6, 34);
        for (let c = a + 1; c < b; c++) {
          if (r + c & 1 || eyeAt(r, c))
            continue;
          grid[r][c] = (c >> 1) + r & 1 ? "'" : "`";
        }
      }
      for (const [x, e] of head.eyes) {
        const eye = EYES[e].slice();
        const n = eye[0].length, m = n - 4;
        if (lid > 0.2)
          eye[1] = eye[1].slice(0, 2) + "_".repeat(m) + eye[1].slice(n - 2);
        if (lid > 0.6)
          eye[2] = eye[2].slice(0, 2) + "-".repeat(m) + eye[2].slice(n - 2);
        for (let j = 0; j < 5; j++)
          put(x, 4 + j, eye[j]);
      }
      grid[7][head.beak] = "V";
      return grid.map((r) => r.join("")).join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/cat.js
  var meta3 = {
    name: "cat",
    category: "creatures",
    note: "a tabby asleep on its paws, breathing slowly",
    cols: 56,
    rows: 15,
    fps: 15
  };
  var CAT = [
    "",
    "",
    "",
    "                                    /\\      /\\",
    "                                   /  `----'  \\",
    "                                  /            \\",
    "                                 |  `-'    `-'  |",
    "                                 |       v      |",
    "                                  \\    `-'-'   /",
    "       |          _.--._           `-._____.-'",
    "        \\       .'      `.         _(__)  (__)_",
    "         `.   /          \\_______.'            `.",
    "      `-._ `-(______.---.___________________________)",
    "          `---'"
  ];
  var BACK = [
    [
      "",
      "               _..-------.._",
      "           _.-'   )   )   ) `-.",
      "         .'     )   )   )   )  `-",
      "        /      )   )   )   )",
      "       |"
    ],
    [
      "               ____________",
      "            _.-'            `-._",
      "          .'      )   )   )     `-",
      "         /      )   )   )   )",
      "        |      )   )   )   )",
      "       |"
    ],
    [
      "              _..--------.._",
      "          _.-'    )   )   ) `-._",
      "        .'      )   )   )   )   `-",
      "       /       )   )   )   )",
      "       |",
      "       |"
    ]
  ];
  var TIP = [
    [[10, 3, "_"], [11, 2, "( `."], [12, 3, "`."], [13, 5, "`-.__"]],
    [[9, 2, ".-."], [10, 1, "( ,'"], [11, 2, "\\ `."], [12, 3, "`."], [13, 5, "`-.__"]],
    [[7, 2, ".-."], [8, 1, "/ ,'"], [9, 1, "| |"], [10, 1, "\\ \\"], [11, 2, "\\ `."], [12, 3, "`."], [13, 5, "`-.__"]]
  ];
  var EAR_BACK = [[3, 44, "  _"], [4, 43, ".-' \\"]];
  var LOOP3 = 16;
  var BREATH2 = 4;
  var FLICK = [[1.9, 3.4], [10.4, 11.6]];
  var TWITCH = [[4.5, 4.8], [4.95, 5.3], [12.8, 13.1]];
  var Z_EVERY2 = 1.6;
  var Z_LIFE2 = 3.2;
  function cat() {
    const { cols: cols3, rows: rows3 } = meta3;
    const art = Array.from({ length: rows3 }, (_, r) => (CAT[r] || "").padEnd(cols3).split(""));
    const within = (u, spans) => spans.some(([a, b]) => u >= a && u < b);
    return (t) => {
      const u = (t % LOOP3 + LOOP3) % LOOP3;
      const g = art.map((row) => row.slice());
      const put = (r, c, s) => [...s].forEach((ch, i) => ch !== " " && c + i < cols3 && (g[r][c + i] = ch));
      const p = (u + 0.4) % BREATH2 / BREATH2;
      const rise = p < 0.35 ? Math.sin(Math.PI / 2 * (p / 0.35)) ** 2 : p < 0.8 ? Math.cos(Math.PI / 2 * ((p - 0.35) / 0.45)) ** 2 : 0;
      BACK[rise < 0.3 ? 0 : rise < 0.75 ? 1 : 2].forEach((line, i) => put(3 + i, 0, line));
      const fl = FLICK.find(([a, b]) => u >= a && u < b);
      const up = fl ? Math.sin(Math.PI * (u - fl[0]) / (fl[1] - fl[0])) : 0;
      TIP[up > 0.7 ? 2 : up > 0.25 ? 1 : 0].forEach(([r, c, s]) => put(r, c, s));
      if (within(u, TWITCH))
        EAR_BACK.forEach(([r, c, s]) => [...s].forEach((ch, i) => g[r][c + i] = ch));
      for (let k = -2; k <= LOOP3 / Z_EVERY2; k++) {
        const age = u - k * Z_EVERY2;
        if (age < 0 || age >= Z_LIFE2 || within((k * Z_EVERY2 % LOOP3 + LOOP3) % LOOP3, TWITCH))
          continue;
        const f = age / Z_LIFE2;
        const c = Math.floor(48.5 + f * 4 + Math.sin(age * 2.6 + k) * 0.7), r = Math.floor(3.7 - f * 3.7);
        if (r >= 0 && c < cols3 && g[r][c] === " ")
          g[r][c] = f < 0.5 ? "z" : "Z";
      }
      return g.map((row) => row.join("")).join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/campfire.js
  var meta4 = {
    name: "campfire",
    category: "nature",
    note: "a log fire flickering, sparks rising; denser ink is hotter",
    cols: 52,
    rows: 22,
    fps: 20
  };
  var FIRE = " .,:;=+*#%@";
  var EMBER = ":;+*#%";
  var SURF = "_.-'";
  var BED = 18.4;
  var TONGUES = [
    [-7.4, 9.5, 3.4, 2.4],
    [-4.4, 12.5, 3.5, 0],
    [-1.4, 15, 3.5, 1.7],
    [1.7, 15.5, 3.5, 3.1],
    [4.7, 12.5, 3.5, 4.4],
    [7.6, 10, 3.4, 5.6]
  ];
  var MID = 16.8;
  var LOGS = [[1, 22, 0.115, 1.4], [-1, 22, 0.115, 1.4]];
  var SPARKS = 9;
  var hash = (x, y) => {
    let h = Math.imul(x, 668265261) ^ Math.imul(y, 374761393);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var ease2 = (t) => t * t * (3 - 2 * t);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = ease2(x - i), v = ease2(y - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function campfire() {
    const { cols: cols3, rows: rows3 } = meta4;
    const cx = cols3 / 2;
    const logs = new Array(cols3 * rows3).fill(null);
    const heat = new Float32Array(cols3 * rows3);
    const near = new Uint8Array(cols3 * rows3);
    for (const [side, half, k, R6] of LOGS) {
      const seed = side > 0 ? 3 : 8;
      for (let c = Math.floor(cx - half); c < cx + half; c++) {
        const x = c + 0.5 - cx, y = MID + k * x * side;
        const front = x * side > 0 ? 1 : 0;
        const r0 = Math.floor(y - R6), r1 = Math.floor(y + R6);
        const warm = Math.exp(-((x / 13) ** 2));
        const set = (r, ch, h = 0) => {
          const i = c + r * cols3;
          if (r < 0 || r >= rows3 || near[i] && !front)
            return;
          logs[i] = ch;
          heat[i] = h;
          near[i] = front;
        };
        const e = Math.min(c - Math.floor(cx - half), Math.ceil(cx + half) - 1 - c);
        set(r0, e === 0 || front && e === 1 ? " " : SURF[Math.min(3, Math.floor((1 - (y - R6 - r0)) * 4))], warm);
        set(r1, e === 0 || front && e < 3 ? " " : SURF[Math.min(3, Math.floor((1 - (y + R6 - r1)) * 4))]);
        for (let r = r0 + 1; r < r1; r++) {
          const upper = r === r0 + 1;
          const u = x * side + (upper ? 0 : 1.7) + 40, run = Math.floor(u / 2.6), h = hash(run, seed + (upper ? 0 : 5));
          let ch = run % 2 ? upper ? "=" : "-" : upper ? h < 0.6 ? "#" : ":" : h < 0.6 ? "=" : ".";
          if (e === 0)
            ch = front ? upper === x < 0 ? "/" : "\\" : x < 0 ? "(" : ")";
          else if (front && e === 1)
            ch = upper ? "@" : "_";
          else if (front && e === 2)
            ch = upper === x < 0 ? "\\" : "/";
          set(r, ch, warm * (upper ? 0.7 : 0.3));
        }
      }
    }
    const sparks = Array.from({ length: SPARKS }, (_, i) => ({
      x: (hash(i, 1) - 0.5) * 12,
      period: 2.6 + hash(i, 2) * 2.4,
      phase: (i + hash(i, 3) * 0.5) / SPARKS,
      rise: 7 + hash(i, 4) * 6,
      drift: (hash(i, 5) - 0.5) * 8
    }));
    const coals = [];
    for (let r = Math.ceil(BED) - 1; r < rows3; r++)
      for (let c = 0; c < cols3; c++) {
        const x = c + 0.5 - cx, k = c + r * cols3;
        if (logs[k] || Math.abs(x) > 10)
          continue;
        coals.push([k, Math.exp(-((x / 6) ** 2)) * (1.3 - (r + 1 - BED) * 0.35), hash(c, r + 60) * 9]);
      }
    const fire = new Float32Array(cols3 * rows3);
    const out = new Array(cols3 * rows3);
    return (t) => {
      out.fill(" ");
      const glow = (k, ch) => {
        const c = k % cols3, r = (k - c) / cols3;
        const g = heat[k] * (0.45 + 0.75 * noise(c * 0.7 + 3, t * 2.2 + r * 3)) - 0.3;
        return g > 0 ? EMBER[Math.min(EMBER.length - 1, Math.floor(g * 1.6 * EMBER.length))] : ch;
      };
      const breath = 0.85 + 0.3 * noise(t * 3, 7.5);
      fire.fill(0);
      for (let r = 0; r < Math.ceil(BED); r++)
        for (let c = 0; c < cols3; c++) {
          const x = c + 0.5 - cx;
          let v = 0;
          for (const sub of [0.25, 0.75]) {
            const h = BED - (r + sub);
            const low = h / (5.5 * breath);
            let m = low < 1 ? (1 - (x / (10.5 * Math.sqrt(1 - low) + 0.5)) ** 2) * (0.85 - low * 0.5) : 0;
            let top3 = low < 1 ? low * 0.5 : 0;
            for (const [x0, h0, w0, ph] of TONGUES) {
              const lift = h / (h0 * (0.72 + 0.5 * noise(t * 1.6 + ph * 3, ph * 5)) * breath);
              if (lift >= 1)
                continue;
              const sway = 1.4 * lift ** 1.4 * Math.sin(h * 0.55 - t * 5.5 + ph) + 0.5 * lift * Math.sin(t * 8.3 + ph * 2);
              const q = (x - x0 * (1 - 0.45 * lift) - sway) / (w0 * (1 - lift) ** 0.6 + 0.5);
              const f = (1 - q * q) * (1 - lift * 0.6);
              if (f > m)
                [m, top3] = [f, lift];
            }
            const n = noise(x * 0.45, (h - t * 6) * 0.35) * 0.6 + noise(x * 0.9 + 9, (h - t * 8) * 0.7) * 0.4;
            v += m - 0.55 * n * (0.35 + top3 * 0.65);
          }
          fire[c + r * cols3] = v / 2;
        }
      const stack = [];
      for (let c = 0, r = Math.ceil(BED) - 1; c < cols3; c++)
        if (fire[c + r * cols3] > 0.03)
          stack.push(c + r * cols3), fire[c + r * cols3] += 2;
      while (stack.length) {
        const k = stack.pop(), c = k % cols3;
        for (const d of [-cols3 - 1, -cols3, -cols3 + 1, -1, 1]) {
          const j = k + d;
          if (j < 0 || Math.abs(j % cols3 - c) > 1 || !(fire[j] > 0.03 && fire[j] < 2))
            continue;
          fire[j] += 2;
          stack.push(j);
        }
      }
      for (let k = 0; k < cols3 * rows3; k++) {
        const v = fire[k] - 2;
        if (v > 0.03 && !(near[k] && v < 0.6))
          out[k] = FIRE[Math.min(FIRE.length - 1, 1 + Math.floor((v - 0.03) / 0.85 * (FIRE.length - 1)))];
        else if (logs[k])
          out[k] = glow(k, logs[k]);
      }
      for (const [k, w, ph] of coals) {
        const b = w * (0.35 + 0.8 * noise(ph + t * 1.3, ph * 3)) - 0.2;
        if (b > 0 && out[k] === " ")
          out[k] = EMBER[Math.min(EMBER.length - 1, Math.floor(b * EMBER.length))];
      }
      for (const s of sparks) {
        const u = (t / s.period + s.phase) % 1;
        if (u > 0.8)
          continue;
        const y = BED - 8 - u * s.rise;
        const x = cx + s.x + s.drift * u + Math.sin(u * 11 + s.phase * 6);
        const c = Math.floor(x), r = Math.floor(y), k = c + r * cols3;
        if (r < 0 || c < 0 || c >= cols3 || out[k] !== " ")
          continue;
        out[k] = u < 0.25 ? "*" : u < 0.45 ? "+" : u < 0.65 ? "'" : ".";
      }
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/woodland-watch.js
  var meta5 = {
    name: "woodland watch",
    cols: 252,
    rows: 28,
    cell: 1,
    fps: 12,
    ground: "#09141a",
    palette: [
      "#99b7b0",
      "#e7af83",
      "#e4d3a6",
      "#b4cbd1",
      "#638e82",
      "#314e50",
      "#d5e8be",
      "#e79850",
      "#ffe0a0",
      "#a45d3d"
    ]
  };
  var SIDE = 6;
  var CANOPY = 2;
  function woodlandWatch() {
    const foxFrame = fox(), owlFrame = owl(), catFrame = cat();
    const fireFrame = campfire();
    const { cols: cols3, rows: rows3 } = meta5;
    const backdrop = Array.from({ length: rows3 }, () => Array(cols3).fill(" "));
    const inks = new Uint8Array(cols3 * rows3).fill(5);
    function put(grid, color, x, y, text, ink = 4) {
      x += SIDE;
      y += CANOPY;
      if (y < 0 || y >= rows3) return;
      for (let i = 0; i < text.length; i++) {
        if (x + i < 0 || x + i >= cols3) continue;
        grid[y][x + i] = text[i];
        if (color) color[y * cols3 + x + i] = ink;
      }
    }
    const draw = (x, y, text, ink) => put(backdrop, inks, x, y, text, ink);
    for (let y = -CANOPY; y < rows3 - CANOPY; y++) {
      for (const base of [-6, 239]) {
        const x = base + Math.round(2 * Math.sin(y / 6));
        draw(x, y, y % 6 === 2 ? "| ( ) ||" : y % 4 === 0 ? "| / : ||" : "|| :  ||");
      }
      if (y < 9) {
        draw(17 + y * 3, y, "\\__", 5);
        draw(220 - y * 3, y, "__/", 5);
      }
    }
    for (let x = -SIDE; x < cols3 - SIDE; x++) {
      for (let y = -CANOPY; y < 0; y++) {
        const grain = (x * 37 ^ y * 73) >>> 0;
        if (grain % 11 < 5) draw(x, y, grain % 3 ? "\xB7" : ",", 5);
      }
      draw(x, 24, (x * 19 & 15) < 6 ? "~" : "_", 5);
      draw(x, 25, ".,:;.."[(x * 13 % 6 + 6) % 6], 5);
    }
    for (let x = 19; x < 228; x++) {
      const y = x < 72 ? 22 : x > 113 ? 23 : 20;
      draw(x, y, "=-==--="[x % 7]);
      if (y + 1 < rows3) draw(x, y + 1, x % 13 < 3 ? "~" : "_", 5);
    }
    draw(23, 22, "___..____________________________..___", 5);
    draw(180, 23, "___..____________________________..___", 5);
    [" .-~~-.", "/ .-~~)", "| (", "\\ `-._)", " `----'"].forEach((line, y) => draw(44, y, line, 6));
    for (const x of [12, 66, 115, 232]) {
      const top3 = 10 + x % 3;
      draw(x, top3, "^", 5);
      draw(x - 1, top3 + 1, "/|\\", 5);
      draw(x - 2, top3 + 2, "/ | \\", 5);
      draw(x - 3, top3 + 3, "/__|__\\", 5);
      draw(x, top3 + 4, "|", 5);
    }
    for (const x of [10, 65, 115, 232]) {
      draw(x, 20, ",\\|/,");
      draw(x - 1, 21, "`\\|/'");
      draw(x + 2, 23, ",;.,", 5);
    }
    for (const x of [10, 65, 115, 232]) {
      draw(x, 19, "._.", 2);
      draw(x - 1, 20, "(___)", 2);
      draw(x + 1, 21, "|", 4);
    }
    for (let i = 0; i < 36; i++) {
      const x = 21 + i * 61 % 197, y = (i * 7 + i * i) % 10;
      if (backdrop[y + CANOPY][x + SIDE] === " ") draw(x, y, x % 3 ? "." : "+", 5);
    }
    const fireflies = [[65, 7], [113, 3], [172, 6], [228, 2], [24, 4]];
    return (time, { color } = {}) => {
      const grid = backdrop.map((row) => row.slice());
      color?.set(inks);
      function place(frame, left2, top3, ink) {
        frame.split("\n").forEach((line, row) => {
          const first = line.search(/\S/);
          if (first >= 0) put(grid, color, left2 + first, top3 + row, line.slice(first).trimEnd(), ink);
        });
      }
      place(catFrame(time + 2.3), 15, 9, 3);
      place(foxFrame(time + 1.1), 174, 8, 1);
      place(owlFrame(time), 72, 0, 2);
      put(grid, color, 112, 20, "=", 4);
      fireFrame(time).split("\n").forEach((line, y) => {
        put(grid, color, 118, y + 2, line, 9);
        if (!color) return;
        for (let x = 0; x < line.length; x++) {
          const ch = line[x];
          color[(y + 2 + CANOPY) * cols3 + 118 + SIDE + x] = "%@".includes(ch) ? 8 : "+*#".includes(ch) ? 7 : 9;
        }
      });
      for (const [i, [x, y]] of fireflies.entries()) {
        if (grid[y + CANOPY][x + SIDE] !== " ") continue;
        put(grid, color, x, y, Math.sin(time * 1.2 + i * 2.3) > 0.1 ? "\xB7" : ".", 6);
      }
      return grid.map((row) => row.join("")).join("\n");
    };
  }

  // web/artwork/edge-orbit.ts
  var edge_orbit_exports = {};
  __export(edge_orbit_exports, {
    default: () => edgeOrbit,
    meta: () => meta6
  });
  var meta6 = {
    name: "edge orbit",
    category: "scenes",
    note: "the night earth from orbit, cloudflare requests arcing city to city",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#04060c",
    palette: [
      "#080c18",
      "#0d1529",
      "#152142",
      "#1e2f5c",
      "#2b4479",
      "#40609c",
      "#7d9cd2",
      "#b8cdee",
      "#181d27",
      "#252b37",
      "#404041",
      "#5c6578",
      "#2e1608",
      "#4f2410",
      "#7a3812",
      "#a94f16",
      "#d0661a",
      "#f38020",
      "#faae40",
      "#3d2a0e",
      "#6b4a16",
      "#a57524",
      "#d49434",
      "#ffd68a",
      "#ffe8c0",
      "#fff6e8",
      "#ffffff"
    ]
  };
  var W = meta6.cols;
  var H = 100;
  var CX2 = W / 2;
  var CY = 244;
  var R = 196;
  var DAY = 1440;
  var SLOTS = 14;
  var PD = 6;
  var NC = DAY / PD;
  var LON_C = 36;
  var LAT0 = -40;
  var LAT1 = 85;
  var TS = 4;
  var TW = 360 * TS;
  var TH = (LAT1 - LAT0) * TS;
  var DEG = Math.PI / 180;
  var DOTS = " \xB7\u2022\u25CF";
  var COVER = [0, 0.3, 0.6, 1];
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var TILT = 30 * DEG;
  var P = [0, Math.cos(TILT), -Math.sin(TILT)];
  var G = [0, Math.sin(TILT), Math.cos(TILT)];
  var SUN_A = 63 * DEG;
  var SUN = [CX2 + R * Math.cos(SUN_A), CY - R * Math.sin(SUN_A)];
  var ORANGE = [243 / 255, 128 / 255, 32 / 255];
  var TANGERINE = [250 / 255, 174 / 255, 64 / 255];
  var LAND = [
    // Africa
    [-17, 21, -16, 28, -10, 30, -6, 35.8, 10, 37, 11, 33.5, 15, 32, 20, 30.5, 25, 31.6, 32, 31.3, 34.3, 31.3, 34.5, 29.5, 33.5, 27.8, 37, 22, 39, 15.5, 43, 12.5, 51, 11.8, 48, 5, 40, -3, 39, -10, 40, -16, 35, -24, 32, -29, 27, -34, 19, -35, 18, -30, 12, -17, 13, -6, 9, -1, 9, 4, 5, 4.5, -2, 4.8, -8, 4.5, -13, 8, -16, 12, -17, 15],
    // Eurasia, round the Mediterranean, Arabia, India and the Thai gulf
    [-5.6, 36, -2, 36.7, 0, 38.5, 0.5, 40.5, 3, 42, 3, 43.3, 6, 43, 9, 44.3, 10.5, 43, 12, 41.8, 14, 40.7, 15.7, 38, 17, 39, 18.5, 40.1, 17, 41, 16, 41.9, 14, 42.8, 12.3, 44.5, 13.5, 45.7, 15, 44.5, 17, 43, 19, 41.8, 19.5, 40, 21, 38.5, 22, 37, 23, 38, 24, 38, 23, 39.5, 23.5, 40.5, 26, 40.8, 26.5, 40, 27, 38, 27.5, 37, 29, 36.6, 32, 36.2, 36, 36.7, 35.9, 35, 35, 33, 34.3, 31.3, 35, 28.5, 39, 21.5, 42.5, 16, 43.4, 12.7, 45, 13, 52, 16, 57, 19, 59.5, 22.5, 56.5, 24, 56, 26.2, 54, 24, 51.5, 24.5, 51, 26, 50, 26.5, 48, 29.5, 50, 30, 52, 27.5, 56.5, 27, 57, 25.7, 61, 25.3, 67, 24.8, 69, 22.5, 73, 21, 73, 17, 76, 11, 77, 8, 80, 10, 80, 15.5, 87, 21, 89, 22, 92, 22, 94, 17, 98, 16, 98, 8, 101, 3, 103, 1.5, 104, 1.3, 103.5, 5, 102, 6, 100.3, 8, 99.3, 10.5, 100, 13.5, 102, 12.5, 104, 10.5, 105, 9, 109, 12, 106, 19, 108, 21.5, 110, 21, 115, 22.5, 120, 25, 122, 30, 120, 32, 122, 37, 118, 39, 122, 40, 126, 38, 126, 35, 129, 35, 129.5, 37, 129, 41, 135, 43, 140, 48, 141, 52, 135, 54, 143, 59, 156, 57, 156, 51, 163, 58, 170, 60, 180, 65, 180, 68, 160, 70, 140, 72, 130, 71, 110, 74, 100, 76, 80, 73, 70, 73, 60, 69, 55, 68.5, 44, 68, 40, 66, 33, 66, 35, 69, 30, 70, 25, 71, 15, 68, 10, 63, 5, 61, 5.5, 58.5, 7, 58, 10.5, 59, 11.5, 58, 12.8, 55.4, 14, 55.5, 16.5, 56.5, 18.5, 59.5, 17.5, 61, 18, 62.5, 21, 64.5, 22.5, 65.8, 25, 65.5, 21.5, 63, 22, 60.5, 23, 60, 30, 60.5, 28, 59.5, 24, 59.4, 23.5, 58.5, 24, 57.5, 21, 57, 21, 55.5, 19, 54.5, 14, 54, 12, 54.2, 10, 54.5, 10.5, 57.5, 8.5, 57, 8, 54, 4, 51.5, 2, 51, -1, 49.5, -4.5, 48.5, -1.5, 46, -2, 43.5, -9, 43, -9, 37],
    // Britain, Ireland, Iceland
    [-5.5, 50, -3, 50.5, 1.5, 51, 1.7, 52.8, 0, 53.5, -0.5, 54.5, -1.5, 55.5, -2, 57, -1.8, 57.6, -4, 58.6, -5, 58.6, -6, 57.5, -5.5, 56, -4.8, 55, -3, 54.3, -3, 53.3, -4.6, 53.2, -4.2, 52.2, -5.2, 51.7, -3, 51.4, -5.6, 50.1],
    [-6, 52, -6.2, 53.5, -5.5, 54.5, -7.5, 55.3, -10, 54, -10, 52, -8, 51.5],
    [-24, 65.5, -22, 66.4, -16, 66.5, -13.5, 65, -18, 63.4, -22.5, 63.8],
    // Mediterranean islands, Sri Lanka
    [12.5, 38, 15.6, 38.3, 15, 36.7],
    [8.4, 39, 9.7, 39.2, 9.6, 41, 9.4, 43, 8.6, 42.6, 8.2, 40.8],
    [23.5, 35.2, 26.3, 35.1, 25.5, 35.4, 23.6, 35.6],
    [32.3, 34.7, 34.5, 35.6, 33, 35.4],
    [79.8, 6, 81.8, 7, 81, 9.5, 80, 9.8, 79.7, 8],
    // Japan, Taiwan, Luzon, Borneo, Sumatra, Java
    [130.9, 34, 132, 35.4, 136, 35.7, 137, 37, 140, 40, 140, 41.5, 142, 39.5, 141, 37, 140.8, 35.7, 139.8, 35, 138.7, 34.6, 136.8, 34.2, 135, 33.5, 132, 33.8],
    [129.6, 33.2, 131.8, 32, 131, 31, 130, 31.5],
    [140, 41.5, 141.6, 45.4, 145.6, 43.4, 143, 42, 141, 41.8],
    [120.3, 22.5, 121, 25.2, 122, 25, 120.8, 22],
    [120, 14.5, 120.6, 18.5, 122.2, 18.5, 122, 16, 124, 13, 121, 13.5],
    [109, 1.5, 110, -3, 116, -4, 119, 1, 117.5, 7, 116, 6.5, 111, 2],
    [95.3, 5.6, 98, 4, 104, -1.5, 106, -6, 104.5, -5.8, 101, -2.5, 97, 2],
    [105.5, -6, 114.5, -7, 114.5, -8.5, 106, -7.4],
    // North America, Baffin, Greenland, Cuba, Hispaniola
    [-168, 66, -162, 70, -156, 71.3, -140, 69.7, -128, 70, -117, 69, -108, 68, -95, 68, -85, 69.5, -80, 66, -75, 64, -65, 60.5, -61, 56, -56, 52, -59.5, 47.6, -64, 48.5, -65, 46.5, -61, 45.6, -66, 43.5, -70, 43.7, -70.5, 41.8, -74, 40.5, -76, 38, -76, 35, -81, 31.5, -80, 27, -80.5, 25.2, -81.8, 26.5, -83, 29.5, -85, 29.6, -89, 30.3, -90, 29, -94, 29.6, -97.3, 27.5, -97.5, 22, -96, 19, -94.5, 18.2, -91, 18.8, -90.5, 21, -87, 21.5, -88, 16, -84, 15.8, -83.5, 11, -81.5, 8.8, -79.5, 9.5, -77.5, 8.5, -77, 7.5, -78, 7, -80, 7.3, -80.5, 8.2, -83.5, 8.3, -85.7, 10, -87.5, 13, -91.5, 14, -94.5, 16, -96.5, 15.7, -101, 17.2, -105.5, 20, -105.7, 22.7, -109, 26, -112.8, 31.5, -114.8, 31.8, -114.5, 30, -112, 26.8, -110, 23, -112, 25, -114, 28, -115.7, 30.3, -117, 32.5, -120.5, 34.5, -122.5, 37.5, -124, 40.5, -124.5, 43, -124, 46.5, -124.7, 48.4, -123, 49, -127.5, 50.5, -130, 54.5, -133, 57.5, -137, 59, -141, 60, -146, 61, -151, 59.5, -154, 57.5, -158, 56, -163, 54.8, -158, 57.5, -157, 58.6, -162, 58.6, -166, 60.3, -165, 62.5, -164, 64.5],
    [-80, 73, -68, 70, -62, 66.5, -65, 63, -72, 62.5, -78, 64.5, -85, 70],
    [-73, 78, -60, 82, -30, 83, -20, 80, -18, 76, -22, 70, -32, 68, -40, 65, -43, 60, -48, 61, -52, 65, -54, 69, -58, 75.5, -66, 76.5],
    [-85, 21.8, -80, 23, -74, 20.2, -77.5, 19.8, -80, 21.6, -84, 21.8],
    [-74.4, 18.5, -68.4, 18.6, -69.5, 19.8, -72.5, 19.8],
    // South America, Australia
    [-77.5, 8.5, -76, 9.5, -72, 12, -70, 12.2, -68, 10.5, -62, 10.7, -60, 8.5, -57, 6, -52, 5, -50, 1.8, -48, -1, -44, -2.5, -35, -5.5, -35, -9, -39, -15, -41, -22, -48, -26, -53, -34, -57, -36, -58, -38.5, -65, -41, -65, -46, -69, -51, -68.5, -54.5, -72, -53, -75, -48, -73, -38, -71.5, -30, -70.3, -18, -76, -14, -81, -6, -80, -3, -80.5, 0, -79, 1.5, -78, 7, -77, 7.5],
    [114, -22, 122, -17.5, 129, -15, 131, -12, 137, -12, 136, -15, 140, -17.5, 142, -10.8, 146, -19, 153, -25, 153, -31, 150, -37.5, 146, -39, 140, -38, 138, -35, 135, -35, 131, -31.5, 124, -34, 115, -34.5, 115, -30]
  ];
  var WATER = [
    [28, 41.2, 28, 43, 29.5, 45, 31, 46.6, 33, 46, 33.5, 44.4, 35.5, 45, 37, 45.2, 38, 47, 39, 47, 37.5, 44.6, 39.5, 43.5, 41.6, 41.6, 39, 41, 35, 42, 32, 41.8, 29, 41.2],
    [47, 44.5, 49, 46.5, 51.5, 47, 53, 46.5, 51, 44.5, 52.5, 42, 54, 40.5, 53.5, 37, 51, 36.7, 49, 37.5, 49.5, 40, 48, 42],
    [-95, 59, -94, 61, -88, 64, -82, 64, -78, 62.5, -77, 60, -79, 55, -80, 51.5, -82.5, 52, -85, 55, -92, 57, -94, 58]
  ];
  var CITIES = [
    [-0.1, 51.5, 1],
    [2.35, 48.86, 1],
    [-3.7, 40.4, 0.8],
    [2.17, 41.4, 0.6],
    [-9.1, 38.7, 0.5],
    [12.5, 41.9, 0.7],
    [9.2, 45.5, 0.8],
    [13.4, 52.5, 0.7],
    [10, 53.55, 0.5],
    [4.9, 52.37, 0.8],
    [4.35, 50.85, 0.5],
    [8.68, 50.1, 0.8],
    [11.6, 48.1, 0.5],
    [16.4, 48.2, 0.5],
    [21, 52.2, 0.5],
    [14.4, 50.1, 0.4],
    [19, 47.5, 0.4],
    [18, 59.3, 0.4],
    [10.7, 59.9, 0.3],
    [12.6, 55.7, 0.4],
    [25, 60.2, 0.3],
    [-6.3, 53.3, 0.4],
    [-2.2, 53.5, 0.5],
    [37.6, 55.75, 1],
    [30.3, 59.9, 0.6],
    [30.5, 50.45, 0.5],
    [29, 41, 1],
    [23.7, 38, 0.5],
    [26.1, 44.4, 0.4],
    [5.4, 43.3, 0.4],
    [4.8, 45.75, 0.3],
    [14.3, 40.85, 0.4],
    [23.3, 42.7, 0.3],
    [20.5, 44.8, 0.3],
    [27.5, 53.9, 0.3],
    [49.1, 55.8, 0.3],
    [60.6, 56.8, 0.3],
    [82.9, 55, 0.3],
    [44, 56.3, 0.3],
    [39.7, 47.2, 0.3],
    [31.2, 30.05, 1],
    [29.9, 31.2, 0.5],
    [32.6, 25.7, 0.2],
    [32.5, 15.5, 0.4],
    [3.4, 6.5, 0.9],
    [-0.2, 5.6, 0.4],
    [-4, 5.3, 0.4],
    [-17.4, 14.7, 0.3],
    [-7.6, 33.6, 0.5],
    [3, 36.75, 0.5],
    [10.2, 36.8, 0.4],
    [13.2, 32.9, 0.3],
    [38.7, 9, 0.4],
    [36.8, -1.3, 0.4],
    [15.3, -4.3, 0.5],
    [28, -26.2, 0.6],
    [7.5, 9.1, 0.4],
    [-1.5, 12.4, 0.2],
    [2.1, 13.5, 0.2],
    [45.3, 2, 0.2],
    [34.8, 32.1, 0.6],
    [35.9, 32, 0.3],
    [35.5, 33.9, 0.3],
    [44.4, 33.3, 0.5],
    [51.4, 35.7, 0.8],
    [46.7, 24.7, 0.6],
    [39.2, 21.5, 0.4],
    [55.3, 25.2, 0.7],
    [51.5, 25.3, 0.4],
    [48, 29.4, 0.4],
    [58.4, 23.6, 0.3],
    [59.6, 36.3, 0.3],
    [32.9, 39.9, 0.5],
    [27.1, 38.4, 0.3],
    [49.9, 40.4, 0.3],
    [44.5, 40.2, 0.3],
    [69.2, 41.3, 0.4],
    [76.9, 43.2, 0.3],
    [69.2, 34.5, 0.3],
    [67, 24.9, 0.8],
    [74.3, 31.5, 0.7],
    [77.2, 28.6, 1],
    [72.9, 19.1, 1],
    [88.4, 22.6, 0.8],
    [80.3, 13.1, 0.7],
    [77.6, 13, 0.7],
    [78.5, 17.4, 0.6],
    [90.4, 23.8, 0.8],
    [85.3, 27.7, 0.2],
    [72.6, 23, 0.5],
    [75.8, 26.9, 0.4],
    [80.9, 26.8, 0.5],
    [73.9, 18.5, 0.5],
    [79.9, 6.9, 0.3],
    [96.2, 16.8, 0.3],
    [116.4, 39.9, 1],
    [121.5, 31.2, 1],
    [113.3, 23.1, 0.9],
    [114.2, 22.3, 0.8],
    [104, 30.7, 0.6],
    [114.3, 30.6, 0.6],
    [108.9, 34.3, 0.5],
    [127, 37.55, 1],
    [139.7, 35.7, 1.1],
    [135.5, 34.7, 0.8],
    [121.5, 25, 0.6],
    [100.5, 13.75, 0.8],
    [105.8, 21, 0.5],
    [106.7, 10.8, 0.6],
    [103.8, 1.35, 0.8],
    [106.8, -6.2, 0.9],
    [121, 14.6, 0.8],
    [101.7, 3.1, 0.5],
    [-74, 40.7, 1.1],
    [-77, 38.9, 0.6],
    [-71, 42.36, 0.6],
    [-75.2, 39.95, 0.6],
    [-87.6, 41.9, 0.9],
    [-83, 42.3, 0.5],
    [-79.4, 43.65, 0.7],
    [-73.6, 45.5, 0.5],
    [-84.4, 33.75, 0.6],
    [-80.2, 25.8, 0.7],
    [-96.8, 32.8, 0.7],
    [-95.4, 29.8, 0.7],
    [-105, 39.7, 0.4],
    [-112, 33.45, 0.5],
    [-118.2, 34, 1],
    [-122.4, 37.8, 0.7],
    [-122.3, 47.6, 0.5],
    [-123.1, 49.3, 0.4],
    [-99.1, 19.4, 1],
    [-103.3, 20.7, 0.4],
    [-100.3, 25.7, 0.4],
    [-82.4, 23.1, 0.3],
    [-74.1, 4.7, 0.6],
    [-66.9, 10.5, 0.4],
    [-93.3, 45, 0.4],
    [-90.2, 38.6, 0.4],
    [-111.9, 40.8, 0.3],
    [-79.5, 9, 0.3],
    [-149.9, 61.2, 0.2],
    [-21.9, 64.1, 0.2],
    [-46.6, -23.5, 1],
    [-43.2, -22.9, 0.7],
    [-77, -12, 0.6]
  ];
  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise2(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash2(x0, yi), b = hash2(x1, yi), c = hash2(x0, yi + 1), d = hash2(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise2(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth = (a, b, v) => {
    const k = clamp((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix = (a, b, k) => a + (b - a) * k;
  var hex2 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  function edgeOrbit() {
    const PAL = meta6.palette.map(hex2);
    const N4 = W * H;
    const out = new Array(N4);
    const I_ORANGE = meta6.palette.indexOf("#f38020"), I_TANGERINE = meta6.palette.indexOf("#faae40");
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < PAL.length; i++) {
        const dr = PAL[i][0] - r, dg = PAL[i][1] - g, db = PAL[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const mask = new Uint8Array(TW * TH);
    const fill = (ring, v) => {
      const xs = [];
      for (let j = 0; j < TH; j++) {
        const lat = LAT1 - (j + 0.5) / TS;
        xs.length = 0;
        for (let a = 0, n = ring.length / 2; a < n; a++) {
          const b = (a + 1) % n;
          const y0 = ring[a * 2 + 1], y1 = ring[b * 2 + 1];
          if (y0 > lat !== y1 > lat) xs.push(ring[a * 2] + (lat - y0) / (y1 - y0) * (ring[b * 2] - ring[a * 2]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const i0 = Math.ceil((xs[k] + 180) * TS - 0.5), i1 = Math.floor((xs[k + 1] + 180) * TS - 0.5);
          for (let i = i0; i <= i1; i++) mask[j * TW + (i % TW + TW) % TW] = v;
        }
      }
    };
    for (const ring of LAND) fill(ring, 1);
    for (const ring of WATER) fill(ring, 0);
    const land = new Float32Array(TW * TH);
    const relief = new Float32Array(TW * TH);
    const at = (i, j) => mask[Math.max(0, Math.min(TH - 1, j)) * TW + (i % TW + TW) % TW];
    for (let j = 0; j < TH; j++) {
      for (let i = 0; i < TW; i++) {
        const a = fbm(i * 0.075, j * 0.075, 3, 108), b = fbm(i * 0.075 + 31, j * 0.075 + 17, 3, 108);
        const fi = i + (a - 0.5) * 9, fj = j + (b - 0.5) * 9;
        const i0 = Math.floor(fi), j0 = Math.floor(fj), u = fi - i0, v = fj - j0;
        const m = (at(i0, j0) * (1 - u) + at(i0 + 1, j0) * u) * (1 - v) + (at(i0, j0 + 1) * (1 - u) + at(i0 + 1, j0 + 1) * u) * v;
        land[j * TW + i] = m;
        relief[j * TW + i] = a;
      }
    }
    const sprawl = new Float32Array(TW * TH);
    const core = new Float32Array(TW * TH);
    for (const [lon, lat, s] of CITIES) {
      const reach2 = 8 * TS;
      const ci = (lon + 180) * TS - 0.5, cj = (LAT1 - lat) * TS - 0.5;
      const cl = Math.cos(lat * DEG);
      const sc = (0.22 + 0.25 * s) * TS, sb = (1.4 + 1.6 * s) * TS;
      for (let dj = -reach2; dj <= reach2; dj++) {
        const j = Math.round(cj) + dj;
        if (j < 0 || j >= TH) continue;
        for (let di = -reach2; di <= reach2; di++) {
          const i = Math.round(ci) + di;
          const dx = (i - ci) * cl, dy = j - cj;
          const d2 = dx * dx + dy * dy;
          const k = j * TW + (i % TW + TW) % TW;
          sprawl[k] += s * Math.exp(-d2 / (2 * sb * sb));
          core[k] += s * Math.exp(-d2 / (2 * sc * sc));
        }
      }
    }
    const lights2 = new Float32Array(TW * TH);
    for (let j = 0; j < TH; j++) {
      for (let i = 0; i < TW; i++) {
        const k = j * TW + i;
        const l = smooth(0.35, 0.8, land[k]);
        if (!l) continue;
        const gi = i >> 1, gj = j >> 1;
        const town = hash2(gi, gj + 9001) < Math.min(0.5, sprawl[k]) * 0.08 ? 0.15 + 0.35 * hash2(gi + 7, gj) : 0;
        lights2[k] = l * Math.min(1.3, core[k] * 1.2 + town);
      }
    }
    const sample = (A3, fi, fj) => {
      let i0 = Math.floor(fi);
      const u = fi - i0;
      i0 = (i0 % TW + TW) % TW;
      const i1 = i0 + 1 === TW ? 0 : i0 + 1;
      const j0 = Math.max(0, Math.min(TH - 2, Math.floor(fj))), v = clamp(fj - j0);
      const a = A3[j0 * TW + i0], b = A3[j0 * TW + i1], c = A3[j0 * TW + TW + i0], d = A3[j0 * TW + TW + i1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const onGlobe = new Uint8Array(N4);
    const texI = new Float32Array(N4), texJ = new Float32Array(N4);
    const depth = new Float32Array(N4);
    const toSun = new Float32Array(N4);
    const stars = new Float32Array(N4);
    for (let r = 0; r < H; r++) {
      for (let x = 0; x < W; x++) {
        const k = r * W + x;
        const sx = (x + 0.5 - CX2) / R, sy = (CY - (r + 0.5)) / R;
        const d = Math.hypot(sx, sy);
        toSun[k] = Math.hypot(x + 0.5 - SUN[0], r + 0.5 - SUN[1]);
        if (d < 1) {
          onGlobe[k] = 1;
          const nz = Math.sqrt(1 - d * d);
          const lat = Math.asin(sy * P[1] + nz * P[2]);
          const lon = LON_C + Math.atan2(sx, sy * G[1] + nz * G[2]) / DEG;
          texI[k] = (lon + 180) * TS - 0.5;
          texJ[k] = (LAT1 - lat / DEG) * TS - 0.5;
          depth[k] = (1 - d) * R;
        } else {
          depth[k] = (d - 1) * R;
          if (hash2(x, r * 3 + 11) > 0.986) stars[k] = 0.3 + 0.6 * hash2(r, x + 5) ** 2;
        }
      }
    }
    const HUBS = CITIES.map((c, i) => c[2] >= 0.5 ? i : -1).filter((i) => i >= 0);
    const unit = CITIES.map(([lon, lat]) => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)]);
    const near = CITIES.map((_, a) => {
      const list = [];
      for (const b of HUBS) {
        const w = Math.acos(Math.min(1, unit[a][0] * unit[b][0] + unit[a][1] * unit[b][1] + unit[a][2] * unit[b][2]));
        if (w > 0.1 && w < 0.5) list.push(b);
      }
      return list;
    });
    const view = (c, spin, o) => {
      const [lon, lat] = CITIES[c];
      const rel = (lon - LON_C) * DEG + spin;
      const cl = Math.cos(lat * DEG), sl = Math.sin(lat * DEG), cr = Math.cos(rel) * cl;
      o[0] = cl * Math.sin(rel);
      o[1] = cr * G[1] + sl * P[1];
      o[2] = cr * G[2] + sl * P[2];
    };
    const tmp = new Float64Array(3);
    const shown = (c, spin) => {
      view(c, spin, tmp);
      const x = CX2 + tmp[0] * R, y = CY - tmp[1] * R;
      return tmp[2] > 0.25 && x > 10 && x < W - 10 && y > 56 && y < H - 4;
    };
    const aO = new Float32Array(N4), aT = new Float32Array(N4);
    const splatS = (A3, sx, sy, w) => {
      const fx = sx - 0.5, fy = sy - 0.5;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0;
      for (let q = 0; q < 4; q++) {
        const x = x0 + (q & 1), y = y0 + (q >> 1);
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        A3[y * W + x] += w * (q & 1 ? u : 1 - u) * (q >> 1 ? v : 1 - v);
      }
    };
    const splat = (A3, px, py, pz, w) => {
      if (pz < 0 && px * px + py * py < 1) return;
      splatS(A3, CX2 + px * R, CY - py * R, w);
    };
    const blob = (A3, sx, sy, rad, w) => {
      const n = Math.ceil(rad * 2.5);
      for (let dy = -n; dy <= n; dy++)
        for (let dx = -n; dx <= n; dx++) {
          const x = Math.round(sx) + dx, y = Math.round(sy) + dy;
          if (x < 0 || x >= W || y < 0 || y >= H) continue;
          const ex = x + 0.5 - sx, ey = y + 0.5 - sy;
          A3[y * W + x] += w * Math.exp(-(ex * ex + ey * ey) / (2 * rad * rad));
        }
    };
    const A2 = new Float64Array(3), B = new Float64Array(3);
    const ease6 = (p) => p * p * (3 - 2 * p);
    const LAND_T = 1.1;
    const request = (slot, t) => {
      const u = t + hash2(slot, 7) * PD;
      const cyc = Math.floor(u / PD), local = u - cyc * PD;
      const c = (cyc % NC + NC) % NC;
      const spin0 = (t - local) / DAY * Math.PI * 2;
      let a = -1;
      for (let k = 0; k < 40 && a < 0; k++) {
        const cand = HUBS[Math.floor(hash2(slot * 977 + c, k * 13 + 1) * HUBS.length)];
        if (hash2(cand + k * 31, c * 7 + slot) < CITIES[cand][2] && shown(cand, spin0)) a = cand;
      }
      if (a < 0) return;
      let b = -1;
      const list = near[a];
      for (let k = 0; k < 16 && b < 0 && list.length; k++) {
        const cand = list[Math.floor(hash2(slot * 131 + c, k + 50) * list.length)];
        if (shown(cand, spin0)) b = cand;
      }
      if (b < 0) return;
      const spin = t / DAY * Math.PI * 2;
      view(a, spin, A2);
      view(b, spin, B);
      const om = Math.acos(Math.min(1, A2[0] * B[0] + A2[1] * B[1] + A2[2] * B[2])), so = Math.sin(om);
      const dur = 0.9 + om * 3.2;
      const p = (local - hash2(slot * 7 + c, 3) * 1.2) / dur;
      if (p < 0) return;
      const lift = 0.015 + 0.17 * om;
      const pt = (s, o) => {
        const ka = Math.sin((1 - s) * om) / so, kb = Math.sin(s * om) / so;
        const h = 1 + lift * Math.sin(Math.PI * s);
        o[0] = (ka * A2[0] + kb * B[0]) * h;
        o[1] = (ka * A2[1] + kb * B[1]) * h;
        o[2] = (ka * A2[2] + kb * B[2]) * h;
      };
      const steps = Math.ceil(om * R * 2.4) + 8;
      const cell = om * R * 1.3 / steps;
      const ax = CX2 + A2[0] * R, ay = CY - A2[1] * R, bx = CX2 + B[0] * R, by = CY - B[1] * R;
      if (p <= 1) {
        const sh = ease6(p);
        const TL = 0.35;
        for (let i = 0; i <= steps; i++) {
          const s = i / steps * sh;
          const tail = s > sh - TL ? ((s - (sh - TL)) / TL) ** 1.5 : 0;
          pt(s, tmp);
          splat(aO, tmp[0], tmp[1], tmp[2], (0.2 + 2.2 * tail) * cell * sh);
        }
        pt(sh, tmp);
        if (!(tmp[2] < 0 && tmp[0] * tmp[0] + tmp[1] * tmp[1] < 1)) blob(aO, CX2 + tmp[0] * R, CY - tmp[1] * R, 0.75, 2.4);
        blob(aO, ax, ay, 0.9, 2.4 * Math.exp(-p * 6) + 0.3);
        return;
      }
      const e = (p - 1) * dur / LAND_T;
      if (e > 1) return;
      const fade = (1 - e) * (1 - e);
      for (let i = 0; i <= steps; i += 2) {
        pt(i / steps, tmp);
        splat(aO, tmp[0], tmp[1], tmp[2], 0.5 * cell * fade);
      }
      blob(aT, bx, by, 0.85, 2.6 * Math.exp(-e * 4) + 0.3 * fade);
      const ex = [B[2], 0, -B[0]];
      const el = Math.hypot(ex[0], ex[2]) || 1;
      ex[0] /= el, ex[2] /= el;
      const nx = B[1] * ex[2] - B[2] * ex[1], ny = B[2] * ex[0] - B[0] * ex[2], nz = B[0] * ex[1] - B[1] * ex[0];
      const rad = (2 + 9 * Math.sqrt(e)) / R;
      for (let i = 0; i < 48; i++) {
        const th = i / 48 * Math.PI * 2, cs = Math.cos(th) * rad, sn = Math.sin(th) * rad;
        splat(aT, B[0] + cs * ex[0] + sn * nx, B[1] + cs * ex[1] + sn * ny, B[2] + cs * ex[2] + sn * nz, 0.5 * fade);
      }
    };
    return (t, { color } = {}) => {
      const spinT = t / DAY * 360 * TS;
      const flare = 1 + 0.08 * Math.sin(t / 12 * Math.PI * 2);
      aO.fill(0), aT.fill(0);
      for (let s = 0; s < SLOTS; s++) request(s, t);
      for (let r = 0; r < H; r++) {
        for (let x = 0; x < W; x++) {
          const k = r * W + x;
          const e = depth[k], ds = toSun[k];
          const dawn = Math.exp(-ds / 30);
          const warm = Math.exp(-ds / 85);
          let cr = 0, cg = 0, cb = 0, floor = 0;
          if (onGlobe[k]) {
            const fi = texI[k] - spinT, fj = texJ[k];
            const l = sample(land, fi, fj);
            const rl = sample(relief, fi, fj);
            const tone = 0.75 + 0.6 * rl;
            cr = mix(5e-3, 0.04 * tone, l);
            cg = mix(0.01, 0.045 * tone, l);
            cb = mix(0.03, 0.06 * tone, l);
            const li = sample(lights2, fi, fj);
            if (li > 0.01) {
              const g = Math.min(1.2, li * 1.25);
              cr += g * 0.95, cg += g * (0.6 + 0.25 * g), cb += g * (0.22 + 0.35 * g * g);
            }
            const edge = Math.exp(-e / 1.2) * 0.6, haze = Math.exp(-e / 6) * 0.07;
            const dim2 = 1 - 0.45 * Math.exp(-e / 5);
            cr = cr * dim2 + edge * mix(0.12, ORANGE[0] * 1.1, warm) + haze * mix(0.15, 0.9, warm);
            cg = cg * dim2 + edge * mix(0.2, ORANGE[1] * 1.1, warm) + haze * mix(0.25, 0.45, warm);
            cb = cb * dim2 + edge * mix(0.45, ORANGE[2], warm) + haze * mix(0.6, 0.12, warm);
            const sl = Math.exp(-ds / 8) * 0.4 * Math.exp(-e / 4);
            cr += sl * 0.95, cg += sl * 0.55, cb += sl * 0.2;
            floor = 0.06;
          } else {
            const rim = Math.exp(-e / 1.3) * 0.85 + Math.exp(-e / 5) * 0.2;
            const w = clamp(warm * 1.25);
            cr = 4e-3 + rim * mix(0.07, ORANGE[0], w);
            cg = 7e-3 + rim * mix(0.13, ORANGE[1], w);
            cb = 0.02 + rim * mix(0.34, ORANGE[2], w);
            const st = stars[k];
            if (st) {
              const tw = 0.7 + 0.3 * Math.sin(t / 24 * Math.PI * 2 * (1 + (k * 7 & 3)) + k);
              const s = st * tw * smooth(4, 14, e) * (1 - dawn);
              cr = Math.max(cr, s * 0.85), cg = Math.max(cg, s * 0.9), cb = Math.max(cb, s);
            }
          }
          const dx = x + 0.5 - SUN[0], dy = r + 0.5 - SUN[1];
          const tan = -dx * Math.sin(SUN_A) - dy * Math.cos(SUN_A);
          const across = dx * Math.cos(SUN_A) - dy * Math.sin(SUN_A);
          const streak = Math.exp(-((across / 0.8) ** 2)) * Math.exp(-Math.abs(tan) / 26) * 0.8;
          const sun = (Math.exp(-ds / 1.2) * 2.6 + Math.exp(-ds / 4) * 0.55) * flare;
          cr += sun + streak, cg += sun * 0.85 + streak * 0.62, cb += sun * 0.62 + streak * 0.22;
          const req = aO[k] + aT[k];
          let pin = -1;
          if (req > 0.02) {
            const cover = 1 - 0.75 * Math.min(1, req * 1.5);
            cr = cr * cover + aO[k] * ORANGE[0] + aT[k] * TANGERINE[0];
            cg = cg * cover + aO[k] * ORANGE[1] + aT[k] * TANGERINE[1];
            cb = cb * cover + aO[k] * ORANGE[2] + aT[k] * TANGERINE[2];
            if (req > 0.06) pin = aO[k] >= aT[k] ? I_ORANGE : I_TANGERINE;
          }
          const peak = Math.max(cr, cg, cb, 1e-4);
          const level = clamp(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.98);
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS[step];
          if (color) {
            if (pin >= 0 && step) color[k] = pin;
            else {
              const want = step ? Math.min(1, (level + 0.06) / COVER[step]) : 0;
              const s = Math.min(0.3 + 0.7 * want, 0.22 + peak * 2.2) / peak;
              color[k] = nearest(clamp(cr * s), clamp(cg * s), clamp(cb * s));
            }
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H; r++) lines.push(out.slice(r * W, (r + 1) * W).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/snow-panorama.js
  var snow_panorama_exports = {};
  __export(snow_panorama_exports, {
    default: () => snow_panorama_default,
    meta: () => meta8
  });

  // web/artwork/snow-train.ts
  var snow_train_exports = {};
  __export(snow_train_exports, {
    default: () => snowTrain,
    meta: () => meta7,
    villageBases: () => villageBases
  });
  var meta7 = {
    name: "snow train",
    category: "scenes",
    note: "a lit train crossing a snowy stone viaduct at night as snow falls",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#070b16",
    palette: [
      "#0c1428",
      "#121d38",
      "#19284a",
      "#22345e",
      "#2d4374",
      "#3b548a",
      "#4d68a0",
      "#6480b4",
      "#7f99c6",
      "#9db3d6",
      "#bccde4",
      "#d9e4f1",
      "#f1f5fb",
      "#ffe7b0",
      "#ffc56e",
      "#f29a3c",
      "#b8642a",
      "#6e3a22",
      "#3e1420",
      "#6a1e26",
      "#9a2c2e",
      "#ff4a3d",
      "#0b1a1e",
      "#11262a",
      "#1a3436",
      "#26474a",
      "#1e2230",
      "#2c3242",
      "#3e4658",
      "#586276",
      "#7c8698"
    ]
  };
  var W2 = meta7.cols;
  var H2 = meta7.rows;
  var MOON = [232, 15];
  var MOON_R = 7;
  var ROOF = 42;
  var LAMP_Y = 47;
  var SPEED = 7;
  var LEN = 156;
  var MOUTH = 265;
  var PERIOD = MOUTH + LEN + 40;
  var DOTS2 = " \xB7\u2022\u25CF";
  var COVER2 = [0, 0.3, 0.6, 1];
  var BAYER2 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SKY = 0;
  var FAR = 1;
  var STONE = 2;
  var CAP = 3;
  var FRONT = 4;
  var RIVER = 5;
  var PANE = 6;
  var MOUTH_K = 7;
  function hash3(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise3(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash3(x0, yi), b = hash3(x1, yi), c = hash3(x0, yi + 1), d = hash3(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm2(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise3(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp2 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth2 = (a, b, v) => {
    const k = clamp2((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix2 = (a, b, k) => a + (b - a) * k;
  var hex3 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var ground = (x) => Math.min(50 + 30 * smooth2(5, 74, x) + 8 * smooth2(80, 128, x), 88 - 39 * smooth2(184, 252, x) - 30 * smooth2(250, 280, x) + 37 * smooth2(280, 349, x) - 6 * smooth2(349, 375, x)) + 1.6 * (fbm2(x * 0.09, 2.3, 3, 0) - 0.5);
  var ridge = (x) => 34 - 17 * Math.exp(-(((x - 32) / 25) ** 2)) - 24 * Math.exp(-(((x - 310) / 25) ** 2)) - 9 * Math.exp(-(((x - 359) / 16) ** 2)) - 18 * Math.exp(-(((x - 132) / 30) ** 2)) - 9 * Math.exp(-(((x - 198) / 16) ** 2)) - 5 * Math.exp(-(((x - 258) / 22) ** 2)) + 7 * (fbm2(x * 0.06, 0.5, 4, 0) - 0.5) + 2.5 * (fbm2(x * 0.3, 4.5, 2, 0) - 0.5);
  var woods = (x) => 76 + 6 * (fbm2(x * 0.04, 7.1, 3, 0) - 0.5) - 6 * smooth2(120, 80, x) - 6 * smooth2(190, 240, x);
  var riverY = (x) => 93.5 + 1.8 * Math.sin(x * 0.045 + 0.6) + 0.8 * Math.sin(x * 0.13);
  var riverW = (x) => 2.4 + 0.8 * Math.sin(x * 0.07 + 2);
  var villageBases = [[195, 10], [208, 9], [221, 10]].map(([x0, width2]) => Math.round(Math.max(...Array.from({ length: width2 + 1 }, (_, i) => Math.fround(ground(x0 + i + 0.5))))) + 1);
  function pine(x, y, cx, base, h, w) {
    const dy = y - (base - h);
    if (dy < 0 || dy > h) return 0;
    const dx = x + 0.5 - cx;
    if (dy > h - 1.5) return Math.abs(dx) < 0.6 ? 1 : 0;
    const tiers = Math.max(2, Math.round(h / 4));
    const tier = dy / (h - 1.5) * tiers;
    const local = tier - Math.floor(tier);
    const hw = w * ((Math.floor(tier) + 0.35 + 0.65 * local) / tiers) + 0.35;
    if (Math.abs(dx) > hw) return 0;
    const top3 = local < 0.3 && Math.abs(dx) > hw * 0.35;
    const lee = dx > hw * 0.45 && hash3(x * 3 + 1, y * 7 | 0) > 0.45;
    return top3 || lee || dy < 1.2 ? 2 : 1;
  }
  function snowTrain() {
    const P5 = meta7.palette.map(hex3);
    const N4 = W2 * H2;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const kind = new Uint8Array(N4);
    const br = new Float32Array(N4), bg = new Float32Array(N4), bb = new Float32Array(N4);
    const flo = new Float32Array(N4);
    const set = (k, kd, r, g, b, f) => {
      kind[k] = kd, br[k] = r, bg[k] = g, bb[k] = b, flo[k] = f;
    };
    const G3 = new Float32Array(W2 + 1), R6 = new Float32Array(W2 + 1), B = new Float32Array(W2 + 1);
    for (let x = 0; x <= W2; x++) G3[x] = ground(x + 0.5), R6[x] = ridge(x + 0.5), B[x] = woods(x + 0.5);
    const relief = (x, y) => {
      const n = fbm2(x * 0.05 + y * 0.03, y * 0.11, 4, 0);
      return 1 - Math.abs(2 * n - 1);
    };
    for (let r = 0; r < H2; r++) {
      for (let x = 0; x < W2; x++) {
        const k = r * W2 + x;
        const y = r + 0.5;
        const v = y / 50;
        const dmx = x + 0.5 - MOON[0], dmy = y - MOON[1];
        const dm = Math.sqrt(dmx * dmx + dmy * dmy);
        const halo = Math.exp(-dm / 26) * 0.3 + Math.exp(-dm / 10) * 0.4;
        const veil = 0.88 + 0.24 * fbm2(x * 0.05, y * 0.08, 3, 0);
        set(k, SKY, (0.015 + 0.06 * v * v) * veil + 0.26 * halo, (0.025 + 0.08 * v * v) * veil + 0.31 * halo, (0.06 + 0.15 * v * v) * veil + 0.38 * halo, 0.04);
        if (y >= R6[x]) {
          const depth = y - R6[x];
          const fall = (R6[Math.min(W2, x + 3)] - R6[Math.max(0, x - 3)]) / 6;
          const h0 = relief(x, y);
          const face = clamp2(0.45 + fall * 1.6 + 5 * (h0 - relief(x + 1.3, y - 0.9)));
          const streak = noise3(x * 0.3 + y * 0.12, y * 0.05, 0);
          const rim = smooth2(2, 0, depth) * 0.45;
          const s = ((0.16 + 0.95 * face * face) * (0.7 + 0.45 * streak) + rim) * (1 - 0.75 * smooth2(7, 22, depth));
          let cr = 0.52 * s, cg = 0.62 * s, cb = 0.88 * s;
          const mist = smooth2(36, 52, y);
          cr = mix2(cr, 0.3, mist * 0.92), cg = mix2(cg, 0.38, mist * 0.92), cb = mix2(cb, 0.57, mist * 0.92);
          set(k, FAR, cr, cg, cb, 0.12);
        }
        if (y >= B[x]) {
          const fleck = hash3(x * 5 + 3, r * 9 + 1) > 0.8 ? 1 : 0;
          const deep = smooth2(B[x], B[x] + 10, y);
          const n = fbm2(x * 0.2, y * 0.3, 2, 0);
          const m = 0.5 * (1 - deep);
          set(k, FAR, mix2(0.03 + 0.2 * fleck * n, 0.2, m), mix2(0.06 + 0.25 * fleck * n, 0.26, m), mix2(0.09 + 0.36 * fleck * n, 0.4, m), 0.05);
        }
      }
    }
    for (let x = -2; x < W2 + 2; x += 1.6 + hash3(x * 13 | 0, 21) * 1.8) {
      const cx = x + hash3(x * 7 | 0, 22);
      const base = woods(cx) + 3;
      const h = 4 + hash3(cx * 11 | 0, 23) * 5;
      const w = 1.3 + hash3(cx * 5 | 0, 24) * 1;
      for (let r = Math.max(0, Math.floor(base - h)); r < Math.min(H2, base + 1); r++) {
        for (let xx = Math.max(0, Math.floor(cx - w - 1)); xx < Math.min(W2, cx + w + 1); xx++) {
          const p = pine(xx, r + 0.5, cx, base, h, w);
          if (!p) continue;
          const m = 0.45;
          if (p === 2) set(r * W2 + xx, FAR, mix2(0.32, 0.22, m), mix2(0.4, 0.28, m), mix2(0.58, 0.42, m), 0.1);
          else set(r * W2 + xx, FAR, mix2(0.05, 0.2, m * 0.6), mix2(0.09, 0.26, m * 0.6), mix2(0.11, 0.4, m * 0.6), 0.08);
        }
      }
    }
    for (let r = 0; r < H2; r++) {
      for (let x = 0; x < W2; x++) {
        const k = r * W2 + x;
        const y = r + 0.5;
        const g = G3[x];
        if (x < 256 && y >= 49 && y < g + 0.5) {
          const i = Math.round((x + 0.5 - 8) / 20);
          const dx = x + 0.5 - (8 + 20 * i);
          const hw = 7 - Math.max(0, y - 66) * 0.05;
          const open = y > 59 && (y < 66 ? dx * dx + (y - 66) ** 2 < 49 : Math.abs(dx) < hw);
          if (!open) {
            const course = Math.floor((r - 49) / 3);
            const bx = Math.floor((x + (course & 1) * 3) / 6);
            const mortar = (r - 49) % 3 === 0 || (x + (course & 1) * 3) % 6 === 0;
            let s = 0.55 + 0.4 * hash3(bx, course) + 0.25 * fbm2(x * 0.3, y * 0.3, 2, 0);
            if (mortar) s *= 0.6;
            const ring = y > 57 && y < 67 && Math.sqrt(dx * dx + (y - 66) ** 2) < 9.2 && Math.abs(dx) < 9;
            if (ring) s *= 1.3;
            if (y >= 59 && Math.abs(dx) > (y < 66 ? Math.sqrt(Math.max(0, 49 - (y - 66) ** 2)) : hw) - 0.1 && dx < 0 && dx > -hw - 1.5) s *= 1.6;
            const mist = smooth2(62, 92, y) * 0.2;
            let cr = mix2(0.07 * s, 0.16, mist), cg = mix2(0.085 * s, 0.2, mist), cb = mix2(0.13 * s, 0.3, mist);
            let kd = STONE;
            if (r === 49) {
              const n = 0.85 + 0.15 * hash3(x, 77);
              cr = 0.62 * n, cg = 0.7 * n, cb = 0.86 * n, kd = CAP;
            } else if (r === 53 || r === 66) {
              const n = hash3(x * 3, r) > 0.3 ? 1 : 0.5;
              cr = 0.5 * n, cg = 0.58 * n, cb = 0.76 * n;
            } else if (r === 54) {
              cr *= 0.45, cg *= 0.45, cb *= 0.5;
            }
            set(k, kd, cr, cg, cb, kd === CAP ? 0.12 : 0.03);
          }
        }
        if (y >= g) {
          const slope = G3[Math.min(W2, x + 1)] - g;
          const face = clamp2(0.5 + slope * 1.4);
          const crest = Math.exp(-(y - g) / 2.5) * 0.18;
          const ripple = 0.06 * Math.sin(x * 0.35 + y * 1.1 + fbm2(x * 0.05, y * 0.05, 2, 0) * 9);
          const s = 0.12 + 0.24 * fbm2(x * 0.07, y * 0.12, 4, 0) + 0.34 * face + 1.8 * crest + ripple;
          set(k, FRONT, 0.42 * s, 0.53 * s, 0.82 * s, 0.1);
          const ry = riverY(x + 0.5), rw = riverW(x + 0.5);
          if (Math.abs(y - ry) < rw && y > g + 2) {
            const n = fbm2(x * 0.12, y * 0.7, 3, 0);
            const crack = Math.abs(noise3(x * 0.22, y * 0.9, 0) - 0.5) < 0.035 ? 0.18 : 0;
            const edge = smooth2(rw, rw - 1.2, Math.abs(y - ry));
            set(k, RIVER, (0.2 + 0.16 * n + crack) * edge + 0.4 * (1 - edge), (0.28 + 0.2 * n + crack) * edge + 0.46 * (1 - edge), (0.44 + 0.24 * n + crack) * edge + 0.62 * (1 - edge), 0.16);
          }
          if (y > 98 + 1.5 * noise3(x * 0.1, 3, 0)) {
            set(k, FRONT, 0.22, 0.27, 0.4, 0.12);
          }
        }
        if (x >= 254 && x < 269 && y >= 35 && y < 53) {
          const dx = x + 0.5 - 261.5;
          const open = (y >= 45 ? Math.abs(dx) < 4.5 : dx * dx + (y - 45) ** 2 < 20.25) && y < 52.5;
          if (open) set(k, MOUTH_K, 0.015, 0.015, 0.03, 0);
          else if (r === 35) set(k, CAP, 0.62, 0.7, 0.86, 0.12);
          else {
            const ring = Math.sqrt(dx * dx + (y - 45) ** 2) < 6.2 && y < 46;
            const mortar = (r - 35) % 3 === 0 || (x + (r / 3 & 1) * 3) % 5 === 0;
            const s = (0.5 + 0.3 * hash3(x >> 2, r / 3 | 0)) * (mortar ? 0.75 : 1) * (ring ? 1.2 : 1);
            set(k, STONE, 0.21 * s, 0.24 * s, 0.32 * s, 0.12);
          }
        }
      }
    }
    const chimneys = [];
    const panes = [];
    for (const [x0, w] of [[195, 10], [208, 9], [221, 10]]) {
      let base = 0;
      for (let x = x0; x <= x0 + w; x++) base = Math.max(base, G3[x]);
      base = Math.round(base) + 1;
      for (let r = base - 9; r <= base; r++) {
        for (let x = x0 - 1; x <= x0 + w + 1; x++) {
          const k = r * W2 + x;
          const y = r + 0.5;
          if (r > base - 5 && x >= x0 && x <= x0 + w) {
            const s = 0.6 + 0.4 * hash3(x, r * 3);
            set(k, FRONT, 0.06 * s, 0.065 * s, 0.09 * s, 0.02);
            if ((x === x0 + 2 || x === x0 + 3 || x === x0 + w - 3 || x === x0 + w - 2) && r >= base - 3 && r <= base - 2) {
              set(k, PANE, 1, 0.74, 0.34, 0.3);
              panes.push([x + 0.5, y]);
            }
            if (r === base && hash3(x, 91) > 0.4) set(k, FRONT, 0.5, 0.58, 0.78, 0.2);
          } else if (r <= base - 5) {
            const half = (w / 2 + 1.5) * ((y - (base - 9)) / 4.5);
            const cx2 = x0 + w / 2 + 0.5;
            if (Math.abs(x + 0.5 - cx2) <= half) {
              const lit = x + 0.5 > cx2 ? 1 : 0.82;
              set(k, FRONT, 0.84 * lit, 0.89 * lit, 1 * lit, 0.3);
              if (r === base - 5) set(k, FRONT, 0.05, 0.05, 0.08, 0.02);
            }
          }
        }
      }
      const cx = x0 + w - 2;
      for (let r = base - 10; r < base - 7; r++) set(r * W2 + cx, FRONT, 0.14, 0.1, 0.1, 0.08);
      set((base - 10) * W2 + cx, FRONT, 0.6, 0.68, 0.86, 0.2);
      chimneys.push([cx + 0.5, base - 10]);
    }
    const trees = [];
    const plant = (from, to, gap, hMin, hMax, seed) => {
      for (let x = from; x < to; x += gap + hash3(x * 7 | 0, seed) * gap) {
        if (x > 194 && x < 236) continue;
        const h = hMin + hash3(x * 3 | 0, seed + 1) * (hMax - hMin);
        trees.push([x, G3[Math.max(0, Math.min(W2, Math.round(x)))] + 1.5, h, h * 0.36]);
      }
    };
    plant(0, 70, 3, 5, 11, 15);
    plant(106, 150, 3.5, 6, 11, 40);
    plant(182, 254, 3, 6, 12, 50);
    plant(269, 363, 3, 8, 14, 60);
    for (let i = 0; i < 290; i++) {
      const x = hash3(i, 71) * 366 - 3;
      const g = G3[Math.max(0, Math.min(W2, Math.round(x)))];
      const base = g + 4 + hash3(i, 72) * (93 - g);
      if (base > 91 || x > 188 && x < 236 && base < g + 14 || x < 176 && x > 120 || x > 250 && x < 272 && base < 56) continue;
      const h = 5 + hash3(i, 73) * 5;
      trees.push([x, base, h, h * 0.38]);
    }
    trees.push([192, G3[192] + 1.5, 12, 4.2], [238, G3[238] + 1.5, 10, 3.6], [241, G3[241] + 1.5, 13, 4.5]);
    trees.sort((a, b) => a[1] - b[1]);
    trees.push([7, 83, 38, 11], [22, 85, 31, 9], [348, 89, 41, 12], [358, 79, 32, 9]);
    for (const [cx, base, h, w] of trees) {
      const big = h > 20;
      for (let r = Math.max(0, Math.floor(base - h)); r < Math.min(H2, base + 1); r++) {
        for (let x = Math.max(0, Math.floor(cx - w - 1)); x < Math.min(W2, cx + w + 1); x++) {
          const p = pine(x, r + 0.5, cx, base, h, w);
          if (!p) continue;
          const k = r * W2 + x;
          if (p === 2) {
            const s = big ? 0.75 : 0.9 + 0.2 * hash3(x, r);
            set(k, FRONT, 0.66 * s, 0.74 * s, 0.94 * s, 0.2);
          } else {
            const s = big ? 0.5 : 0.7 + 0.5 * hash3(x * 3, r);
            set(k, FRONT, 0.04 * s, 0.1 * s, 0.11 * s, 0.05);
          }
        }
      }
    }
    for (let r = 0; r < H2; r++) {
      for (let x = 180; x < 240; x++) {
        const k = r * W2 + x;
        if (kind[k] !== FRONT || bb[k] < 0.15) continue;
        let a = 0;
        for (const [px, py] of panes) {
          const d = Math.sqrt((x + 0.5 - px) ** 2 + ((r + 0.5 - py) * 1.3) ** 2);
          a += Math.exp(-d / 1.5) * 0.2;
        }
        br[k] += a, bg[k] += a * 0.6, bb[k] += a * 0.22;
      }
    }
    const CW4 = 600, CH = 40;
    const cloud = new Float32Array(CW4 * CH);
    for (let r = 0; r < CH; r++) {
      for (let x = 0; x < CW4; x++) {
        const y = r + 0.5;
        const q = fbm2(x * 6e-3, y * 0.04, 3, CW4 * 6e-3);
        const d = fbm2(x * 0.014 + q * 2, y * 0.09 + q, 5, CW4 * 0.014);
        cloud[r * CW4 + x] = smooth2(0.5, 0.68, d + 0.06 * Math.sin(y * 0.35)) * smooth2(2, 10, y) * smooth2(CH, 24, y);
      }
    }
    const LAYERS = [
      { n: 420, fall: 2.4, sway: 0.7, big: false, v: 0.24, front: false },
      { n: 200, fall: 5, sway: 1.3, big: false, v: 0.55, front: true },
      { n: 60, fall: 9.5, sway: 2.4, big: true, v: 0.95, front: true }
    ].map((L3, li) => ({
      ...L3,
      seeds: Array.from({ length: Math.round(1.8 * L3.n) }, (_, i) => [hash3(i, li * 31 + 1) * W2, hash3(i, li * 31 + 2) * (H2 + 6), hash3(i, li * 31 + 3) * 6.28, 0.6 + hash3(i, li * 31 + 4) * 0.8])
    }));
    const back = new Float32Array(N4);
    const front = new Float32Array(N4);
    const put = (buf, x, r, v) => {
      if (r < 0 || r >= H2) return;
      const xi = (x % W2 + W2) % W2, k = r * W2 + xi;
      if (v > buf[k]) buf[k] = v;
    };
    const windows = (u) => {
      if (u < 0 || u >= LEN) return 0;
      if (u < 26) return u > 8 && u < 12 ? 0.4 : 0;
      const c = (u - 28) % 26;
      return u >= 28 && c >= 2 && c < 22 ? 1 : 0;
    };
    return (t, { color } = {}) => {
      const F4 = MOUTH - (SPEED * t + 135) % PERIOD;
      const drift = t * 1.1;
      back.fill(0);
      front.fill(0);
      for (const L3 of LAYERS) {
        const buf = L3.front ? front : back;
        for (const [x0, y0, ph, sp] of L3.seeds) {
          const y = (y0 + L3.fall * sp * t) % (H2 + 6) - 3;
          const x = x0 - 0.4 * L3.fall * sp * t + L3.sway * Math.sin(t * 0.9 * sp + ph);
          const xi = Math.round(x), ri = Math.round(y);
          put(buf, xi, ri, L3.v);
          if (L3.big) {
            put(buf, xi - 1, ri, L3.v * 0.45), put(buf, xi + 1, ri, L3.v * 0.45);
            put(buf, xi, ri - 1, L3.v * 0.45), put(buf, xi, ri + 1, L3.v * 0.45);
          }
        }
      }
      for (let r = 0; r < H2; r++) {
        const y = r + 0.5;
        for (let x = 0; x < W2; x++) {
          const k = r * W2 + x;
          const m = kind[k];
          let cr = br[k], cg = bg[k], cbl = bb[k], floor = flo[k], fade = 1;
          if (m === SKY) {
            const dmx = x + 0.5 - MOON[0], dmy = y - MOON[1];
            const dm = Math.sqrt(dmx * dmx + dmy * dmy);
            let c = 0;
            if (r < CH) {
              const sx = x + drift, ix = Math.floor(sx), fx = sx - ix;
              const i0 = r * CW4 + ix % CW4, i1 = r * CW4 + (ix + 1) % CW4;
              c = cloud[i0] + (cloud[i1] - cloud[i0]) * fx;
            }
            if (dm < MOON_R) {
              const face = 0.84 + 0.16 * fbm2(x * 0.45, y * 0.45, 2, 0);
              const a = (1 - c * 0.55) * smooth2(MOON_R, MOON_R - 1, dm);
              cr = mix2(cr, 0.97 * face, a), cg = mix2(cg, 0.97 * face, a), cbl = mix2(cbl, 1 * face, a);
            } else if (c < 0.1 && hash3(x, r * 3 + 11) > 0.984) {
              const tw = 0.6 + 0.4 * Math.sin(t * (1.5 + hash3(x, r) * 3) + hash3(r, x) * 6.28);
              const s = (0.45 + 0.5 * tw) * smooth2(48, 18, y);
              cr = Math.max(cr, s * 0.9), cg = Math.max(cg, s * 0.93), cbl = Math.max(cbl, s);
            }
            if (c > 0.01) {
              const near = Math.exp(-dm / 24);
              const b = 0.35 + 0.9 * near;
              const a = c * (0.6 + 0.35 * near);
              cr = mix2(cr, 0.32 * b + 0.06, a), cg = mix2(cg, 0.38 * b + 0.07, a), cbl = mix2(cbl, 0.52 * b + 0.12, a);
            }
          } else if (m === RIVER) {
            const road = Math.exp(-(((x + 0.5 - MOON[0]) / 5) ** 2));
            const spark = hash3(x * 7 + (t * 3 | 0), r * 5) > 0.93 ? 1 : 0;
            cr += road * (0.25 + 0.6 * spark), cg += road * (0.28 + 0.6 * spark), cbl += road * (0.32 + 0.6 * spark);
            const u2 = x + 0.5 - F4;
            if (x < MOUTH) {
              const pane = ((u2 - 30) % 4 + 4) % 4 < 2.6 ? 1 : 0.25;
              const lit = windows(u2) * pane * (0.35 + 0.65 * noise3(x * 0.5, y * 1.8, 0)) * smooth2(riverW(x + 0.5) + 0.3, 0.5, Math.abs(y - riverY(x + 0.5)));
              cr += 0.95 * lit, cg += 0.6 * lit, cbl += 0.22 * lit;
              const lamp = Math.exp(-(((u2 + 10) / 9) ** 2)) * 0.5 * (F4 < MOUTH ? 1 : 0);
              cr += lamp, cg += lamp * 0.9, cbl += lamp * 0.7;
            }
          } else if (m === PANE) {
            const g = 0.85 + 0.15 * Math.sin(t * 2.3 + x * 1.7);
            cr = g, cg = 0.72 * g, cbl = 0.32 * g;
          }
          const u = x + 0.5 - F4;
          if (r >= ROOF && r < 49 && u >= 0 && u < LEN && x < MOUTH && (m === SKY || m === FAR || m === MOUTH_K)) {
            let tr = -1, tg = 0, tb = 0;
            if (u < 26) {
              const nose = (48 - r) * 0.85;
              if (u >= nose) {
                const s = r === 43 ? 1.25 : 1;
                tr = 0.46 * s, tg = 0.09 * s, tb = 0.1 * s;
                if (r === ROOF) tr = 0.66, tg = 0.73, tb = 0.9;
                if (r >= 43 && r <= 44 && u < nose + 3.5) tr = 0.12, tg = 0.1, tb = 0.14;
                if (r >= 43 && r <= 45 && u > 8.5 && u < 11.5) tr = 0.8, tg = 0.52, tb = 0.22;
                if (r === 46) tr = 0.62, tg = 0.56, tb = 0.5;
                if (r === 47 && u < 1.6) tr = 1, tg = 0.97, tb = 0.85;
              }
            } else if (u >= 28) {
              const c = (u - 28) % 26;
              if (c < 24) {
                tr = 0.42, tg = 0.08, tb = 0.09;
                if (r === 43) tr = 0.54, tg = 0.11, tb = 0.12;
                if (r === ROOF) {
                  if (c < 0.9 || c > 23.1) tr = -1;
                  else tr = 0.66, tg = 0.73, tb = 0.9;
                } else if ((r === 44 || r === 45) && c >= 2 && c < 22 && (c - 2) % 4 < 2.6) {
                  const wi = Math.floor((u - 28) / 4);
                  const dim2 = hash3(wi, 5) < 0.12 ? 0.45 : 1;
                  const who = hash3(wi, 6) < 0.3 && r === 45 && (c - 2) % 4 < 1.3 ? 0.55 : 1;
                  const g = (0.9 + 0.1 * Math.sin(t * 1.3 + wi)) * dim2 * who;
                  tr = g, tg = 0.72 * g, tb = 0.34 * g;
                } else if (r === 46) tr = 0.62, tg = 0.56, tb = 0.5;
                else if (r >= 47) tr = 0.24, tg = 0.05, tb = 0.07;
                if (u > LEN - 1.5 && r === 47) tr = 1, tg = 0.25, tb = 0.2;
              } else if (r === 46 || r === 47) tr = 0.04, tg = 0.04, tb = 0.06;
            }
            if (tr >= 0) {
              const dark = m === MOUTH_K || x > MOUTH - 9 ? 0.35 : 1;
              cr = tr * dark, cg = tg * dark, cbl = tb * dark, floor = 0.1;
            }
          }
          let beam = 0;
          if (F4 < MOUTH + 30 && r > 28 && r < 66 && m !== FRONT && !(m === STONE && x >= 254)) {
            const lx = Math.min(F4, 256);
            const a = lx - (x + 0.5);
            if (a > 0) {
              const sp = 0.8 + a * 0.2;
              const py = y - LAMP_Y - 0.5 - a * 0.03;
              beam = Math.exp(-a / 60) * (Math.exp(-((py / sp) ** 2)) + 0.18 * Math.exp(-((py / (sp * 2.6)) ** 2))) * (1 - Math.exp(-a / 2));
            }
            const dx = x + 0.5 - F4, dy = y - LAMP_Y - 0.5;
            const d = Math.sqrt(dx * dx + dy * dy);
            const glow = F4 < 257 ? Math.exp(-d / 1.6) * 0.8 + Math.exp(-d / 7) * 0.25 : 0;
            const on = beam * (m === CAP ? 1.2 : 0.6) + glow;
            cr += on, cg += on * 0.92, cbl += on * 0.74;
          }
          let spill = 0;
          if (r > 34 && r < 52 && x < MOUTH) {
            const wu = windows(u) + 0.5 * (windows(u - 2) + windows(u + 2));
            if (wu > 0) {
              spill = wu * (r === 49 ? 0.35 : r < ROOF ? Math.exp(-(ROOF - r) / 2.2) * 0.12 : 0);
              cr += spill, cg += spill * 0.62, cbl += spill * 0.26;
            }
          }
          if (x > 150 && x < 232 && r > 24 && r < 80) {
            let s = 0;
            for (const [sx, sy] of chimneys) {
              const up = sy - y;
              if (up < 0 || up > 30) continue;
              const cx = sx - up * 0.3 - up * up * 0.012 + 2.4 * (noise3(up * 0.15 - t * 0.6, sx, 0) - 0.5) * Math.min(1, up / 6);
              const wd = 0.9 + up * 0.2;
              const n = 0.45 + 0.55 * noise3(x * 0.22 + t * 0.4, y * 0.3 + t * 0.9, 0);
              s += Math.exp(-(((x + 0.5 - cx) / wd) ** 2)) * Math.exp(-up / 13) * n;
            }
            if (s > 0.01) {
              const a = Math.min(0.8, s * 1.4);
              cr = mix2(cr, 0.56, a), cg = mix2(cg, 0.6, a), cbl = mix2(cbl, 0.74, a);
            }
          }
          let flake = m === SKY || m === FAR ? back[k] : 0;
          if (front[k] > flake) flake = front[k];
          if (flake > 0) {
            const hot = beam * 4 + spill * 3;
            cr += flake * (0.62 + hot), cg += flake * (0.68 + hot * 0.86), cbl += flake * (0.82 + hot * 0.6);
          }
          if (r > 92) fade = smooth2(H2 + 2, H2 - 8, y);
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const level = clamp2(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95) * fade;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER2[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS2[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER2[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp2(cr * s), clamp2(cg * s), clamp2(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H2; r++) lines.push(out.slice(r * W2, (r + 1) * W2).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/wide-scene.js
  function wideScene(piece, top3, rows3, margin = 80, decorate) {
    const { cols: cols3, rows: height2 } = piece.meta;
    const right2 = cols3 - margin;
    if (top3 < 0 || top3 + rows3 > height2) throw new RangeError("Invalid scene crop");
    return {
      meta: { ...piece.meta, rows: rows3, halftone: true, sourceColumns: { left: margin, width: right2 - margin } },
      default(options) {
        const frame = piece.default(options);
        const field = new Uint8Array(cols3 * height2);
        const crop = field.subarray(top3 * cols3, (top3 + rows3) * cols3);
        const render2 = (time, { color } = {}) => {
          const image = frame(time, { color: field });
          color?.set(crop);
          return image.slice(top3 * (cols3 + 1), (top3 + rows3) * (cols3 + 1) - 1);
        };
        render2.paint = decorate?.({ cols: cols3, top: top3, rows: rows3, left: margin, right: right2, options });
        return render2;
      }
    };
  }

  // web/artwork/snow-panorama.js
  var bottom = villageBases[1] + 1;
  var top = bottom - 72;
  var scene = wideScene(snow_train_exports, top, bottom - top);
  var meta8 = { ...scene.meta, camera: { top, bottom, anchorHouse: 1 } };
  var snow_panorama_default = scene.default;

  // web/artwork/earthrise-panorama.js
  var earthrise_panorama_exports = {};
  __export(earthrise_panorama_exports, {
    default: () => earthrise_panorama_default,
    meta: () => meta10,
    spacePhrase: () => spacePhrase
  });

  // web/artwork/earthrise.js
  var earthrise_exports = {};
  __export(earthrise_exports, {
    default: () => earthrise,
    meta: () => meta9
  });
  var meta9 = {
    name: "earthrise",
    category: "scenes",
    note: "the earth rising over a cratered lunar horizon in long low sunlight",
    cols: 398,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#030408",
    palette: [
      "#18181b",
      "#232326",
      "#303033",
      "#414143",
      "#555556",
      "#6b6a69",
      "#83817d",
      "#9c9993",
      "#b6b2aa",
      "#cfcac1",
      "#e6e1d8",
      "#f7f4ee",
      "#0c1120",
      "#131a2e",
      "#1b2540",
      "#262f4a",
      "#dfe9ff",
      "#0a2259",
      "#0f2f72",
      "#15408c",
      "#1d53a6",
      "#2a69bf",
      "#4386d3",
      "#6eaeea",
      "#a8d3f6",
      "#e8f0fa",
      "#c2d0e3",
      "#8b9fbc",
      "#2f4a26",
      "#3b5a2c",
      "#5b7238",
      "#7a9150",
      "#77783f",
      "#8f8550",
      "#a8955e",
      "#6b5634",
      "#b9774a",
      "#8a4838"
    ]
  };
  var W3 = meta9.cols;
  var H3 = meta9.rows;
  var EYE2 = 37;
  var F = 112;
  var CAM_H = 20;
  var RM = 1500;
  var ZMAX = 520;
  var EC = [205, 32];
  var ER = 22;
  var LON0 = 3.5;
  var RISE = 5;
  var RISE_T = 150;
  var DOTS3 = " \xB7\u2022\u25CF";
  var COVER3 = [0, 0.3, 0.6, 1];
  var BAYER3 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var BRIGHT = [[24, 9, 1, 4.6], [67, 27, 0.85, 3.4], [99, 12, 0.95, 5.8], [253, 7, 0.8, 4.1], [308, 13, 0.85, 5.2], [365, 51, 1, 3.5]];
  var SUN2 = (() => {
    const v = [0.94, 0.14, -0.3];
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  })();
  function hash4(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise4(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash4(x0, yi), b = hash4(x1, yi), c = hash4(x0, yi + 1), d = hash4(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm3(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise4(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp3 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth3 = (a, b, v) => {
    const k = clamp3((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix3 = (a, b, k) => a + (b - a) * k;
  var hex4 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var bowl = (q, r) => r * ((q < 1 ? -0.36 * (1 - q * q) : 0) + 0.14 * Math.exp(-(((q - 1) / 0.25) ** 2)));
  function craters(X, Z, cell, salt, r0, r1, p) {
    const ci = Math.floor(X / cell), cj = Math.floor(Z / cell);
    let h = 0;
    for (let j = cj - 1; j <= cj + 1; j++) {
      for (let i = ci - 1; i <= ci + 1; i++) {
        if (hash4(i + salt, j - salt) > p)
          continue;
        const cx = (i + hash4(i, j + salt * 3)) * cell, cz = (j + hash4(i + salt * 5, j)) * cell;
        const e = hash4(j + salt, i - salt * 7);
        const r = cell * (r0 + (r1 - r0) * e * e);
        const dx = X - cx, dz = Z - cz, d2 = dx * dx + dz * dz;
        if (d2 > 4 * r * r)
          continue;
        h += bowl(Math.sqrt(d2) / r, r) * 0.95;
      }
    }
    return h;
  }
  var ROCKS = [[30, 50, 2.4], [62, 63, 1.8], [12, 70, 1.3], [-4, 45, 1.2], [90, 55, 1.6], [46, 90, 1.4]];
  function height(X, Z) {
    let h = 6 * fbm3(X * 6e-3 + 50, Z * 6e-3 + 50, 3, 0) + 0.6 * fbm3(X * 0.04, Z * 0.04, 2, 0);
    if (Z > 150) {
      const lift = smooth3(150, 300, Z);
      const m = 1 - Math.abs(2 * fbm3(X * 6e-3 + 7, Z * 6e-3, 4, 0) - 1);
      h += lift * (28 * Math.exp(-(((X + 260) / 230) ** 2)) + 45 * (m * m - 0.35));
      const ridge3 = Math.exp(-(((Z - 205) / 20) ** 2)) * Math.exp(-(((X + 140) / 130) ** 2));
      h += ridge3 * 22 * (0.35 + fbm3(X * 0.018 + 3, Z * 0.01, 3, 0));
    }
    if (Z > 90)
      h += craters(X, Z, 110, 11, 0.14, 0.34, 0.55) * smooth3(90, 150, Z);
    if (Z < 300)
      h += craters(X, Z, 34, 23, 0.12, 0.36, 0.85);
    if (Z < 170)
      h += craters(X, Z, 10, 37, 0.12, 0.34, 0.85) * smooth3(170, 110, Z);
    {
      const dx = X + 24, dz = Z - 58;
      const q = Math.sqrt(dx * dx + dz * dz) / 16;
      if (q < 2)
        h += bowl(q, 16);
    }
    if (Z < 90) {
      const c = 5, ci = Math.floor(X / c), cj = Math.floor(Z / c);
      if (hash4(ci + 91, cj) < 0.14) {
        const bx = (ci + 0.2 + 0.6 * hash4(ci, cj + 92)) * c, bz = (cj + 0.2 + 0.6 * hash4(ci + 93, cj)) * c;
        const br = 0.3 + 0.5 * hash4(ci + 94, cj + 95) ** 2;
        const d2 = ((X - bx) ** 2 + (Z - bz) ** 2) / (br * br);
        if (d2 < 4)
          h += br * 0.9 * Math.exp(-d2 * 1.4);
      }
      for (const [bx, bz, br] of ROCKS) {
        const d2 = ((X - bx) ** 2 + (Z - bz) ** 2) / (br * br);
        if (d2 < 1)
          h += br * (0.85 + 0.3 * noise4(X * 1.3, Z * 1.3, 0)) * Math.sqrt(1 - d2);
      }
    }
    return h;
  }
  function earthrise() {
    const P5 = meta9.palette.map(hex4);
    const N4 = W3 * H3;
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const chars = new Array(N4).fill(" ");
    const cols3 = new Uint8Array(N4);
    const dot = (k, x, r, cr, cg, cb, floor, cap) => {
      const peak = Math.max(cr, cg, cb, 1e-4);
      const level = clamp3(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95);
      const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER3[(r & 3) * 4 + (x & 3)])));
      chars[k] = DOTS3[step];
      const want = step ? Math.min(1, (level + 0.06) / COVER3[step]) : 0;
      const s = Math.min(cap, 0.3 + 0.7 * want) / peak;
      cols3[k] = nearest(clamp3(cr * s), clamp3(cg * s), clamp3(cb * s));
    };
    const ground2 = new Uint8Array(N4);
    const top3 = new Int16Array(W3).fill(H3);
    const gx = new Float32Array(N4), gz = new Float32Array(N4), gy = new Float32Array(N4);
    const camY = height(0, 7) + CAM_H;
    for (let c = 0; c < W3; c++) {
      const dir = (c + 0.5 - 164) / F;
      let topR = H3, Z = 26, prevY = 0, prevZ = 0, prevF = 1e9;
      while (Z < ZMAX && topR > 0) {
        const X = dir * Z;
        const hy = height(X, Z);
        const Y = hy - Z * Z / (2 * RM);
        const yf = EYE2 - F * (Y - camY) / Z + 62 * smooth3(248, 333, c);
        let r0 = Math.max(0, Math.ceil(yf - 0.5));
        for (let r = r0; r < topR; r++) {
          const a = prevF > yf + 1e-6 ? clamp3((prevF - (r + 0.5)) / (prevF - yf)) : 1;
          const k = r * W3 + c;
          ground2[k] = 1;
          gz[k] = prevZ ? mix3(prevZ, Z, a) : Z;
          gx[k] = dir * gz[k];
          gy[k] = prevZ ? mix3(prevY, hy, a) : hy;
        }
        if (r0 < topR)
          topR = r0;
        prevF = yf, prevY = hy, prevZ = Z;
        Z += 0.03 + Z * 0.012;
      }
      top3[c] = topR;
    }
    const sr = new Float32Array(N4), sg = new Float32Array(N4), sb = new Float32Array(N4), sf = new Float32Array(N4), scap = new Float32Array(N4).fill(1);
    for (let r = 0; r < H3; r++) {
      for (let x = 0; x < W3; x++) {
        const k = r * W3 + x;
        if (!ground2[k])
          continue;
        const X = gx[k], Z = gz[k], Y = gy[k];
        const e = 0.1 + Z * 4e-3;
        const hx = (height(X + e, Z) - height(X - e, Z)) / (2 * e);
        const hz = (height(X, Z + e) - height(X, Z - e)) / (2 * e);
        const nl = Math.hypot(hx, 1, hz);
        const lam = (-hx * SUN2[0] + SUN2[1] - hz * SUN2[2]) / nl;
        const vx = -X, vy = camY - Y, vz = -Z, vl = Math.hypot(vx, vy, vz);
        const mu = Math.max(0.02, (-hx * vx + vy - hz * vz) / (nl * vl));
        let lit = 0;
        if (lam > 0) {
          lit = 1;
          let s = 0.1 + Z * 3e-3;
          while (s < 120) {
            const px = X + SUN2[0] * s, pz = Z + SUN2[2] * s, py = Y + SUN2[1] * s;
            const d = py - height(px, pz);
            if (d < 0) {
              lit = 0;
              break;
            }
            lit = Math.min(lit, d * 30 / s);
            s += 0.05 + s * 0.2;
          }
          lit = smooth3(0, 1, lit);
        }
        const albedo = 0.5 + 0.9 * fbm3(X * 0.025 + 3, Z * 0.025, 3, 0) + 0.3 * (fbm3(X * 0.35, Z * 0.35, 2, 0) - 0.5) - 0.22 * smooth3(0.46, 0.64, fbm3(X * 35e-4, Z * 35e-4 + 20, 3, 0));
        const ls = lam > 0 ? (0.2 * lam / (lam + mu) + 2.6 * lam) * lit : 0;
        const vig = 1 - 0.3 * smooth3(84, 102, r) * smooth3(30, 100, Math.abs(x - 164));
        let b = Math.pow((1 - Math.exp(-ls * 1.5)) * albedo, 1) * vig;
        const crest = r - top3[x];
        if (crest < 2 && lit > 0.2)
          b = Math.max(b, (crest ? 0.55 : 0.85) * albedo);
        const fill = lit > 0.02 || b > 0.03 ? 8e-3 + 7e-3 * clamp3(-hz / nl + 0.5) : 0;
        sr[k] = b * 1 + fill * 0.75;
        sg[k] = b * 0.95 + fill * 0.85;
        sb[k] = b * 0.86 + fill * 1.2;
        sf[k] = 0;
        scap[k] = 0.42 + 0.62 * b;
      }
    }
    const near = (x, r) => Math.hypot(x + 0.5 - EC[0], r + 0.5 - (EC[1] - RISE / 2)) < 2 * ER;
    for (let r = 0; r < H3; r++) {
      for (let x = 0; x < W3; x++) {
        const k = r * W3 + x;
        if (ground2[k])
          continue;
        const bandD = (r - (4 + (x - 64) * 0.32)) / 1.05;
        const band = Math.exp(-((bandD / 10) ** 2)) * smooth3(0.35, 0.65, fbm3(x * 0.05, r * 0.08, 3, 0)) * smooth3(184, 134, x);
        let cr = 0, cg = 0, cb = 0, cap = 1;
        const hs = hash4(x * 3 + 1, r * 7 + 2);
        if (hs > 0.994 - 0.05 * band && !near(x, r)) {
          const m = Math.pow(hash4(x + 17, r + 29), 3);
          const s = 0.2 + 0.5 * m;
          const tint2 = hash4(x + 5, r + 77);
          const [tr2, tg2, tb2] = tint2 < 0.3 ? [0.84, 0.9, 1] : tint2 > 0.88 ? [1, 0.93, 0.84] : [0.96, 0.96, 0.98];
          cr = s * tr2, cg = s * tg2, cb = s * tb2;
        }
        sr[k] = cr, sg[k] = cg, sb[k] = cb, sf[k] = 0, scap[k] = cap;
      }
    }
    for (let k = 0; k < N4; k++)
      dot(k, k % W3, k / W3 | 0, sr[k], sg[k], sb[k], sf[k], scap[k]);
    const TW2 = 192, TH2 = 96;
    const tr = new Float32Array(TW2 * TH2), tg = new Float32Array(TW2 * TH2), tb = new Float32Array(TW2 * TH2), sea = new Float32Array(TW2 * TH2);
    const cloud = new Float32Array(TW2 * TH2);
    const storms = [[0.9, 0.8, 1], [3.1, -0.85, -1], [4.6, 0.62, 1], [1.9, 0.25, 1], [5.6, -0.55, -1]];
    const elev = new Float32Array(TW2 * TH2);
    for (let j = 0; j < TH2; j++) {
      const v = (j + 0.5) / TH2, lat = (0.5 - v) * Math.PI, al = Math.abs(lat);
      for (let i = 0; i < TW2; i++) {
        const u = i / TW2, lon = u * Math.PI * 2, t = j * TW2 + i;
        const wx = fbm3(u * 6, v * 3 + 9, 3, 6);
        elev[t] = fbm3(u * 8 + 1.6 * wx, v * 4, 5, 8) - 0.04 * smooth3(1.2, 1.5, al);
        let cx = u * 14, cy = v * 7;
        for (const [slon, slat, spin] of storms) {
          let dl = lon - slon;
          dl -= Math.round(dl / (Math.PI * 2)) * Math.PI * 2;
          const lx = dl * Math.cos(lat), ly = lat - slat;
          const dd = Math.hypot(lx, ly);
          const a = spin * 5 * Math.exp(-dd / 0.2);
          if (a * spin > 0.02) {
            const ca = Math.cos(a), sa = Math.sin(a);
            cx += (lx * ca - ly * sa - lx) / (Math.PI * 2) * 14;
            cy -= (lx * sa + ly * ca - ly) / Math.PI * 7;
          }
        }
        const q = fbm3(cx * 0.5 + 3, cy * 1.2, 3, 7);
        const n0 = fbm3(cx + 1.6 * q, cy * 1.3 + 0.5 * q, 5, 14);
        const n = 0.4 * n0 + 0.6 * (1 - Math.abs(2 * fbm3(cx * 1.5 + 2.2 * q, cy * 1.6 + 9, 4, 21) - 1));
        const belt = 0.05 * Math.exp(-((lat / 0.12) ** 2)) - 0.07 * Math.exp(-(((al - 0.42) / 0.16) ** 2)) + 0.05 * Math.exp(-(((al - 0.95) / 0.25) ** 2));
        cloud[t] = n + belt;
      }
    }
    const quantile = (A2, p) => {
      const s = Float32Array.from(A2).sort();
      return s[Math.floor(p * (s.length - 1))];
    };
    const shore = quantile(elev, 0.7), c0 = quantile(cloud, 0.6), c1 = quantile(cloud, 0.86);
    for (let j = 0; j < TH2; j++) {
      const v = (j + 0.5) / TH2, lat = (0.5 - v) * Math.PI, al = Math.abs(lat);
      for (let i = 0; i < TW2; i++) {
        const u = i / TW2, t = j * TW2 + i, e = elev[t];
        const land = smooth3(shore - 4e-3, shore + 6e-3, e);
        const ice = smooth3(1.22, 1.32, al + 0.12 * fbm3(u * 12, v * 6, 2, 12));
        const grain = fbm3(u * 36 + 2, v * 18, 3, 36) - 0.5;
        const arid = clamp3(Math.exp(-(((al - 0.4) / 0.22) ** 2)) * (0.1 + 1.2 * fbm3(u * 10 + 4, v * 5, 3, 10)) + (e - shore - 0.04) * 4 + 0.8 * grain);
        const relief = 1 + 1.2 * grain - 2.5 * Math.max(0, e - shore - 0.08);
        let r = mix3(0.13, 0.4, arid) * relief, g = mix3(0.25, 0.34, arid) * relief, b = mix3(0.08, 0.19, arid) * relief;
        const shelf = smooth3(shore - 0.06, shore, e);
        const or = mix3(0.025, 0.07, shelf), og = mix3(0.11, 0.3, shelf), ob = mix3(0.38, 0.62, shelf);
        r = mix3(or, r, land), g = mix3(og, g, land), b = mix3(ob, b, land);
        r = mix3(r, 0.92, ice), g = mix3(g, 0.95, ice), b = mix3(b, 0.99, ice);
        tr[t] = r, tg[t] = g, tb[t] = b, sea[t] = (1 - land) * (1 - ice);
        cloud[t] = smooth3(c0, c1, cloud[t]);
      }
    }
    const sample = (A2, lon, vy) => {
      const fx = (lon / (Math.PI * 2) % 1 + 1) % 1 * TW2;
      const x0 = Math.floor(fx), ax = fx - x0, x1 = (x0 + 1) % TW2;
      const y0 = Math.max(0, Math.min(TH2 - 2, Math.floor(vy))), ay = clamp3(vy - y0);
      const a = A2[y0 * TW2 + x0], b = A2[y0 * TW2 + x1], c = A2[y0 * TW2 + TW2 + x0], d = A2[y0 * TW2 + TW2 + x1];
      return a + (b - a) * ax + (c - a) * ay + (a - b - c + d) * ax * ay;
    };
    const L3 = [SUN2[0], SUN2[1], -SUN2[2]];
    const HV = (() => {
      const v = [L3[0], L3[1], L3[2] + 1];
      const l = Math.hypot(...v);
      return v.map((c) => c / l);
    })();
    const tilt = 0.4, nod = 0.22;
    const ct = Math.cos(tilt), st = Math.sin(tilt), cn = Math.cos(nod), sn = Math.sin(nod);
    const box = [];
    for (let r = Math.max(0, EC[1] - RISE - ER - 13); r <= Math.min(H3 - 1, EC[1] + ER + 2); r++) {
      for (let x = EC[0] - ER - 13; x <= EC[0] + ER + 13; x++)
        if (!ground2[r * W3 + x])
          box.push(r * W3 + x);
    }
    const twinkle = [];
    for (const [x, r, s, p] of BRIGHT) {
      for (const [ox, oy, w] of [[0, 0, 1], [-1, 0, 0.2], [1, 0, 0.2], [0, -1, 0.2], [0, 1, 0.2]]) {
        const k = (r + oy) * W3 + x + ox;
        if (!ground2[k])
          twinkle.push([k, x + ox, r + oy, s * w, p, hash4(x, r) * 6.28, w === 1]);
      }
    }
    const dirty = new Uint8Array(H3);
    for (const k of box)
      dirty[k / W3 | 0] = 1;
    for (const [k] of twinkle)
      dirty[k / W3 | 0] = 1;
    const lines = [];
    for (let r = 0; r < H3; r++)
      lines.push(chars.slice(r * W3, (r + 1) * W3).join(""));
    return (t, { color } = {}) => {
      const spin = t * 0.045;
      const drift = t * 0.012;
      const ey = EC[1] - RISE * (0.5 - 0.5 * Math.cos(t / RISE_T * Math.PI * 2));
      for (const k of box) {
        const x = k % W3, r = k / W3 | 0;
        let cr = sr[k], cg = sg[k], cb = sb[k], cap = scap[k], floor = 0;
        const dx = x + 0.5 - EC[0], dy = r + 0.5 - ey;
        const d = Math.hypot(dx, dy);
        if (d >= ER - 1 && d < ER + 12) {
          const side = smooth3(-0.3, 0.75, (dx * L3[0] - dy * L3[1]) / d);
          let g = Math.exp(-Math.max(0, d - ER) / 1.2) * 0.55 * side;
          if (g < 0.05)
            g = 0;
          cr += 0.25 * g, cg += 0.52 * g, cb += 1 * g;
          if (g > 0)
            cap = 1;
        }
        if (d < ER) {
          const nx = dx / ER, ny = -dy / ER, q2 = nx * nx + ny * ny;
          const nz = Math.sqrt(1 - q2);
          const ax = nx * ct + ny * st;
          const ay0 = -nx * st + ny * ct;
          const ay = ay0 * cn - nz * sn;
          const az = ay0 * sn + nz * cn;
          const lat = Math.asin(Math.max(-1, Math.min(1, ay)));
          const lon = Math.atan2(ax, az) + LON0 + spin;
          const vy = (0.5 - lat / Math.PI) * TH2 - 0.5;
          const ndl = nx * L3[0] + ny * L3[1] + nz * L3[2];
          const day = smooth3(-5e-3, 0.06, ndl) * (0.45 + 0.8 * Math.sqrt(clamp3(ndl)));
          const dusk = Math.exp(-(((ndl - 0.02) / 0.035) ** 2));
          const cl = sample(cloud, lon + drift, vy);
          const sh = sample(cloud, lon + drift - 0.03, vy + 0.4);
          const sw = sample(sea, lon, vy);
          let er = sample(tr, lon, vy), eg = sample(tg, lon, vy), eb = sample(tb, lon, vy);
          const shade = 1 - 0.45 * sh * (1 - cl);
          er *= shade, eg *= shade, eb *= shade;
          er = mix3(er, 0.95, cl), eg = mix3(eg, 0.97, cl), eb = mix3(eb, 1, cl);
          er *= day * (1 + 0.06 * dusk), eg *= day * (1 - 0.03 * dusk), eb *= day * (1 - 0.1 * dusk);
          const glint = Math.pow(Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]), 70) * 0.8 * sw * (1 - cl);
          const rim = Math.pow(1 - nz, 2.2) * smooth3(0, 0.3, ndl);
          er += glint * 0.95 + rim * 0.2;
          eg += glint * 0.92 + rim * 0.42;
          eb += glint * 0.85 + rim * 0.85;
          const edge = smooth3(1, 0.95, Math.sqrt(q2));
          cr = mix3(cr, er, edge), cg = mix3(cg, eg, edge), cb = mix3(cb, eb, edge);
          cap = mix3(1, 0.66, (1 - sw) * (1 - cl) * smooth3(0.95, 0.85, Math.abs(ay)));
          floor = 0.15 * Math.min(1, day) * edge;
        }
        dot(k, x, r, cr, cg, cb, floor, cap);
      }
      for (const [k, x, r, s, p, ph, core] of twinkle) {
        const v = s * (0.86 + 0.14 * Math.sin(t / p * Math.PI * 2 + ph));
        if (core)
          dot(k, x, r, v * 0.97, v * 0.98, v, 0, 1);
        else
          dot(k, x, r, Math.max(sr[k], v * 0.95), Math.max(sg[k], v), Math.max(sb[k], v * 1.15), 0, 0.6);
      }
      for (let r = 0; r < H3; r++)
        if (dirty[r])
          lines[r] = chars.slice(r * W3, (r + 1) * W3).join("");
      if (color)
        color.set(cols3);
      return lines.join("\n");
    };
  }

  // web/artwork/scenic-details.js
  function hash5(x, y = 0) {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  function random(seed = 0) {
    let state = (Number(seed) ^ 1831565813) >>> 0;
    return () => {
      state = state + 1831565813 >>> 0;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }
  function surface(width2, height2) {
    if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(width2, height2);
    return Object.assign(document.createElement("canvas"), { width: width2, height: height2 });
  }
  function cachedOverlay(draw, bounds = { x: 0, y: 0, width: 1854, height: 206 }) {
    let layer, viewWidth, viewHeight;
    return (ctx, width2, height2) => {
      const sx = width2 / 1854, sy = height2 / 206;
      if (!layer || viewWidth !== width2 || viewHeight !== height2) {
        layer = surface(Math.ceil(bounds.width * sx), Math.ceil(bounds.height * sy));
        viewWidth = width2;
        viewHeight = height2;
        const ink = layer.getContext("2d");
        ink.scale(sx, sy);
        ink.translate(-bounds.x, -bounds.y);
        draw(ink);
      }
      ctx.drawImage(layer, bounds.x * sx, bounds.y * sy, bounds.width * sx, bounds.height * sy);
    };
  }
  function trackedText(ctx, text, x, y, size, maxWidth, {
    family = '"Liberation Serif", Georgia, serif',
    tracking = 2.4,
    fill = "#ffedcf",
    stroke = "#40223f",
    shadow = "#bc5762"
  } = {}) {
    ctx.save();
    ctx.font = `italic 700 ${size}px ${family}`;
    const advances = [...text].map((letter) => ctx.measureText(letter).width);
    const fit = Math.min(1, maxWidth / (advances.reduce((sum, width2) => sum + width2, 0) + tracking * (text.length - 1)));
    ctx.translate(x, y);
    ctx.scale(fit, fit);
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.8;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.shadowColor = shadow;
    ctx.shadowOffsetX = 1.4;
    ctx.shadowOffsetY = 1.4;
    for (const [i, letter] of [...text].entries()) {
      ctx.strokeText(letter, 0, 0);
      ctx.fillText(letter, 0, 0);
      ctx.translate(advances[i] + tracking, 0);
    }
    ctx.restore();
  }

  // web/artwork/earthrise-panorama.js
  function spacePhrase(seed = 0) {
    if (Number(seed) >>> 0 === 0) return ["SEE YOU,", "SPACE COWBOY..."];
    const next = random(seed), pick = (values) => values[Math.floor(next() * values.length)];
    if (next() < 0.4) return ["SEE YOU,", pick(["SPACE COWBOY...", "COSMIC WANDERER...", "STAR TRAVELER...", "LUNAR DREAMER..."])];
    return [
      pick(["CHASE YOUR", "FIND YOUR", "FOLLOW YOUR", "SEEK YOUR"]),
      pick(["DISTANT STAR...", "COSMIC HORIZON...", "WILD COMET...", "STELLAR DREAM...", "SILVER MOON..."])
    ];
  }
  function lettering({ options }) {
    const phrase = spacePhrase(options?.seed);
    const title = cachedOverlay((ctx) => {
      ctx.save();
      ctx.translate(1090, 0);
      ctx.rotate(-0.035);
      trackedText(ctx, phrase[0], 0, 65, 28, 690, { tracking: 3.8 });
      trackedText(ctx, phrase[1], 10, 113, 64, 710, { tracking: 2.8 });
      ctx.strokeStyle = "#8e596a";
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(15, 126);
      ctx.lineTo(460, 126);
      ctx.stroke();
      ctx.restore();
    }, { x: 1070, y: 20, width: 760, height: 125 });
    return (ctx, width2, height2, time) => {
      ctx.save();
      ctx.translate(0, Math.sin(time * 0.35) * height2 / 206 * 1.4);
      title(ctx, width2, height2);
      ctx.restore();
    };
  }
  var scene2 = wideScene(earthrise_exports, 3, 60, 64, lettering);
  var meta10 = scene2.meta;
  var earthrise_panorama_default = scene2.default;

  // web/artwork/system-monitor.js
  var system_monitor_exports = {};
  __export(system_monitor_exports, {
    default: () => magiConsole,
    meta: () => meta11
  });

  // web/ally-radar.js
  function travelTime(stream = {}, now = Date.now()) {
    if (stream.status !== "ok" || !stream.live) return "\u2014";
    const start = Date.parse(stream.started_at);
    if (!Number.isFinite(start)) return "\u2014";
    const seconds = Math.max(0, Math.floor((now - start) / 1e3));
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
  }

  // web/radar-contacts.js
  var CONTACT_ROLES = Object.freeze({ mod: 1, sub: 2, gifter: 4, follower: 8 });
  function radarRole(roles) {
    return roles & CONTACT_ROLES.mod ? "mod" : roles & CONTACT_ROLES.sub ? "sub" : roles & CONTACT_ROLES.follower ? "follow" : "viewer";
  }
  var TAU = Math.PI * 2;
  var layouts = [[5, 0.32, 0.09], [8, 0.57, 0.41], [11, 0.8, 0.16]];
  var scopeSlots = layouts.flatMap(([count2, radius, offset]) => Array.from({ length: count2 }, (_, index) => {
    const angle2 = (index / count2 + offset) * TAU;
    return { x: radius * Math.cos(angle2), y: radius * Math.sin(angle2), angle: angle2 };
  }));

  // web/artwork/magi-radar-motion.js
  var RADAR_SPEED = 0.8;
  var RADAR_PERIOD = Math.PI * 2 / RADAR_SPEED;
  var SPAWN = 0.35;
  var MORPH = 0.2;
  var STEP = 0.12;
  var END_STEP = 2;
  var TRAIL_SWEEPS = 4;
  var TRAIL_AGE = RADAR_PERIOD * TRAIL_SWEEPS;
  var QUIET_MS = RADAR_PERIOD * 3e3;
  var ETA = 1e-8;
  var clamp4 = (value) => Math.min(1, Math.max(0, value));
  var angle = (point) => Math.atan2(point.y, point.x);
  var position = (from, to, t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
  function crossing(after, point) {
    const first = angle(point) / RADAR_SPEED;
    return first + (Math.floor((after - first) / RADAR_PERIOD) + 1) * RADAR_PERIOD;
  }
  function clearance(point, from, to) {
    const dx = to.x - from.x, dy = to.y - from.y;
    if (!dx && !dy) return Math.hypot(point.x - from.x, point.y - from.y);
    const f = clamp4(((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy));
    return Math.hypot(point.x - from.x - f * dx, point.y - from.y - f * dy);
  }
  function pathsTooClose(a, b, c, d) {
    if (clearance(c, a, b) < 0.16 || clearance(d, a, b) < 0.16 || clearance(a, c, d) < 0.16 || clearance(b, c, d) < 0.16) return true;
    const side = (u, v, w) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }
  function createRadarMotion() {
    const tracks = /* @__PURE__ */ new Map();
    let stream, wasReduced = false;
    function update(contacts2, time, now, reduced, startedAt, settled = []) {
      if (startedAt !== stream) {
        tracks.clear();
        stream = startedAt;
      }
      const keys = /* @__PURE__ */ new Set();
      for (const [index, contact] of contacts2.entries()) {
        const key = contact.key ?? index;
        keys.add(key);
        const track = tracks.get(key);
        if (track && contact.x === track.home.x && contact.y === track.home.y) {
          if (track.contact.tier !== contact.tier) {
            track.morphAt = reduced || settled.includes(key) ? -Infinity : time;
            track.oldRole = track.contact.tier;
          }
          track.contact = contact;
          continue;
        }
        const home = { x: contact.x, y: contact.y }, bearing = angle(home);
        const fresh = !reduced && !settled.includes(key) && now - contact.acquiredAt < 2200;
        tracks.set(key, {
          home,
          point: home,
          contact,
          tangent: { x: -Math.sin(bearing), y: Math.cos(bearing) },
          step: 0,
          direction: 1,
          trail: [],
          start: fresh ? time : -Infinity,
          morphAt: -Infinity,
          lastPing: -Infinity,
          nextPing: crossing(time + (fresh ? SPAWN : 0), home)
        });
      }
      for (const key of tracks.keys()) if (!keys.has(key)) tracks.delete(key);
    }
    function sample(time, now, reduced) {
      const output = [];
      for (const track of tracks.values()) {
        const { contact } = track;
        const quiet = now - (contact.lastSeen ?? now) >= QUIET_MS;
        if (reduced) {
          if (track.hop) track.point = track.hop.to;
          track.hop = null;
          track.trail.length = 0;
          track.start = track.morphAt = track.lastPing = -Infinity;
        } else {
          if (wasReduced) track.nextPing = crossing(time, track.point);
          if (track.hop && time >= track.hop.until) {
            track.point = track.hop.to;
            if (track.trail.length === TRAIL_SWEEPS) track.trail.shift();
            track.trail.push(track.hop);
            track.hop = null;
          }
          if (!track.hop && time + ETA >= track.nextPing) {
            track.lastPing = time;
            const step = track.step + track.direction;
            if (!quiet && Math.abs(step) > END_STEP) {
              track.direction *= -1;
              track.turning = true;
            } else if (!quiet) {
              const to = { x: track.home.x + track.tangent.x * STEP * step, y: track.home.y + track.tangent.y * STEP * step };
              let room = true;
              for (const other of tracks.values()) {
                if (other === track) continue;
                if (clearance(other.home, track.point, to) < 0.16 || clearance(other.point, track.point, to) < 0.16 || other.hop && pathsTooClose(track.point, to, other.hop.from, other.hop.to)) {
                  room = false;
                  break;
                }
              }
              if (room) {
                if (track.turning) track.trail.length = 0;
                track.turning = false;
                track.step = step;
                track.hop = { from: track.point, to, at: time, until: crossing(time + RADAR_PERIOD / 2, to) };
              } else {
                track.direction *= -1;
                track.turning = true;
              }
            }
            track.nextPing = track.hop?.until ?? crossing(time + RADAR_PERIOD / 2, track.point);
          }
        }
        while (track.trail.length && time - track.trail[0].until >= TRAIL_AGE) track.trail.shift();
        const trail = track.trail.map(({ from, to, until }) => ({ from, to, alpha: 1 - (time - until) / TRAIL_AGE }));
        let point = track.point;
        if (track.hop) {
          const { from, to, at, until } = track.hop;
          point = position(from, to, clamp4((time - at) / (until - at)));
          if (trail.length) trail.push({ from, to: point, alpha: 1 });
        }
        output.push({
          ...contact,
          ...point,
          ping: reduced ? 0 : clamp4(1 - (time - track.lastPing) / 1.25),
          spawn: clamp4((time - track.start) / SPAWN),
          morph: clamp4((time - track.morphAt) / MORPH),
          oldRole: track.oldRole,
          trail,
          quietFor: Math.max(0, now - (contact.lastSeen ?? now) - QUIET_MS)
        });
      }
      wasReduced = reduced;
      return output;
    }
    return { update, sample };
  }

  // web/artwork/console-graphics.js
  var CONSOLE_COLORS = Object.freeze({ shell: "#1e2022", edge: "#50575a", lip: "#303638", shadow: "#101213", glass: "#0a0d0c", green: "#00ff9c", cyan: "#67e7ed", amber: "#ffb000", red: "#ff2a2a", muted: "#8e969a", white: "#d5dbd6", dim: "#193b30" });
  var CONSOLE_MODULES = Object.freeze([[0, 270, "01 / POWER + THERMALS"], [278, 390, "02 / HYBRID COMPUTE"], [676, 255, "03 / MEMORY + LINK"], [939, 350, "04 / MAGNETIC AUDIO"], [1297, 557, "Lagrang3 / COMMS // CH-01"]]);
  var segmenter = new Intl.Segmenter(void 0, { granularity: "grapheme" });
  var graphemes = (value) => Array.from(segmenter.segment(String(value ?? "")), (s) => s.segment);
  var clean = (value, limit = 384) => graphemes(String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/gu, " ").trim()).slice(0, limit).join("");

  // web/artwork/console-model.js
  var clamp5 = (n) => Math.max(0, Math.min(1, n));
  var valid = (r) => r?.status === "ok" && Number.isFinite(r.value);
  function batteryFlow(power) {
    if (!valid(power)) return null;
    const state = power.detail?.toLowerCase();
    return state === "discharging" ? -Math.abs(power.value) : state === "charging" ? Math.abs(power.value) : power.value === 0 ? 0 : null;
  }

  // web/artwork/magi-instruments.js
  var MAGI_PALETTE = {
    bg: "#06090e",
    ink: "#00e5ff",
    secondary: "#71acef",
    accent: "#ff1744",
    grid: "#004466",
    white: "#d4fbff",
    edge: "#006582",
    chassis: "#121517",
    warm: "#ffb86c",
    aux: "#8ca6ff",
    hotDim: "#9b1232",
    radarMarks: { sub: "#bd9afe", follow: "#ff8293", viewer: "#ffa18c", mod: "#ffad57", bits: "#f6dd73" }
  };
  var TAU2 = Math.PI * 2;
  var clamp6 = (value, min, max) => Math.min(max, Math.max(min, value));
  var chain = (length, point) => Array.from({ length }, (_, i) => point(i));
  var percent = (value) => Number.isFinite(value) ? Math.round(value) + "%" : "\u2014";
  var tempLabel = (value) => Number.isFinite(value) ? Math.round(value) + "\xB0C" : "\u2014";
  var hexColor = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  var rgb = (hex14) => [1, 3, 5].map((i) => parseInt(hex14.slice(i, i + 2), 16) / 255);
  function mix4(a, b, fraction) {
    const target = rgb(b);
    return "#" + rgb(a).map(
      (channel, i) => Math.round((channel + (target[i] - channel) * fraction) * 255).toString(16).padStart(2, "0")
    ).join("");
  }
  function luminance(hex14) {
    const [r, g, b] = rgb(hex14).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  function magiTheme(theme) {
    if (!theme) return MAGI_PALETTE;
    const ansi = theme.palette || {}, defaults = MAGI_PALETTE;
    const bg = hexColor(theme.ink, defaults.bg), light = luminance(bg);
    const extreme = contrast(light, 1) > contrast(light, 0) ? "#ffffff" : "#000000";
    function readable(color, floor = 4.5) {
      if (contrast(light, luminance(color)) >= floor) return color;
      for (const fraction of [0.2, 0.4, 0.6, 0.8, 1]) {
        const candidate = mix4(color, extreme, fraction);
        if (contrast(light, luminance(candidate)) >= floor) return candidate;
      }
      return extreme;
    }
    const fg = hexColor(theme.teal, defaults.white);
    const ink = readable(hexColor(ansi.cyan, fg));
    const white3 = readable(fg), secondary = readable(hexColor(theme.white, fg));
    const warm = [theme.amber, ansi.yellow, ansi.magenta, ansi["ansi-13"], fg].filter((color) => hexColor(color, null)).map((color) => readable(color)).find((color) => color.toLowerCase() !== ink.toLowerCase()) ?? readable(mix4(ink, bg, 0.24));
    const aux = readable(hexColor(ansi.green, hexColor(ansi.blue, ink)));
    const accent = readable(hexColor(ansi.red, warm));
    return {
      bg,
      ink,
      white: white3,
      secondary,
      warm,
      aux,
      accent,
      grid: mix4(bg, ink, 0.29),
      edge: mix4(bg, hexColor(theme.border, ink), 0.66),
      chassis: mix4(bg, hexColor(theme.surface, bg), 0.52),
      hotDim: mix4(bg, accent, 0.52),
      radarMarks: {
        sub: readable(hexColor(ansi["ansi-5"], secondary)),
        follow: readable(hexColor(ansi["ansi-1"], accent)),
        viewer: readable(hexColor(ansi["ansi-11"], warm)),
        mod: readable(hexColor(theme.amber, warm)),
        bits: readable(hexColor(ansi["ansi-14"], hexColor(ansi.yellow, warm)))
      }
    };
  }
  function magiSurface(ctx, width2, height2) {
    if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(width2, height2);
    const canvas = ctx.canvas?.ownerDocument?.createElement("canvas");
    return canvas && Object.assign(canvas, { width: width2, height: height2 });
  }
  var patterns = /* @__PURE__ */ new WeakMap();
  function honeycomb(ctx, color) {
    const cached = patterns.get(ctx);
    if (cached?.color === color) return cached.pattern;
    const tile = magiSurface(ctx, 54, 46);
    if (!tile) return null;
    const p = tile.getContext("2d");
    p.strokeStyle = color;
    p.globalAlpha = 0.22;
    for (let row = -1; row <= 2; row++) {
      for (let col = -1; col <= 2; col++) {
        const x = col * 27 + (row % 2 ? 13 : 0), y = row * 23;
        p.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = i * TAU2 / 6;
          p.lineTo(x + 15 * Math.cos(a), y + 15 * Math.sin(a));
        }
        p.stroke();
      }
    }
    const pattern = ctx.createPattern(tile, "repeat");
    patterns.set(ctx, { color, pattern });
    return pattern;
  }
  var textMetrics = /* @__PURE__ */ new WeakMap();
  function measure(p, value, size, bold, maxWidth = Infinity) {
    let cache = textMetrics.get(p);
    if (!cache) textMetrics.set(p, cache = /* @__PURE__ */ new Map());
    const key = JSON.stringify([value, size, bold, maxWidth]);
    const cached = cache.get(key);
    if (cached) return cached;
    p.font = `${bold ? 700 : 400} ${size}px monospace`;
    const width2 = p.measureText(value).width;
    let text = value;
    if (width2 > maxWidth) {
      const chars = graphemes(value);
      let low = 0, high = chars.length;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (p.measureText(chars.slice(0, mid).join("") + "\u2026").width <= maxWidth) low = mid;
        else high = mid - 1;
      }
      text = chars.slice(0, low).join("") + "\u2026";
    }
    const result = { text, width: width2 };
    if (cache.size >= 128) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  }
  function magiInstrument(p, w, h, colors = MAGI_PALETTE) {
    const { bg, ink, secondary, accent, grid, white: white3, warm, aux } = colors;
    function rect(x, y, w2, h2, color) {
      p.fillStyle = color;
      p.fillRect(x, y, w2, h2);
    }
    function path2(points, color, width2 = 1, fill = false) {
      if (!points.length) return;
      p.beginPath();
      p.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) p.lineTo(...points[i]);
      if (fill) {
        p.closePath();
        p.fillStyle = color;
        p.fill();
      } else {
        p.strokeStyle = color;
        p.lineWidth = width2;
        p.stroke();
      }
    }
    function circle(x, y, radius, color, fill = false) {
      p.beginPath();
      p.arc(x, y, radius, 0, TAU2);
      if (fill) {
        p.fillStyle = color;
        p.fill();
      } else {
        p.strokeStyle = color;
        p.lineWidth = 1;
        p.stroke();
      }
    }
    function label(value, x, y, size = 14, color = white3, bold = false, align = "left", maxWidth) {
      p.font = `${bold ? 700 : 400} ${size}px monospace`;
      p.fillStyle = color;
      p.textAlign = align;
      if (maxWidth) p.fillText(String(value), x, y, maxWidth);
      else p.fillText(String(value), x, y);
    }
    function bar(x, y, width2, height2, ratio, count2) {
      const step = width2 / count2;
      for (let i = 0; i < count2; i++) rect(x + i * step, y, step - 2, height2, i < count2 * ratio ? ink : grid);
    }
    function clip(x, y, width2, height2, draw) {
      p.save();
      p.beginPath();
      p.rect(x, y, width2, height2);
      p.clip();
      draw();
      p.restore();
    }
    function glow(color, blur, draw) {
      p.save();
      p.shadowColor = color;
      p.shadowBlur = blur;
      draw();
      p.restore();
    }
    function background() {
      rect(0, 0, w, h, bg);
      const pattern = honeycomb(p, grid);
      if (pattern) rect(0, 0, w, h, pattern);
    }
    return { p, w, h, ...colors, rect, path: path2, circle, label, bar, clip, glow, background };
  }
  function magiPower(d, data) {
    const { w, h, ink, white: white3, warm, secondary, grid, path: path2, label, rect } = d;
    const { batteryPct, powerWatts, powerState } = data;
    const flow = Number.isFinite(powerWatts) ? `${powerWatts > 0 ? "+" : ""}${powerWatts.toFixed(1)} W` : "\u2014 W";
    label("BATTERY", 10, 21, 15, secondary, true);
    label(powerState, w - 10, 21, 15, ink, true, "right");
    label(percent(batteryPct), 10, 72, 44, ink, true);
    label(flow, w - 10, 71, 30, powerWatts < 0 ? warm : white3, true, "right", w - 128);
    const cellRadius = h < 205 ? 10 : 12;
    const corners = chain(6, (i) => [
      Math.cos(i * TAU2 / 6) * cellRadius,
      Math.sin(i * TAU2 / 6) * cellRadius
    ]);
    for (let i = 0; i < 20; i++) {
      const x2 = 22 + i % 10 * (w - 46) / 9, y2 = 92 + Math.floor(i / 10) * (cellRadius * 1.76);
      const lit = i < batteryPct / 5;
      path2([...corners, corners[0]].map(([dx, dy]) => [x2 + dx, y2 + dy]), lit ? ink : grid, 1, lit);
    }
    const x = 12, width2 = w - 24, mid = w / 2, y = h - 46;
    rect(x, y, width2, 13, grid);
    const flowWidth = Number.isFinite(powerWatts) ? clamp6(powerWatts / 60, -1, 1) * width2 / 2 : 0;
    if (flowWidth) rect(mid + Math.min(0, flowWidth), y, Math.abs(flowWidth), 13, flowWidth < 0 ? warm : ink);
    rect(mid - 0.5, y - 4, 1, 20, white3);
    label("\u221260", x, h - 15, 14, secondary);
    label("0", mid, h - 15, 14, secondary, false, "center");
    label("+60 W", w - x, h - 15, 14, secondary, false, "right");
  }
  function magiTemperature(d, { gpuTemp, cpuTemp, hot }, t) {
    const { w, ink, warm, accent, grid, path: path2, label, rect } = d;
    const gpu = Number.isFinite(gpuTemp), cpu = Number.isFinite(cpuTemp);
    const showCpu = cpu && (!gpu || Math.floor(t / 6) % 2 === 1);
    const temp = showCpu ? cpuTemp : gpuTemp;
    const color = showCpu ? warm : ink;
    const left2 = 10, right2 = w - 10, base = 81;
    rect(left2, 44, right2 - left2, 1, grid);
    label(showCpu ? "CPU TEMP" : "GPU TEMP", left2, 65, 16, color, true);
    label(tempLabel(temp), right2, 67, 26, color, true, "right");
    if (hot) label("THERMAL LIMIT", w / 2, 65, 13, accent, true, "center");
    rect(left2, base, right2 - left2, 1, grid);
    if (Number.isFinite(temp)) {
      const x = left2 + 7 + clamp6((temp - 40) / 60, 0, 1) * (right2 - left2 - 14);
      path2([[left2, base], [x - 6, base], [x, base - 10], [x + 6, base], [right2, base]], color, 2);
    }
    [40, 60, 80, 100].forEach((degrees, i, ticks) => {
      const x = left2 + (right2 - left2) * (degrees - 40) / 60;
      rect(x, base + 3, 1, 3, color);
      label(degrees + "\xB0", x, 99, 12, color, false, i === 0 ? "left" : i === ticks.length - 1 ? "right" : "center");
    });
  }
  function magiCompute(d, data, t) {
    const { w, h, bg, ink, white: white3, warm, secondary, rect, label, path: path2 } = d;
    data.gpus.forEach(({ name, load, status }, i) => {
      const x = 10 + i * w / 2, width2 = w / 2 - 20, color = i ? warm : ink;
      label(name, x, 21, 16, color, true, "left", width2 - 67);
      label(status || percent(load), x + width2, 21, status ? 14 : 21, white3, true, "right");
      const filled = Number.isFinite(load) ? Math.floor(clamp6(load, 0, 100) / 10) : 0;
      const step = width2 / 10, size = Math.min(11, step - 3);
      const outline = mix4(bg, color, 0.55);
      for (let square = 0; square < 10; square++) {
        const xCell = x + square * step;
        if (square < filled) rect(xCell, 27, size, size, color);
        else {
          d.p.strokeStyle = outline;
          d.p.lineWidth = 1;
          d.p.strokeRect(xCell + 0.5, 27.5, size - 1, size - 1);
        }
      }
    });
    magiTemperature(d, data, t);
    label("CPU " + percent(data.cpuLoad), 10, 125, 26, white3, true);
    const threads = data.threads;
    if (threads.length) label(threads.length + " THREADS", w - 10, 123, 15, secondary, false, "right");
    const top3 = 132, bottom3 = h - 9, depth = 5, chartHeight = bottom3 - top3;
    data.gpus.forEach(({ load }, i) => {
      if (!Number.isFinite(load)) return;
      path2(chain(65, (p) => {
        const a = p * TAU2 / 64;
        return [
          66 + Math.sin(a * (i + 2) + t * 0.5) * 48,
          (top3 + bottom3) / 2 + Math.sin(a * (i + 1)) * (0.25 + load / 135) * chartHeight * 0.46
        ];
      }), i ? warm : ink);
    });
    const mesh = chain(depth, (row) => threads.map((value, i) => [
      136 + i * (w - 177) / Math.max(1, threads.length - 1) + row * 8,
      bottom3 - row * 9 - (Number.isFinite(value) ? value / 100 : 0) * Math.max(4, chartHeight - 38)
    ]));
    for (const row of mesh) {
      let run = [];
      row.forEach((point, i) => {
        if (Number.isFinite(threads[i])) run.push(point);
        else {
          path2(run, ink);
          run = [];
        }
      });
      path2(run, ink);
    }
    threads.forEach((value, i) => {
      if (Number.isFinite(value)) path2(mesh.map((row) => row[i]), secondary);
    });
  }
  function magiMemory(d, data, t) {
    const { w, h, white: white3, ink, secondary, grid, accent, aux, warm, bg, rect, label, path: path2, circle } = d;
    const { ramUsed, ramTotal, storagePct, netPing } = data;
    const ram = Number.isFinite(ramUsed) && ramTotal > 0 ? clamp6(ramUsed / ramTotal, 0, 1) : 0;
    const bottom3 = h - 99, width2 = w / 2 - 25;
    for (const [i, fraction] of [ram, clamp6(storagePct / 100, 0, 1)].entries()) {
      const x = 12 + i * w / 2, tank = x + 2, color = i ? aux : ink;
      const labelText = i ? "STORAGE" : ramTotal > 0 ? "RAM / " + Number(ramTotal.toFixed(1)) + "G" : "RAM";
      label(labelText, x, 24, 17, white3, true, "left", width2);
      path2([[tank, 35], [tank, bottom3], [tank + width2, bottom3], [tank + width2, 35]], secondary, 2);
      const level = (bottom3 - 37) * fraction;
      if (level > 0) {
        rect(tank + 2, bottom3 - level, width2 - 4, level, mix4(bg, color, 0.24));
        rect(tank + 2, bottom3 - level, width2 - 4, 2, color);
      }
      for (let j = 0; j <= 5; j++) rect(tank + 1, 38 + j * (bottom3 - 40) / 5, 12, 1, secondary);
      const value = i ? percent(storagePct) : Number.isFinite(ramUsed) ? ramUsed.toFixed(1) + (data.ramUnit || " GB") : "\u2014";
      label(value, x, h - 65, 30, white3, true, "left", width2 + 4);
    }
    rect(10, h - 53, w - 20, 1, grid);
    const ping = Number.isFinite(netPing) ? String(Math.round(netPing)).padStart(3, "0") : data.netStatus || "\u2014";
    label(ping + (Number.isFinite(netPing) ? " ms" : ""), w / 2, h - 22, 27, netPing >= 100 ? accent : white3, true, "center");
    const left2 = 69, right2 = w - 56, y = h - 12;
    label("LOCAL", 12, h - 8, 14, secondary, true);
    label("NET", w - 12, h - 8, 14, secondary, true, "right");
    path2([[left2, y], [right2, y]], secondary);
    circle(left2, y, 4, warm);
    circle(right2, y, 4, warm);
    if (Number.isFinite(netPing)) circle(left2 + (right2 - left2) * (netPing >= 100 ? 0.5 : t * 0.7 % 1), y, 4, netPing >= 100 ? accent : warm, true);
  }
  function tapeTransport(d, y, phase2) {
    const { bg, grid, white: white3, ink, secondary, warm, rect, path: path2, circle } = d;
    const top3 = y - 39, bottom3 = y + 39;
    path2([
      [13, top3],
      [163, top3],
      [163, bottom3 - 9],
      [154, bottom3],
      [22, bottom3],
      [13, bottom3 - 9]
    ], grid, 1, true);
    path2([
      [13, top3],
      [163, top3],
      [163, bottom3 - 9],
      [154, bottom3],
      [22, bottom3],
      [13, bottom3 - 9],
      [13, top3]
    ], secondary);
    rect(23, y - 23, 130, 46, bg);
    path2([[46, y - 20], [130, y - 20], [130, y + 20], [46, y + 20]], warm);
    for (const [i, x] of [46, 130].entries()) {
      circle(x, y, 21, secondary, true);
      circle(x, y, 17, grid, true);
      for (let spoke = 0; spoke < 6; spoke++) {
        const a = phase2 * (i ? 1.18 : 0.84) + spoke * TAU2 / 6;
        path2([
          [x + Math.cos(a) * 8, y + Math.sin(a) * 8],
          [x + Math.cos(a) * 15, y + Math.sin(a) * 15]
        ], white3, 2);
      }
      circle(x, y, 5, ink, true);
    }
  }
  function magiAudio(d, data, t) {
    const { w, h, ink, secondary, white: white3, accent, warm, grid, bg, rect, label, path: path2, circle, p, clip } = d;
    const { artist, title, playing, spectrum: spectrum2, phase: phase2, trackTime, idleMix, uptime, clock, flash } = data;
    label(playing ? "\u25B6" : "\u2161", 12, 28, 21, ink, true);
    label(measure(p, artist, 21, true, w - 53).text, 43, 29, 21, secondary, true, "left", w - 53);
    const track = title || "NO TRACK";
    const measured = measure(p, track, 30, true, data.reduced ? w - 24 : Infinity);
    const overflow = Math.max(0, measured.width - (w - 24));
    clip(12, 36, w - 24, 33, () => {
      const offset = overflow && !data.reduced ? clamp6(trackTime * 37 % (overflow + 140) - 56, 0, overflow) : 0;
      label(measured.text, 12 - offset, 61, 30, white3, true);
    });
    const top3 = 76, y = (h + top3) / 2, r = Math.min(70, (h - top3 - 16) / 2), x = 88;
    if (data.transport === "tape") tapeTransport(d, y, phase2);
    else {
      rect(x - r - 7, y - r - 6, 2 * r + 14, 2 * r + 12, grid);
      rect(x - r - 4, y - r - 3, 2 * r + 8, 2 * r + 6, bg);
      circle(x, y, r, secondary, true);
      circle(x, y, r - 6, grid, true);
      for (let i = 0; i < 5; i++) {
        const a = phase2 + i * TAU2 / 5;
        path2([
          [x + Math.cos(a) * 21, y + Math.sin(a) * 21],
          [x + Math.cos(a + 0.4) * (r - 8), y + Math.sin(a + 0.4) * (r - 8)]
        ], i % 2 ? secondary : ink, 3);
      }
      circle(x, y, 17, bg, true);
      circle(x, y, 9, white3);
    }
    const left2 = 175, base = h - 15, step = (w - left2 - 10) / spectrum2.length;
    spectrum2.forEach((value, i) => {
      const x2 = left2 + i * step, y2 = base - (playing ? value : 0) * (base - top3);
      rect(x2, y2, 3, base - y2 + 1, data.transport === "tape" ? warm : ink);
      rect(x2 - 2, y2, 7, 2, white3);
    });
    if (idleMix > 0) {
      p.save();
      p.globalAlpha = idleMix;
      rect(0, top3, w, h - top3, bg);
      for (let i = -4; i <= 4; i++) path2([[w / 2 + i * 13, 115], [w / 2 + i * 66, h]], grid);
      for (let i = 0; i < 5; i++) rect(0, 115 + ((i + t * 0.25) % 5) ** 2 * 4, w, 1, grid);
      label("STREAM UPTIME", 12, 102, 16, secondary, true);
      label(uptime, 12, 139, 32, white3, true);
      label(clock, w - 12, h - 12, 23, ink, true, "right");
      p.restore();
    }
    if (flash) {
      rect(0, 0, w, h, bg);
      for (let i = 0; i < 8; i++) rect((i * 37 + Math.floor(t * 12) * 17) % w, 12 + i * 24, 32 + i * 3, 2, grid);
      rect(10, 31, w - 20, 4, accent);
      label("INCOMING TRANSMISSION", 14, 79, 23, white3, true);
      label("// " + flash.type, 14, 136, 42, ink, true);
      label(measure(p, flash.user, 19, false, w - 28).text, 15, 173, 19, secondary);
    }
  }
  function magiRadarBounds(h, w) {
    const side = Math.min(h, Math.floor(w / 2));
    return { left: w - side, top: (h - side) / 2, side, radius: side / 2 };
  }
  var RADAR_SHAPES = {
    sub: Array.from({ length: 10 }, (_, i) => {
      const angle2 = i * TAU2 / 10 - Math.PI / 2, radius = i % 2 ? 3 : 7;
      return [Math.cos(angle2) * radius, Math.sin(angle2) * radius];
    }),
    follow: [[0, -7], [6.2, 0], [0, 7], [-6.2, 0]],
    viewer: [[0, -6.8], [6.7, 5.7], [-6.7, 5.7]],
    mod: Array.from({ length: 6 }, (_, i) => {
      const angle2 = i * TAU2 / 6;
      return [Math.cos(angle2) * 6.9, Math.sin(angle2) * 6.9];
    })
  };
  function radarMark(d, role, x, y, size, cheering = false) {
    const { p, radarMarks, path: path2, circle, label } = d;
    if (role === "bits") {
      label("\u2727", x, y + 4, 11, radarMarks.bits, true, "center");
      return;
    }
    p.save();
    p.translate(x, y);
    p.scale(size / 7, size / 7);
    path2(RADAR_SHAPES[role] ?? RADAR_SHAPES.viewer, radarMarks[role] ?? radarMarks.viewer, 1, true);
    if (cheering) {
      p.globalAlpha *= Number(cheering);
      const yellow = radarMarks.bits;
      switch (role) {
        case "sub":
          circle(0, 0, 9.2, yellow);
          break;
        case "viewer":
          circle(0, 0, 9.6, yellow);
          break;
        case "mod":
          circle(0, 0, 3.4, yellow);
          break;
        default:
          path2([[0, -3.2], [2.8, 0], [0, 3.2], [-2.8, 0]], yellow, 1, true);
      }
    }
    p.restore();
  }
  var dial = /* @__PURE__ */ new WeakMap();
  function radarGrid(d, scope) {
    const { p, grid, edge, secondary } = d, { side, radius } = scope;
    const cached = dial.get(p);
    const key = [side, grid, edge, secondary].join("|");
    if (cached?.key === key) return cached.surface;
    const surface2 = magiSurface(p, Math.ceil(side), Math.ceil(side));
    if (!surface2) return null;
    const face = surface2.getContext("2d"), center = radius;
    face.strokeStyle = grid;
    face.beginPath();
    for (const ratio of [0.25, 0.5, 0.75, 1, 1.17, 1.37]) {
      face.moveTo(center + radius * ratio, center);
      face.arc(center, center, radius * ratio, 0, TAU2);
    }
    face.moveTo(0, center);
    face.lineTo(side, center);
    face.moveTo(center, 0);
    face.lineTo(center, side);
    face.stroke();
    face.strokeStyle = edge;
    face.strokeRect(0.5, 0.5, side - 1, side - 1);
    face.strokeStyle = secondary;
    face.globalAlpha = 0.55;
    face.beginPath();
    for (let i = 0; i < 32; i++) {
      const angle2 = i * TAU2 / 32, x = Math.cos(angle2), y = Math.sin(angle2);
      const boundary = (radius - 1) / Math.max(Math.abs(x), Math.abs(y));
      const length = i % 4 ? 3 : 6;
      face.moveTo(center + x * (boundary - length), center + y * (boundary - length));
      face.lineTo(center + x * boundary, center + y * boundary);
    }
    face.stroke();
    dial.set(p, { key, surface: surface2 });
    return surface2;
  }
  function compactRadarNumber(value) {
    if (value < 1e3) return String(value);
    for (const [threshold, suffix] of [[1e12, "t"], [1e9, "b"], [1e6, "m"], [1e3, "k"]]) {
      if (value >= threshold) {
        const units = value / threshold;
        return (units < 10 ? Number(units.toFixed(1)) : Math.floor(units)) + suffix;
      }
    }
    return "";
  }
  var CORNERS = [
    ["subs", "sub", false, false],
    ["follows", "follow", true, false],
    ["bits", "bits", false, true],
    ["viewers", "viewer", true, true]
  ];
  function radarCorners(d, data, scope) {
    const { bg, secondary, white: white3, rect, label, radarMarks } = d;
    for (const [key, role, right2, bottom3] of CORNERS) {
      const slots = data.stats?.[key] ?? [];
      if (!slots.some((value) => value > 0)) continue;
      const x = scope.left + (right2 ? scope.side - 88 : 4);
      const y = scope.top + (bottom3 ? scope.side - 5 : 15);
      rect(x, y - 11, 84, 13, bg);
      radarMark(d, role, x + 6, y - 4, 4);
      for (let i = 0; i < 3; i++) {
        const at = x + 14 + i * 23;
        if (i) {
          rect(at - 1, y - 6, 1, 1, secondary);
          rect(at - 1, y - 3, 1, 1, secondary);
        }
        if (slots[i] > 0) {
          const changed = data.changed?.[key]?.[i];
          label(compactRadarNumber(slots[i]), at + 19, y, 11, changed ? white3 : radarMarks[role], true, "right", 17);
          if (changed) rect(at + 3, y + 1, 16, 1, radarMarks.bits);
        }
      }
    }
  }
  var SPAWN_MARKS = ["\xB7", "+", "\u2727"];
  var MORPH_MARKS = ["+", "\u22B9", "\u2727"];
  var counterFormat = new Intl.NumberFormat("en-US");
  var TUNNEL_SIDES = Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * TAU2 / 8;
    return [Math.cos(a), Math.sin(a)];
  });
  function drawContact(d, data, contact, cx, cy, radius) {
    const { p, path: path2, label, radarMarks, white: white3 } = d;
    const now = data.now ?? Date.now();
    const { reduced } = data;
    const role = contact.tier.toLowerCase(), color = radarMarks[role] || radarMarks.viewer;
    const cheering = contact.cheerUntil > now, ping = contact.ping ?? 0;
    const x = cx + contact.x * radius, y = cy + contact.y * radius;
    const spawn = contact.spawn ?? 1, morph = contact.morph ?? 1;
    const quiet = clamp6((contact.quietFor ?? 0) / 48e3, 0, 1);
    const expiry = contact.expiresAt === void 0 ? 1 : clamp6((contact.expiresAt - now) / 45e3, 0, 1);
    const clarity = reduced ? 1 : (1 - 0.66 * quiet) * expiry;
    p.save();
    if (!reduced && contact.trail) {
      const gap = cheering ? 10 : 7;
      for (const { from, to, alpha } of contact.trail) {
        const startX = cx + from.x * radius, startY = cy + from.y * radius;
        const dx = (to.x - from.x) * radius, dy = (to.y - from.y) * radius;
        const length = Math.hypot(dx, dy);
        const visible = Math.min(length, Math.hypot(x - startX, y - startY) - gap);
        if (visible > 0) {
          p.globalAlpha = 0.68 * alpha * clarity;
          path2([[startX, startY], [startX + dx * visible / length, startY + dy * visible / length]], white3, 1.3);
        }
      }
    }
    const acknowledgement = reduced ? 0 : clamp6(1 - (now - (contact.acknowledgedAt ?? -Infinity)) / 1800, 0, 1);
    p.globalAlpha = reduced || cheering ? 1 : clarity * (0.7 + 0.3 * Math.max(ping, acknowledgement));
    if (!reduced && spawn < 1) {
      label(SPAWN_MARKS[Math.floor(spawn * 3)], x, y + 5, 17, spawn < 0.65 ? d.white : color, true, "center");
    } else if (!reduced && morph < 1) {
      const transition = morph < 0.5 ? radarMarks[contact.oldRole?.toLowerCase()] || color : color;
      label(MORPH_MARKS[Math.floor(morph * 3)], x, y + 4, 15, transition, true, "center");
    } else {
      radarMark(d, role, x, y, 6.6, cheering);
    }
    p.restore();
  }
  function magiTactical(d, data, t) {
    const { w, h, ink, secondary, grid, white: white3, path: path2, circle, rect, label, p } = d;
    const scope = magiRadarBounds(h, w);
    const { left: left2, top: top3, side, radius } = scope, cx = left2 + radius, cy = top3 + radius;
    d.clip(left2, top3, side, side, () => {
      const face = radarGrid(d, scope);
      if (face) p.drawImage(face, left2, top3, side, side);
      const angle2 = t * RADAR_SPEED, dx = Math.cos(angle2), dy = Math.sin(angle2);
      const sweep = radius / Math.max(Math.abs(dx), Math.abs(dy));
      path2([[cx, cy], [cx + dx * sweep, cy + dy * sweep]], ink, 1.4);
      for (const contact of data.contacts) drawContact(d, data, contact, cx, cy, radius);
      radarCorners(d, data, scope);
      const status = [data.preview ? "DEMO" : "", data.radarStatus].filter(Boolean).join(" \xB7 ");
      if (status) label(status, cx, cy + 16, 12, secondary, true, "center", side - 16);
    });
    const inset = 12, end = left2 - 12, rowHeight = (h - 10) / 3;
    if (!data.events.length) label(data.eventsWaiting ? "Waiting for events" : "No recent activity", inset, 30, 16, secondary);
    data.events.forEach((row, i) => {
      const y = 7 + i * rowHeight, detailY = y + Math.min(62, rowHeight - 6);
      if (i) rect(inset, y - 3, end - inset, 1, grid);
      label(row.type, inset, y + 16, 18, secondary, true);
      label(row.time, end, y + 16, 16, secondary, false, "right");
      if (!i && data.rx) circle(end - 55, y + 10, 3, d.accent, true);
      label(measure(p, row.user, 24, true, end - inset).text, inset, detailY - 19, 24, white3, true, "left", end - inset);
      label(measure(p, row.detail, 16, false, end - inset).text, inset, detailY, 16, secondary);
    });
  }

  // web/artwork/magi-console.js
  var WIDTH = 1920;
  var BAYS = [[7, 310], [324, 362], [693, 310], [1010, 400], [1417, 496]];
  var GIB = 2 ** 30;
  var TAU3 = Math.PI * 2;
  var clockFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  function instruments(state) {
    const live = state.status === "ok";
    const reading = (key) => state.readings?.find((r) => r.key === key);
    const value = (r) => live && valid(r) ? r.value : null;
    const devices = reading("gpu")?.devices ?? [];
    const gpus = ["gpu-amd", "gpu-nvidia"].map((key) => devices.find((d) => d.key === key));
    const gpuTemp = live ? gpus.findLast((gpu) => valid(gpu) && Number.isFinite(gpu.temperature_c))?.temperature_c : null;
    const cpuTemp = value(reading("temperature"));
    const power = reading("power"), watts = live ? batteryFlow(power) : null;
    const disk = state.storage?.capacity, probe = state.network?.probe;
    const ram = live ? state.ram : null;
    return {
      power: {
        batteryPct: value(reading("battery")),
        powerWatts: watts,
        powerState: state.status === "stale" ? "STALE" : live && state.external_power === true ? "EXT-PWR" : watts < 0 ? "BATT-DRAIN" : ""
      },
      compute: {
        gpus: gpus.map((gpu, i) => ({
          name: i ? gpu?.detail?.match(/(?:RTX|GTX)\s+\d+[\w-]*/)?.[0] || "NVIDIA" : "AMD",
          load: value(gpu),
          status: live && gpu?.status === "asleep" ? "ASLEEP" : ""
        })),
        cpuLoad: value(reading("cpu")),
        threads: live ? state.cpu_cores ?? [] : [],
        gpuTemp,
        cpuTemp,
        hot: gpuTemp >= 85 || cpuTemp >= 95 || value(gpus[1]) >= 95
      },
      memory: {
        ramUsed: ram ? ram.used / GIB : null,
        ramTotal: ram ? ram.total / GIB : null,
        ramUnit: " GiB",
        storagePct: live && disk?.total > 0 ? 100 * disk.used / disk.total : null,
        netPing: live && probe?.status === "ok" && Number.isFinite(probe.rtt_ms) ? probe.rtt_ms : null,
        netStatus: live && probe?.status === "checking" ? "WAIT" : ""
      }
    };
  }
  function contacts(items = []) {
    return items.map((contact) => ({
      ...contact,
      tier: radarRole(contact.roles).toUpperCase()
    }));
  }
  function magiConsole({ transport = "disc", theme } = {}) {
    const frame = () => "     ";
    let state = { status: "warming" }, data = instruments(state);
    let colors = theme ? magiTheme(theme) : MAGI_PALETTE, themeKey = JSON.stringify(theme);
    let log = { contacts: [], events: [], eventsWaiting: true };
    let track = {}, phase2 = 0, trackTime = 0, previous = 0, idleSince = null, idleMix = 0;
    let audioAt = -Infinity, audioPending = false;
    let received = null, transmission = null, flashUntil = -Infinity, rxUntil = -Infinity;
    const radarMotion = createRadarMotion();
    let radarSnapshot2;
    frame.radarSnapshot = () => radarSnapshot2;
    let lastWidth, lastHeight;
    let graphics, wallTime = 0, lastClock = "";
    let stats, changedDigits, cornerPulseUntil = -Infinity;
    const levels = new Float32Array(16), spectrum2 = new Float32Array(16);
    frame.media = (message) => {
      if (message.transport === "disc" || message.transport === "tape") transport = message.transport;
      if (message.track) {
        const next = message.track;
        const artist = clean(next.artist, 128), title = clean(next.title, 256);
        if (artist !== track.artist || title !== track.title) trackTime = 0;
        track = { artist, title, status: next.status };
      }
      if (message.bands?.length !== 48) return;
      for (let i = 0; i < levels.length; i++) {
        const offset = i * 3;
        levels[i] = clamp5((message.bands[offset] + message.bands[offset + 1] + message.bands[offset + 2]) / 3);
      }
      audioPending = true;
    };
    frame.update = (next) => {
      state = next;
      data = instruments(state);
      const key = JSON.stringify(state.theme);
      if (key !== themeKey) {
        themeKey = key;
        colors = magiTheme(state.theme);
        graphics = null;
      }
      const radar2 = state.stream?.radar, activity = state.activity;
      const nextStats = state.stream?.stats;
      if (next.radarChanged && nextStats) {
        changedDigits = Object.fromEntries(Object.entries(nextStats).map(
          ([key2, slots]) => [key2, slots.map((value, i) => value > (stats?.[key2]?.[i] ?? 0))]
        ));
        cornerPulseUntil = previous + 0.9;
      }
      stats = nextStats;
      radarMotion.update(contacts(state.stream?.contacts), previous, Date.now(), state.reduced, state.stream?.started_at, next.settledRadarKeys);
      const events = (activity?.rows ?? []).map((row) => ({
        type: row.tag,
        time: row.time,
        user: row.actor ?? row.text,
        detail: row.detail ?? ""
      }));
      const newest = activity?.rows?.[0];
      if (activity?.status !== log.status || !newest) received = null;
      if (activity?.received && newest && newest.sequence !== received) {
        received = newest.sequence;
        rxUntil = previous + 1.2;
        if (newest.tag === "SUB" || newest.tag === "RAID") {
          transmission = events[0];
          flashUntil = previous + 3.5;
        }
      }
      log = {
        status: activity?.status,
        preview: activity?.status === "preview",
        events,
        eventsWaiting: !activity || activity.status === "waiting",
        radarStatus: radar2?.status === "ok" ? "" : radar2?.status === "offline" ? "OFFLINE" : "NO SIGNAL"
      };
      if (next.deck) frame.media(next.deck);
    };
    function prepare(ctx, width2, height2) {
      const scale = width2 / WIDTH;
      const logicalHeight = height2 / scale, bayHeight = logicalHeight - 20;
      if (ctx !== graphics?.ctx || width2 !== lastWidth || height2 !== lastHeight) {
        lastWidth = width2;
        lastHeight = height2;
        graphics = {
          ctx,
          scale,
          logicalHeight,
          bayHeight,
          instruments: BAYS.map(([, w]) => magiInstrument(ctx, w - 6, bayHeight, colors))
        };
      }
    }
    frame.paint = (ctx, width2, height2, time = 0) => {
      prepare(ctx, width2, height2);
      const reduced = Boolean(state.reduced), elapsed = Math.max(0, Math.min(0.1, time - previous));
      previous = time;
      const t = reduced ? 0 : time;
      const playing = track.status === "playing", idle = track.status === "paused" || track.status === "stopped";
      const now = state.stream?.now_ms ?? Date.now();
      if (idle) idleSince ??= now;
      else idleSince = null;
      if (playing && !reduced) {
        phase2 = (phase2 + elapsed * 2.2) % TAU3;
        trackTime += elapsed;
      }
      if (audioPending) {
        audioAt = time;
        audioPending = false;
      }
      const smoothing = 1 - Math.exp(-elapsed * 20);
      for (let i = 0; i < spectrum2.length; i++) {
        const target = playing && !reduced && time - audioAt < 1.5 ? levels[i] : 0;
        spectrum2[i] = reduced ? 0 : spectrum2[i] + (target - spectrum2[i]) * smoothing;
      }
      const asleep = idleSince !== null && now - idleSince >= 1e4;
      idleMix = reduced ? Number(asleep) : clamp5(idleMix + (asleep ? 1 : -1) * elapsed * 3);
      if (idleMix && now >= wallTime) {
        lastClock = clockFormat.format(now);
        wallTime = now + 1e3;
      }
      const { scale, logicalHeight, bayHeight, instruments: graphicsBays } = graphics;
      ctx.save();
      ctx.scale(scale, scale);
      ctx.fillStyle = colors.chassis;
      ctx.fillRect(0, 0, WIDTH, logicalHeight);
      ctx.fillStyle = colors.ink;
      ctx.fillRect(0, 0, WIDTH, 3);
      const painters = [
        (d) => magiPower(d, data.power),
        (d) => magiCompute(d, data.compute, t),
        (d) => magiMemory(d, data.memory),
        (d) => magiAudio(d, {
          ...track,
          transport,
          artist: track.artist || "",
          playing,
          spectrum: spectrum2,
          phase: phase2,
          trackTime,
          reduced,
          idleMix,
          uptime: state.stream ? travelTime(state.stream, now) : "\u2014",
          clock: lastClock,
          flash: !reduced && time < flashUntil ? transmission : null
        }, t),
        (d) => {
          const radarNow = Date.now();
          const contacts2 = radarMotion.sample(time, radarNow, reduced);
          radarSnapshot2 = { time: t, contacts: contacts2 };
          magiTactical(d, {
            ...log,
            stats,
            now: radarNow,
            reduced,
            rx: !reduced && time < rxUntil,
            contacts: contacts2,
            changed: !reduced && time < cornerPulseUntil ? changedDigits : void 0
          }, t);
        }
      ];
      BAYS.forEach(([x, w], i) => {
        ctx.fillStyle = colors.edge;
        if (i === 1 && data.compute.hot) {
          ctx.fillStyle = reduced || Math.sin(t * 5) >= 0 ? colors.accent : colors.hotDim;
        }
        ctx.fillRect(x, 10, w, bayHeight + 4);
        ctx.fillStyle = colors.bg;
        ctx.fillRect(x + 1, 11, w - 2, bayHeight + 2);
        ctx.save();
        ctx.translate(x + 3, 12);
        const d = graphicsBays[i];
        d.clip(0, 0, d.w, d.h, () => {
          d.background();
          painters[i](d);
        });
        ctx.restore();
      });
      ctx.restore();
    };
    return frame;
  }

  // web/artwork/system-monitor.js
  var meta11 = {
    name: "gauge",
    aliases: ["system-monitor"],
    cols: 5,
    rows: 1,
    palette: ["#8cbfb8"],
    ground: "#020c17",
    halftone: true,
    telemetry: true,
    static: true
  };

  // node_modules/ascii.rest/dist/pieces/radar.js
  var radar_exports = {};
  __export(radar_exports, {
    default: () => radar,
    meta: () => meta12
  });
  var meta12 = {
    name: "radar",
    category: "data",
    note: "rotating sweep with afterglow, contacts fade between passes",
    cols: 53,
    rows: 25,
    fps: 30,
    options: { range: 24, unit: "nm" }
  };
  var R2 = 19;
  var TURN = 4;
  var TRAIL = 0.8;
  var FADE = 2.4;
  var HALF2 = [" ", "\u2580", "\u2584", "\u2588"];
  var SHADE = " \u2591\u2592\u2593\u2588";
  var TAU4 = Math.PI * 2;
  function radar({ range: range2 = 24, unit = "nm" } = {}) {
    const { cols: cols3, rows: rows3 } = meta12;
    const CX6 = 26, CY2 = 24.5;
    const cell = (x, y) => Math.round(x) + (Math.round(y - 0.01) >> 1) * cols3;
    const bearing = (x, y) => (Math.atan2(x - CX6, CY2 - y) + TAU4) % TAU4;
    const back = new Array(cols3 * rows3).fill(" ");
    const four = (x, y, f) => {
      const c = Math.round(x), p = Math.round(y - 0.01);
      for (const [cc, pp] of [[c, p], [2 * CX6 - c, p], [c, 2 * CY2 - p], [2 * CX6 - c, 2 * CY2 - p]])
        f(cc, pp);
    };
    const ring = new Uint8Array(cols3 * rows3 * 2);
    const plot = (c, p) => {
      if (c >= 0 && c < cols3 && p >= 0 && p < rows3 * 2)
        ring[c + p * cols3] = 1;
    };
    const RB = R2 + 1.5;
    for (let dx = 0; dx <= RB; dx++)
      four(CX6 + dx, CY2 - Math.sqrt(RB * RB - dx * dx), plot);
    for (let dy = 0.5; dy <= RB; dy++)
      four(CX6 + Math.sqrt(RB * RB - dy * dy), CY2 - dy, plot);
    for (let i = 0; i < cols3 * rows3; i++) {
      const c = i % cols3, p = 2 * Math.floor(i / cols3);
      const k = ring[c + p * cols3] | ring[c + (p + 1) * cols3] << 1;
      if (k)
        back[i] = HALF2[k];
    }
    for (const rr of [R2 / 3, 2 * R2 / 3]) {
      const path2 = [];
      for (let i = 0; i <= 200; i++) {
        const a = Math.PI / 2 * (i / 200);
        const x = CX6 + rr * Math.sin(a), y = CY2 - rr * Math.cos(a);
        const k = [Math.round(x), Math.round(y - 0.01) >> 1];
        const last = path2[path2.length - 1];
        if (!last || last[0] !== k[0] || last[1] !== k[1])
          path2.push(k);
      }
      const kept = [path2[0]];
      for (let j = 1; j < path2.length; j++) {
        const p = kept[kept.length - 1], n = path2[j + 1];
        if (!n || Math.abs(p[0] - n[0]) > 1 || Math.abs(p[1] - n[1]) > 1)
          kept.push(path2[j]);
      }
      for (const [c, r] of kept)
        four(c, 2 * r + 0.5, (cc, pp) => back[cc + (pp >> 1) * cols3] = "\xB7");
    }
    back[cell(CX6, CY2)] = "+";
    const put = (s, c, r) => {
      for (let i = 0; i < s.length; i++)
        back[c + i + r * cols3] = s[i];
    };
    put("000", CX6 - 1, 1);
    put("180", CX6 - 1, rows3 - 2);
    put("270", 1, 12);
    put("090", cols3 - 4, 12);
    const inside = [];
    for (let r = 0; r < rows3; r++) {
      for (let c = 0; c < cols3; c++) {
        const x = c, y = 2 * r + 0.5;
        if (Math.hypot(x - CX6, y - CY2) < R2 - 0.3)
          inside.push([c + r * cols3, bearing(x, y)]);
      }
    }
    const shore = (b) => R2 * (0.66 + 0.09 * Math.sin(b * 5 + 0.6) + 0.05 * Math.sin(b * 13) + 2.2 * Math.max(0, Math.abs(b - 4.15) - 0.62));
    const isLand = (x, y) => {
      const b = bearing(x, y);
      return b > 3.3 && b < 5 && Math.hypot(x - CX6, y - CY2) > shore(b);
    };
    const land = [];
    for (const [i, b] of inside) {
      const c = i % cols3, y = 2 * Math.floor(i / cols3) + 0.5;
      if (!isLand(c, y))
        continue;
      const edge = [[1, 0], [-1, 0], [0, 2], [0, -2]].some(([dx, dy]) => !isLand(c + dx, y + dy));
      land.push([i, b, edge]);
    }
    const tracks = [
      [1.05, -5, 1.1, 15, 2, 8],
      [3.45, 6, 0.9, -1, 2, 10],
      [5.3, 9, 1.2, 4, 1, 6],
      [2.1, -11, 0.8, -9, 1, 8],
      [0.4, 3, 1.3, -21, 1, 8],
      [4.75, 13, 0.7, 2, 1, 6]
    ].map(([h, off, v, u, size, gap]) => {
      const L3 = 2 * Math.sqrt(R2 * R2 - off * off) + gap;
      return { h, off, v, L: L3, u0: u + L3 / 2, size };
    });
    const where = (k, t) => {
      const { h, off, v, L: L3, u0 } = tracks[k];
      const u = ((u0 + v * t) % L3 + L3) % L3 - L3 / 2;
      return [CX6 + u * Math.sin(h) + off * Math.cos(h), CY2 - (u * Math.cos(h) - off * Math.sin(h))];
    };
    const out = new Array(cols3 * rows3);
    return (t) => {
      const sweep = t / TURN * TAU4 % TAU4;
      const ago = (b) => ((sweep - b) % TAU4 + TAU4) % TAU4 / TAU4 * TURN;
      for (let i = 0; i < out.length; i++)
        out[i] = back[i];
      for (const [i, b, edge] of land)
        out[i] = SHADE[edge && ago(b) < 1.2 ? 2 : 1];
      for (const [i, b] of inside) {
        const a = ago(b) / TURN * TAU4;
        if (a < TRAIL)
          out[i] = SHADE[a < 0.08 ? 3 : a < 0.3 ? 2 : Math.max(1, SHADE.indexOf(out[i]))];
      }
      let seen = 0;
      for (let k = 0; k < tracks.length; k++) {
        const [x0, y0] = where(k, t);
        const s = ago(bearing(x0, y0));
        const [x, y] = where(k, t - s);
        if (Math.hypot(x - CX6, y - CY2) > R2 - 1.2 || isLand(x, y))
          continue;
        seen++;
        const g = Math.exp(-s / FADE);
        const ch = SHADE[g > 0.7 ? 4 : g > 0.42 ? 3 : 2];
        const i = cell(x, y);
        out[i] = ch;
        if (tracks[k].size > 1)
          out[i + 1] = ch;
      }
      const deg = String(Math.round(sweep * 180 / Math.PI) % 360).padStart(3, "0");
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      const corner = (r, l, rt) => lines[r] = l + lines[r].slice(l.length, cols3 - rt.length) + rt;
      corner(1, ` brg ${deg}\xB0`, `rng ${range2} ${unit} `);
      corner(rows3 - 2, ` contacts ${seen}`, `rings ${Math.round(range2 / 3)} ${unit} `);
      return lines.join("\n");
    };
  }

  // web/artwork/heatmap.js
  var heatmap_exports = {};
  __export(heatmap_exports, {
    default: () => heatmap,
    meta: () => meta13
  });
  var meta13 = {
    name: "heatmap",
    category: "data",
    note: "contribution calendar, a day at a time, weeks scrolling left",
    cols: 194,
    rows: 12,
    fps: 10,
    options: { unit: "contributions", seed: 7 }
  };
  var WEEKS = (meta13.cols - 6) / 2;
  var STEP2 = 0.5;
  var START = 20150;
  var LEVELS = "\xB7\u2591\u2592\u2593\u2588";
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  var DAYS = ["mon", "", "wed", "", "fri", "", ""];
  function mulberry32(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function monthOf(z) {
    const doe = ((z + 719468) % 146097 + 146097) % 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    return (mp + 2) % 12;
  }
  function heatmap({ unit = meta13.options.unit, seed = meta13.options.seed } = {}) {
    const { cols: cols3 } = meta13;
    const left2 = 6;
    const hash21 = (d, k) => mulberry32(seed * 7919 + d * 104729 + k * 15485863)();
    const busy = (d) => {
      const w = d / 7 / 3;
      const i = Math.floor(w), f = w - i, e = f * f * (3 - 2 * f);
      return hash21(i, 9) * (1 - e) + hash21(i + 1, 9) * e;
    };
    const count2 = (d) => {
      const weekend = (d + 3) % 7 >= 5;
      const a = (0.08 + 1.05 * busy(d) ** 1.4) * (weekend ? 0.3 : 1);
      if (hash21(d, 1) > a + 0.08)
        return 0;
      return Math.max(1, Math.round(a * (3 + 14 * hash21(d, 2))));
    };
    const level = (n) => n === 0 ? 0 : n < 4 ? 1 : n < 8 ? 2 : n < 12 ? 3 : 4;
    return (t) => {
      const today = START + Math.floor(t / STEP2);
      const monday = today - (today + 3) % 7;
      const first = monday - (WEEKS - 1) * 7;
      const grid = Array.from({ length: 7 }, (_, r) => (DAYS[r].padEnd(left2 - 2) + "  ").split(""));
      let total = 0;
      for (let w = 0; w < WEEKS; w++) {
        for (let r = 0; r < 7; r++) {
          const d = first + w * 7 + r;
          let ch = " ";
          if (d <= today) {
            const n = count2(d);
            total += n;
            ch = LEVELS[level(n)];
          }
          grid[r].push(ch, " ");
        }
      }
      const head = new Array(cols3).fill(" ");
      let free = 0;
      for (let w = 0; w < WEEKS; w++) {
        const m = monthOf(first + w * 7);
        if (w > 0 && m === monthOf(first + (w - 1) * 7))
          continue;
        const x = left2 + w * 2;
        if (x < free || x + 3 > cols3)
          continue;
        if (w === 0 && monthOf(first + 14) !== m)
          continue;
        for (let k = 0; k < 3; k++)
          head[x + k] = MONTHS[m][k];
        free = x + 5;
      }
      const lines = ["", head.join("")];
      for (let r = 0; r < 7; r++)
        lines.push(grid[r].join(""));
      lines.push("");
      const sum = String(total).replace(/\B(?=(\d{3})+$)/g, ",") + " " + unit + " in the last " + WEEKS + " weeks";
      const key = "less " + [...LEVELS].join(" ") + " more";
      lines.push(" ".repeat(left2) + sum.padEnd(cols3 - left2 - key.length - 1) + key);
      lines.push("");
      return lines.map((l) => l.slice(0, cols3).padEnd(cols3)).join("\n");
    };
  }

  // web/artwork/marquee.js
  var marquee_exports = {};
  __export(marquee_exports, {
    default: () => marquee,
    messageColumns: () => messageColumns,
    meta: () => meta14
  });
  var meta14 = {
    name: "marquee",
    category: "type",
    note: "a scrolling led sign framed by chasing bulbs",
    cols: 161,
    rows: 10,
    fps: 24,
    options: { text: "CHAT IS OPEN \xB7 WELCOME IN \xB7", speed: 16 }
  };
  var PACKED = `0ehjlphe14c4444e2eh1248v3v2421he426aiv225vgu11he668guhhe7v1248888ehhehhe9ehhf12cAehhvhhhBuhhuhhuCehgggheDuhhhhhuEvgguggvFvggugggGehgnhhfHhhhvhhhIe44444eJ72222icKhikokihLggggggvMhrllhhhNhhpljhhOehhhhhePuhhugggQehhhlidRuhhukihSfgge11uTv444444UhhhhhheVhhhhha4WhhhlllaXhha4ahhYhha4444Zv1248gv.0000004,0000048:0040040!4444404?eh12404-000e000'4400000"aa00000/11248gg&cik8lid+044v440\xB70004000*04lel40#aavavaa(2488842)8422248@ehnlngf%op248j3=00v0v00_000000v 0000000`;
  var FONT = {};
  for (let i = 0; i < PACKED.length; i += 8) {
    FONT[PACKED[i]] = [...PACKED.slice(i + 1, i + 8)].map((d) => parseInt(d, 32));
  }
  function strip(text) {
    const out = [];
    const readable = text.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, "-");
    for (const ch of readable.toUpperCase()) {
      const g = FONT[ch] || FONT["?"];
      const col = (x) => g.reduce((m, b, y) => m | (b & 16 >> x ? 1 << y : 0), 0);
      const cs = ch === " " ? [0, 0, 0] : [0, 1, 2, 3, 4].map(col).filter((m, x, a) => m || a.slice(0, x).some(Boolean) && a.slice(x).some(Boolean));
      out.push(...cs, 0);
    }
    return out;
  }
  var messageColumns = (text) => strip(String(text).trim()).length + 12;
  function marquee({ text = meta14.options.text, speed = meta14.options.speed } = {}) {
    const { cols: cols3, rows: rows3 } = meta14;
    const left2 = 4, width2 = cols3 - 8;
    const band = 3;
    const unit = strip(String(text).trim());
    unit.push(...new Array(12).fill(0));
    let loop = unit.slice();
    while (loop.length < width2 + 1)
      loop = loop.concat(unit);
    const L3 = loop.length;
    const bulbs = [];
    for (let c = 0; c < cols3; c += 2)
      bulbs.push([0, c]);
    for (let r = 1; r < rows3 - 1; r++)
      bulbs.push([r, cols3 - 1]);
    for (let c = cols3 - 1; c >= 0; c -= 2)
      bulbs.push([rows3 - 1, c]);
    for (let r = rows3 - 2; r > 0; r--)
      bulbs.push([r, 0]);
    const grid = [];
    for (let r = 0; r < rows3; r++)
      grid.push(new Array(cols3).fill(" "));
    grid[1][2] = "\u2554";
    grid[1][cols3 - 3] = "\u2557";
    grid[rows3 - 2][2] = "\u255A";
    grid[rows3 - 2][cols3 - 3] = "\u255D";
    for (let c = 3; c < cols3 - 3; c++)
      grid[1][c] = grid[rows3 - 2][c] = "\u2550";
    for (let r = 2; r < rows3 - 2; r++)
      grid[r][2] = grid[r][cols3 - 3] = "\u2551";
    return (t) => {
      const off = Math.floor(t * speed) % L3;
      for (let j = 0; j < width2; j++) {
        const m = loop[(off + j) % L3];
        for (let i = 0; i < 4; i++) {
          const top3 = m >> 2 * i - 1 & (i ? 1 : 0), bot = m >> 2 * i & 1;
          grid[band + i][left2 + j] = top3 && bot ? "\u2588" : top3 ? "\u2580" : bot ? "\u2584" : " ";
        }
      }
      const step = Math.floor(t * 7);
      bulbs.forEach(([r, c], i) => grid[r][c] = ((i - step) % 3 + 3) % 3 === 0 ? "\xB7" : "o");
      return grid.map((row) => row.join("")).join("\n");
    };
  }

  // web/artwork/dna-helix.js
  var dna_helix_exports = {};
  __export(dna_helix_exports, {
    default: () => dnaHelix,
    meta: () => meta15
  });
  var meta15 = {
    name: "dna helix",
    category: "shapes",
    note: "a double helix with base pairs, turning about its axis",
    cols: 300,
    rows: 25,
    cell: 300 / (9 * 25),
    palette: ["#a3e5ce"],
    ground: "#071318",
    fps: 20
  };
  var A = 10;
  var PITCH = 78;
  var K = 2 * Math.PI / PITCH;
  var GROOVE = 0.64 * Math.PI;
  var PAIR = 6;
  var SPEED2 = 0.5;
  var A0 = 2.2;
  var END = 0;
  function dnaHelix() {
    const { cols: cols3, rows: rows3 } = meta15;
    const g = new Array(cols3 * rows3);
    const depth = new Float64Array(cols3 * rows3);
    const who = new Int8Array(cols3 * rows3);
    const lo = END, hi = cols3 - 1 - END;
    const row = new Int16Array(cols3), steep = new Int8Array(cols3);
    const at = (x, s, a) => {
      const th = K * (x - cols3 / 2) - a - s * GROOVE, c = Math.cos(th);
      return [rows3 / 2 + A * c, -Math.sin(th), rows3 / 2 + (c > 0 ? A : -A)];
    };
    return (t) => {
      const a = A0 + SPEED2 * t;
      g.fill(" ");
      depth.fill(-Infinity);
      who.fill(-1);
      const put = (col, r, z, ch, k) => {
        if (r < 0 || r >= rows3 || col < lo || col > hi)
          return;
        const i = r * cols3 + col;
        if (z <= depth[i])
          return;
        g[i] = ch;
        depth[i] = z;
        who[i] = k;
      };
      for (let col = lo + 3 + ((hi - lo - 6) % PAIR >> 1); col <= hi - 3; col += PAIR) {
        const [y0, z0] = at(col + 0.5, 0, a);
        const [y1, z1] = at(col + 0.5, 1, a);
        const r0 = Math.floor(Math.min(y0, y1)), r1 = Math.floor(Math.max(y0, y1));
        for (let r = r0 + 1; r < r1; r++) {
          const u = (r + 0.5 - y0) / (y1 - y0), z = z0 + u * (z1 - z0);
          put(col, r, z, z > 0 ? "|" : ":", 2);
        }
      }
      for (let s = 0; s < 2; s++) {
        row.fill(-1);
        for (let col = lo; col <= hi; col++) {
          const [y, z, crest] = at(col + 0.5, s, a);
          const dy = at(col + 1, s, a)[0] - at(col, s, a)[0];
          row[col] = Math.floor(y);
          steep[col] = 0;
          const cap = Math.floor(crest - 0.25);
          if (z < -0.2)
            put(col, row[col], z, "\xB7", 1);
          else if (Math.abs(dy) >= 0.3 && !(crest < y && row[col] === cap)) {
            steep[col] = dy > 0 ? 1 : -1;
            put(col, row[col], z + 0.5, dy > 0 ? "\\" : "/", 0);
          } else
            put(col, cap, z + 0.5, "_", 0);
        }
        for (let col = lo; col <= hi; col++) {
          if (!steep[col] || row[col - 1] === row[col] || row[col + 1] === row[col])
            continue;
          const [y, z] = at(col + 0.5, s, a);
          if (z < 0.3)
            continue;
          const side = (row[col] + 0.5 - y) * steep[col] > 0 ? 1 : -1;
          put(col + side, row[col], z + 0.5, steep[col] > 0 ? "\\" : "/", 0);
        }
      }
      let out = "";
      for (let r = 0; r < rows3; r++) {
        let line = "";
        for (let col = 0; col < cols3; col++) {
          const i = r * cols3 + col;
          let ch = g[i];
          if (who[i] === 1) {
            for (let dc = -1; dc <= 1 && ch !== " "; dc++) {
              for (let dr = -1; dr <= 1; dr++) {
                if (col + dc < 0 || col + dc >= cols3) continue;
                const j = (r + dr) * cols3 + col + dc;
                if (r + dr >= 0 && r + dr < rows3 && who[j] === 0 && depth[j] > 0.6)
                  ch = " ";
              }
            }
          }
          line += ch;
        }
        out += line + (r < rows3 - 1 ? "\n" : "");
      }
      return out;
    };
  }

  // node_modules/ascii.rest/dist/pieces/three-body.js
  var three_body_exports = {};
  __export(three_body_exports, {
    default: () => threeBody,
    meta: () => meta16
  });
  var meta16 = {
    name: "three-body",
    category: "space",
    note: "three equal masses sharing one figure-eight orbit",
    cols: 65,
    rows: 15,
    fps: 30
  };
  var PERIOD2 = 6.32591398;
  var STEPS = 7200;
  var N = 720;
  var LAP = 11;
  var TRAIL2 = 60;
  function integrate() {
    const p = [0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0];
    const v = [0.46620368, 0.43236573, 0.46620368, 0.43236573, -0.93240737, -0.86473146];
    const acc = () => {
      const a2 = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 6; i += 2)
        for (let j = 0; j < 6; j += 2) {
          if (i === j)
            continue;
          const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1];
          const r2 = dx * dx + dy * dy, r3 = r2 * Math.sqrt(r2);
          a2[i] += dx / r3;
          a2[i + 1] += dy / r3;
        }
      return a2;
    };
    const path2 = new Float64Array(N * 2);
    const dt = PERIOD2 / STEPS;
    let a = acc();
    for (let s = 0; s < STEPS; s++) {
      if (s % (STEPS / N) === 0)
        path2.set([p[0], p[1]], s / (STEPS / N) * 2);
      for (let k = 0; k < 6; k++)
        v[k] += a[k] * dt / 2;
      for (let k = 0; k < 6; k++)
        p[k] += v[k] * dt;
      a = acc();
      for (let k = 0; k < 6; k++)
        v[k] += a[k] * dt / 2;
    }
    return path2;
  }
  function threeBody() {
    const { cols: cols3, rows: rows3 } = meta16;
    const path2 = integrate();
    let xMax = 0, yMax = 0;
    for (let i = 0; i < N; i++) {
      xMax = Math.max(xMax, Math.abs(path2[2 * i]));
      yMax = Math.max(yMax, Math.abs(path2[2 * i + 1]));
    }
    const sx = (cols3 - 7) / (2 * xMax), sy = Math.round(yMax * sx * 0.5) / yMax;
    const at = new Int32Array(N);
    const orbit = new Array(cols3 * rows3).fill(" ");
    const run = [];
    for (let i = 0; i < N; i++) {
      const x = (cols3 - 1) / 2 + path2[2 * i] * sx;
      const y = (rows3 - 1) / 2 - path2[2 * i + 1] * sy;
      const c = Math.round(x), r = Math.round(y), sub = y - r + 0.5;
      at[i] = r * cols3 + c;
      const off = (x - c) ** 2 + (2 * (sub - 0.5)) ** 2;
      const last = run[run.length - 1];
      if (last && last.c === c && last.r === r) {
        if (off < last.off)
          Object.assign(last, { off, sub });
      } else
        run.push({ c, r, off, sub });
    }
    let lx = -9, ly = -9;
    for (const { c, r, sub } of run) {
      if (Math.hypot(c - lx, 2 * (r + sub - ly)) < 1.8)
        continue;
      [lx, ly] = [c, r + sub];
      orbit[r * cols3 + c] = sub < 0.36 ? "'" : sub < 0.64 ? "\xB7" : ".";
    }
    const cell = (i) => at[(i % N + N) % N];
    const out = new Array(cols3 * rows3);
    return (t) => {
      for (let k = 0; k < out.length; k++)
        out[k] = orbit[k];
      const head = Math.floor(t / LAP % 1 * N);
      for (let b = 0; b < 3; b++) {
        const h = head + b * N / 3;
        let seen = cell(h), k = 0;
        for (let i = 1; i <= TRAIL2; i++) {
          const q = cell(h - i);
          if (q === seen)
            continue;
          seen = q;
          k++;
          out[q] = k <= 1 ? "o" : k <= 3 || i < TRAIL2 * 0.45 ? ":" : "\xB7";
        }
      }
      for (let b = 0; b < 3; b++)
        out[cell(head + b * N / 3)] = "O";
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/bouncing-balls.js
  var bouncing_balls_exports = {};
  __export(bouncing_balls_exports, {
    default: () => bouncingBalls,
    meta: () => meta17
  });
  var meta17 = {
    name: "bouncing balls",
    category: "physics",
    note: "rubber balls bouncing lower each time, squashing on landing",
    cols: 352,
    rows: 22,
    fps: 30,
    options: { balls: 5 }
  };
  var RAMP = " .:-=+*#%@";
  var G2 = 80;
  var H4 = 1 / 900;
  var STIFF = 120;
  var SIZES = [3, 2.3, 1.7, 2.6, 2];
  var BOUNCE = [0.84, 0.82, 0.8, 0.83, 0.81];
  var SPREAD = 2.1;
  var WARM = 9.1;
  var SHADOW = "\u2580\u2592\u2591";
  function mulberry322(seed) {
    let s = seed | 0;
    return () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function bouncingBalls({ balls = 5 } = {}) {
    const { cols: cols3, rows: rows3 } = meta17;
    const W16 = cols3 / 2;
    const FLOOR3 = rows3 - 1;
    const m = Math.hypot(-0.45, 0.55, 0.7);
    const [lx, ly, lz] = [-0.45 / m, 0.55 / m, 0.7 / m];
    const hm = Math.hypot(lx, ly, lz + 1);
    const [hx, hy, hz] = [lx / hm, ly / hm, (lz + 1) / hm];
    const rand = mulberry322(11);
    const n = Math.max(1, Math.min(SIZES.length, Math.round(balls)));
    const bs = Array.from({ length: n }, (_, i) => {
      const r = SIZES[i], w = STIFF / r, e = BOUNCE[i];
      const z = -Math.log(e) / Math.hypot(Math.PI, Math.log(e));
      const x = W16 * (0.2 + 0.6 * i / Math.max(1, n - 1));
      return { r, k: w * w, c: 2 * z * w, x, y: r, vx: 0, vy: 0, rest: 0, crouch: -SPREAD * i, sq: 0 };
    });
    const launch = (b) => {
      b.vy = Math.sqrt(2 * G2 * (FLOOR3 - 1.5 - 2 * b.r) * (0.75 + 0.25 * rand()));
      b.vx = (W16 / 2 - b.x) * 0.3 + (rand() - 0.5) * 10;
      b.y = b.r;
      b.crouch = null;
      b.rest = 0;
    };
    const step = () => {
      for (const b of bs) {
        if (b.crouch !== null) {
          b.crouch += H4;
          const u = Math.max(0, Math.min(1, b.crouch / 0.45));
          b.sq = 0.3 * b.r * u * u * (3 - 2 * u);
          b.y = b.r - b.sq;
          b.vx *= 1 - 6 * H4;
          if (u >= 1)
            launch(b);
          continue;
        }
        b.vy -= G2 * H4;
        const d = b.r - b.y;
        if (d > 0) {
          b.vy += Math.max(0, b.k * d - b.c * b.vy) * H4;
          b.vx *= 1 - 0.8 * H4;
          b.rest += H4;
          if (b.rest > 0.3 && b.crouch === null)
            b.crouch = 0;
        } else
          b.rest = 0;
        b.sq = Math.max(0, d);
        b.vy = Math.min(b.vy, Math.sqrt(2 * G2 * Math.max(0, FLOOR3 - 1.2 - b.r - b.y)));
        b.x += b.vx * H4;
        b.y += b.vy * H4;
        if (b.x < b.r)
          b.x = b.r, b.vx = Math.abs(b.vx) * 0.85;
        if (b.x > W16 - b.r)
          b.x = W16 - b.r, b.vx = -Math.abs(b.vx) * 0.85;
      }
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const a = bs[i], b = bs[j];
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy), gap = a.r + b.r - dist;
          if (gap <= 0 || dist === 0)
            continue;
          const nx = dx / dist, ny = dy / dist;
          const ma = a.r * a.r, mb = b.r * b.r;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const jm = -1.85 * vn / (1 / ma + 1 / mb);
            a.vx -= jm * nx / ma, a.vy -= jm * ny / ma, b.vx += jm * nx / mb, b.vy += jm * ny / mb;
          }
          const pa = mb / (ma + mb), pb = ma / (ma + mb);
          a.x -= nx * gap * pa, a.y -= ny * gap * pa, b.x += nx * gap * pb, b.y += ny * gap * pb;
          if (a.crouch !== null && ny < 0)
            a.crouch = null;
          if (b.crouch !== null && ny > 0)
            b.crouch = null;
        }
      }
    };
    const advance = (dt) => {
      for (let i = 0; i < Math.round(dt / H4); i++)
        step();
    };
    for (let i = 0; i < WARM * 30; i++)
      advance(1 / 30);
    let last = 0;
    const out = new Array(cols3 * rows3);
    const shade = (nx, ny, nz) => {
      const d = Math.max(0, nx * lx + ny * ly + nz * lz);
      const s = Math.max(0, nx * hx + ny * hy + nz * hz) ** 40;
      return Math.min(1, 0.14 + 0.66 * d + 0.5 * s + 0.12 * Math.max(0, -ny));
    };
    const draw = (b, paper) => {
      const ry = b.r - b.sq, rx = b.r * b.r / ry;
      const cy = FLOOR3 - ry - Math.max(0, b.y - b.r), cx = b.x * 2;
      const runs = [];
      for (let r = Math.floor(cy - ry); r <= cy + ry; r++) {
        const run = [];
        runs.push(run);
        if (r < 0 || r >= FLOOR3)
          continue;
        for (let c = Math.floor(cx - 2 * rx); c <= cx + 2 * rx; c++) {
          if (c < 0 || c >= cols3)
            continue;
          let hit = 0, v = 0;
          for (let j = 0; j < 4; j++) {
            for (let i = 0; i < 4; i++) {
              const u = (c + 0.125 + i * 0.25 - cx) / 2 / rx, w = (r + 0.125 + j * 0.25 - cy) / ry;
              const q = u * u + w * w;
              if (q < 1)
                hit++, v += shade(u, -w, Math.sqrt(1 - q));
            }
          }
          if (hit < 4)
            continue;
          const ink = paper ? 1.1 - v / hit : v / hit;
          const g = Math.round(Math.min(1, ink) * Math.sqrt(hit / 16) * (RAMP.length - 1));
          if (g > 0)
            run.push([r * cols3 + c, RAMP[g]]);
        }
      }
      const n2 = runs.length;
      if (n2 > 2 && runs[0].length < 3 && runs[1].length > 5)
        runs[0].length = 0;
      if (n2 > 2 && runs[n2 - 1].length < 3 && runs[n2 - 2].length > 5)
        runs[n2 - 1].length = 0;
      for (const run of runs)
        for (const [k, g] of run)
          out[k] = g;
    };
    return (t, { paper = false } = {}) => {
      advance(Math.min(0.1, Math.max(0, t - last)));
      last = t;
      out.fill(" ");
      for (let c = 0; c < cols3; c++)
        out[FLOOR3 * cols3 + c] = "\u2594";
      for (const b of bs) {
        const h = Math.max(0, b.y - b.r) / (FLOOR3 - 2 * b.r);
        const rx = b.r * b.r / (b.r - b.sq), sw = rx * 2 * (1 - 0.6 * h);
        for (let c = Math.ceil(b.x * 2 - sw); c < b.x * 2 + sw; c++) {
          const edge = Math.abs(c + 0.5 - b.x * 2) / sw;
          const g = Math.min(SHADOW.length - 1, Math.floor(h * 2.6 + edge * 1.3));
          if (c >= 0 && c < cols3)
            out[FLOOR3 * cols3 + c] = SHADOW[g];
        }
      }
      for (const b of [...bs].sort((p, q) => q.r - p.r))
        draw(b, paper);
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/aurora.js
  var aurora_exports = {};
  __export(aurora_exports, {
    default: () => aurora,
    meta: () => meta18
  });
  var meta18 = {
    name: "aurora",
    category: "nature",
    note: "an aurora curtain above snowy mountains, spruce and an icy lake",
    cols: 320,
    rows: 28,
    fps: 20
  };
  var RAMP2 = " .:!|I";
  var TAU5 = Math.PI * 2;
  var HEM = 14;
  var RIDGE = 22;
  var WATER2 = 24;
  var mulberry323 = (a) => () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  var hash6 = (x, y) => {
    let h = Math.imul(x, 668265261) ^ Math.imul(y, 374761393);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var ease3 = (t) => t * t * (3 - 2 * t);
  function noise5(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = ease3(x - i), v = ease3(y - j);
    const a = hash6(i, j), b = hash6(i + 1, j), c = hash6(i, j + 1), d = hash6(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function aurora() {
    const { cols: cols3, rows: rows3 } = meta18;
    const rand = mulberry323(5);
    const land = new Array(cols3 * rows3).fill(null);
    const peaks = [
      [0, 16],
      [27, 13],
      [51, 16],
      [83, 11],
      [113, 16],
      [142, 12],
      [173, 17],
      [206, 12],
      [233, 15],
      [266, 10],
      [296, 15],
      [319, 13]
    ].map(([x, y]) => [x, y + 2]);
    for (let p = 1; p < peaks.length; p++) {
      const [ax, ay] = peaks[p - 1], [bx, by] = peaks[p];
      for (let x = ax; x <= bx; x++) {
        const ridge3 = ay + (by - ay) * (x - ax) / (bx - ax);
        const top3 = Math.round(ridge3);
        for (let y = top3; y < RIDGE; y++) {
          const grain = hash6(x, y);
          land[x + y * cols3] = y === top3 ? by < ay ? "\u2571" : "\u2572" : y === top3 + 1 ? grain > 0.18 ? "\u2580" : "^" : (x + y * 3) % 11 < 2 ? by < ay ? "/" : "\\" : grain > 0.72 ? ":" : grain > 0.35 ? "." : " ";
        }
      }
    }
    for (let c = 0; c < cols3; c++) {
      land[c + RIDGE * cols3] = Math.sin(c * 0.13 + 1) > 0.3 ? "\u2588" : "\u2584";
      land[c + (WATER2 - 1) * cols3] = c % 17 < 3 ? "\u2500" : "_";
    }
    for (let x = 1 + Math.floor(rand() * 2); x < cols3 - 1; ) {
      const tall = 2 + Math.floor(rand() * 2.2 + rand() * rand() * 2.5);
      for (let k = 0; k < tall; k++) {
        const r = RIDGE - tall + k, half = 1 + (k >> 1);
        for (let c = x - half + 1; c <= x + half; c++) {
          if (c < 0 || c >= cols3)
            continue;
          const left2 = c === x - half + 1, right2 = c === x + half;
          land[c + r * cols3] = left2 ? k & 1 ? "\u259F" : "\u2597" : right2 ? k & 1 ? "\u2599" : "\u2596" : "\u2588";
        }
      }
      for (let c = x - (tall >> 1); c <= x + 1 + (tall >> 1); c++)
        if (c >= 0 && c < cols3)
          land[c + RIDGE * cols3] = "\u2588";
      x += 2 + 2 * (tall >> 1) + 1 + Math.floor(rand() * 3);
    }
    const stars = [];
    while (stars.length < 120) {
      const c = Math.floor(rand() * cols3), r = Math.floor(rand() * rand() * (HEM + 2));
      stars.push({ k: c + r * cols3, bright: rand() < 0.2, rate: 0.3 + rand() * 1.1, ph: rand() * TAU5 });
    }
    const field = new Float32Array(cols3 * rows3);
    const out = new Array(cols3 * rows3);
    const waterGrain = Float32Array.from({ length: (rows3 - WATER2) * cols3 }, (_, k) => hash6(k % cols3, 90 + Math.floor(k / cols3)));
    return (t) => {
      field.fill(0);
      for (let c = 0; c < cols3; c++) {
        const x = c + 0.5;
        const y0 = HEM + 1.2 * Math.sin(x * 0.12 + t * 0.35) + 0.55 * Math.sin(x * 0.31 - t * 0.7 + 1);
        const slope = 1.2 * 0.12 * Math.cos(x * 0.12 + t * 0.35) + 0.55 * 0.31 * Math.cos(x * 0.31 - t * 0.7 + 1);
        const lit = (0.62 + 0.4 * ease3(noise5(x * 0.07 - t * 0.25, 3.3))) * (1 + 0.9 * Math.min(1, Math.abs(slope) * 2));
        const ray = ease3(Math.min(1, Math.max(0, (noise5(x * 0.9 - t * 1.4, 7 + t * 0.3) - 0.3) / 0.45)));
        const height2 = 1.5 + 6.5 * ray * (0.6 + 0.6 * noise5(x * 0.12 + t * 0.15, 11));
        for (let r = 0; r < WATER2; r++) {
          const d = y0 - (r + 0.5);
          const hem = Math.exp(-((Math.max(0, Math.abs(d) - 0.5) / (d > 0 ? 0.6 : 0.35)) ** 2));
          const v = Math.max(hem, d >= 0 ? (0.3 + 0.7 * ray) * Math.max(0, 1 - d / height2) ** 1.4 : Math.exp(d / 1.5) * (0.4 + 0.4 * ray));
          field[c + r * cols3] = lit * v;
        }
      }
      for (let k = 0; k < cols3 * rows3; k++) {
        const b = field[k] - 0.12;
        out[k] = land[k] ?? (b > 0 ? RAMP2[Math.min(RAMP2.length - 1, 1 + Math.floor(b * 5))] : " ");
      }
      for (const s of stars) {
        if (out[s.k] !== " ")
          continue;
        const tw = Math.sin(t * s.rate * TAU5 + s.ph);
        out[s.k] = s.bright ? tw > 0.3 ? "+" : "*" : tw > -0.6 ? "." : " ";
      }
      for (let depth = 0; depth < rows3 - WATER2; depth++) {
        const sky = Math.round(HEM - depth * 1.4);
        const shift = Math.round(Math.sin(t * 0.5 + depth) * (depth + 1));
        for (let c = 0; c < cols3; c++) {
          const source = sky * cols3 + Math.max(0, Math.min(cols3 - 1, c + shift));
          const light = land[source] === null ? field[source] / (1 + depth * 0.3) : 0;
          const ripple = Math.sin(c * 0.19 - t * 0.7 + depth * 1.7);
          out[(WATER2 + depth) * cols3 + c] = light > 0.38 && ripple > 0.25 ? "\u2500" : light > 0.15 ? ripple > 0.2 ? "-" : "." : waterGrain[depth * cols3 + c] > 0.94 ? "\xB7" : " ";
        }
      }
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/train.js
  var train_exports = {};
  __export(train_exports, {
    default: () => train,
    meta: () => meta19
  });
  var meta19 = {
    name: "train",
    category: "objects",
    note: "a steam train crossing on its track, smoke puffing behind",
    cols: 416,
    rows: 28,
    fps: 15
  };
  var S = String.raw;
  var PARTS = [
    [14, 0, [
      S` ________________ `,
      S`/________________\ `,
      S`| __  __  __  __ | `,
      S`||  ||  ||  ||  || `,
      S`||__||__||__||__|| `,
      S`|________________|=`,
      S` |=|=|      |=|=|  `
    ]],
    [15, 19, [
      S`  _.-^^^^-._  `,
      S` |^^^^^^^^^^| `,
      S` |          | `,
      S` |          | `,
      S` |__________|=`,
      S`  |=|=||=|=|  `
    ]],
    [9, 33, [
      S`                           _____ `,
      S`                           \   / `,
      S` _________      .-.  _      | |  `,
      S` \_______/_____/   \| |_____| |__[]`,
      S`  | ___ |  ||      ||      ||    \ `,
      S`  ||   ||  ||      ||      ||     )`,
      S`  ||___||  ||      ||      ||     )`,
      S`  |     |__||______||______||____/ `,
      S`  |_____|=========================[]`,
      S`  | |                             |\ `,
      S`  |_|                       ____  |\\ `,
      S`                           |____| |\\\ `,
      S`                                  | \\\ `,
      S`                                  |__\\\ `
    ]]
  ];
  var LEN2 = 73;
  var RAIL = 23;
  var SPEED3 = 26;
  var DRIVE = [42, 52];
  var SMALL = [3, 6, 12, 15, 22, 25, 28, 31];
  var CROSS = 58;
  var CYL = 60;
  var STACK = 62;
  var RIM = 2.5;
  var LIFE = 5.5;
  var WIND = 2.4;
  var SMOKE = " .:-=+*";
  var WHEEL = [S`  .---.  `, S` /     \ `, S`|  (o)  |`, S` \     / `, S`  '---'  `];
  var SPOKES = [[S`    |    `, S` --   -- `, S`    |    `], [S`   \ /   `, S`         `, S`   / \   `]];
  var hash7 = (x, y) => {
    let h = Math.imul(x, 668265261) ^ Math.imul(y, 374761393);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    return ((h ^ h >>> 13) >>> 0) / 4294967296;
  };
  function train() {
    const { cols: cols3, rows: rows3 } = meta19;
    const SPAN3 = cols3 + LEN2 + 1;
    const X0 = LEN2 - 16;
    const out = new Array(cols3 * rows3);
    const put = (r, c, ch) => {
      if (r >= 0 && r < rows3 && c >= 0 && c < cols3)
        out[r * cols3 + c] = ch;
    };
    const text = (r, c, s) => [...s].forEach((ch, i) => ch !== " " && put(r, c + i, ch));
    const left2 = (t) => Math.floor(((X0 + SPEED3 * t) % SPAN3 + SPAN3) % SPAN3) - LEN2;
    const OMEGA = SPEED3 / (2 * RIM);
    const BEAT = Math.PI / 2 / OMEGA;
    const track = [];
    for (let c = 0; c < cols3; c++) {
      track.push([RAIL, c, "="], [RAIL + 1, c, c % 3 ? "_" : "|"]);
      const h = hash7(c, 5);
      track.push([RAIL + 2, c, h < 0.16 ? ":" : h < 0.34 ? "," : h < 0.44 ? "'" : h < 0.7 ? "." : " "]);
    }
    const valley = new Array(cols3 * rows3).fill(" ");
    const ink = new Uint8Array(cols3 * rows3).fill(2);
    const mark2 = (x, y, text2, tint2 = 2) => {
      for (const ch of text2) {
        if (x >= 0 && x < cols3 && y >= 0 && y < RAIL) {
          valley[y * cols3 + x] = ch;
          ink[y * cols3 + x] = tint2;
        }
        x++;
      }
    };
    for (let x = 0; x < cols3; x++) {
      const y = Math.round(10 + 2.5 * Math.sin(x * 0.06) + 2 * Math.sin(x * 0.14) + Math.sin(x * 0.35));
      mark2(x, y, "_.-_"[x % 4]);
      if (hash7(x, 11) > 0.65) mark2(x, Math.floor(hash7(x, 10) * 7), hash7(x, 5) > 0.95 ? "+" : "\xB7", 0);
      for (let r = y + 1; r < RAIL; r++)
        if (hash7(x, r) > 0.86) mark2(x, r, r > 16 ? ":" : "\xB7");
    }
    for (let x = 2; x < cols3; x += 5 + Math.floor(hash7(x, 12) * 5)) {
      const h = 2 + Math.floor(hash7(x, 8) * 4);
      for (let r = 0; r < h; r++) {
        const w = Math.floor(r * 0.74);
        mark2(x - w - 1, RAIL - h + r - 2, "/" + ":".repeat(2 * w + 1) + "\\");
      }
      mark2(x, RAIL - 2, "|");
      mark2(x, RAIL - 1, "|");
    }
    for (const x of [80, 192, 323, 391]) {
      for (let y = 14; y < RAIL; y++) mark2(x, y, "|");
      mark2(x - 2, 14, "--+--");
      mark2(x - 1, 15, "[o]", 1);
    }
    const station = [
      "          __/\\__          ____      ",
      "         /  /\\  \\________|__|___    ",
      "  ______/__/  \\__\\______________\\_  ",
      " /__________()___________________\\ ",
      "   |   ||           ||    ||   |   ",
      "   |   || [] []  _  || [] ||   |   ",
      "   |   || [] [] | | || [] ||   |   ",
      "   |___||_______|_|_||____||___|   ",
      "=================================="
    ];
    station.forEach((line, i) => mark2(247, RAIL - station.length + i, line, 0));
    for (const x of [257, 260, 270]) mark2(x, RAIL - 4, "\u2580\u2580", 1);
    const dens = new Float32Array(cols3 * rows3);
    return (t, { color } = {}) => {
      out.fill(" ");
      const ox = left2(t);
      dens.fill(0);
      for (let k = Math.ceil((t - LIFE) / BEAT); k * BEAT <= t; k++) {
        const age = t - k * BEAT, u = age / LIFE;
        const x = left2(k * BEAT) + STACK - WIND * age + 0.8 * Math.sin(k * 1.7);
        const y = 8.4 - 7.2 * (1 - Math.exp(-age / 2)) + 0.5 * Math.sin(k * 2.9);
        const rad = 1.5 + 0.75 * age ** 0.8, w = (1 - u) ** 1.2;
        for (let r = Math.floor(y - rad); r <= y + rad; r++)
          for (let c = Math.floor(x - 2 * rad); c <= x + 2 * rad; c++) {
            if (r < 0 || r >= rows3 || c < 0 || c >= cols3)
              continue;
            const dx = (c + 0.5 - x) / 2 / rad, dy = (r + 0.5 - y) / rad, q = dx * dx + dy * dy;
            if (q >= 1)
              continue;
            const v = w * Math.sqrt(1 - q) * (0.6 - 0.4 * dy - 0.1 * dx);
            const j = r * cols3 + c;
            if (v > dens[j])
              dens[j] = v;
          }
      }
      for (let k = 0; k < cols3 * rows3; k++) {
        const v = dens[k];
        if (v > 0.08)
          out[k] = SMOKE[Math.min(SMOKE.length - 1, Math.ceil(v * 7))];
      }
      for (const [r, c, ch] of track)
        put(r, c, ch);
      for (const [r0, c0, lines2] of PARTS)
        lines2.forEach((s, i) => text(r0 + i, ox + c0, s));
      const a = OMEGA * t;
      const eighth = Math.floor(a / (Math.PI / 4)) % 2;
      for (const c of DRIVE) {
        WHEEL.forEach((s, i) => text(RAIL - 5 + i, ox + c - 4, s));
        SPOKES[eighth].forEach((s, i) => text(RAIL - 4 + i, ox + c - 4, s));
      }
      const roll = Math.floor(SPEED3 * t / 1.4) % 2;
      for (const c of SMALL) {
        text(RAIL - 2, ox + c - 1, ".-.");
        text(RAIL - 1, ox + c - 1, roll ? "(+)" : "(x)");
      }
      const hub = RAIL - 3, dr = -Math.round(1.2 * Math.sin(a));
      const dc = Math.round((dr ? 2.4 : 3) * Math.cos(a)), pr = hub + dr;
      const free = (r, c) => DRIVE.every((d) => Math.abs(c - d) !== (r === hub ? 4 : 3) && (r !== hub || Math.abs(c - d) > 1));
      for (let c = DRIVE[0] + dc; c <= DRIVE[1] + dc; c++)
        if (free(pr, c))
          put(pr, ox + c, c === DRIVE[0] + dc || c === DRIVE[1] + dc ? "o" : "=");
      const x0 = DRIVE[1] + dc, xh = CROSS + Math.round(Math.cos(a));
      for (let c = x0 + 1; c < xh; c++) {
        const r = Math.round(pr + (hub - pr) * (c - x0) / (xh - x0));
        if (free(r, c))
          put(r, ox + c, r === pr ? "=" : "-");
      }
      put(hub, ox + xh, "#");
      for (let c = xh + 1; c < CYL; c++)
        put(hub, ox + c, "=");
      for (let k = 0; k < out.length; k++) {
        const dx = k % cols3 - ox, y = Math.floor(k / cols3);
        const covered = dx >= 0 && dx < LEN2 && y < RAIL && y >= (dx < 33 ? 14 : 12);
        if (out[k] === " " && !covered) {
          out[k] = valley[k];
          if (color) color[k] = ink[k];
        } else if (color) color[k] = y > RAIL ? 2 : y === RAIL || y < 11 ? 0 : 1;
      }
      for (const x of [2, 6, 10, 14, 37, 38, 39]) put(x < 20 ? 17 : 14, ox + x, "\u2580");
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/skyline.js
  var skyline_exports = {};
  __export(skyline_exports, {
    default: () => skyline,
    meta: () => meta20
  });
  var meta20 = {
    name: "skyline",
    category: "objects",
    note: "a city at night, windows going on and off, a blinking mast",
    cols: 368,
    rows: 26,
    fps: 10
  };
  var BASE = 18;
  var SHARE = 0.4;
  var FAR2 = [[3, 6, 9], [14, 6, 12], [25, 5, 9], [36, 6, 12], [48, 7, 10], [57, 6, 12]];
  var NEAR = [
    [-3, 8, 5, []],
    [6, 7, 8, [], "tank"],
    [13, 5, 6, []],
    [19, 9, 10, [[1, 1], [1, 1], [1, 1]]],
    [29, 7, 13, [[1, 1]], "mast"],
    [37, 5, 7, []],
    [42, 7, 10, [], "spire"],
    [50, 5, 5, []],
    [55, 11, 8, [[1, 2]], "crown"]
  ];
  var TOPS = {
    tank: ["\u2568 \u2568", "\u2584\u2584\u2584"],
    mast: ["\u2571\u2502\u2572", " \u2502 ", " \u2502 "],
    spire: ["\u2571   \u2572", " \u2571 \u2572 ", "  \u257F  "],
    crown: ["\u256D\u2500\u2500\u2500\u256E", " \u256D\u2500\u256E "]
  };
  var STARS2 = [[1, 18], [4, 23], [2, 27], [6, 40], [1, 45], [7, 61], [3, 56], [5, 50], [0, 36], [3, 38], [8, 1], [0, 59]];
  var MOON2 = [9, 3.5, 1.9];
  function mulberry324(seed) {
    let s = seed | 0;
    return () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function skyline() {
    const { cols: cols3, rows: rows3 } = meta20;
    const rand = mulberry324(19);
    const grid = Array.from({ length: rows3 }, () => new Array(cols3).fill(" "));
    const put = (c, r, g) => {
      if (c >= 0 && c < cols3 && r >= 0 && r < rows3)
        grid[r][c] = g;
    };
    const city = Array.from({ length: BASE }, () => new Array(cols3).fill(" "));
    const set = (c, r, g) => c >= 0 && c < cols3 && r >= 0 && (city[r][c] = g);
    const draw = (c, r, g) => g !== " " && set(c, r, g);
    const panes = [];
    const far = FAR2.slice();
    const near = NEAR.slice();
    const stars = STARS2.slice();
    for (let x = 65; x < cols3; x += 9) {
      far.push([x, 5 + Math.floor(rand() * 5), 8 + Math.floor(rand() * 7)]);
      stars.push([Math.floor(rand() * 8), x + Math.floor(rand() * 7)]);
    }
    for (let x = 67; x < cols3; ) {
      const width2 = 6 + Math.floor(rand() * 9);
      const height2 = 4 + Math.floor(rand() * 9);
      const steps = width2 >= 8 && rand() < 0.55 ? [[1, 1 + Math.floor(rand() * 2)]] : [];
      const roof = [void 0, void 0, "tank", "crown", "spire"][Math.floor(rand() * 5)];
      near.push([x, width2, height2, steps, roof]);
      x += width2 + Math.floor(rand() * 3);
    }
    for (const [x, w, h] of far) {
      for (let r = BASE - h; r < BASE; r++)
        for (let c = x; c < x + w; c++)
          set(c, r, "\u2591");
      for (let r = BASE - h + 1; r < BASE; r += 2)
        for (let c = x + 1; c < x + w - 1; c += 2)
          panes.push([r, c, true, -1]);
    }
    near.forEach(([x, w, h, steps, top3], n) => {
      let [l, rgt, t] = [x, x + w - 1, BASE - h];
      const tier = (r) => {
        for (let c = l; c <= rgt; c++)
          set(c, r, c === l || c === rgt ? "\u2502" : " ");
        for (let c = l + 2; c < rgt; c += 2)
          panes.push([r, c, false, n]);
      };
      for (let r = t + 1; r < BASE; r++)
        tier(r);
      for (let c = l; c <= rgt; c++)
        set(c, t, c === l ? "\u250C" : c === rgt ? "\u2510" : "\u2500");
      for (const [inset, tall] of steps) {
        l += inset, rgt -= inset;
        set(l, t, "\u2534"), set(rgt, t, "\u2534");
        for (let r = t - tall + 1; r < t; r++)
          tier(r);
        t -= tall;
        for (let c = l; c <= rgt; c++)
          set(c, t, c === l ? "\u250C" : c === rgt ? "\u2510" : "\u2500");
      }
      (TOPS[top3] || []).forEach((s, i) => [...s].forEach((g, j) => draw(Math.floor((l + rgt + 1 - s.length) / 2) + j, t - 1 - i, g)));
    });
    const shown = panes.filter(([r, c, far2]) => c >= 0 && c < cols3 && (!far2 || city[r][c] === "\u2591"));
    const mast = NEAR.find((b) => b[4] === "mast");
    const light = [BASE - mast[2] - 5, mast[0] + (mast[1] >> 1)];
    const QUAD = " \u2597\u2596\u2584\u259D\u2590\u259E\u259F\u2598\u259A\u258C\u2599\u2580\u259C\u259B\u2588";
    const moon = [];
    const [mx, my, mr] = MOON2;
    for (let r = Math.floor(my - mr); r <= my + mr; r++) {
      for (let c = Math.floor(mx - 2 * mr); c <= mx + 2 * mr; c++) {
        let q = 0;
        for (const [b, dx, dy] of [[8, 0.25, 0.25], [4, 0.75, 0.25], [2, 0.25, 0.75], [1, 0.75, 0.75]]) {
          const x = (c + dx - mx) / 2, y = r + dy - my;
          if (Math.hypot(x, y) < mr && Math.hypot(x - 1.1, y) > mr * 0.95)
            q |= b;
        }
        if (q)
          moon.push([r, c, QUAD[q]]);
      }
    }
    const lit = shown.map(() => rand() < SHARE);
    let next = 0.2, floor = 0.9;
    let clock = 0;
    const pick = (on, near2) => {
      let w = rand() * lit.length | 0;
      for (let n = 0; n < lit.length && (lit[w] === on || near2 && shown[w][2]); n++)
        w = (w + 1) % lit.length;
      return w;
    };
    const advance = (t) => {
      while (Math.min(next, floor) <= t) {
        const on = rand() < 0.5 + (SHARE - lit.filter(Boolean).length / lit.length) * 4;
        if (floor < next) {
          const [r, , , n] = shown[pick(on, true)];
          shown.forEach(([r2, , , n2], i) => r2 === r && n2 === n && (lit[i] = on));
          floor += 1.6 + rand() * 1.2;
        } else {
          lit[pick(on, false)] = on;
          next += 0.12 + rand() * 0.3;
        }
      }
    };
    return (t, { color } = {}) => {
      color?.fill(0);
      clock += Math.min(Math.max(t - clock, 0), 1);
      advance(clock);
      for (let r = 0; r < rows3; r++)
        grid[r].fill(" ");
      for (let r = 0; r < BASE; r++)
        for (let c = 0; c < cols3; c++)
          grid[r][c] = city[r][c];
      const glow = new Array(cols3).fill(0);
      shown.forEach(([r, c, far2], i) => {
        grid[r][c] = far2 ? lit[i] ? "\u2593" : "\u2591" : lit[i] ? "\u2580" : "\xB7";
        if (color) color[r * cols3 + c] = far2 ? 2 : lit[i] ? 1 : 0;
        if (lit[i] && !far2 && r > BASE - 4)
          glow[c] = Math.max(glow[c], r - (BASE - 4));
      });
      for (const [r, c] of stars)
        if (c < cols3 && grid[r][c] === " ")
          put(c, r, Math.sin(clock * 1.3 + c * 2) > 0.7 ? "+" : "\xB7");
      for (const [r, c, g] of moon) {
        put(c, r, g);
        if (color) color[r * cols3 + c] = 1;
      }
      if (color) color[light[0] * cols3 + light[1]] = 1;
      put(light[1], light[0], clock % 1.6 < 0.4 ? "*" : "\xB7");
      for (let c = 0; c < cols3; c++)
        put(c, BASE, "\u2580");
      for (let k = 1; k < rows3 - BASE; k++) {
        for (let c = 0; c < cols3; c++) {
          const ripple = Math.sin(c * 1.7 + k * 2.3 - clock * 3.1) + 0.6 * Math.sin(c * 0.53 - k * 1.3 + clock * 1.9);
          const m = Math.abs(c + 0.5 - (mx - 1)) < 2.8 - k * 0.45;
          if (color && (glow[c] || m)) color[(BASE + k) * cols3 + c] = 1;
          if (m && ripple > -1.1 + k * 0.35)
            put(c, BASE + k, k < 2 ? "\u2550" : k < 3 ? "=" : "-");
          else if (glow[c] && ripple > -0.9 + k * 0.45 - glow[c] * 0.2)
            put(c, BASE + k, "\u254E\u254E\u250A\xB7"[Math.min(k - 1, 3)]);
        }
      }
      return grid.map((l) => l.join("")).join("\n");
    };
  }

  // web/artwork/lighthouse.js
  var lighthouse_exports = {};
  __export(lighthouse_exports, {
    default: () => lighthouse,
    meta: () => meta21
  });
  var meta21 = {
    name: "lighthouse",
    category: "objects",
    note: "a beam sweeping over night sea from a lighthouse on rocks",
    cols: 421,
    rows: 34,
    fps: 20
  };
  var RAMP3 = " .:-=+*#%@";
  var TC = Math.floor(meta21.cols / 2);
  var LAMP = 5;
  var HORIZON = 19;
  var PERIOD3 = 8;
  var TOP = 9;
  var FOOT = 24;
  var WT = 2.1;
  var WB = 3.1;
  var BAND = 3;
  var ROCKS2 = [
    [-3.9, 21.1, 2.3, 1.7, 99],
    [3.9, 20.9, 2.4, 1.8, 99],
    [-6.6, 22.9, 2.3, 1.6, 23.9],
    [6.7, 22.7, 2.2, 1.5, 23.6],
    [-1.7, 23.5, 2.7, 1.8, 24.8],
    [3.1, 23.8, 2.5, 1.7, 25.1],
    [-9.3, 24.5, 1.5, 0.9, 25],
    [9.2, 24.2, 1.3, 0.8, 24.7]
  ];
  var BEHIND = 2;
  var SURF2 = [[6, -1, 0], [7, 1, 0.45], [3, 1, 0.8], [2, -1, 0.3], [4, 0, 0.62], [5, 0, 0.15]];
  var SWELL2 = 3.2;
  var hash8 = (x, y) => {
    let h = Math.imul(x, 668265261) ^ Math.imul(y, 374761393);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    return ((h ^ h >>> 13) >>> 0) / 4294967296;
  };
  function lighthouse() {
    const { cols: cols3, rows: rows3 } = meta21;
    const N4 = cols3 * rows3;
    const still = new Float32Array(N4).fill(-1);
    const rockAt = new Int8Array(N4).fill(-1);
    const moon = (u, v, nz) => Math.max(0, -0.5 * u - 0.45 * v + 0.75 * nz);
    for (let r = 0; r < rows3; r++)
      for (let c = 0; c < cols3; c++) {
        const k = r * cols3 + c, x = (c - TC) / 2, y = r + 0.5;
        const boulder = (i) => {
          const [bx, by, rx, ry, wl] = ROCKS2[i];
          const u = (x - bx) / rx, v = (y - by) / ry, q = u * u + v * v;
          if (q >= 1 || y > wl + 0.5)
            return false;
          const nz = Math.sqrt(1 - q);
          still[k] = (0.06 + 0.86 * moon(u, v, nz)) * Math.min(1, 0.15 + nz * 1.8) + 0.06 * (hash8(c, r) - 0.5);
          rockAt[k] = i;
          return true;
        };
        for (let i = 0; i < BEHIND; i++)
          boulder(i);
        if (r >= TOP && r <= FOOT) {
          const w = WT + (WB - WT) * (r - TOP) / (FOOT - TOP);
          if (Math.abs(x) <= w) {
            const u = x / (w + 0.25), nz = Math.sqrt(1 - u * u);
            const dark = Math.floor((r - TOP) / BAND) % 2 === 1;
            let v = (dark ? 0.24 : 0.92) * (0.2 + 0.8 * moon(u, 0, nz));
            if (r >= FOOT - 3 && r < FOOT && Math.abs(x) < 0.6)
              v = 0.03;
            if (r === TOP + BAND + 1 && x === 0)
              v = 0.03;
            still[k] = v;
            rockAt[k] = -1;
          }
        }
        if (r === TOP - 2 && Math.abs(x) <= 2.9)
          still[k] = Math.abs(x) > 2.6 ? 0.55 : (c - TC) % 2 ? 0.2 : 0.6 - 0.25 * (x / 3);
        if (r === TOP - 1 && Math.abs(x) <= 3)
          still[k] = 0.45 * (0.25 + 0.75 * moon(x / 3.2, 0.3, Math.sqrt(1 - (x / 3.2) ** 2)));
        if (r >= LAMP - 3 && r <= LAMP - 2) {
          const rw = r === LAMP - 2 ? 1.85 : 1.15;
          if (Math.abs(x) <= rw) {
            const u = x / (rw + 0.3);
            still[k] = 0.12 + 0.6 * moon(u, -0.4, Math.sqrt(1 - u * u));
          }
        }
        if (r === LAMP - 4 && x === 0)
          still[k] = 0.5;
        for (let i = BEHIND; i < ROCKS2.length; i++)
          boulder(i);
      }
    const stars = [];
    for (let i = 0; i < 24; i++) {
      const c = Math.floor(hash8(i, 1) * cols3), r = Math.floor(hash8(i, 2) * (HORIZON - 2));
      if (still[r * cols3 + c] < 0 && Math.abs(c - TC) > 4)
        stars.push([r * cols3 + c, hash8(i, 3) < 0.2 ? "*" : hash8(i, 3) < 0.6 ? "." : "\xB7"]);
    }
    const surf = SURF2.map(([i, side, ph]) => {
      const [bx, , rx, , wl] = ROCKS2[i];
      return [TC + 2 * (bx + rx * side * 0.95), wl - 0.2, side, ph];
    });
    const beamAt = (dx, dy, c, s) => {
      const fore = Math.max(Math.abs(c), 0.1);
      const ax = Math.sign(c) || 1, ay = Math.min(0.35, 0.02 / fore);
      const m = Math.hypot(ax, ay), a = (dx * ax + dy * ay) / m;
      if (a <= 0)
        return 0;
      const across = Math.abs(dx * ay - dy * ax) / m;
      const half = 0.5 + a * (0.11 / fore);
      return Math.exp(-((across / half) ** 4)) * Math.exp(-a / (45 * fore)) * Math.min(1.6, 1 / fore ** 0.3) * (s < 0 ? 0.75 : 1);
    };
    const BEAM = [" .:-=+*#", " ..::--="];
    const coast = new Array(N4).fill(" ");
    const shoreLights = new Uint8Array(cols3);
    for (let x = 0; x < cols3; x++) {
      const edge = Math.min(x, cols3 - 1 - x);
      const height2 = Math.round(Math.max(0, 1 - edge / 138) * (8 + 2 * Math.sin(x * 0.17) + 1.7 * Math.cos(x * 0.43)));
      for (let y = 0; y < height2; y++) {
        const k = (HORIZON - 1 - y) * cols3 + x;
        coast[k] = y === height2 - 1 ? "_-/\\"[x % 4] : hash8(x, y) > 0.65 ? "." : " ";
      }
    }
    for (const x of [16, 34, 48, 65, 81, 107, 323, 334, 360, 381, 402]) {
      const roof = HORIZON - 3 - Math.floor(hash8(x, 54) * 3);
      for (let y = roof; y < HORIZON; y++)
        for (let i = 0; i < 8; i++) coast[y * cols3 + x + i] = y === roof ? "/______\\"[i] : i % 7 === 0 ? "|" : " ";
      for (const i of [2, 5]) {
        shoreLights[x + i] = 1;
        coast[(HORIZON - 2) * cols3 + x + i] = "\u25AA";
      }
    }
    return (t, { paper = false, color } = {}) => {
      color?.fill(0);
      const th = -0.35 + 2 * Math.PI * t / PERIOD3;
      const c = Math.cos(th), s = Math.sin(th);
      const face = Math.max(0, s) ** 10;
      const out = new Array(N4).fill(" ");
      const light = new Float32Array(cols3);
      const ramp = BEAM[paper ? 1 : 0];
      for (let r = 0; r < rows3; r++)
        for (let cc = 0; cc < cols3; cc++) {
          const k = r * cols3 + cc, dx = (cc - TC) / 2, dy = r + 0.5 - (LAMP + 0.5);
          const glare = Math.exp(-((Math.hypot(dx, dy) / (1.2 + 2.2 * face)) ** 2)) * (0.5 + 1.2 * face);
          if (r < HORIZON) {
            const b = beamAt(dx, dy, c, s) + glare;
            if (r === LAMP)
              light[cc] = b;
            if (still[k] >= 0)
              continue;
            const i = Math.min(7, Math.floor(b * 6 + 0.35 * hash8(cc, r)));
            if (i > 0) {
              out[k] = ramp[i];
              if (color) color[k] = 1;
            } else {
              out[k] = coast[k];
              if (color) color[k] = coast[k] === "\u25AA" ? 1 : 2;
            }
            continue;
          }
          const d = r - HORIZON + 1, x = cc / (3.2 / d + 0.6);
          const wave2 = Math.sin(x * 0.9 + d * 1.7 - t * 2.2 + Math.sin(x * 0.31 + d) * 1.5) + 0.6 * Math.sin(x * 0.43 - d * 0.9 + t * 1.3);
          const lit = Math.min(1, (light[cc] || 0) * 0.9 + glare * 0.5) * Math.exp(-(d - 1) / 6);
          if (color) color[k] = lit > 0.18 ? 1 : 0;
          if (shoreLights[cc] && wave2 > 0.04 + d * 0.085) {
            if (color) color[k] = 1;
            out[k] = d < 5 ? "\u2550" : "\xB7";
          } else if (wave2 > 0.9 - 0.5 * lit)
            out[k] = lit > 0.5 ? "=" : lit > 0.2 ? "~" : d < 3 ? "-" : "~";
          else if (wave2 > 0.4 - 0.4 * lit && (d < 3 || lit > 0.15))
            out[k] = d < 3 ? "." : "-";
          else if (d === 1)
            out[k] = "_";
        }
      for (const [k, ch] of stars)
        if (out[k] === " ")
          out[k] = ch;
      const swell = ROCKS2.map((b, i) => b[4] + 0.45 * Math.sin(2 * Math.PI * t / SWELL2 + i * 1.9) + 0.25 * Math.sin(t * 1.3 + i));
      for (let k = 0; k < N4; k++) {
        const v = still[k];
        if (v < 0)
          continue;
        if (rockAt[k] >= 0 && Math.floor(k / cols3) + 0.5 > swell[rockAt[k]])
          continue;
        if (color) color[k] = v > 0.64 ? 1 : 0;
        const i = Math.max(1, Math.min(9, Math.round(v * 9)));
        out[k] = RAMP3[paper ? 10 - i : i];
      }
      const glow = 0.75 + 0.25 * face;
      for (let r = LAMP - 1; r <= LAMP + 1; r++)
        for (let x = -3; x <= 3; x++) {
          const edge = Math.abs(x) === 3, bar = Math.abs(x) === 2;
          const v = edge ? 0.34 : bar ? 0.2 : glow * (1 - 0.1 * Math.abs(x)) * (r === LAMP ? 1 : 0.85);
          const i = Math.max(1, Math.min(9, Math.round(v * 9)));
          out[r * cols3 + TC + x] = paper && !edge && !bar ? ramp[Math.min(7, Math.round(v * 7))] : RAMP3[paper ? 10 - i : i];
        }
      const L3 = LAMP * cols3 + TC;
      if (color) color[L3] = 1;
      out[L3] = face > 0.3 ? "@" : s > -0.2 ? "*" : "o";
      if (face > 0.5) {
        out[L3 - cols3] = out[L3 + cols3] = "|";
        out[L3 - 1] = out[L3 + 1] = "=";
      }
      surf.forEach(([x0, y0, side, ph], n) => {
        const u = ((t / SWELL2 + ph) % 1 + 1) % 1, tt = u * SWELL2;
        if (tt > 1.6)
          return;
        const fr = Math.floor(y0 + 0.7);
        for (let j = -4; j <= 4; j++) {
          const cx = Math.round(x0) + j;
          if (tt < 1.3 && Math.abs(j) <= 1 + tt * 3 && cx >= 0 && cx < cols3 && fr < rows3)
            out[fr * cols3 + cx] = tt < 0.5 && Math.abs(j) < 2 ? "=" : "~";
        }
        if (!side)
          return;
        for (let j = 0; j < 18; j++) {
          const f = j / 17, h1 = hash8(j, n + 7), h2 = hash8(j, n + 19);
          const vx = side * (1 + 13 * f * f) + (h1 - 0.5) * 3, vy = (11 - 6 * f) * (0.8 + 0.4 * h2);
          const up = vy - 18 * tt > 0;
          for (let back = 0; back <= (up ? 1 : 0); back++) {
            const ts = tt - back * 0.06;
            const cx = Math.round(x0 + vx * ts), cy = Math.round(y0 - vy * ts + 9 * ts * ts);
            if (ts < 0 || cy < 0 || cy >= rows3 || cx < 0 || cx >= cols3 || cy > y0 + 0.3)
              continue;
            const k = cy * cols3 + cx;
            if (rockAt[k] >= 0 && tt > 0.2)
              continue;
            out[k] = back ? out[k] === " " || out[k] === "~" ? "'" : out[k] : tt < 0.22 ? f < 0.4 ? "#" : "*" : up ? "*" : tt < 1.15 ? ":" : ".";
          }
        }
      });
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/hilbert-curve.js
  var hilbert_curve_exports = {};
  __export(hilbert_curve_exports, {
    default: () => hilbertCurve,
    meta: () => meta22
  });
  var meta22 = {
    name: "hilbert curve",
    category: "generative",
    note: "one panoramic generalized Hilbert curve, with two lit runners",
    cols: 285,
    rows: 19,
    cell: 285 / (9 * 19),
    palette: ["#a3e5ce"],
    ground: "#071318",
    fps: 20
  };
  var GW = 72;
  var GH = 10;
  var SX = 4;
  var SY = 2;
  var OX2 = 0;
  var OY2 = 0;
  var LEN3 = 56;
  var TAIL = 4;
  var SPEED4 = 16;
  function gilbert(pts, x, y, ax, ay, bx, by) {
    const w = Math.abs(ax + ay), h = Math.abs(bx + by);
    const [dax, day, dbx, dby] = [ax, ay, bx, by].map(Math.sign);
    if (h === 1 || w === 1) {
      const [dx, dy, n] = h === 1 ? [dax, day, w] : [dbx, dby, h];
      for (let i = 0; i < n; i++, x += dx, y += dy)
        pts.push([x, y]);
      return;
    }
    let [ax2, ay2, bx2, by2] = [ax, ay, bx, by].map((v) => Math.floor(v / 2));
    if (2 * w > 3 * h) {
      if (Math.abs(ax2 + ay2) % 2 && w > 2)
        ax2 += dax, ay2 += day;
      gilbert(pts, x, y, ax2, ay2, bx, by);
      gilbert(pts, x + ax2, y + ay2, ax - ax2, ay - ay2, bx, by);
    } else {
      if (Math.abs(bx2 + by2) % 2 && h > 2)
        bx2 += dbx, by2 += dby;
      gilbert(pts, x, y, bx2, by2, ax2, ay2);
      gilbert(pts, x + bx2, y + by2, ax, ay, bx - bx2, by - by2);
      gilbert(pts, x + (ax - dax) + (bx2 - dbx), y + (ay - day) + (by2 - dby), -bx2, -by2, -(ax - ax2), -(ay - ay2));
    }
  }
  var L = 1;
  var R3 = 2;
  var U = 4;
  var D = 8;
  var GLYPHS = {
    [L]: ["\u2574", "\u2578", "\u2578", "\u2578"],
    [R3]: ["\u2576", "\u257A", "\u257A", "\u257A"],
    [U]: ["\u2575", "\u2579", "\u2579", "\u2579"],
    [D]: ["\u2577", "\u257B", "\u257B", "\u257B"],
    [L | R3]: ["\u2500", "\u257E", "\u257C", "\u2501"],
    [U | D]: ["\u2502", "\u257F", "\u257D", "\u2503"],
    [R3 | D]: ["\u256D", "\u250D", "\u250E", "\u250F"],
    [L | D]: ["\u256E", "\u2511", "\u2512", "\u2513"],
    [R3 | U]: ["\u2570", "\u2515", "\u2516", "\u2517"],
    [L | U]: ["\u256F", "\u2519", "\u251A", "\u251B"]
  };
  var FIRST = { [L]: L, [R3]: R3, [U]: U, [D]: D, [L | R3]: L, [U | D]: U, [R3 | D]: R3, [L | D]: L, [R3 | U]: R3, [L | U]: L };
  var BACK2 = { [L]: R3, [R3]: L, [U]: D, [D]: U };
  var DASH = { [L | R3]: "\u254D", [U | D]: "\u254F" };
  function hilbertCurve() {
    const { cols: cols3, rows: rows3 } = meta22;
    const pts = [];
    gilbert(pts, 0, 0, GW, 0, 0, GH);
    const cells = [];
    const dirOf = (dx, dy) => dx < 0 ? L : dx > 0 ? R3 : dy < 0 ? U : D;
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const [x, y] = pts[k], next = pts[k + 1], prev = pts[k - 1];
      const out = next ? dirOf(next[0] - x, next[1] - y) : 0;
      cells.push({ r: OY2 + y * SY, c: OX2 + x * SX, into: prev ? dirOf(prev[0] - x, prev[1] - y) : 0, out });
      if (!next) break;
      const [dx, dy] = out === L ? [-1, 0] : out === R3 ? [1, 0] : out === U ? [0, -1] : [0, 1];
      for (let s = 1; s < (out & (L | R3) ? SX : SY); s++)
        cells.push({ r: OY2 + y * SY + dy * s, c: OX2 + x * SX + dx * s, into: BACK2[out], out });
    }
    let d = 0;
    const half = (arm) => arm ? arm & (L | R3) ? 0.5 : 1 : 0;
    for (const cell of cells) {
      cell.a = d + half(cell.into) / 2;
      d += half(cell.into);
      cell.b = d + half(cell.out) / 2;
      d += half(cell.out);
    }
    const LAP2 = d;
    let corner = 0;
    for (let k = 2 * cells.length - 1; k >= 0; k--) {
      const cell = cells[k % cells.length];
      if (!DASH[cell.into | cell.out])
        corner = cell.b;
      else
        cell.corner = corner;
    }
    const behind = (at, head) => ((head - at) % (LAP2 / 2) + LAP2 / 2) % (LAP2 / 2);
    const tail = (b) => b >= LEN3 && b < LEN3 + TAIL;
    const grid = Array.from({ length: rows3 }, () => Array(cols3).fill(" "));
    return (t) => {
      const head = 40 + t * SPEED4;
      for (const cell of cells) {
        const mask = cell.into | cell.out;
        const bi = behind(cell.a, head), bo = behind(cell.b, head);
        const hi = bi < LEN3, ho = bo < LEN3;
        if (DASH[mask] && tail(bi) && tail(bo) && !tail(behind(cell.corner, head))) {
          grid[cell.r][cell.c] = DASH[mask];
          continue;
        }
        const [first, second] = FIRST[mask] === cell.into ? [hi, ho] : [ho, hi];
        grid[cell.r][cell.c] = GLYPHS[mask][(first ? 1 : 0) + (second ? 2 : 0)];
      }
      return grid.map((row) => row.join("")).join("\n");
    };
  }

  // web/artwork/maze.js
  var maze_exports = {};
  __export(maze_exports, {
    MH: () => MH,
    MW: () => MW,
    default: () => maze,
    mazePlan: () => mazePlan,
    mazeState: () => mazeState,
    mazeTiming: () => mazeTiming,
    meta: () => meta23
  });
  var meta23 = {
    name: "maze",
    category: "generative",
    note: "a branching maze with a timed solution reveal",
    cols: 1,
    rows: 1,
    fps: 12,
    seconds: 40,
    halftone: true,
    ground: "#07141d",
    palette: ["#91e4d3"]
  };
  var mazeTiming = { think: 20, reveal: 16, seconds: meta23.seconds };
  var MW = 63;
  var MH = 7;
  var L2 = 1;
  var R4 = 2;
  var U2 = 4;
  var D2 = 8;
  function mulberry325(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function carve(random2) {
    const walls = new Uint8Array(MW * MH).fill(15);
    const seen = new Uint8Array(walls.length), parent = new Int16Array(walls.length).fill(-1);
    const stack = [0];
    seen[0] = 1;
    while (stack.length) {
      const index = random2() < 0.055 ? Math.floor(random2() * stack.length) : stack.length - 1;
      const c = stack[index], x = c % MW, y = Math.floor(c / MW), choices = [];
      if (x > 0 && !seen[c - 1]) choices.push([c - 1, L2, R4]);
      if (x < MW - 1 && !seen[c + 1]) choices.push([c + 1, R4, L2]);
      if (y > 0 && !seen[c - MW]) choices.push([c - MW, U2, D2]);
      if (y < MH - 1 && !seen[c + MW]) choices.push([c + MW, D2, U2]);
      if (!choices.length) {
        stack.splice(index, 1);
        continue;
      }
      const [n, out, into] = choices[Math.floor(random2() * choices.length)];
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
  function convincingForks({ way, parent }) {
    const solution = new Set(way);
    const forks = /* @__PURE__ */ new Set();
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
  function mazePlan(seed = 1009) {
    const random2 = mulberry325(seed);
    let best, bestScore = -1;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = carve(random2);
      const { way } = candidate;
      const backtracks = way.filter((cell, i) => i && cell === way[i - 1] - 1).length;
      const score = Math.min(10, convincingForks(candidate)) + Math.min(1, backtracks / 12) + Math.min(1, way.length / 145);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
      if (score >= 12) break;
    }
    return { walls: best.walls, way: best.way };
  }
  var pitch = 26;
  var left = 108;
  var top2 = 12;
  var right = left + MW * pitch;
  var bottom2 = top2 + MH * pitch;
  var mint = "#89d9cc";
  var gold = "#ffbf63";
  var white = "#f1f8ed";
  var centre = (n) => [left + pitch * (n % MW + 0.5), top2 + pitch * (Math.floor(n / MW) + 0.5)];
  function mazeState(time, length) {
    const age = time % meta23.seconds;
    const remaining = Math.max(0, mazeTiming.think - age);
    const progress = Math.min(1, Math.max(0, (age - mazeTiming.think) / mazeTiming.reveal));
    return { remaining: Math.ceil(remaining), steps: Math.floor(progress * (length + 1)) };
  }
  function drawWalls(ctx, walls) {
    ctx.strokeStyle = mint;
    ctx.lineWidth = 3;
    ctx.lineCap = "square";
    ctx.beginPath();
    for (let i = 0; i < walls.length; i++) {
      const x = left + pitch * (i % MW), y = top2 + pitch * Math.floor(i / MW);
      if (walls[i] & U2) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + pitch, y);
      }
      if (i && walls[i] & L2) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + pitch);
      }
    }
    ctx.moveTo(right, top2);
    ctx.lineTo(right, bottom2 - pitch);
    ctx.moveTo(left, bottom2);
    ctx.lineTo(right, bottom2);
    ctx.stroke();
  }
  function maze({ seed = 1009 } = {}) {
    let visit = -1, plan, path2;
    const frame = () => " ";
    frame.paint = (ctx, w, h, time) => {
      const n = Math.floor(time / meta23.seconds);
      if (visit !== n) {
        visit = n;
        plan = mazePlan(seed + n * 7919 >>> 0);
        path2 = [[left, top2 + pitch / 2], ...plan.way.map(centre), [right, bottom2 - pitch / 2]];
      }
      const { remaining, steps } = mazeState(time, plan.way.length);
      const done = steps === path2.length - 1;
      ctx.save();
      ctx.scale(w / 1854, h / 206);
      drawWalls(ctx, plan.walls);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 22px monospace";
      ctx.fillStyle = gold;
      ctx.fillText("START", 42, 26);
      ctx.fillStyle = done ? gold : white;
      ctx.fillText("EXIT", 1811, 182);
      ctx.font = "bold 20px monospace";
      ctx.fillStyle = mint;
      ctx.fillText(remaining ? "TRACE IN" : done ? "SOLVED" : "TRACING", 52, 102);
      if (remaining) {
        ctx.fillStyle = white;
        ctx.font = "bold 36px monospace";
        ctx.fillText(remaining + "s", 52, 143);
      }
      ctx.fillStyle = done ? gold : mint;
      ctx.fillRect(1790, 82, 4, 65);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++)
        if ((x + y) % 2 === 0) ctx.fillRect(1794 + 8 * x, 82 + 8 * y, 8, 8);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = gold;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(left - 22, top2 + pitch / 2);
      for (let i = 0; i <= steps; i++) ctx.lineTo(...path2[i]);
      if (done) ctx.lineTo(right + 20, bottom2 - pitch / 2);
      ctx.stroke();
      ctx.fillStyle = remaining ? gold : white;
      ctx.beginPath();
      ctx.arc(...path2[steps], 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    };
    return frame;
  }

  // web/artwork/mandelbrot.js
  var mandelbrot_exports = {};
  __export(mandelbrot_exports, {
    default: () => mandelbrot,
    meta: () => meta24
  });
  var meta24 = {
    name: "mandelbrot",
    category: "generative",
    note: "a slow zoom into seahorse valley and back out again",
    cols: 216,
    rows: 24,
    cell: 1,
    palette: ["#a3e5ce"],
    ground: "#071318",
    fps: 15
  };
  var RAMP4 = " .:-=+*#%@";
  var P2 = 48;
  var T0 = 5;
  var BASE2 = 14;
  var DEEP = Math.log(6e3 / BASE2);
  var TX = -0.74435;
  var TY = 0.12119;
  var CX3 = -0.75;
  var SPAN = 3;
  var SAMPLES = [[0.25, 0.25], [0.75, 0.75]];
  var WIDE = 3;
  var NARROW = 1.2;
  function mandelbrot() {
    const { cols: cols3, rows: rows3 } = meta24;
    const N4 = RAMP4.length;
    const S4 = SAMPLES.length;
    return (t, { paper = false } = {}) => {
      const z = BASE2 * Math.exp(DEEP * (1 - Math.cos(2 * Math.PI * (t + T0) / P2)) / 2);
      const cx = TX + (CX3 - TX) / z, cy = TY - TY / z;
      const dx = SPAN / z / cols3, dy = dx * meta24.cell;
      const max = Math.round(120 + 60 * Math.log2(z));
      const edge = WIDE + (NARROW - WIDE) * Math.log(z / BASE2) / DEEP;
      const lines = [];
      for (let r = 0; r < rows3; r++) {
        let s = "";
        for (let c = 0; c < cols3; c++) {
          let ink = 0, inside = 0;
          for (let j = 0; j < S4; j++) {
            const x0 = cx + (c + SAMPLES[j][0] - cols3 / 2) * dx;
            const y0 = cy - (r + SAMPLES[j][1] - rows3 / 2) * dy;
            const q = (x0 - 0.25) ** 2 + y0 * y0;
            if (q * (q + x0 - 0.25) < 0.25 * y0 * y0 || (x0 + 1) ** 2 + y0 * y0 < 0.0625) {
              inside++;
              continue;
            }
            let x = 0, y = 0, u = 0, v = 0, n = 0, m = 0;
            for (; n < max; n++) {
              const nu = 2 * (x * u - y * v) + 1;
              v = 2 * (x * v + y * u);
              u = nu;
              const xx = x * x, yy = y * y;
              y = 2 * x * y + y0;
              x = xx - yy + x0;
              m = x * x + y * y;
              if (m > 1e6)
                break;
            }
            if (n === max) {
              inside++;
              continue;
            }
            const d = 0.5 * Math.sqrt(m) * Math.log(m) / Math.hypot(u, v) / dx;
            ink += Math.max(0, 1 - Math.log2(1 + d) / edge);
          }
          s += inside === S4 ? paper ? "@" : " " : RAMP4[Math.min(N4 - 1, Math.floor((ink + inside) / S4 * N4))];
        }
        lines.push(s);
      }
      return lines.join("\n");
    };
  }

  // web/artwork/plasma.js
  var plasma_exports = {};
  __export(plasma_exports, {
    default: () => plasma,
    meta: () => meta25
  });
  var meta25 = {
    name: "plasma",
    category: "generative",
    note: "soft interference blobs drifting and pulsing",
    cols: 352,
    rows: 26,
    fps: 24
  };
  var RAMP5 = ".,-~:;=+*#%@";
  var P3 = 30;
  var W4 = 2 * Math.PI / P3;
  var GAIN = 0.32;
  function plasma() {
    const { cols: cols3, rows: rows3 } = meta25;
    const N4 = RAMP5.length;
    const out = new Array(cols3);
    const X = Float32Array.from({ length: cols3 }, (_, c) => c + 0.5 - cols3 / 2);
    const Y = Float32Array.from({ length: rows3 }, (_, r) => (r + 0.5 - rows3 / 2) * 2);
    return (t, { paper = false } = {}) => {
      const a = W4 * t;
      const ca = Math.cos(a), sa = Math.sin(a);
      const cx = 14 * Math.sin(a), cy = 9 * Math.cos(2 * a);
      const lines = [];
      for (let r = 0; r < rows3; r++) {
        const y = Y[r];
        for (let c = 0; c < cols3; c++) {
          const x = X[c];
          let v = Math.sin(x * 0.11 + 3 * a);
          v += Math.sin(y * 0.13 - 2 * a);
          v += Math.sin((x * ca + y * sa) * 0.09 + 4 * a);
          v += Math.sin(Math.hypot(x - cx, y - cy) * 0.17 - 5 * a);
          const u = v * GAIN + a / Math.PI;
          const k = Math.abs(u - 2 * Math.floor(u / 2 + 0.5));
          const i = Math.min(N4 - 1, Math.floor(k * N4));
          out[c] = RAMP5[paper ? N4 - 1 - i : i];
        }
        lines.push(out.join(""));
      }
      return lines.join("\n");
    };
  }

  // web/artwork/reaction-diffusion.js
  var reaction_diffusion_exports = {};
  __export(reaction_diffusion_exports, {
    default: () => reactionDiffusion,
    meta: () => meta26
  });
  var meta26 = {
    name: "reaction diffusion",
    category: "generative",
    note: "gray-scott spots and stripes dying back and growing out",
    cols: 270,
    rows: 30,
    fps: 20
  };
  var W5 = meta26.cols;
  var H5 = meta26.rows;
  var SPOTS = [0.0367, 0.0649];
  var STRIPES = [0.03, 0.057];
  var DU = 0.45;
  var DV = 0.225;
  var RATE = 360;
  var CYCLE = RATE * 8;
  var BACK3 = [0.1, 0.25, 0.35, 0.48];
  var BUMP = 0.012;
  var SEEDS = 135;
  var WARM2 = 440;
  var RAMP6 = "-=*#%@";
  var FLOOR = 0.12;
  var TOP2 = 0.28;
  function mulberry326(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function reactionDiffusion({ seed: visit = 0 } = {}) {
    const { cols: cols3, rows: rows3 } = meta26;
    const N4 = W5 * H5;
    let u = new Float32Array(N4).fill(1), v = new Float32Array(N4);
    let u2 = new Float32Array(N4), v2 = new Float32Array(N4);
    const smooth15 = (a, b, x) => {
      const s = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return s * s * (3 - 2 * s);
    };
    const feed = new Float32Array(W5), kill = new Float32Array(W5);
    for (let x = 0; x < W5; x++) {
      const s = smooth15(0.1, 0.9, (1 + Math.sin(4 * Math.PI * (x + 0.5) / W5)) / 2);
      feed[x] = STRIPES[0] + (SPOTS[0] - STRIPES[0]) * s;
      kill[x] = STRIPES[1] + (SPOTS[1] - STRIPES[1]) * s;
    }
    const fade = new Float32Array(cols3 * rows3);
    for (let r = 0; r < rows3; r++)
      for (let c = 0; c < cols3; c++) {
        const ax = Math.abs((c + 0.5) / cols3 - 0.5) * 2, ay = Math.abs((r + 0.5) / rows3 - 0.5) * 2;
        fade[r * cols3 + c] = 1 - 0.42 * smooth15(0.72, 1, Math.cbrt(ax ** 3 + ay ** 3));
      }
    const rand = mulberry326(5 ^ visit);
    const seed = (cx, cy) => {
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const i = (cy + dy + H5) % H5 * W5 + (cx + dx + W5) % W5;
          u[i] = 0.5;
          v[i] = 0.25;
        }
    };
    for (let i = 0; i < SEEDS; i++)
      seed(Math.floor(rand() * W5), Math.floor(rand() * H5));
    const bite = new Float32Array(N4);
    const reshape = () => {
      const waves = [0, 1, 2].map(() => {
        let kx = 0, ky = 0;
        while (!kx && !ky)
          kx = Math.floor(rand() * 5) - 2, ky = Math.floor(rand() * 5) - 2;
        return [kx, ky, rand() * 6.283];
      });
      for (let y = 0; y < H5; y++)
        for (let x = 0; x < W5; x++) {
          let s = 0;
          for (const [kx, ky, p] of waves)
            s += Math.cos(2 * Math.PI * (kx * x / W5 + ky * y / H5) + p);
          bite[y * W5 + x] = 1 + s / 6;
        }
    };
    const bump = (p) => BUMP * smooth15(BACK3[0], BACK3[1], p) * (1 - smooth15(BACK3[2], BACK3[3], p));
    let n = 0, cycle = -1;
    const step = () => {
      const k = Math.floor((n - WARM2) / CYCLE);
      if (k !== cycle)
        cycle = k, reshape();
      const p = (n - WARM2) / CYCLE - k;
      const b = bump(p);
      n++;
      for (let y = 0; y < H5; y++) {
        const ym = (y + H5 - 1) % H5 * W5, y0 = y * W5, yp = (y + 1) % H5 * W5;
        for (let x = 0; x < W5; x++) {
          const xm = (x + W5 - 1) % W5, xp = (x + 1) % W5;
          const i = y0 + x;
          const lu = 0.2 * (u[ym + x] + u[yp + x] + u[y0 + xm] + u[y0 + xp]) + 0.05 * (u[ym + xm] + u[ym + xp] + u[yp + xm] + u[yp + xp]) - u[i];
          const lv = 0.2 * (v[ym + x] + v[yp + x] + v[y0 + xm] + v[y0 + xp]) + 0.05 * (v[ym + xm] + v[ym + xp] + v[yp + xm] + v[yp + xp]) - v[i];
          const uvv = u[i] * v[i] * v[i];
          u2[i] = u[i] + DU * lu - uvv + feed[x] * (1 - u[i]);
          v2[i] = v[i] + DV * lv + uvv - (feed[x] + kill[x] + b * bite[i]) * v[i];
        }
      }
      [u, u2] = [u2, u];
      [v, v2] = [v2, v];
      if (p < BACK3[3] && p + 1 / CYCLE >= BACK3[3] && v.reduce((s, x) => s + x, 0) < 8)
        for (let i = 0; i < 4; i++)
          seed(Math.floor(rand() * W5), Math.floor(rand() * H5));
    };
    while (n < WARM2)
      step();
    return (t) => {
      const want = WARM2 + Math.floor(t * RATE);
      if (want - n > RATE / 5)
        n = want - Math.ceil(RATE / 5);
      while (n < want)
        step();
      const lines = [];
      for (let r = 0; r < rows3; r++) {
        let line = "";
        for (let c = 0; c < cols3; c++) {
          const val = v[r * W5 + c] * fade[r * cols3 + c];
          const q = Math.sqrt(Math.min(1, (val - FLOOR) / (TOP2 - FLOOR)));
          line += val < FLOOR ? " " : RAMP6[Math.min(RAMP6.length - 1, Math.floor(q * RAMP6.length))];
        }
        lines.push(line);
      }
      return lines.join("\n");
    };
  }

  // web/artwork/voronoi.js
  var voronoi_exports = {};
  __export(voronoi_exports, {
    default: () => voronoi,
    meta: () => meta27
  });
  var meta27 = {
    name: "voronoi",
    category: "generative",
    note: "cells of ground nearest each drifting seed",
    cols: 352,
    rows: 26,
    fps: 15
  };
  var CW = 0.6;
  var RH = 1.2;
  var PERIOD4 = 30;
  function mulberry327(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function voronoi() {
    const { cols: cols3, rows: rows3 } = meta27;
    const X = cols3 * CW, Y = rows3 * RH;
    const rand = mulberry327(7);
    const seeds = [];
    const clamp17 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    [4, 5, 4].forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const hx = (i + 0.5 + (rand() - 0.5) * 0.5) / n * X, hy = (row + 0.5 + (rand() - 0.5) * 0.4) / 3 * Y;
        const r = 2.2 + rand() * 1.4;
        seeds.push({
          hx: clamp17(hx, r + 1, X - r - 1),
          hy: clamp17(hy, 0.8 * r + 0.8, Y - 0.8 * r - 0.8),
          r,
          turns: (rand() < 0.5 ? 1 : -1) * (1 + Math.floor(rand() * 2)),
          p: rand() * 6.283
        });
      }
    });
    const N4 = seeds.length;
    const sx = new Float64Array(N4), sy = new Float64Array(N4);
    const grid = new Array(cols3 * rows3);
    const cell = (i) => {
      let poly = [[0, 0, -1], [X, 0, -1], [X, Y, -1], [0, Y, -1]];
      for (let j = 0; j < N4 && poly.length; j++) {
        if (j === i)
          continue;
        const nx = sx[j] - sx[i], ny = sy[j] - sy[i];
        const c = nx * (sx[i] + sx[j]) / 2 + ny * (sy[i] + sy[j]) / 2;
        const out = [];
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length];
          const da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c;
          if (da <= 0)
            out.push(a);
          if (da <= 0 !== db <= 0) {
            const f = da / (da - db);
            out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, da <= 0 ? j : a[2]]);
          }
        }
        poly = out;
      }
      return poly;
    };
    const put = (c, r, ch) => {
      if (c >= 0 && c < cols3 && r >= 0 && r < rows3)
        grid[r * cols3 + c] = ch;
    };
    const edge = (x0, y0, x1, y1) => {
      if (Math.abs(x1 - x0) <= Math.abs(y1 - y0)) {
        if (y1 < y0)
          [x0, y0, x1, y1] = [x1, y1, x0, y0];
        const k = (x1 - x0) / (y1 - y0);
        for (let r = Math.ceil(y0 - 0.5); r + 0.5 <= y1; r++) {
          const xa = x0 + k * (r - y0), xb = x0 + k * (r + 1 - y0);
          const ch = Math.floor(xa) === Math.floor(xb) ? "|" : k > 0 ? "\\" : "/";
          put(Math.floor(x0 + k * (r + 0.5 - y0)), r, ch);
        }
      } else {
        if (x1 < x0)
          [x0, y0, x1, y1] = [x1, y1, x0, y0];
        const k = (y1 - y0) / (x1 - x0);
        const first = Math.ceil(x0 - 0.5);
        for (let c = first; c + 0.5 <= x1; c++) {
          const la = Math.round(c === first ? y0 : y0 + k * (c - x0));
          const lb = Math.round(c + 1.5 > x1 ? y1 : y0 + k * (c + 1 - x0));
          if (la === lb)
            put(c, la - 1, "_");
          else if (lb < la)
            put(c, lb, "/");
          else
            put(c, la, "\\");
        }
      }
    };
    return (t, { paper = false } = {}) => {
      const a = 2 * Math.PI * t / PERIOD4;
      seeds.forEach((s, i) => {
        sx[i] = s.hx + s.r * Math.cos(s.turns * a + s.p);
        sy[i] = s.hy + s.r * 0.8 * Math.sin(s.turns * a + s.p);
      });
      for (let r = 0; r < rows3; r++)
        for (let c = 0; c < cols3; c++) {
          const px = (c + 0.5) * CW, py = (r + 0.5) * RH;
          let d1 = Infinity, d2 = Infinity;
          for (let i = 0; i < N4; i++) {
            const d = (px - sx[i]) ** 2 + (py - sy[i]) ** 2;
            if (d < d1)
              d2 = d1, d1 = d;
            else if (d < d2)
              d2 = d;
          }
          const f = Math.sqrt(d1 / d2);
          const lv = paper ? f < 0.45 ? 0 : f < 0.62 ? 1 : f < 0.84 ? 2 : 0 : f < 0.22 ? 3 : f < 0.42 ? 2 : f < 0.62 ? 1 : 0;
          grid[r * cols3 + c] = lv === 3 ? ":" : lv === 2 || lv === 1 && (r + c) % 2 ? "\xB7" : " ";
        }
      const corners = [];
      for (let i = 0; i < N4; i++) {
        const poly = cell(i);
        for (let k = 0; k < poly.length; k++) {
          const p = poly[k], q = poly[(k + 1) % poly.length];
          const j = p[2];
          if (j > i)
            edge(p[0] / CW, p[1] / RH, q[0] / CW, q[1] / RH);
          const prev = poly[(k + poly.length - 1) % poly.length][2];
          if (j >= 0 && prev >= 0 && i < j && i < prev)
            corners.push(p);
        }
      }
      for (const [x, y] of corners)
        put(Math.floor(x / CW), Math.round(y / RH) - 1, "+");
      for (let i = 0; i < N4; i++) {
        const c = Math.floor(sx[i] / CW), r = Math.floor(sy[i] / RH);
        for (const d of [-1, 1])
          if (":\xB7".includes(grid[r * cols3 + c + d]))
            put(c + d, r, " ");
        put(c, r, "@");
      }
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(grid.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/synthwave.js
  var synthwave_exports = {};
  __export(synthwave_exports, {
    default: () => synthwave,
    meta: () => meta28
  });
  var meta28 = {
    name: "synthwave",
    category: "effects",
    note: "a grid rolling toward a striped sun behind a mountain ridge",
    cols: 449,
    rows: 32,
    fps: 20
  };
  var HZ = 12;
  var SUN_R = 13;
  var SUN_Y = 2 * HZ - 6;
  var K2 = 48;
  var FAR3 = 5;
  var S2 = 1.5;
  var RAILS = Math.ceil(meta28.cols / (2 * S2 * 10));
  var SPEED5 = 0.9;
  var LEVEL = ["\u2594", "\u2500", "\u2581"];
  var mulberry328 = (a) => () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  function synthwave() {
    const { cols: cols3, rows: rows3 } = meta28;
    const FR = rows3 - HZ;
    const cx = cols3 / 2, MID3 = Math.floor(cx);
    const g = Array.from({ length: rows3 }, () => new Array(cols3));
    const rand = mulberry328(5);
    const H15 = [6];
    for (let c = 1; c <= cols3; c++) {
      const d = Math.abs(c - cx) / cx;
      const want = 1 + 6 * (d - 0.25) + 1.5 * Math.sin(c * 0.45);
      const h = H15[c - 1];
      const r = rand();
      let step = r < 0.6 ? Math.sign(Math.round(want - h)) : r < 0.8 ? 1 : -1;
      if (d < 0.25)
        step = h > 0 ? -1 : 0;
      else if (h + step < 0 || h + step > 7)
        step = 0;
      H15.push(h + step);
    }
    const stars = [];
    for (let i = 0; i < 100; i++)
      stars.push([Math.floor(rand() * cols3), Math.floor(rand() * (HZ - 3)), rand()]);
    const band = (k) => 0.2 * k + 0.3 * k * k / 26;
    const sun = (c, p, s) => {
      const dx = c + 0.5 - cx, dy = p + 0.5 - SUN_Y;
      if (dx * dx + dy * dy > SUN_R * SUN_R)
        return 0;
      const k = p - (SUN_Y - 7);
      if (k < 0)
        return 1;
      return Math.floor(band(k + 1) - s) === Math.floor(band(k) - s) ? 1 : 0;
    };
    const count2 = new Array(FR), level = new Array(FR);
    const both = (row, c, l, r) => {
      if (c >= 0 && c < cols3)
        row[c] = l;
      if (2 * MID3 - c >= 0 && 2 * MID3 - c < cols3)
        row[2 * MID3 - c] = r;
    };
    return (t, { color } = {}) => {
      color?.fill(0);
      for (let r = 0; r < rows3; r++)
        g[r].fill(" ");
      for (const [c, r, p] of stars) {
        const tw = Math.sin(t * (0.8 + p) + p * 30);
        g[r][c] = tw > 0.6 ? p < 0.3 ? "+" : "\xB7" : tw > -0.4 ? "." : " ";
      }
      const s = t * 0.6;
      for (let r = 0; r < HZ; r++)
        for (let c = 0; c < cols3; c++) {
          const top3 = sun(c, 2 * r, s), bot = sun(c, 2 * r + 1, s);
          if (color && (top3 || bot)) color[r * cols3 + c] = 1;
          if (top3 || bot)
            g[r][c] = " \u2580\u2584\u2588"[top3 + 2 * bot];
        }
      for (let c = 0; c < cols3; c++) {
        const a = H15[c], b = H15[c + 1];
        if (!a && !b)
          continue;
        const top3 = HZ - 1 - Math.min(a, b);
        g[top3][c] = b > a ? "/" : b < a ? "\\" : "_";
        for (let r = top3 + 1; r < HZ; r++) {
          g[r][c] = (c + r * 2) % 9 === 0 ? "/" : (c + 5 * r) % 13 === 0 ? "\xB7" : " ";
          if (color) color[r * cols3 + c] = 2;
        }
      }
      const n0 = t * SPEED5 % 1;
      count2.fill(0);
      for (let n = 1; n < 400; n++) {
        const e = K2 / (n - n0);
        if (e >= FR)
          continue;
        if (e < 1)
          break;
        const y = Math.floor(e);
        count2[y]++;
        level[y] = Math.min(2, Math.floor(e % 1 * 3));
      }
      const kind = count2.map((k, y) => y === 0 ? "\u2591" : y === 1 ? "\u2550" : y < FAR3 ? "\u2500" : k > 1 ? "\u2550" : k ? LEVEL[level[y]] : " ");
      const VX2 = MID3 + 0.5;
      for (let y = 0; y < FR; y++) {
        const row = g[HZ + y], k = kind[y];
        row.fill(k);
        if (color && y < 2) color.fill(1, (HZ + y) * cols3, (HZ + y + 1) * cols3);
        if (y === 0)
          continue;
        row[MID3] = k === "\u2500" ? "\u253C" : k === "\u2550" ? "\u256A" : "\u2502";
        const every = y < 3 ? 4 : y < 6 ? 2 : 1;
        for (let m = every; m <= RAILS; m += every) {
          const sl = m * S2, xt = VX2 - sl * y, xb = VX2 - sl * (y + 1);
          if (xt < 0)
            break;
          const hi = Math.floor(xt - 1e-6), lo = Math.floor(xb);
          if (k === " " && y >= m)
            for (let c = Math.max(0, lo + 1); c < hi; c++)
              both(row, c, "_", "_");
          both(row, hi, "/", "\\");
        }
      }
      return g.map((row) => row.join("")).join("\n");
    };
  }

  // web/artwork/tv-wall.js
  var tv_wall_exports = {};
  __export(tv_wall_exports, {
    default: () => tvWall,
    meta: () => meta29
  });
  var meta29 = {
    name: "tv static",
    aliases: ["tv-wall"],
    category: "effects",
    note: "nine color CRTs with wooden, portable and studio cabinets",
    cols: 538,
    rows: 26,
    fps: 12,
    ground: "#071318",
    palette: [
      "#071318",
      "#bf986d",
      "#77563e",
      "#e6d2ac",
      "#8aa4b4",
      "#10162c",
      "#f3f0dc",
      "#eed052",
      "#65d3cf",
      "#69b879",
      "#d275bd",
      "#de6e64",
      "#6483ce",
      "#394c75",
      "#377c96",
      "#a7d2c4"
    ]
  };
  var CW2 = 58;
  var SW = 39;
  var SH = 15;
  var SX2 = 4;
  var SY2 = 7;
  var hash9 = (a, b, c) => {
    let h = Math.imul(a, 668265261) ^ Math.imul(b, 374761393) ^ Math.imul(c, 625341585);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var smooth4 = (a, b, x) => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  function cabinet(model) {
    const grid = Array.from({ length: meta29.rows }, () => Array(CW2).fill(" ")), color = new Uint8Array(CW2 * meta29.rows);
    const put = (x, y, text, ink2 = 4) => [...text].forEach((ch, i) => {
      grid[y][x + i] = ch;
      color[y * CW2 + x + i] = ink2;
    });
    const box = (x, y, w, h, ink2, shape = "\u256D\u256E\u2570\u256F\u2500\u2502") => {
      put(x + 1, y, shape[4].repeat(w - 2), ink2);
      put(x + 1, y + h - 1, shape[4].repeat(w - 2), ink2);
      for (let r = y + 1; r < y + h - 1; r++) {
        put(x, r, shape[5], ink2);
        put(x + w - 1, r, shape[5], ink2);
      }
      put(x, y, shape[0], ink2);
      put(x + w - 1, y, shape[1], ink2);
      put(x, y + h - 1, shape[2], ink2);
      put(x + w - 1, y + h - 1, shape[3], ink2);
    };
    const ink = model === 0 ? 1 : model === 1 ? 3 : 4;
    box(model === 2 ? 0 : 1, model === 2 ? 4 : 5, model === 2 ? 58 : 56, model === 2 ? 21 : 19, ink, model === 2 ? "\u250C\u2510\u2514\u2518\u2500\u2502" : void 0);
    box(3, 6, 41, 17, ink);
    if (model === 0) {
      for (let k = 1; k <= 4; k++) {
        put(25 - k, 4 - k, "\u2572", 1);
        put(31 + k, 4 - k, "\u2571", 1);
      }
      put(25, 4, "\u2584\u2584\u2588\u2588\u2588\u2584\u2584", 1);
      box(46, 8, 7, 3, 3);
      box(46, 12, 7, 3, 3);
      put(49, 9, "\u2571", 3);
      put(49, 13, "\u2572", 3);
      for (let y = 17; y <= 21; y++) put(46, y, "\u2550\u2550\u2550\u2550\u2550\u2550\u2550", 2);
      put(5, 24, "\u2571", 1);
      put(4, 25, "\u2571", 1);
      put(52, 24, "\u2572", 1);
      put(53, 25, "\u2572", 1);
    } else if (model === 1) {
      put(17, 2, "\u256D\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u256E", 3);
      put(17, 3, "\u2502           \u2502", 3);
      put(17, 4, "\u2567           \u2567", 3);
      box(46, 8, 7, 5, 4);
      put(48, 10, "\u25C9", 6);
      put(46, 14, "+  -  o", 3);
      for (let y = 17; y <= 21; y++) put(46, y, "\u25AA \u25AA \u25AA \u25AA", 4);
      put(6, 24, "\u2501\u2501\u2501\u2501\u2501\u2501", 3);
      put(47, 24, "\u2501\u2501\u2501\u2501\u2501\u2501", 3);
    } else {
      put(46, 6, "CH 03", 6);
      put(47, 9, "[03]", 8);
      put(46, 12, "\u25CF  \u25CF", 11);
      put(46, 14, "\u25AA\u25AA\u25AA\u25AA\u25AA\u25AA", 4);
      for (let y = 17; y <= 21; y++) put(46, y, "\u2502\u2502\u2502\u2502\u2502\u2502\u2502", 4);
      put(0, 7, "\u25CF", 3);
      put(57, 7, "\u25CF", 3);
      put(0, 21, "\u25CF", 3);
      put(57, 21, "\u25CF", 3);
    }
    return { grid, color };
  }
  function pictures() {
    const cards = Array.from({ length: 4 }, () => ({ glyph: Array(SW * SH).fill("\u2588"), color: new Uint8Array(SW * SH) }));
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const k = y * SW + x, bar = Math.min(6, Math.floor(x * 7 / SW));
      cards[0].color[k] = y < 10 ? [6, 7, 8, 9, 10, 11, 12][bar] : y < 12 ? [12, 0, 10, 0, 8, 0, 6][bar] : x % 8 < 4 ? 6 : 5;
      const ridge3 = 7 + Math.round(2 * Math.sin(x * 0.22) + Math.cos(x * 0.4));
      cards[1].color[k] = y < ridge3 ? 5 : y < 11 ? 13 : 14;
      if ((x - 29) ** 2 + (y - 3) ** 2 * 4 < 13) cards[1].color[k] = 7;
      if (y >= 10 && x < 15) cards[1].color[k] = 9;
      if (x >= 8 && x <= 13 && y >= 8 && y <= 10) cards[1].color[k] = 2;
      if ((x === 9 || x === 12) && y === 9) cards[1].color[k] = 7;
      const planet = (x - 20) ** 2 / 4 + (y - 8) ** 2;
      cards[2].color[k] = planet < 22 ? hash9(x, y, 8) > 0.7 ? 9 : 12 : 5;
      if (Math.abs(y - 8 - (x - 20) * 0.13) < 0.6 && Math.abs(x - 20) < 16) cards[2].color[k] = 3;
      cards[3].color[k] = 5;
      if (y === 1 || y === 13) cards[3].color[k] = x % 3 ? 8 : 10;
    }
    for (const [x, y] of [[3, 2], [18, 1], [35, 4], [8, 12], [32, 12]]) {
      cards[2].glyph[y * SW + x] = "+";
      cards[2].color[y * SW + x] = 6;
    }
    const font = {
      O: ["111", "101", "101", "101", "111"],
      N: ["101", "111", "111", "111", "101"],
      A: ["010", "101", "111", "101", "101"],
      I: ["111", "010", "010", "010", "111"],
      R: ["110", "101", "110", "101", "101"]
    };
    [..."ONAIR"].forEach((ch, i) => font[ch].forEach((row, y) => [...row].forEach((bit, x) => {
      if (bit === "1") cards[3].color[(5 + y) * SW + 10 + i * 4 + x] = i % 2 ? 10 : 8;
    })));
    return cards;
  }
  function tvWall({ seed = 0 } = {}) {
    const cabinets = Array.from({ length: 3 }, (_, i) => cabinet(i)), cards = pictures();
    const sets = Array.from({ length: 9 }, (_, i) => ({
      model: (i + seed % 3) % 3,
      picture: (i + (seed >>> 3)) % 4,
      phase: i * 8 % 9 * 10 / 9 + hash9(seed, i, 1) * 0.4
    }));
    const base = Array.from({ length: meta29.rows }, () => Array(meta29.cols).fill(" ")), ink = new Uint8Array(meta29.cols * meta29.rows);
    for (const [i, set] of sets.entries()) for (let y = 0; y < meta29.rows; y++) for (let x = 0; x < CW2; x++) {
      base[y][i * 60 + x] = cabinets[set.model].grid[y][x];
      ink[y * meta29.cols + i * 60 + x] = cabinets[set.model].color[y * CW2 + x];
    }
    const render2 = (time, { color } = {}) => {
      const grid = base.map((row) => row.slice());
      color?.set(ink);
      for (const [i, set] of sets.entries()) {
        const age = ((time + set.phase) % 10 + 10) % 10, tick = Math.floor(time * 12), offset = i * 60;
        const lock = smooth4(1.6, 3.4, age) * (1 - smooth4(6.6, 7.8, age));
        const roll = Math.floor((1 - lock) * (age * 12)), card = cards[set.picture];
        for (let y = 0; y < SH; y++) {
          let previous = hash9(tick + i, y, 1);
          const line = 0.9 + 0.2 * hash9(tick + i, y, 9);
          for (let x = 0; x < SW; x++) {
            const u = (x + 0.5 - SW / 2) / (SW / 2), v = (y + 0.5 - SH / 2) / (SH / 2);
            if (u ** 6 + v ** 6 > 1.02) continue;
            const noise17 = hash9(tick + seed + i, y * 97 + x, 5), snow = noise17 > lock;
            previous = 0.6 * hash9(tick + i, y * 97 + x, 2) + 0.4 * previous;
            const grain = previous * line;
            const level = grain > 0.98 ? 7 : grain > 0.9 ? 6 : grain > 0.8 ? 5 : grain > 0.7 ? 4 : grain > 0.6 ? 3 : grain > 0.48 ? 2 : grain > 0.36 ? 1 : 0;
            const source = (y + roll) % SH * SW + x;
            const ch = snow ? " .:+\u2591\u2592\u2593\u2588"[level] : card.glyph[source];
            grid[SY2 + y][offset + SX2 + x] = ch;
            if (color) color[(SY2 + y) * meta29.cols + offset + SX2 + x] = snow ? level > 5 ? 6 : 4 : card.color[source];
          }
        }
      }
      return grid.map((row) => row.join("")).join("\n");
    };
    render2.appearance = sets;
    return render2;
  }

  // web/artwork/night-highway.ts
  var night_highway_exports = {};
  __export(night_highway_exports, {
    default: () => nightHighway,
    meta: () => meta30
  });
  var meta30 = {
    name: "night highway",
    category: "scenes",
    note: "a desert highway at dusk, rushing toward the mountains and last light",
    cols: 522,
    rows: 70,
    cell: 1,
    fps: 15,
    loop: 12,
    ground: "#07080f",
    palette: [
      "#0d1226",
      "#141b38",
      "#1c264c",
      "#263463",
      "#34457a",
      "#4a5d96",
      "#6b7fb3",
      "#9aa8d0",
      "#cdd5ea",
      "#f4f6fc",
      "#2a1d45",
      "#43285e",
      "#643474",
      "#8a4683",
      "#b85a78",
      "#e0766a",
      "#f59a5c",
      "#ffc477",
      "#ffe6b0",
      "#16161e",
      "#24232d",
      "#383744",
      "#55535f",
      "#7a1622",
      "#d42a32",
      "#ff6a5c",
      "#d9b44a",
      "#3fd6c8",
      "#fff4d8",
      "#3a2a2a"
    ]
  };
  var W6 = meta30.cols;
  var H6 = 100;
  var VIEW_TOP = 8;
  var HY = 50;
  var VPX = W6 / 2;
  var F2 = 110;
  var T = meta30.loop;
  var V = 16;
  var SHUT = V / 15 * 0.9;
  var FAR4 = 112;
  var ROAD_R = 0.68;
  var ROAD_L = -1.92;
  var CENTRE = -0.62;
  var LANE_L = -1.27;
  var POLE_X = 2.2;
  var POLE_GAP = 24;
  var POST_GAP = 12;
  var DASH2 = 1.2;
  var DASH_GAP = 3;
  var MOON3 = [VPX + 58, 14];
  var MOON_R2 = 4.6;
  var ONCOMING = [9.4, 2.6, 6];
  var DOTS4 = " \xB7\u2022\u25CF";
  var COVER4 = [0, 0.3, 0.6, 1];
  var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var MOTEL = ["101 111 111 111 100", "111 101 010 100 100", "111 101 010 110 100", "101 101 010 100 100", "101 111 010 111 111"];
  var FUEL = [
    "11111 10001 11111 10000     01110 00010",
    "10000 10001 10000 10000     10001 00110",
    "10000 10001 10000 10000     00001 01010",
    "11110 10001 11110 10000     00010 10010",
    "10000 10001 10000 10000     00100 11111",
    "10000 10001 10000 10000     01000 00010",
    "10000 01110 11111 11111     11111 00010"
  ];
  function hash10(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise6(x, y, period = 0) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let y0 = yi, y1 = yi + 1;
    if (period) {
      y0 = (yi % period + period) % period;
      y1 = (y0 + 1) % period;
    }
    const a = hash10(xi, y0), b = hash10(xi + 1, y0), c = hash10(xi, y1), d = hash10(xi + 1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm4(x, y, octaves, period = 0) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise6(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp7 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth5 = (a, b, v) => {
    const k = clamp7((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix5 = (a, b, k) => a + (b - a) * k;
  var hex5 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var overlap = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  var span = (u, len, period) => {
    const k = Math.floor(u / period);
    return k * len + Math.min(u - k * period, len);
  };
  function nightHighway() {
    const P5 = meta30.palette.map(hex5);
    const N4 = W6 * H6;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const warm = new Float32Array(W6);
    for (let x = 0; x < W6; x++) warm[x] = Math.exp(-(((x + 0.5 - VPX) / 62) ** 2));
    const sr = new Float32Array(N4), sg = new Float32Array(N4), sb = new Float32Array(N4), sfloor = new Float32Array(N4);
    const stars = [];
    const farTop = (x) => {
      const c = smooth5(6, 60, Math.abs(x + 0.5 - VPX));
      const ridge3 = 1 - Math.abs(fbm4(x * 0.04, 1.3, 5) * 2 - 1);
      return HY - 2.5 - (4 + 9 * c) * ridge3 * ridge3 - 2 * fbm4(x * 0.3, 2.2, 2);
    };
    const nearTop = (x) => {
      const c = smooth5(26, 95, Math.abs(x + 0.5 - VPX));
      const ridge3 = 1 - Math.abs(fbm4(x * 0.022, 7.1, 4) * 2 - 1);
      return HY + 0.5 - c * (6 + 15 * ridge3);
    };
    for (let r = 0; r < HY; r++) {
      const y = r + 0.5;
      const v = y / HY;
      for (let x = 0; x < W6; x++) {
        const k = r * W6 + x;
        const wm = warm[x];
        const ft = farTop(x);
        const above = Math.max(0, ft - y);
        const cool = smooth5(0, 0.7, v);
        let cr = mix5(5e-3, 0.06, cool), cg = mix5(8e-3, 0.075, cool), cb = mix5(0.028, 0.2, cool);
        const violet = Math.exp(-above / 16) * (0.5 + 0.5 * wm);
        const rose = Math.exp(-above / 7) * (0.25 + 0.75 * wm);
        const hot = Math.exp(-above / 3.5) * wm * wm;
        cr += 0.16 * violet + 0.4 * rose * (1 - hot) + 1 * hot;
        cg += 0.05 * violet + 0.1 * rose * (1 - hot) + 0.72 * hot;
        cb += 0.22 * violet + 0.3 * rose * (1 - hot) + 0.3 * hot;
        let fl = 0.13 * v * v;
        let open = true;
        const cl = fbm4(x * 0.011, y * 0.16, 4) + 0.05 * Math.sin(x * 0.02);
        const band = smooth5(22, 31, y) * smooth5(46, 38, y);
        const c = smooth5(0.56, 0.7, cl) * band;
        if (c > 0.01) {
          const under = smooth5(0.62, 0.5, fbm4(x * 0.011, (y + 1.6) * 0.16, 4));
          const glow2 = (0.35 + 0.65 * wm) * (0.4 + 0.6 * under) * smooth5(24, 42, y);
          cr = mix5(cr, 0.16 + 0.85 * glow2, c);
          cg = mix5(cg, 0.1 + 0.36 * glow2, c);
          cb = mix5(cb, 0.22 + 0.3 * glow2, c);
          open = c < 0.05;
        }
        const dmx = x + 0.5 - MOON3[0], dmy = y - MOON3[1];
        const dm = Math.sqrt(dmx * dmx + dmy * dmy);
        const halo = Math.exp(-dm / 7) * 0.22 + Math.exp(-dm / 22) * 0.07;
        cr += halo * 0.8, cg += halo * 0.85, cb += halo;
        if (dm < MOON_R2 + 0.6) {
          const inside = smooth5(MOON_R2 + 0.5, MOON_R2 - 0.5, dm);
          const ox = dmx - 2.3, oy = dmy + 1.7;
          const lit = inside * smooth5(MOON_R2 - 0.6, MOON_R2 + 0.4, Math.sqrt(ox * ox + oy * oy));
          const earth = inside * 0.08;
          cr = mix5(cr, 1, lit) + earth * 0.6;
          cg = mix5(cg, 0.95, lit) + earth * 0.7;
          cb = mix5(cb, 0.82, lit) + earth;
          open = false;
        }
        if (y >= ft) {
          const depth = y - ft;
          const tex = fbm4(x * 0.12, y * 0.25, 3);
          const rim = smooth5(1.4, 0, depth) * wm;
          const haze = smooth5(HY - 4, HY, y) * (0.3 + 0.7 * wm);
          cr = 0.07 + 0.04 * tex + 0.7 * rim + 0.14 * haze;
          cg = 0.04 + 0.02 * tex + 0.28 * rim + 0.06 * haze;
          cb = 0.11 + 0.05 * tex + 0.22 * rim + 0.1 * haze;
          fl = 0.02;
          open = false;
        }
        const nt = nearTop(x);
        if (y >= nt) {
          const tex = fbm4(x * 0.2, y * 0.3, 3);
          const rim = smooth5(1.2, 0, y - nt) * (0.2 + 0.6 * wm);
          cr = 0.025 + 0.02 * tex + 0.3 * rim;
          cg = 0.02 + 0.015 * tex + 0.1 * rim;
          cb = 0.045 + 0.03 * tex + 0.2 * rim;
          fl = 0.01;
          open = false;
        }
        sr[k] = cr, sg[k] = cg, sb[k] = cb, sfloor[k] = fl;
        const chance = 0.993 - 0.02 * (1 - v) * (1 - v);
        if (open && v < 0.7 && hash10(x, r * 5 + 3) > chance) {
          const s = (0.55 + 0.45 * hash10(r, x + 9)) * smooth5(0.7, 0.2, v) * (1 - 0.6 * wm * v);
          stars.push(k, 1 + Math.floor(hash10(x, r) * 5), hash10(r * 3, x) * 6.283, s);
        }
      }
    }
    const gZ = new Float32Array(H6), gD = new Float32Array(H6), gEZ = new Float32Array(H6);
    for (let r = HY; r < H6; r++) {
      const d = r + 0.5 - HY;
      gD[r] = d;
      gZ[r] = F2 / d;
      gEZ[r] = F2 / Math.max(0.05, d - 0.5) - F2 / (d + 0.5);
    }
    const fr = new Float32Array(N4), fg = new Float32Array(N4), fb = new Float32Array(N4), ff = new Float32Array(N4);
    const rect = (x0, x1, y0, y1, r, g, b, a) => {
      const c0 = Math.max(0, Math.floor(x0)), c1 = Math.min(W6 - 1, Math.ceil(x1) - 1);
      const r0 = Math.max(0, Math.floor(y0)), r1 = Math.min(H6 - 1, Math.ceil(y1) - 1);
      for (let row = r0; row <= r1; row++) {
        const cy = overlap(row, row + 1, y0, y1);
        for (let col = c0; col <= c1; col++) {
          const k2 = row * W6 + col;
          const q = a * cy * overlap(col, col + 1, x0, x1);
          fr[k2] += (r - fr[k2]) * q;
          fg[k2] += (g - fg[k2]) * q;
          fb[k2] += (b - fb[k2]) * q;
          ff[k2] += (0.02 - ff[k2]) * q;
        }
      }
    };
    const box = (xa, xb, ha, hb, z, r, g, b, a) => {
      const d = F2 / z, dp = F2 / (z + SHUT * 0.35);
      const x0 = VPX + xa * d, x1 = VPX + xb * d;
      const p0 = VPX + xa * dp, p1 = VPX + xb * dp;
      const u0 = Math.min(x0, p0), u1 = Math.max(x1, p1);
      rect(u0, u1, HY + (1 - hb) * d, HY + (1 - ha) * d, r, g, b, a * Math.min(1, (x1 - x0 + 0.3) / (u1 - u0 + 0.3)));
    };
    const glow = (cx, cy, core, rad, streak, r, g, b, s) => {
      const reach2 = rad * 4 + streak;
      const c0 = Math.max(0, Math.floor(cx - reach2)), c1 = Math.min(W6 - 1, Math.ceil(cx + reach2));
      const r0 = Math.max(0, Math.floor(cy - rad * 4)), r1 = Math.min(H6 - 1, Math.ceil(cy + rad * 4));
      for (let row = r0; row <= r1; row++) {
        const dy = row + 0.5 - cy;
        for (let col = c0; col <= c1; col++) {
          const dx = col + 0.5 - cx;
          const dd = Math.sqrt(dx * dx + dy * dy);
          let e = smooth5(core + 0.7, core - 0.3, dd) * 1.2 + Math.exp(-dd / rad) * 0.55;
          if (streak > 0) e += Math.exp(-Math.abs(dy) / 0.7) * Math.exp(-Math.abs(dx) / streak) * 0.35;
          e *= s;
          const k2 = row * W6 + col;
          fr[k2] += r * e, fg[k2] += g * e, fb[k2] += b * e;
        }
      }
    };
    function neon(z, left2, right2, base, top3, face) {
      const d = F2 / z, pole = (left2 + right2) / 2;
      box(pole - 0.09, pole + 0.09, 0, base, z, 0.08, 0.07, 0.1, 1);
      const x0 = VPX + left2 * d, x1 = VPX + right2 * d;
      const y0 = HY + (1 - top3) * d, y1 = HY + (1 - base) * d;
      const bw = x1 - x0, dx = bw / (face[0].length + 3), dy = (y1 - y0) / (face.length + 3);
      const fade = smooth5(FAR4, 85, z);
      const teal = [0.48, 1.6, 1.49], coral = [1.6, 0.51, 0.61];
      const fuel = face === FUEL;
      const letters = fuel ? teal : coral, border = fuel ? coral : teal;
      const spill = fade * smooth5(0, 1, Math.min(x1, W6 - x0, y1 - VIEW_TOP) / (0.6 * bw));
      const centre2 = (x0 + x1) / 2;
      rect(centre2, centre2 + 0.055 * d, y1, HY + d, ...letters, 0.24 * fade);
      glow(centre2, (y0 + y1) / 2, 0, 1.5 + bw * 0.36, 0, ...letters, 0.31 * spill);
      rect(x0, x1, y0, y1, ...border, fade);
      rect(x0 + 0.7 * dx, x1 - 0.7 * dx, y0 + 0.7 * dy, y1 - 0.7 * dy, 0.12, 0.07, 0.14, fade);
      for (let row = 0; row < face.length; row++) {
        const y = y0 + (row + 1.5) * dy;
        for (let col = 0; col < face[row].length; col++) {
          if (face[row][col] !== "1") continue;
          const start = col;
          while (face[row][col + 1] === "1") col++;
          rect(x0 + (start + 1.5) * dx, x0 + (col + 2.5) * dx, y, y + dy, ...letters, fade);
        }
      }
    }
    function fuelStop(z) {
      const d = F2 / z, fade = smooth5(FAR4, 85, z);
      const panel = (xa, xb, low, high, r, g, b) => rect(VPX + xa * d, VPX + xb * d, HY + (1 - high) * d, HY + (1 - low) * d, r, g, b, fade);
      panel(-19, -11, 0, 1.7, 0.08, 0.065, 0.12);
      for (let i = 0; i < 9; i++) {
        const x = -18.8 + i * 0.85, light = 0.42 + 0.09 * Math.sin(i * 2.3);
        panel(x, x + 0.68, 0.35, 1.48, light, light * 0.85, light * 0.65);
        panel(x, x + 0.68, 0.88, 0.98, 0.16, 0.11, 0.13);
      }
      panel(-20, -10.25, 1.75, 2.25, 0.095, 0.14, 0.2);
      panel(-20, -10.25, 2, 2.15, 0.91, 0.23, 0.13);
      panel(-19.8, -10.45, 1.75, 1.9, 1, 0.82, 0.46);
      for (const x of [-19, -15.6, -12.2]) {
        const lamp = VPX + (x + 0.6) * d;
        glow(lamp, HY - 0.75 * d, 0.12 * d, 0.4 * d, d, 1, 0.72, 0.4, 0.65 * fade);
        panel(x, x + 0.22, 0, 1.75, 0.18, 0.165, 0.21);
        panel(x + 0.22, x + 1.1, 0, 1.15, 0.6, 0.12, 0.14);
        panel(x + 0.22, x + 1.1, 0.65, 1.15, 0.9, 0.79, 0.67);
        panel(x + 0.33, x + 1, 0.8, 1, 0.06, 0.18, 0.22);
        panel(x - 0.18, x + 1.3, 0, 0.14, 0.25, 0.21, 0.19);
        glow(lamp, HY + d, 0.08 * d, 0.35 * d, 1.5 * d, 0.9, 0.52, 0.24, 0.35 * fade);
      }
    }
    return (t, { color } = {}) => {
      const tt = (t % T + T) % T;
      const cam = V * tt;
      const ahead = 15 + 4 * Math.sin(tt / T * Math.PI * 2);
      const cars = [];
      for (const t0 of ONCOMING) {
        const z = FAR4 - (V + 16) * (((tt - t0) % T + T) % T);
        if (z > 0.7) cars.push(z);
      }
      const motel = FAR4 - V * ((tt + 6.1) % T);
      const fuel = FAR4 - V * ((tt + 6.1 + T / 2) % T);
      fr.set(sr), fg.set(sg), fb.set(sb), ff.set(sfloor);
      for (let i = 0; i < stars.length; i += 4) {
        const k = stars[i];
        const tw = 0.55 + 0.45 * Math.sin(tt / T * Math.PI * 2 * stars[i + 1] * 3 + stars[i + 2]);
        const s = stars[i + 3] * tw;
        fr[k] = Math.max(fr[k], s * 0.9), fg[k] = Math.max(fg[k], s * 0.93), fb[k] = Math.max(fb[k], s);
      }
      for (let r = HY; r < H6; r++) {
        const d = gD[r], z = gZ[r], ez = gEZ[r];
        const cw = 1 / d;
        const w0 = z - ez / 2 + cam - SHUT, w1 = z + ez / 2 + cam;
        const dash = (span(w1, DASH2, DASH_GAP) - span(w0, DASH2, DASH_GAP)) / (w1 - w0);
        const beamZ = smooth5(1.2, 3.5, z) / (1 + (z / 13) ** 2);
        const sheen = Math.exp(-d / 2.4);
        const texAmp = smooth5(1, 9, d);
        const zw = (z + cam) * 0.125;
        for (let x = 0; x < W6; x++) {
          const k = r * W6 + x;
          const X = (x + 0.5 - VPX) * cw;
          const wm = warm[x];
          const road = X > ROAD_L && X < ROAD_R;
          let beam = beamZ * (Math.exp(-((X / (0.5 + 0.045 * z)) ** 2)) + 0.25 * Math.exp(-((X / (1.6 + 0.12 * z)) ** 2)));
          if (z > ahead && Math.abs(X) < 0.55) beam *= 0.15;
          let lr = 0.16 + beam, lg = 0.15 + 0.92 * beam, lb = 0.26 + 0.7 * beam;
          for (const cz of cars) {
            if (z >= cz) continue;
            const dz = cz - z;
            const wash = Math.exp(-(((X - LANE_L) / (0.45 + 0.13 * dz)) ** 2)) * smooth5(0, 1.5, dz) / (1 + (dz / 9) ** 2) * smooth5(FAR4, 70, cz);
            lr += 0.75 * wash, lg += 0.8 * wash, lb += 0.95 * wash;
          }
          let cr, cg, cb;
          if (road) {
            const grit = 0.85 + 0.3 * hash10(x * 7 + r, (zw * 10 | 0) % 240) * texAmp;
            const a = 0.16 * grit;
            cr = a * lr, cg = a * lg, cb = a * lb;
            cr += sheen * (0.5 * wm + 0.12), cg += sheen * (0.24 * wm + 0.08), cb += sheen * (0.22 * wm + 0.16);
          } else {
            const tex = smooth5(0.4, 0.72, fbm4(X * 5, zw, 2, 24));
            const a = 0.012 + 0.22 * tex * tex * (0.3 + 0.7 * texAmp);
            const l = (lr + lg + lb) / 3;
            cr = a * (l * 1.05 + 0.3 * beam), cg = a * (l * 0.72 + 0.2 * beam), cb = a * (l * 0.9 + 0.05 * beam);
            cr += sheen * 0.3 * wm, cg += sheen * 0.13 * wm, cb += sheen * 0.16 * wm;
          }
          const lo = X - cw / 2, hi = X + cw / 2;
          const yel = overlap(lo, hi, CENTRE - 0.05, CENTRE + 0.05) / cw * dash;
          const wht = (overlap(lo, hi, ROAD_R - 0.04, ROAD_R + 0.04) + overlap(lo, hi, ROAD_L - 0.04, ROAD_L + 0.04)) / cw;
          const back = 0.22 + 1.6 * (lr - 0.16) + 0.25 * sheen;
          if (yel > 0) cr = mix5(cr, 1 * back, yel), cg = mix5(cg, 0.72 * back, yel), cb = mix5(cb, 0.24 * back, yel);
          if (wht > 0) cr = mix5(cr, 0.85 * back, wht), cg = mix5(cg, 0.86 * back, wht), cb = mix5(cb, 0.92 * back, wht);
          if (z < ahead) {
            const dz = ahead - z;
            const s = 0.06 + 0.012 * dz;
            const red = (Math.exp(-(((X - 0.36) / s) ** 2)) + Math.exp(-(((X + 0.36) / s) ** 2))) * Math.exp(-dz / 2.2) * 0.7;
            cr += red, cg += red * 0.12, cb += red * 0.12;
          }
          fr[k] = cr, fg[k] = cg, fb[k] = cb, ff[k] = road ? 0.03 : 0.02;
        }
      }
      for (const xw of [POLE_X - 0.45, POLE_X + 0.45]) {
        for (let x = VPX + 3; x < W6; x++) {
          const dx = x + 0.5 - VPX;
          const z = F2 * xw / dx;
          if (z > FAR4) continue;
          const u = ((z + cam - 3) % POLE_GAP + POLE_GAP) % POLE_GAP / POLE_GAP;
          const h = 5.6 - 2.4 * u * (1 - u);
          const yw = HY + (1 - h) * dx / xw;
          const thick = 0.55 * Math.sqrt(1 + ((1 - h) / xw) ** 2);
          const r0 = Math.max(0, Math.floor(yw - thick)), r1 = Math.min(HY + 20, Math.ceil(yw + thick));
          for (let r = r0; r <= r1 && r < H6; r++) {
            const a = clamp7(1 - Math.abs(r + 0.5 - yw) / thick) * 0.85;
            const k = r * W6 + x;
            fr[k] = mix5(fr[k], 0.03, a), fg[k] = mix5(fg[k], 0.025, a), fb[k] = mix5(fb[k], 0.05, a), ff[k] = mix5(ff[k], 0, a);
          }
        }
      }
      const things = [];
      for (const [xp, off, gap, kind] of [[ROAD_R + 0.3, 0, POST_GAP, 0], [ROAD_L - 0.3, 6, POST_GAP, 1], [POLE_X, 3, POLE_GAP, 2]]) {
        for (let z = ((off - cam) % gap + gap) % gap; z < FAR4; z += gap) {
          if (z < 0.7) continue;
          if (kind === 2) {
            things.push([z, () => {
              box(xp - 0.12, xp + 0.12, 0, 6.3, z, 8e-3, 6e-3, 0.012, 1);
              box(xp - 0.6, xp + 0.6, 5.5, 5.66, z, 8e-3, 6e-3, 0.012, 1);
            }]);
          } else {
            things.push([z, () => {
              const lit = clamp7(7 / z) * (kind === 0 ? 1 : 0.7);
              box(xp - 0.035, xp + 0.035, 0, 0.5, z, 0.06 + 0.26 * lit, 0.06 + 0.25 * lit, 0.08 + 0.24 * lit, 1);
              const s = 0.25 + 1.1 * lit;
              box(xp - 0.04, xp + 0.04, 0.37, 0.47, z, s, s * (kind === 0 ? 0.9 : 0.62), s * (kind === 0 ? 0.75 : 0.2), 1);
            }]);
          }
        }
      }
      if (motel > 0.7) {
        things.push([motel + 3, () => {
          const d = F2 / (motel + 3);
          const x0 = VPX + 7 * d, x1 = VPX + 14 * d, y0 = HY + (1 - 1.3) * d, y1 = HY + d;
          rect(x0, x1, y0, y1, 0.06, 0.05, 0.08, 1);
          for (let i = 0; i < 6; i++) {
            if (i === 4) continue;
            const wx = x0 + (i + 0.3) / 6 * (x1 - x0);
            rect(wx, wx + 0.5 * (x1 - x0) / 6, y0 + 0.35 * (y1 - y0), y0 + 0.6 * (y1 - y0), 1, 0.7, 0.35, 0.9);
          }
        }]);
        things.push([motel, () => neon(motel, 3, 6.3, 2.4, 3.6, MOTEL)]);
      }
      if (fuel > 0.7) {
        things.push([fuel + 3.5, () => fuelStop(fuel + 3.5)]);
        things.push([fuel, () => neon(fuel, -9.15, -2.95, 2.1, 3.65, FUEL)]);
      }
      things.push([ahead, () => {
        const lit = clamp7(11 / ahead);
        box(-0.46, 0.46, 0.12, 0.62, ahead, 0.12 + 0.4 * lit, 0.12 + 0.37 * lit, 0.15 + 0.3 * lit, 1);
        box(-0.32, 0.32, 0.62, 0.95, ahead, 0.05, 0.05, 0.08, 1);
        box(-0.46, 0.46, 0, 0.12, ahead, 0.02, 0.02, 0.03, 1);
        box(-0.43, -0.29, 0.44, 0.54, ahead, 1, 0.2, 0.18, 1);
        box(0.29, 0.43, 0.44, 0.54, ahead, 1, 0.2, 0.18, 1);
      }]);
      for (const cz of cars) {
        things.push([cz, () => {
          box(LANE_L - 0.46, LANE_L + 0.46, 0.08, 0.6, cz, 0.04, 0.04, 0.06, smooth5(40, 20, cz));
          box(LANE_L - 0.32, LANE_L + 0.32, 0.6, 0.92, cz, 0.03, 0.03, 0.05, smooth5(40, 20, cz));
        }]);
      }
      things.sort((a, b) => b[0] - a[0]);
      for (const [, draw] of things) draw();
      {
        const d = F2 / ahead;
        for (const sx of [-0.36, 0.36]) glow(VPX + sx * d, HY + (1 - 0.49) * d, 0.07 * d, 0.8 + 0.12 * d, 0, 1, 0.15, 0.12, 0.6);
      }
      for (const cz of cars) {
        const d = F2 / cz;
        const fade = smooth5(FAR4, 80, cz);
        const near = clamp7(4 / cz);
        for (const sx of [-0.33, 0.33]) {
          glow(VPX + (LANE_L + sx) * d, HY + (1 - 0.34) * d, 0.06 * d, 0.7 + 0.03 * d, 2 + 0.5 * d, 1, 0.96, 0.85, fade * (0.75 + 0.5 * near));
        }
      }
      for (let r = VIEW_TOP; r < VIEW_TOP + meta30.rows; r++) {
        for (let x = 0; x < W6; x++) {
          const k = r * W6 + x;
          const cr = fr[k], cg = fg[k], cbl = fb[k];
          const floor = ff[k];
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const level = clamp7(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95);
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER4[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS4[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER4[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k - VIEW_TOP * W6] = nearest(clamp7(cr * s), clamp7(cg * s), clamp7(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = VIEW_TOP; r < VIEW_TOP + meta30.rows; r++) lines.push(out.slice(r * W6, (r + 1) * W6).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/desert-night.js
  var desert_night_exports = {};
  __export(desert_night_exports, {
    default: () => desertNight,
    meta: () => meta31
  });
  var meta31 = {
    name: "desert night",
    category: "scenes",
    note: "the milky way over a lone acacia on moonless dunes, meteors falling",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#04060c",
    palette: [
      "#0a1024",
      "#101830",
      "#16213f",
      "#1e2b50",
      "#283864",
      "#34477a",
      "#45598f",
      "#5a6fa6",
      "#7488bd",
      "#93a5d2",
      "#b6c3e4",
      "#d8e0f2",
      "#f4f6fb",
      "#fff3dc",
      "#ffe2b4",
      "#f5c98e",
      "#e2a86e",
      "#c4864f",
      "#9c6440",
      "#74492f",
      "#2a2230",
      "#3d2f3a",
      "#56404a",
      "#735358",
      "#946a62",
      "#b6836c",
      "#4a3b48",
      "#6b5562",
      "#8a6f7a",
      "#a88590",
      "#c9a3a3",
      "#e2bfb4",
      "#2a2448",
      "#3d3466",
      "#57498a",
      "#7a68a8",
      "#ffd8a8",
      "#cfe0ff",
      "#a9c4ff",
      "#ff9a52",
      "#e07a3e",
      "#0d0f1a",
      "#151827"
    ]
  };
  var W7 = meta31.cols;
  var H7 = meta31.rows;
  var K3 = 0.62;
  var HZ2 = 64;
  var CAM = 6;
  var HMAX = 16;
  var TOWN = [110, 66];
  var CORE = [232, 38];
  var ARC = [130, 209.8, 199.8];
  var ARC_S = [-1.035, 0.8];
  var ACACIA = 230;
  var DOTS5 = " \xB7\u2022\u25CF";
  var COVER5 = [0, 0.3, 0.6, 1];
  var BAYER5 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  function hash11(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise7(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash11(xi, yi), b = hash11(xi + 1, yi), c = hash11(xi, yi + 1), d = hash11(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm5(x, y, octaves) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise7(x * f + i * 31.7, y * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp8 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth6 = (a, b, v) => {
    const k = clamp8((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix6 = (a, b, k) => a + (b - a) * k;
  var hex6 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  function phase(x, z) {
    const p = x * 0.9 + z * 0.42 + 26 * fbm5(x * 0.014, z * 0.014, 3);
    const q = p / 19;
    return q - Math.floor(q);
  }
  var crestX = (z) => {
    const k = clamp8((z - 22) / 52);
    return -4 + 26 * k * k * (3 - 2 * k) + 5 * Math.sin((z - 22) * 0.09);
  };
  function ridge2(x, z) {
    if (z < 8)
      return 0;
    const hc = z <= 74 ? 0.5 + 13 * Math.pow(clamp8((z - 12) / 62), 1.25) : 13.5 * (1 - (z - 74) / 9);
    const dx = x - crestX(z);
    return hc - (dx < 0 ? -dx * 0.36 : dx * 0.8);
  }
  function dunes(x, z) {
    const u = phase(x, z);
    const prof = u < 0.72 ? Math.pow(u / 0.72, 1.5) : Math.pow((1 - u) / 0.28, 0.75);
    const rg = ridge2(x, z);
    const amp = (1 + 4.5 * fbm5(x * 8e-3 + 5, z * 8e-3, 2)) * (1 - 0.8 * smooth6(-3, 3, rg));
    return Math.max(prof * amp, rg) + 0.3 * fbm5(x * 0.05, z * 0.05, 2);
  }
  function march(u, v) {
    let z = 3, prev = z;
    for (let i = 0; i < 300 && z < 600; i++) {
      const y = CAM + v * z;
      if (v > 0 && y > HMAX)
        return 0;
      const gap = y - dunes(u * z, z);
      if (gap < 0) {
        let a = prev, b = z;
        for (let j = 0; j < 7; j++) {
          const m = (a + b) / 2;
          if (CAM + v * m - dunes(u * m, m) < 0)
            b = m;
          else
            a = m;
        }
        return b;
      }
      prev = z;
      z += Math.max(0.25, gap * 0.5) + z * 4e-3;
    }
    return 0;
  }
  function desertNight() {
    const P5 = meta31.palette.map(hex6);
    const N4 = W7 * H7;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const unit = (v) => {
      const n = Math.hypot(...v);
      return v.map((c) => c / n);
    };
    const L3 = unit([-0.8, 0.32, 0.5]);
    const G3 = unit([0.6, 0.5, 0.4]);
    const SKY7 = 0, SAND = 1, TREE3 = 2;
    const mat = new Uint8Array(N4);
    const depth = new Float32Array(N4);
    const sR = new Float32Array(N4), sG = new Float32Array(N4), sB = new Float32Array(N4);
    const crest = new Float32Array(N4);
    const top3 = new Int16Array(W7).fill(H7);
    for (let r = 0; r < H7; r++) {
      const v = (HZ2 - (r + 0.5)) / 100 * K3;
      for (let x = 0; x < W7; x++) {
        const u = (x + 0.5 - W7 / 2) / 100 * K3;
        const z = march(u, v);
        if (!z)
          continue;
        const k = r * W7 + x;
        mat[k] = SAND;
        depth[k] = z;
        if (r < top3[x])
          top3[x] = r;
        const px = u * z, py = CAM + v * z;
        const e = 0.2;
        const hx = (dunes(px + e, z) - dunes(px - e, z)) / (2 * e);
        const hz = (dunes(px, z + e) - dunes(px, z - e)) / (2 * e);
        const nl = Math.hypot(hx, 1, hz);
        const nx = -hx / nl, ny = 1 / nl, nz = -hz / nl;
        let lit = Math.max(0, nx * L3[0] + ny * L3[1] + nz * L3[2]);
        if (lit > 0) {
          let sh = 1;
          for (let s = 0.6; s < 90; s += 0.5 + s * 0.05) {
            const qx = px + L3[0] * s, qy = py + L3[1] * s + 0.05, qz = z + L3[2] * s;
            if (qy > HMAX)
              break;
            sh = Math.min(sh, (qy - dunes(qx, qz)) / (0.08 * s));
            if (sh <= 0)
              break;
          }
          lit *= clamp8(sh);
        }
        lit = Math.min(1, Math.pow(lit, 1.4) * 1.45);
        const ph = phase(px, z);
        const onRidge = ridge2(px, z) >= dunes(px, z) - 0.35;
        const dxc = px - crestX(z);
        const fall = onRidge ? 0.5 + 0.5 * Math.exp(-Math.abs(dxc) / 7) : 0.55 + 0.45 * smooth6(0.2, 0.72, ph);
        const near = 0.72 + 0.28 * smooth6(5, 25, z);
        const reach2 = (0.55 + 0.45 * Math.exp(-Math.abs(x - TOWN[0]) / 90)) * fall * near * smooth6(300, 120, z);
        const fill = 0.045 * Math.max(0, nx * G3[0] + ny * G3[1] + nz * G3[2]);
        const ripple = (fbm5(px * 0.6 + z * 0.2, z * 0.6, 2) - 0.5) * 0.05;
        const amb = (0.02 + 0.03 * ny + ripple) * near;
        let cr = amb * 0.7 + fill * 0.45 + lit * 1 * reach2;
        let cg = amb * 0.62 + fill * 0.65 + lit * 0.63 * reach2;
        let cb = amb * 1.35 + fill * 1.2 + lit * 0.53 * reach2;
        if (onRidge && z < 76 && dxc > 0) {
          const cellW = z * K3 * 0.01;
          const rim = smooth6(2.2 * cellW, 0.6 * cellW, dxc) * smooth6(10, 20, z);
          cr += 0.1 * rim;
          cg += 0.14 * rim;
          cb += 0.24 * rim;
        }
        const haze = clamp8(1 - Math.exp(-z / 260)) * mix6(0.7, 0.92, smooth6(120, 300, z));
        const hg = Math.exp(-Math.abs(x - TOWN[0]) / 40) * 0.18;
        cr = mix6(cr, 0.07 + hg, haze);
        cg = mix6(cg, 0.085 + hg * 0.6, haze);
        cb = mix6(cb, 0.15 + hg * 0.3, haze);
        sR[k] = cr;
        sG[k] = cg;
        sB[k] = cb;
        const big = ridge2(px, z) > 0.5 && z < 76 ? smooth6(0.9, 0, Math.abs(dxc)) : 0;
        crest[k] = Math.max(smooth6(0.07, 0, Math.abs(ph - 0.72)) * smooth6(260, 30, z), big) * (0.3 + 0.7 * smooth6(0, 0.2, lit));
      }
    }
    for (const [mid, radius, height2] of [[9, 14, 9], [33, 14, 8], [21, 12, 18], [47, 6, 4]]) {
      for (let x = Math.max(0, mid - radius); x <= mid + radius; x++) {
        const u = (x - mid) / radius;
        const lip = top3[mid] + 6 - Math.round(height2 * (1 - u ** 4) + noise7(0.45 * x, mid) * 2);
        const foot = top3[x] + 6 + Math.floor(hash11(x, 13) * 3);
        for (let r = lip; r <= foot; r++) {
          const k = r * W7 + x;
          const crack = Math.sin(0.83 * x + 0.18 * r + mid) + hash11(x, r) * 0.7;
          const seam = hash11(r, mid) > 0.78;
          const facing = u + 0.25 * crack;
          const light = r === lip ? 0.34 : facing > 0.38 ? 0.22 : facing < -0.25 ? 0.045 : 0.11;
          const v = light * (seam ? 0.65 : 1) * (0.72 + 0.4 * hash11(x, r));
          mat[k] = SAND;
          sR[k] = v * 1.18;
          sG[k] = v * 0.78;
          sB[k] = v * 0.71 + 0.06;
          crest[k] = 0;
        }
      }
    }
    const bark = new Float32Array(N4);
    {
      const base = top3[ACACIA];
      const canopyTop = base - 16;
      const SPAN3 = 17;
      const canopy = (x, px, py) => {
        const q = (px - ACACIA) / SPAN3;
        if (Math.abs(q) > 1.08)
          return false;
        const topY = canopyTop + 0.4 + 2.6 * q * q + 1.3 * (noise7(px * 0.3, 7.1) - 0.5);
        const botY = canopyTop + 3.8 + 1.4 * (1 - q * q) - 1.4 * smooth6(0.8, 1.08, Math.abs(q)) + 1.2 * (noise7(px * 0.45, 3.3) - 0.5) + (hash11(x, 51) < 0.2 ? 0.9 : 0);
        return py > topY && py < botY;
      };
      const fork = [ACACIA + 0.3, base - 5];
      const limbs = [
        [[ACACIA, base + 1], fork, 1.3],
        [fork, [ACACIA - 9, canopyTop + 3], 0.8],
        [fork, [ACACIA + 1.5, canopyTop + 2], 0.75],
        [fork, [ACACIA + 10, canopyTop + 3.2], 0.8],
        [fork, [ACACIA - 4, canopyTop + 2.6], 0.55],
        [[ACACIA - 4, base - 9], [ACACIA - 14, canopyTop + 3.5], 0.55],
        [[ACACIA + 3, base - 8], [ACACIA + 15, canopyTop + 3.6], 0.5]
      ];
      for (let r = Math.max(0, canopyTop - 3); r <= base + 1; r++) {
        for (let x = ACACIA - 26; x <= ACACIA + 26; x++) {
          if (x < 0 || x >= W7)
            continue;
          const px = x + 0.5, py = r + 0.5;
          let on = canopy(x, px, py);
          for (const [[ax, ay], [bx, by], w] of limbs) {
            const lx = bx - ax, ly = by - ay;
            const t = clamp8(((px - ax) * lx + (py - ay) * ly) / (lx * lx + ly * ly));
            const dx = px - (ax + lx * t), dy = py - (ay + ly * t);
            if (dx * dx + dy * dy < (w * (1 - 0.4 * t)) ** 2)
              on = true;
          }
          if (on)
            mat[r * W7 + x] = TREE3;
        }
      }
      for (let r = 1; r < H7; r++) {
        for (let x = 0; x < W7; x++) {
          const k = r * W7 + x;
          if (mat[k] !== TREE3 || mat[k - W7] !== SKY7)
            continue;
          const dx = x + 0.5 - CORE[0], dy = (r - CORE[1]) * 1.3;
          bark[k] = 0.25 + 0.75 * Math.exp(-Math.sqrt(dx * dx + dy * dy) / 18);
        }
      }
    }
    const lamps2 = [];
    for (let x = TOWN[0] - 9; x <= TOWN[0] + 9 && lamps2.length < 5; x++) {
      const r = top3[x];
      if (r >= H7 || depth[r * W7 + x] < 140 || hash11(x, 91) > 0.45)
        continue;
      if (lamps2.some(([k]) => Math.abs(k % W7 - x) < 2))
        continue;
      lamps2.push([r * W7 + x, hash11(x, 92) * 6.28, 0.7 + hash11(x, 93) * 1.4]);
    }
    const kR = new Float32Array(N4), kG = new Float32Array(N4), kB = new Float32Array(N4);
    const air = new Float32Array(N4);
    const band = new Float32Array(N4);
    for (let r = 0; r < H7; r++) {
      for (let x = 0; x < W7; x++) {
        const k = r * W7 + x;
        const y = r + 0.5;
        const v = clamp8(y / HZ2);
        let cr = 0.02 + 0.03 * v * v, cg = 0.035 + 0.045 * v * v, cb = 0.1 + 0.08 * v * v;
        const tx = x + 0.5 - TOWN[0], ty = (y - TOWN[1]) * 1.9;
        const td = Math.sqrt(tx * tx + ty * ty);
        const caravanGlow = 0.21 * Math.exp(-(((x - 316) / 39) ** 2) - ((y - HZ2) / 9) ** 2);
        const glow = Math.exp(-td / 16) * 0.4 + Math.exp(-td / 60) * 0.22 + caravanGlow;
        const cool = 1 - 0.85 * clamp8(Math.exp(-td / 22) * 1.5);
        cr = cr * cool + glow;
        cg = cg * cool + glow * 0.5;
        cb = cb * cool + glow * 0.16;
        const along = 0.72 + 0.5 * fbm5(x * 0.025 + 3, y * 0.04, 2);
        air[k] = Math.pow(smooth6(0.3, 0.94, v), 3) * (1 - 0.3 * smooth6(0.92, 1.02, v)) * 0.32 * cool * along;
        const ax = x + 0.5 - ARC[0], ay = y - ARC[1];
        const d = Math.sqrt(ax * ax + ay * ay) - ARC[2];
        const sRaw = (ARC_S[0] - Math.atan2(ay, ax)) / ARC_S[1];
        const s = clamp8(sRaw);
        const end = sRaw < 0 ? Math.exp(-((sRaw / 0.05) ** 2)) : 1;
        const laneEnd = sRaw < 0 ? Math.exp(-((sRaw / 0.11) ** 2)) : 1;
        const w = 9 + 8 * Math.pow(1 - s, 1.4);
        const lane0 = (noise7(s * 9, 3.3) - 0.5) * w * 0.5 * smooth6(0, 0.25, s);
        let b = Math.exp(-((d / w) ** 2));
        const clump = fbm5(x * 0.09, y * 0.09, 4);
        b *= 0.35 + 1.1 * smooth6(0.3, 0.75, clump);
        b *= (0.55 + 0.55 * (1 - s)) * end;
        const cx = x + 0.5 - CORE[0], cy = (y - CORE[1]) * 1.3;
        const cd = Math.sqrt(cx * cx + cy * cy);
        const core = Math.exp(-cd / 6) * 0.5 + Math.exp(-cd / 22) * 0.25;
        b += core;
        const nearCore = Math.exp(-cd / 16);
        const lane = Math.exp(-(((d - lane0) / (w * 0.12)) ** 2)) * mix6((0.55 + 0.6 * fbm5(x * 0.12, y * 0.12, 3)) * (0.55 + 0.45 * (1 - s)), 1, nearCore) * laneEnd;
        const fil = smooth6(0.58, 0.78, fbm5(x * 0.16 + 9, y * 0.16, 3)) * 0.6;
        b *= clamp8(1 - mix6(0.92, 0.97, nearCore) * lane) * (1 - fil * Math.exp(-((d / (w * 1.3)) ** 2)));
        band[k] = Math.exp(-((d / (w * 1.2)) ** 2)) * end + core;
        const warm = clamp8(Math.exp(-cd / 26) * 1.2 + (1 - s) * 0.25);
        cr += b * mix6(0.62, 1, warm) * 0.75;
        cg += b * mix6(0.68, 0.9, warm) * 0.75;
        cb += b * mix6(0.95, 0.74, warm) * 0.75;
        kR[k] = cr;
        kG[k] = cg;
        kB[k] = cb;
      }
    }
    const dith = new Float32Array(N4);
    const floor0 = new Float32Array(N4);
    for (let r = 0; r < H7; r++) {
      for (let x = 0; x < W7; x++) {
        const k = r * W7 + x;
        const bay = BAYER5[(r & 3) * 4 + (x & 3)];
        if (mat[k] === SKY7) {
          const inb = clamp8(band[k]);
          const soft = Math.max(inb, clamp8(air[k] / 0.2));
          const rnd = (hash11(x * 3 + 1, r * 5 + 2) - 0.5) * mix6(0.6, 0.94, soft);
          dith[k] = mix6(rnd, bay, 0.5 * soft);
          floor0[k] = 0.1 * inb;
        } else {
          dith[k] = bay;
          floor0[k] = mat[k] === SAND ? 0.02 : 0;
        }
      }
    }
    const stars = [];
    for (let r = 0; r < HZ2 + 2; r++) {
      for (let x = 0; x < W7; x++) {
        const k = r * W7 + x;
        if (mat[k] !== SKY7)
          continue;
        const p = 0.015 + 0.12 * clamp8(band[k]);
        if (hash11(x * 7 + 3, r * 13 + 1) > p)
          continue;
        const m = Math.pow(hash11(x * 5 + 1, r * 3 + 7), 12);
        const bright = (0.2 + 0.95 * m) * smooth6(HZ2 + 1, HZ2 - 6, r + 0.5);
        const c = hash11(x * 11, r * 17 + 5);
        const tint2 = c < 0.2 ? [0.78, 0.86, 1] : c < 0.9 ? [1, 1, 1] : [1, 0.82, 0.6];
        stars.push([k, bright, tint2, 1.5 + hash11(x, r * 9) * 4, hash11(r, x * 3) * 6.28]);
      }
    }
    const FR = new Float32Array(N4), FG = new Float32Array(N4), FB = new Float32Array(N4);
    const floor = new Float32Array(N4);
    const AIR0 = Math.floor(HZ2 * 0.3);
    const meteor = (n) => {
      const start = n === 0 ? -0.35 : 7 * (n - 1) + 2.5 + hash11(n, 71) * 2.5;
      const x0 = n === 0 ? 279 : 30 + hash11(n, 72) * (W7 - 60);
      const y0 = n === 0 ? 4 : 4 + hash11(n, 73) * 18;
      const a = n === 0 ? 2.65 : (x0 > W7 / 2 ? 2.6 : 0.55) + (hash11(n, 75) - 0.5) * 0.4;
      return [start, x0, y0, Math.cos(a), Math.sin(a), 52 + hash11(n, 76) * 30];
    };
    const caravan = ["         ##", "   #    ## ", "  ###   #  ", " #######   ", " ######    "];
    const stride = [[" #    #    ", "  #   #    "], ["  #  #     ", " #   #     "]];
    return (t, { color } = {}) => {
      FR.set(kR);
      FG.set(kG);
      FB.set(kB);
      floor.set(floor0);
      for (let r = AIR0; r < HZ2 + 2; r++) {
        for (let x = 0; x < W7; x++) {
          const k = r * W7 + x;
          if (mat[k] !== SKY7)
            continue;
          const a = air[k] * (0.86 + 0.28 * noise7((x - t * 0.3) * 0.03, r * 0.08));
          FR[k] += a * 0.3;
          FG[k] += a * 0.5;
          FB[k] += a * 1.2;
        }
      }
      for (let k = 0; k < N4; k++) {
        const m = mat[k];
        if (m === SAND) {
          FR[k] = sR[k];
          FG[k] = sG[k];
          FB[k] = sB[k];
          const c = crest[k];
          if (c > 0) {
            const h = hash11(k, 5);
            const g = c * Math.pow(Math.max(0, Math.sin(t * (0.8 + 2.2 * h) + h * 40)), 8) * 0.5;
            FR[k] += g;
            FG[k] += g * 0.85;
            FB[k] += g * 0.7;
          }
        } else if (m === TREE3) {
          const e = bark[k];
          FR[k] = e * 0.42;
          FG[k] = e * 0.3;
          FB[k] = e * 0.2;
          floor[k] = e > 0 ? 0.1 : 0;
        }
      }
      for (const [k, b, tint2, rate, ph] of stars) {
        const tw = b > 0.35 ? 0.72 + 0.28 * Math.sin(t * rate + ph) : 0.6 + 0.4 * Math.sin(t * rate + ph);
        const s = b * tw;
        FR[k] += s * tint2[0];
        FG[k] += s * tint2[1];
        FB[k] += s * tint2[2];
        floor[k] = 0.28;
      }
      for (const [k, ph, rate] of lamps2) {
        const g = 0.42 + 0.14 * Math.sin(t * rate + ph) * Math.sin(t * rate * 2.3 + ph * 3);
        FR[k] = g;
        FG[k] = 0.85 * g;
        FB[k] = 0.66 * g;
        floor[k] = 0.12;
      }
      for (let i = 0; i < 3; i++) {
        const x0 = 291 + i * 14 + Math.floor(t * 0.62 % 90);
        if (x0 + 5 >= W7) continue;
        const foot = top3[x0 + 5] + 1;
        const step = Math.floor(t * 2 + i) % 2;
        const animal = caravan.concat(stride[step]);
        for (let j = 0; j < animal.length; j++) for (let u = 0; u < 11 && x0 + u < W7; u++) {
          if (animal[j][u] !== "#") continue;
          const k = (foot + j - 6) * W7 + x0 + u;
          FR[k] = 0.045;
          FG[k] = 0.036;
          FB[k] = 0.07;
          floor[k] = 0.02;
        }
      }
      const n = Math.floor((t - 2.5) / 7) + 1;
      for (let i = Math.max(0, n - 1); i <= n + 1; i++) {
        const [start, x0, y0, dx, dy, speed] = meteor(i);
        const age = t - start;
        if (age < 0 || age > 0.9)
          continue;
        const fadeIn = smooth6(0, 0.12, age), fadeOut = smooth6(0.9, 0.6, age);
        const hx = x0 + dx * speed * age, hy = y0 + dy * speed * age * 0.75;
        const len = Math.min(28, speed * age);
        for (let j = 0; j < len * 2; j++) {
          const f = j / (len * 2);
          const px = Math.round(hx - dx * f * len), py = Math.round(hy - dy * f * len * 0.75);
          if (px < 0 || px >= W7 || py < 0 || py >= H7)
            continue;
          const k = py * W7 + px;
          if (mat[k] !== SKY7)
            continue;
          const s = (1 - f) * fadeIn * fadeOut * 1.25;
          FR[k] = Math.max(FR[k], s * 0.9);
          FG[k] = Math.max(FG[k], s * 0.96);
          FB[k] = Math.max(FB[k], s);
          floor[k] = Math.max(floor[k], s > 0.12 ? 0.4 : 0);
        }
      }
      for (let r = 0; r < H7; r++) {
        const edge = smooth6(H7 + 1, H7 - 12, r + 0.5);
        for (let x = 0; x < W7; x++) {
          const k = r * W7 + x;
          const cr = FR[k], cg = FG[k], cbl = FB[k], fl = floor[k];
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const sky = mat[k] === SKY7;
          const level = clamp8(fl + (1 - fl) * Math.pow(peak, sky ? 0.92 : 0.75)) * edge;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + dith[k])));
          out[k] = DOTS5[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER5[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp8(cr * s), clamp8(cg * s), clamp8(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H7; r++)
        lines.push(out.slice(r * W7, (r + 1) * W7).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/storm-plains.js
  var storm_plains_exports = {};
  __export(storm_plains_exports, {
    default: () => stormPlains,
    meta: () => meta32
  });
  var meta32 = {
    name: "storm plains",
    category: "scenes",
    note: "an anvil thunderhead at dusk flickering over a wheat field",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#0b0912",
    palette: [
      // night violets, zenith to dusk
      "#0f0c20",
      "#141029",
      "#1c1638",
      "#261c4a",
      "#32235a",
      "#40306c",
      "#53407e",
      "#6a5590",
      "#8670a6",
      // dusty mauve, the shaded flank
      "#7a6288",
      "#9a7890",
      "#b98e94",
      // peach and gold, the sunlit tops
      "#e6a890",
      "#f2bca8",
      "#f7d6a8",
      "#fbe8c6",
      // amber afterglow
      "#f8b070",
      "#e88a4c",
      "#c8643a",
      "#9a4630",
      "#6a3226",
      // wheat, gold to umber
      "#f0c868",
      "#d8a447",
      "#b7843a",
      "#8c6230",
      "#5e4226",
      "#3a2a1c",
      "#261c14",
      // rain and slate
      "#181a2c",
      "#2a3048",
      "#3a4260",
      "#4f5878",
      "#6a7392",
      "#8890ae",
      "#a2aabd",
      "#5d5878",
      "#7c7598",
      // lightning
      "#a6a2c8",
      "#d6d2fa",
      "#f4f2ff",
      // lamplight
      "#ffe08a",
      "#ffb84a"
    ]
  };
  var W8 = meta32.cols;
  var H8 = meta32.rows;
  var OFFSET = 80;
  var HZ3 = 64;
  var SUN3 = [30, 70];
  var BASE3 = 45;
  var DOTS6 = " \xB7\u2022\u25CF";
  var COVER6 = [0, 0.3, 0.6, 1];
  var BAYER6 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SKY2 = 0;
  var PLAIN = 1;
  var FIELD = 2;
  var ROAD = 3;
  var HOUSE = 4;
  var ROOF2 = 5;
  var PANE2 = 6;
  var TREE = 7;
  var PUMP = 8;
  var BELT = 9;
  var BARN = 10;
  var TIMBER = 11;
  function hash12(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise8(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash12(x0, yi), b = hash12(x1, yi), c = hash12(x0, yi + 1), d = hash12(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm6(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise8(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp9 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth7 = (a, b, v) => {
    const k = clamp9((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix7 = (a, b, k) => a + (b - a) * k;
  var hex7 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var dome = (dx, dy, r) => {
    const q = 1 - dx * dx - dy * dy;
    return q > 0 ? r * Math.sqrt(q) : 0;
  };
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const k = clamp9(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
    const ex = px - ax - dx * k, ey = py - ay - dy * k;
    return Math.sqrt(ex * ex + ey * ey);
  }
  function stormPlains() {
    const P5 = meta32.palette.map(hex7);
    const STALK = meta32.palette.indexOf("#8c6230");
    const N4 = W8 * H8;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const towerC = (y) => 138 + (BASE3 - y) * 0.14;
    const towerHW = (y) => 23 - (BASE3 - y) * 0.08;
    const anvilTop = (x) => 7.5 + 2.5 * smooth7(150, 210, x) + 3 * smooth7(112, 58, x);
    const anvilBot = (x) => 21 - 9 * smooth7(124, 62, x) - 7 * smooth7(152, 210, x);
    const puffs = [];
    let seed = 1;
    const rnd = () => hash12(seed++, 911);
    for (let y = BASE3 - 4.5; y > 14; y -= 4.4) {
      const cx = towerC(y), hw = towerHW(y);
      const n = Math.max(2, Math.round(hw * 2 / 11));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n * 2 - 1;
        const rr = 7 + rnd() * 4;
        puffs.push([cx + u * (hw - rr * 0.55) + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 2, rr, 4 * Math.sqrt(1 - u * u * 0.85), 1]);
      }
    }
    puffs.push([141, 8.5, 9, 2, 0], [133, 9.5, 6, 1, 0], [149, 10, 6, 1, 0]);
    for (const [cx, top3, w] of [
      [104, 27, 9],
      [89, 34, 6.5],
      [77, 40.5, 3.8]
    ]) {
      for (let y = BASE3 - w * 0.4; y > top3 + w * 0.6; y -= w * 0.75)
        puffs.push([cx + (rnd() - 0.5) * w * 0.6, y, w * (0.75 + rnd() * 0.2), 1, 1]);
      puffs.push([cx - w * 0.35, top3 + w * 0.75, w * 0.62, 1, 1], [cx + w * 0.3, top3 + w * 0.6, w * 0.7, 1.5, 1], [cx, top3 + w * 0.45, w * 0.55, 2, 1]);
    }
    for (let x = 66; x < 126; x += 3.2 + rnd() * 1.6)
      puffs.push([x, BASE3 - 1.8 - rnd() * 1.2, 3 + rnd() * 1.6 + 1.6 * smooth7(70, 110, x), 0.4, 1]);
    const SX3 = W8 + 4, SY3 = BASE3 + 8;
    const sh = new Float32Array(SX3 * SY3);
    const anv = new Float32Array(SX3 * SY3);
    const lip = new Float32Array(SX3 * SY3);
    for (let r = 0; r < SY3; r++) {
      for (let i = 0; i < SX3; i++) {
        const x = i - OFFSET - 2 + 0.5, y = r + 0.5;
        let tower = 0;
        const cut = smooth7(BASE3 + 1, BASE3 - 1.5, y + 1.2 * (noise8(x * 0.15, 3.3, 0) - 0.5));
        for (const [px, py, pr, pz, flat] of puffs) {
          const dx = (x - px) / pr, dy = (y - py) / pr;
          if (dx * dx + dy * dy >= 1)
            continue;
          const v = (pr * 0.6 + pz) * Math.sqrt(1 - dx * dx - dy * dy) * (flat ? cut : 1);
          if (v > tower)
            tower = v;
        }
        const fib = fbm6(x * 0.035, y * 0.2, 3, 0) - 0.5;
        const top3 = anvilTop(x) + 2.2 * fib, bot = anvilBot(x) - 1.5 * fib - 3 * (fbm6(x * 0.2, 7, 2, 0) - 0.5);
        const mid = (top3 + bot) / 2, half = Math.max(0.5, (bot - top3) / 2);
        let anvil = dome(0, (y - mid) / half, Math.min(5, half * 0.9)) * smooth7(58, 72, x + 6 * fib);
        const onTop = anvil > 0 ? smooth7(top3 + 3.2, top3 + 0.6, y) : 0;
        if (x > 66 && x < 128 && y > bot - 2 && y < bot + 5) {
          const row = Math.floor((x - 66) / 5.2);
          const off = row * 5.2 + 66 + 2.6 + (hash12(row, 3) - 0.5) * 1.2;
          const py = bot + 0.6 + hash12(row, 4) * 1.2;
          anvil = Math.max(anvil, dome((x - off) / 2.7, (y - py) / 2.3, 2.2) * smooth7(64, 76, x) * smooth7(130, 116, x));
        }
        const solid = tower;
        let h = Math.max(solid, anvil);
        const a = anvil > solid ? smooth7(0, 2, anvil - solid) : 0;
        const billow = fbm6(x * 0.22, y * 0.24, 3, 0) - 0.5;
        const sy = y * 0.18 + 0.9 * (noise8(x * 0.04, 5.5, 0) - 0.5) + x * 0.012;
        const streaky = fbm6(x * 0.03 + 0.6 * noise8(x * 0.08, y * 0.1, 0), sy, 3, 0) - 0.5;
        h += Math.min(1, h / 2.5) * mix7(3 * billow, 2.2 * streaky, a);
        sh[r * SX3 + i] = Math.max(0, h);
        anv[r * SX3 + i] = a;
        lip[r * SX3 + i] = onTop * a;
      }
    }
    const sr = new Float32Array(N4), sg = new Float32Array(N4), sb = new Float32Array(N4);
    const mat = new Uint8Array(N4);
    const cloud = new Float32Array(N4);
    const dark = new Float32Array(N4);
    const darkSky = new Float32Array(N4);
    const floorOf = new Float32Array(N4);
    const jit = new Float32Array(N4);
    for (let k = 0; k < N4; k++)
      jit[k] = (hash12(k % W8, (k / W8 | 0) + 517) - 0.5) * ((k / W8 | 0) < HZ3 ? 0.16 : 0.06);
    const glowSun = (x, y) => {
      const dx = x - SUN3[0], dy = y - SUN3[1];
      return Math.exp(-((dx / 48) ** 2) - (dy / 10) ** 2) * 0.9 + Math.exp(-((dx / 95) ** 2) - (dy / 20) ** 2) * 0.26;
    };
    const LX = -0.72, LY = -0.3, LZ = 0.62;
    const ground2 = (x) => HZ3 + 3 - 1.2 * smooth7(20, 70, x) * smooth7(110, 70, x);
    const HX0 = 40, HX1 = 54, HW0 = 58;
    const hb = ground2(47);
    const PUMP_X = 66, PUMP_Y = hb - 15;
    const shelfTop = (x) => BASE3 - 2.4 + 1.2 * (noise8(x * 0.2, 8.1, 0) - 0.5);
    const shelfBot = (x) => BASE3 + 2.4 + 1.8 * (fbm6(x * 0.12, 8.7, 2, 0) - 0.5) - 2 * smooth7(235, 270, x) - 2 * smooth7(114, 104, x);
    const shelfOn = (x) => smooth7(103, 112, x) * smooth7(273, 245, x);
    for (let r = 0; r < H8; r++) {
      for (let col = 0; col < W8; col++) {
        const x = col - OFFSET, k = r * W8 + col;
        const y = r + 0.5;
        if (y < ground2(x)) {
          const v = y / HZ3;
          const g = glowSun(x, y);
          const east = smooth7(60, 190, x);
          const v2 = Math.pow(v, 2.2);
          const veil = 0.9 + 0.2 * fbm6(x * 0.05, y * 0.09, 3, 0);
          let cr = (0.045 + 0.2 * v2 * (1 - 0.6 * east)) * veil + 1 * g;
          let cg = (0.045 + 0.09 * v2 * (1 - 0.5 * east)) * veil + 0.56 * g;
          let cb = (0.16 + 0.13 * v2 * (1 - 0.35 * east)) * veil + 0.22 * g;
          const be = smooth7(45, 118, x);
          const band = Math.exp(-(HZ3 + 2 - y) / 11) * (1 - 0.85 * be) * (1 - 0.6 * g);
          cr += band * mix7(0.5, 0.34, be), cg += band * mix7(0.26, 0.21, be), cb += band * mix7(0.26, 0.3, be);
          const under = smooth7(98, 128, x + 8 * (noise8(y * 0.15, 4.4, 0) - 0.5)) * smooth7(BASE3 - 14, BASE3 - 1, y);
          const slot = Math.pow(smooth7(BASE3 + 1.5, HZ3 - 6, y), 0.5) * (0.85 + 0.3 * noise8(x * 0.06, 6.6, 0));
          cr = mix7(cr, mix7(0.035, 0.38, slot) * veil, under * 0.92);
          cg = mix7(cg, mix7(0.032, 0.3, slot) * veil, under * 0.92);
          cb = mix7(cb, mix7(0.075, 0.56, slot) * veil, under * 0.92);
          darkSky[k] = under;
          if (r < SY3 - 1) {
            const i = col + 2, j = r * SX3 + i;
            const h = sh[j];
            const c = smooth7(0.15, 1.6, h);
            if (c > 0) {
              const up = r > 0 ? sh[j - SX3] : 0, dn = sh[j + SX3];
              const gx = (sh[j + 1] - sh[j - 1]) / 2, gy = (dn - up) / 2;
              const nl = Math.sqrt(gx * gx + gy * gy + 1);
              const nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
              const an = anv[j];
              const lam = Math.pow(clamp9(nx * LX + ny * LY + nz * LZ), 1.5);
              const vis = 1 - 0.4 * smooth7(22, BASE3 - 4, y + 5 * (noise8(x * 0.12, 2.2, 0) - 0.5));
              const a = smooth7(8, BASE3, y);
              const near = Math.exp(-(((x - SUN3[0]) / 110) ** 2));
              const flank = smooth7(122, 108, x) * (1 - an);
              const sR = 1, sG = mix7(0.84, 0.58, a), sB = mix7(0.58, 0.45, a);
              const ej = 8 * (fbm6(y * 0.14 + x * 0.02, 21.3, 3, 0) - 0.5);
              const lee = 1 - 0.65 * smooth7(towerC(y) - 14 + ej, towerC(y) + towerHW(y) + 16 + ej, x) * (1 - an) * smooth7(anvilBot(x) - 3, anvilBot(x) + 9, y + 5 * (noise8(x * 0.15, 21, 0) - 0.5)) * (y < BASE3 ? 1 : 0);
              const sun = lam * vis * lee * (0.95 + 0.4 * near) * (1 - 0.3 * flank) * (1 - 0.2 * an);
              const sky = 0.55 + 0.45 * Math.max(0, -ny);
              const bounce = Math.max(0, ny) * (0.2 + 0.45 * near) * (1 - 0.6 * flank) * (1 - 0.5 * an);
              const occ = 1 - 0.35 * smooth7(4, 22, h) * (1 - lam);
              let kr = (0.27 * sky + sR * sun + 0.36 * bounce) * occ;
              let kg = (0.2 * sky + sG * sun + 0.16 * bounce) * occ;
              let kb = (0.45 * sky + sB * sun + 0.16 * bounce) * occ;
              const below = clamp9(ny * 2.2) * an;
              kr *= 1 - 0.42 * below, kg *= 1 - 0.46 * below, kb *= 1 - 0.3 * below;
              const rim = lip[j] * smooth7(196, 120, x) * (0.6 + 0.4 * lam);
              kr = mix7(kr, 0.98, rim * 0.75), kg = mix7(kg, 0.86, rim * 0.75), kb = mix7(kb, 0.64, rim * 0.75);
              const low = clamp9(ny * 1.6 + 0.2) * flank;
              kr = mix7(kr, 0.14, low * 0.65), kg = mix7(kg, 0.11, low * 0.65), kb = mix7(kb, 0.24, low * 0.65);
              const base = smooth7(BASE3 - 4.5, BASE3 - 0.5, y) * (1 - an) * (1 - 0.3 * near);
              kr = mix7(kr, 0.03, base * 0.9), kg = mix7(kg, 0.026, base * 0.9), kb = mix7(kb, 0.06, base * 0.9);
              cr = mix7(cr, kr, c), cg = mix7(cg, kg, c), cb = mix7(cb, kb, c);
              cloud[k] = c;
              dark[k] = base * c;
            }
          }
          const on = shelfOn(x);
          if (on > 0 && y > BASE3 - 5 && y < BASE3 + 5) {
            const st = shelfTop(x), sbt = shelfBot(x);
            const s = smooth7(st - 1, st + 0.6, y) * smooth7(sbt + 0.6, sbt - 0.8, y) * on;
            if (s > 0) {
              const n = fbm6(x * 0.15, y * 0.5, 2, 0);
              const lit = 0.55 + 0.9 * n * (0.7 + 0.6 * noise8(x * 0.05, y * 1.3, 0)) + 0.9 * smooth7(sbt - 1.6, sbt - 0.2, y);
              cr = mix7(cr, 0.06 * lit, s), cg = mix7(cg, 0.056 * lit, s), cb = mix7(cb, 0.12 * lit, s);
              cloud[k] = Math.max(cloud[k], s);
              dark[k] = Math.max(dark[k], s);
            }
          }
          sr[k] = cr, sg[k] = cg, sb[k] = cb;
          mat[k] = SKY2;
          floorOf[k] = 0.06 - 0.06 * Math.max(darkSky[k], dark[k]);
        } else {
          const g = glowSun(x, HZ3 + 1) * Math.exp(-(y - HZ3) / 3.2);
          mat[k] = y < HZ3 + 4 ? PLAIN : FIELD;
          sr[k] = 0.06 + 0.55 * g, sg[k] = 0.045 + 0.3 * g, sb[k] = 0.08 + 0.1 * g;
          floorOf[k] = 0.06;
        }
        const belt = HZ3 + 2 - (1.5 + 2.2 * fbm6(x * 0.3, 2, 2, 0)) * smooth7(140, 150, x) * smooth7(196, 186, x);
        const belt2 = HZ3 + 2 - (1 + 1.8 * fbm6(x * 0.35, 9, 2, 0)) * smooth7(0, 4, x) * smooth7(18, 10, x);
        if (y >= Math.min(belt, belt2) && y < HZ3 + 3)
          mat[k] = BELT;
        const tx = (x + 0.5 - 31) / 8.5, ty = (y - (hb - 10)) / 7;
        const crown = tx * tx + ty * ty < 1 + 0.35 * (fbm6(x * 0.4, y * 0.4, 2, 0) - 0.5);
        if (crown || Math.abs(x + 0.5 - 31.5) < 1 && y > hb - 6 && y < hb + 1)
          mat[k] = TREE;
        if (x >= HX0 && x <= HX1 && y >= HW0 && y < hb + 1)
          mat[k] = HOUSE;
        if (y >= HW0 - 7 && y < HW0 && Math.abs(x + 0.5 - 47.5) <= 8.6 - (HW0 - y) * 1.15)
          mat[k] = ROOF2;
        if (x >= 50 && x <= 51 && y >= HW0 - 8 && y < HW0 - 3)
          mat[k] = ROOF2;
        if (x >= 36 && x < HX0 && y >= hb - 4 && y < hb - 3)
          mat[k] = ROOF2;
        if (x === 36 && y >= hb - 3 && y < hb)
          mat[k] = HOUSE;
        if (x >= 49 && x <= 51 && y >= HW0 + 2 && y < HW0 + 5)
          mat[k] = PANE2;
        if (x >= 43 && x <= 44 && y >= HW0 + 2 && y < HW0 + 4)
          mat[k] = PANE2;
        const bx = x - 242;
        if (r < ground2(x)) {
          if (Math.abs(bx) <= 11 && r >= 54)
            mat[k] = BARN;
          if (Math.abs(bx) <= 13 && r >= 46 + Math.abs(bx) * 0.65 && r <= 55)
            mat[k] = ROOF2;
          if (Math.abs(bx) <= 1 && r >= 51 && r <= 52)
            mat[k] = PANE2;
          if (Math.abs(bx) <= 4 && r >= 58)
            mat[k] = Math.abs(bx) === 4 || Math.abs(bx) === Math.abs(r - 62) ? TIMBER : HOUSE;
          if (bx >= 12 && bx <= 21 && r >= 50 - Math.sqrt(25 - (bx - 16.5) ** 2))
            mat[k] = r < 50 || r === 51 || r === 57 ? ROOF2 : bx < 15 ? TIMBER : PUMP;
        }
        const run = x < 18 ? 18 - x : x - 164;
        if (run >= 0) {
          const section = Math.floor(Math.sqrt(1 + run / 5));
          const start = 5 * (section * section - 1);
          const u = (run - start) / (10 * section + 5);
          const foot = Math.floor(67 + run * 0.064);
          const pole = Math.round(59 - run * 0.14);
          if (run === start && r <= foot && r >= pole || (run - start <= 2 || u > 0.94) && r === pole + 2 || r === pole + 2 + Math.floor(9 * u * (1 - u))) mat[k] = PUMP;
          if (run % 10 === 0 && r >= foot - 4 && r <= foot || r === foot - 3 || r === foot - 1) mat[k] = TIMBER;
        }
        const py = y - PUMP_Y;
        if (py > 2 && y < hb + 0.5) {
          const half = 0.4 + py * 0.11;
          const dx = x + 0.5 - PUMP_X;
          if (Math.abs(Math.abs(dx) - half) < 0.55)
            mat[k] = PUMP;
          if (Math.abs(dx) < half && (py | 0) % 4 === 0)
            mat[k] = PUMP;
        }
      }
    }
    const roadC = (p) => 57 + 62 * Math.pow(p, 1.25);
    const roadW = (p) => 0.6 + 12 * p;
    for (let r = HZ3 + 3; r < H8; r++) {
      const p = (r + 0.5 - HZ3) / (H8 - HZ3);
      for (let col = 0; col < W8; col++) {
        const x = col - OFFSET, k = r * W8 + col;
        if (mat[k] !== FIELD)
          continue;
        if (Math.abs(x + 0.5 - roadC(p)) < roadW(p) + 0.6 * (noise8(x * 0.3, r * 0.3, 0) - 0.5))
          mat[k] = ROAD;
      }
    }
    const VX2 = 57;
    const TW2 = 512;
    const wheat = new Float32Array(H8 * TW2);
    const persp = new Float32Array(N4);
    for (let r = HZ3; r < H8; r++) {
      const p = (r + 0.5 - HZ3) / (H8 - HZ3);
      for (let u = 0; u < TW2; u++)
        wheat[r * TW2 + u] = fbm6(u * 0.55, r * (0.5 - 0.42 * p), 3, TW2 * 0.55);
      for (let x = 0; x < W8; x++)
        persp[r * W8 + x] = (x - OFFSET + 0.5 - VX2) * 24 / (r + 2 - HZ3) + 256;
    }
    const fieldLight = new Float32Array(N4);
    for (let r = HZ3; r < H8; r++) {
      const y = r + 0.5;
      const p = (y - HZ3) / (H8 - HZ3);
      for (let x = 0; x < W8; x++) {
        const sunW = Math.exp(-(((x - OFFSET - SUN3[0]) / 100) ** 2));
        const east = smooth7(80, 130, x - OFFSET + 10 * p);
        const fore = 1 - 0.6 * smooth7(H8 - 22, H8 - 2, y);
        fieldLight[r * W8 + x] = (0.72 + 0.45 * sunW) * (1 - 0.35 * east) * fore;
      }
    }
    const GW2 = 512;
    const gust = new Float32Array(GW2 * (H8 - HZ3));
    for (let r = HZ3; r < H8; r++)
      for (let u = 0; u < GW2; u++)
        gust[(r - HZ3) * GW2 + u] = smooth7(0.4, 0.7, fbm6(u * 0.025, r * 0.16, 3, GW2 * 0.025));
    const CW4 = 400;
    const streak = new Float32Array(CW4 * HZ3);
    for (let r = 0; r < HZ3; r++)
      for (let u = 0; u < CW4; u++) {
        const n = fbm6(u * 0.02, r * 0.2, 4, CW4 * 0.02);
        streak[r * CW4 + u] = smooth7(0.64, 0.8, n) * smooth7(40, 46, r) * smooth7(HZ3 - 3, 52, r);
      }
    const stars = [];
    for (let r = 0; r < 28; r++)
      for (let x = 0; x < OFFSET + 100; x++)
        if (hash12(x, r * 5 + 3) > 0.986 && cloud[r * W8 + x] < 0.05)
          stars.push([r * W8 + x, hash12(x, r) * 6.28, 1 + hash12(r, x) * 2.5, 0.85 * (1 - r / 28) * (1 - x / (130 + OFFSET))]);
    const star = new Float32Array(N4);
    const ears = [];
    for (let x = 2; x < W8; x += 5 + hash12(x | 0, 60) * 4)
      ears.push([x, 8 + hash12(x * 3, 61) * 12, hash12(x * 7, 62) * 6.28, hash12(x * 5, 63) * 6, 5 + (hash12(x, 64) > 0.5 ? 1 : 0)]);
    const ear = new Float32Array(N4);
    const touched = [];
    const RW = 256;
    const shafts = new Float32Array(RW);
    for (let u = 0; u < RW; u++)
      shafts[u] = smooth7(0.47, 0.57, fbm6(u * 0.09375, 0.5, 2, 24));
    const colPhase = new Float32Array(W8), colSpeed = new Float32Array(W8);
    for (let x = 0; x < W8; x++)
      colPhase[x] = hash12(x, 77) * 40, colSpeed[x] = 22 + hash12(x, 78) * 14;
    const rainTop = new Float32Array(W8), rainOn = new Float32Array(W8);
    for (let x = 0; x < W8; x++)
      rainTop[x] = shelfBot(x - OFFSET) - 1.5, rainOn[x] = smooth7(106, 118, x - OFFSET) * smooth7(273, 242, x - OFFSET);
    const PERIOD5 = 3.1;
    const bolts = [];
    for (let i = 0; i < 4; i++) {
      const segs = [];
      const walk = (x, y, len, lean, depth) => {
        for (let s = 0; s < len && y < HZ3 + 2; s++) {
          const nx = x + (hash12(i * 97 + s, depth * 13 + 41) - 0.5) * 3.2 + lean;
          const ny = y + 0.9 + hash12(i * 31 + s, depth + 42) * 1.3;
          segs.push([x, y, nx, ny, depth]);
          if (depth === 0 && hash12(i * 7 + s, 43) > 0.84)
            walk(nx, ny, 3 + hash12(s, i) * 5, (hash12(s, i + 9) - 0.5) * 2.4, 1);
          x = nx, y = ny;
        }
      };
      walk(122 + hash12(i, 40) * 34, BASE3 - 4, 40, (hash12(i, 44) - 0.5) * 0.8, 0);
      const field = new Float32Array(N4).fill(99);
      for (let r = 25; r < HZ3 + 4; r++)
        for (let x2 = 80; x2 < W8 - OFFSET; x2++) {
          let m = 99;
          for (const [ax, ay, bx, by, dep] of segs) {
            if (Math.abs(x2 - ax) > 14 && Math.abs(x2 - bx) > 14)
              continue;
            const d = segDist(x2 + 0.5, r + 0.5, ax, ay, bx, by) + dep * 0.5;
            if (d < m)
              m = d;
          }
          field[r * W8 + x2 + OFFSET] = m;
        }
      bolts.push({ x: segs[0][0], field });
    }
    const flashAt = (t) => {
      const n = Math.floor(t / PERIOD5);
      if (n > 0 && hash12(n, 50) < 0.25)
        return null;
      const start = n === 0 ? -0.08 : n * PERIOD5 + 0.2 + hash12(n, 51) * 1.6;
      const l = t - start;
      if (l < 0 || l > 0.9)
        return null;
      let I = 0;
      const strikes = [0, 0.09 + hash12(n, 52) * 0.06, 0.32 + hash12(n, 53) * 0.2];
      for (let j = 0; j < 3; j++)
        if (l >= strikes[j])
          I += Math.exp(-(l - strikes[j]) / (j === 0 ? 0.09 : 0.06)) * (j === 0 ? 1 : 0.7 - j * 0.15);
      const bolt = n === 0 || hash12(n, 54) > 0.55 ? bolts[n % 4] : null;
      const cx = bolt ? bolt.x : 115 + hash12(n, 55) * 45;
      const cy = bolt ? BASE3 - 8 : 14 + hash12(n, 56) * 24;
      return { I: Math.min(1.3, I), bolt, cx, cy, boltOn: bolt && l < 0.5 ? Math.min(1, I * 1.4) : 0, inside: 0 };
    };
    const FL = 1.6;
    const flickerAt = (t) => {
      const n0 = Math.floor(t / FL);
      for (let n = n0; n >= n0 - 1 && n >= 0; n--) {
        const l = t - (n * FL + 0.35 + hash12(n, 70) * 0.75);
        if (l < 0 || l > 0.6)
          continue;
        let I = 0;
        const pulses = [0, 0.08 + hash12(n, 71) * 0.1, 0.26 + hash12(n, 72) * 0.18];
        for (let j = 0; j < 3; j++)
          if (l >= pulses[j])
            I += Math.exp(-(l - pulses[j]) / 0.07) * (j === 1 ? 0.7 : j === 2 ? 0.45 : 1);
        return { I: Math.min(1, I) * (0.25 + 0.2 * hash12(n, 73)), bolt: null, cx: 120 + hash12(n, 74) * 38, cy: 15 + hash12(n, 75) * 25, boltOn: 0, inside: 1 };
      }
      return null;
    };
    return (t, { color } = {}) => {
      let f = flashAt(t);
      const fl = flickerAt(t);
      if (fl && (!f || f.I < fl.I))
        f = fl;
      const I = f ? f.I : 0;
      const inside = f ? f.inside : 0;
      const drift = t * 1.2;
      const shaftOff = t * 0.9;
      const gOff = t * 9;
      for (const [k, ph, sp, a] of stars)
        star[k] = a * (0.55 + 0.45 * Math.sin(t * sp + ph));
      for (const k of touched)
        ear[k] = 0;
      touched.length = 0;
      for (const [ex, eh, ph, foot, hl] of ears) {
        const gu = gust[(H8 - 1 - HZ3) * GW2 + (((ex | 0) - Math.floor(gOff * 1.5)) % GW2 + GW2) % GW2];
        const lean = 0.7 + 0.7 * Math.sin(t * 1.7 + ph) + 1.8 * gu;
        const tall = eh + hl;
        for (let i = 0; i < tall; i++) {
          const y = Math.round(H8 + foot - i);
          if (y >= H8)
            continue;
          const q = i / tall;
          const x = Math.round(ex + lean * q * q);
          if (x < 0 || x + 1 >= W8)
            continue;
          const k = y * W8 + x;
          if (i < eh) {
            if (ear[k] === 0)
              ear[k] = -1, touched.push(k);
          } else {
            const j = i - eh;
            const tip = j === hl - 1;
            const v = tip ? 0.55 : j === 0 ? 0.7 : 1 - 0.18 * (j & 1);
            if (v > ear[k])
              ear[k] = v, touched.push(k);
            if (!tip && j > 0 && v * 0.82 > ear[k + 1])
              ear[k + 1] = v * 0.82, touched.push(k + 1);
            if (tip && y > 0) {
              const a = k - W8 + (lean > 0.5 ? 1 : 0);
              if (ear[a] < 0.3)
                ear[a] = 0.3, touched.push(a);
            }
          }
        }
      }
      for (let r = 0; r < H8; r++) {
        const y = r + 0.5;
        const p = (y - HZ3) / (H8 - HZ3);
        for (let column = 0; column < W8; column++) {
          const x = column - OFFSET, k = r * W8 + column;
          const m = mat[k];
          let cr = sr[k], cg = sg[k], cb = sb[k];
          let floor = floorOf[k], fade = 1, rain = 0;
          if (m === SKY2) {
            const c = cloud[k];
            if (c < 0.98 && r < HZ3) {
              const sx = column + drift, ix = Math.floor(sx), fx = sx - ix;
              const s0 = streak[r * CW4 + ix % CW4], s1 = streak[r * CW4 + (ix + 1) % CW4];
              const s = (s0 + (s1 - s0) * fx) * (1 - c) * smooth7(105, 55, x) * 0.75;
              if (s > 5e-3) {
                const sun = Math.exp(-(((x - SUN3[0]) / 80) ** 2));
                cr = mix7(cr, 0.5 + 0.5 * sun, s);
                cg = mix7(cg, 0.24 + 0.36 * sun, s);
                cb = mix7(cb, 0.34 + 0.06 * sun, s);
              }
              if (star[k]) {
                const v = star[k] * (1 - c);
                cr = Math.max(cr, v * 0.9), cg = Math.max(cg, v * 0.88), cb = Math.max(cb, v);
              }
            }
            const on = rainOn[column];
            if (on > 0 && y > rainTop[column]) {
              const u = x + (y - BASE3) * 0.42 - shaftOff;
              const ui = (Math.floor(u) % RW + RW) % RW;
              const env = shafts[ui] * on * smooth7(rainTop[column], rainTop[column] + 3, y) * (1 - c * 0.7);
              if (env > 0.01) {
                const col = Math.floor(column + (y - BASE3) * 0.42) % W8;
                const fall = (y * 0.4 - t * colSpeed[col] * 0.1 + colPhase[col] + 1e3) % 4;
                const lit = fall < 1.4 ? 1 : 0;
                rain = env;
                cr = mix7(cr, 0.06 + 0.07 * lit, env * 0.88);
                cg = mix7(cg, 0.065 + 0.075 * lit, env * 0.88);
                cb = mix7(cb, 0.12 + 0.1 * lit, env * 0.88);
              }
            }
          } else if (m === FIELD || m === PLAIN) {
            const gi = (r - HZ3) * GW2 + ((x - Math.floor(gOff * (0.5 + p))) % GW2 + GW2) % GW2;
            const gu = gust[gi];
            const g = sr[k] - 0.06;
            if (m === FIELD) {
              const sway = 0.5 * Math.sin(t * 2.1 + x * 0.05 + r * 0.17) + 2.2 * gu;
              const u = persp[k] + sway;
              const ui = Math.floor(u), uf = u - ui;
              const a0 = wheat[r * TW2 + (ui & 511)], a1 = wheat[r * TW2 + (ui + 1 & 511)];
              const tex = a0 + (a1 - a0) * uf;
              const v = clamp9(0.55 + (tex - 0.5) * (0.9 + 1.4 * p));
              const L3 = (v * 0.7 + 0.4 * gu) * fieldLight[k];
              cr = 0.04 + 0.7 * L3 + 0.9 * g;
              cg = 0.03 + 0.48 * L3 + 0.48 * g;
              cb = 0.035 + 0.18 * L3 + 0.12 * g;
              fade = smooth7(H8 + 10, H8 - 8, y);
            } else {
              const v = 0.75 + 0.45 * gu;
              cr *= v, cg *= v, cb *= v;
            }
            floor = 0.05;
          } else if (m === ROAD) {
            const sun = 0.5 + 0.5 * Math.exp(-(((x - SUN3[0]) / 110) ** 2));
            const rut = Math.abs(Math.abs(x + 0.5 - roadC(p)) - roadW(p) * 0.45) < 0.4 + p * 0.8 ? 0.6 : 1;
            const L3 = (0.6 + 0.3 * noise8(x * 0.5, r * 0.5, 0)) * sun * rut * (1 - 0.65 * p);
            cr = 0.08 + 0.42 * L3, cg = 0.06 + 0.3 * L3, cb = 0.07 + 0.26 * L3;
            fade = smooth7(H8 + 10, H8 - 8, y);
            floor = 0.05;
          } else if (m === BELT) {
            const h = smooth7(130, 190, x);
            cr = mix7(0.07, 0.1, h), cg = mix7(0.05, 0.1, h), cb = mix7(0.1, 0.17, h);
            floor = 0.06;
          } else if (m === TREE) {
            const rim = noise8(x * 0.6, y * 0.6, 0);
            cr = 0.06 + 0.06 * rim, cg = 0.04 + 0.03 * rim, cb = 0.07 + 0.04 * rim;
            floor = 0.03;
          } else if (m === BARN || m === TIMBER) {
            const grain = 0.7 + 0.3 * hash12(x, r);
            const v = m === TIMBER ? 0.32 : x % 3 ? 0.19 : 0.13;
            cr = v * grain, cg = v * 0.55 * grain, cb = 0.105 + v * 0.17;
            floor = 0.09;
          } else if (m === HOUSE || m === PUMP) {
            const rim = m === HOUSE && x === HX0 ? 0.18 : 0;
            cr = 0.07 + rim, cg = 0.05 + rim * 0.55, cb = 0.09 + rim * 0.3;
            floor = 0.03;
          } else if (m === ROOF2) {
            cr = 0.1, cg = 0.06, cb = 0.1;
            floor = 0.03;
          } else if (m === PANE2) {
            const g = 0.88 + 0.12 * Math.sin(t * 2.3 + x) * Math.sin(t * 3.7);
            const small = x < 46 ? 0.6 : 1;
            cr = g * small, cg = 0.72 * g * small, cb = 0.3 * g * small;
            floor = 0.3;
          }
          const e = ear[k];
          if (e > 0) {
            const sunW = Math.exp(-(((x - SUN3[0]) / 120) ** 2));
            const L3 = e * (0.5 + 0.5 * sunW);
            cr = 0.95 * L3, cg = 0.68 * L3, cb = 0.3 * L3, fade = 1, floor = 0.1;
          }
          const wx = x + 0.5 - PUMP_X, wy = y - PUMP_Y;
          if (wx > -4 && wx < 7 && wy > -4 && wy < 4) {
            const wd = Math.sqrt(wx * wx + wy * wy);
            if (wd < 3.6 && wd > 0.4 && (Math.cos((Math.atan2(wy, wx) - t * 1.6) * 8) > 0.2 || wd < 1))
              cr = 0.07, cg = 0.05, cb = 0.09, floor = 0.03;
            if (wy > -1 && wy < 0.6 && wx > 2)
              cr = 0.07, cg = 0.05, cb = 0.09, floor = 0.03;
          }
          const lx = x + 0.5 - 50.5, ly = y - (HW0 + 3.5);
          if (m !== PANE2 && lx * lx + ly * ly < 200) {
            const lg = Math.exp(-Math.sqrt(lx * lx + ly * ly * 2) / 3) * 0.5;
            cr += lg, cg += lg * 0.66, cb += lg * 0.25;
          }
          if (I > 0.01) {
            const dx = x - f.cx, dy = (y - f.cy) * 1.3;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const c = m === SKY2 ? cloud[k] : 0;
            const inner = inside ? Math.exp(-dist / 14) * c * I * 2 : Math.exp(-dist / 16) * (0.3 + 0.7 * c) * I * 1.3;
            const back = m === SKY2 ? (dark[k] * 0.5 + rain * 0.8) * Math.exp(-Math.abs(dx) / 34) * I * (inside ? 0.5 : 1) : 0;
            const amb = inside ? 0 : I * (m === SKY2 ? 0.08 : 0.05);
            const lw = inner + back;
            cr += 0.75 * lw + amb * 0.8, cg += 0.72 * lw + amb * 0.8, cb += 1 * lw + amb;
            if (f.boltOn) {
              const d = f.bolt.field[k];
              if (d < 12 && (c < 0.6 || y > BASE3 - 1)) {
                const core = smooth7(1.1, 0.35, d) * f.boltOn;
                const glow = (Math.exp(-d / 2) * 0.55 + Math.exp(-d / 7) * 0.2) * f.boltOn;
                cr += core + glow * 0.75, cg += core + glow * 0.72, cb += core + glow;
              }
            }
          }
          if (e < 0) {
            out[k] = DOTS6[1];
            if (color)
              color[k] = STALK;
            continue;
          }
          const peak = Math.max(cr, cg, cb, 1e-4);
          const level = clamp9(floor + (1 - floor) * peak * 0.97 + jit[k]) * fade;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER6[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS6[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.04) / COVER6[step]) : 0;
            const s = Math.min(0.14 + 0.86 * want, 0.45 + 0.8 * level) / peak;
            color[k] = nearest(clamp9(cr * s), clamp9(cg * s), clamp9(cb * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H8; r++)
        lines.push(out.slice(r * W8, (r + 1) * W8).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/tokyo-panorama.js
  var tokyo_panorama_exports = {};
  __export(tokyo_panorama_exports, {
    default: () => tokyo,
    meta: () => meta34
  });

  // node_modules/ascii.rest/dist/pieces/tokyo-rain.js
  var meta33 = {
    name: "tokyo rain",
    category: "scenes",
    note: "a tokyo side street in the rain, neon signs shining on the wet road",
    cols: 200,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#07060d",
    palette: [
      "#100f22",
      "#17162f",
      "#201e3d",
      "#2b284e",
      "#383463",
      "#4a447a",
      "#4c4890",
      "#6a64c4",
      "#1d1520",
      "#2c1f2e",
      "#3e2b3e",
      "#553a52",
      "#6a3a74",
      "#8e4c8a",
      "#b4649c",
      "#d885ae",
      "#6e1248",
      "#a3196c",
      "#d8278c",
      "#ff47a8",
      "#ff85c6",
      "#ffc4e3",
      "#0c4656",
      "#106f80",
      "#16a0b2",
      "#28d2e2",
      "#7cecf4",
      "#ccfbfd",
      "#5e340a",
      "#93540f",
      "#cc7b16",
      "#f7a32a",
      "#ffc65e",
      "#ffe2a0",
      "#fff4d8",
      "#55100e",
      "#8a1a14",
      "#c22a1a",
      "#ee4626",
      "#ff7a4c",
      "#8ea2c4",
      "#bccbe6",
      "#e4ecfb",
      "#ffffff",
      "#2e62e0",
      "#79a2ff",
      "#20844c",
      "#43d884",
      "#e6c21e",
      "#fff07a",
      "#6a7896",
      "#9ba7c2",
      "#c9d0e2",
      "#262a36",
      "#3a3f4e",
      "#565c6c"
    ]
  };
  var W9 = 200;
  var H9 = 100;
  var VX = 100;
  var HY2 = 50;
  var F3 = 46;
  var EYE3 = 1.5;
  var HALF3 = 3.2;
  var THICK = 0.3;
  var ZF = 17;
  var EXT = 70;
  var DOTS7 = " \xB7\u2022\u25CF";
  var COVER7 = [0, 0.3, 0.6, 1];
  var BAYER7 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SKY3 = 0;
  var WALL = 1;
  var ROAD2 = 2;
  var SIGN = 3;
  var SIDE2 = 4;
  var VEND = 5;
  var POLE = 6;
  var WIRE = 7;
  var TOWER = 8;
  var GIVE = [0.25, 0.1, 0, 1, 0.5, 0.9, 0.12, 0.15, 0.2];
  var FLOOR2 = [0.12, 0.04, 0.05, 0.1, 0.06, 0.1, 0.03, 0, 0];
  var PINK = [1, 0.2, 0.62];
  var CYAN = [0.14, 0.88, 1];
  var AMBER = [1, 0.6, 0.14];
  var RED = [1, 0.16, 0.1];
  var NEON = 0;
  var PANEL = 1;
  var WHITE = 2;
  var BULBS = 3;
  var FONT2 = {
    ra: ".###. ..... ##### ....# ..##.",
    "-": "..#.. ..#.. ..#.. ..#.. ..#..",
    me: "....# .#.#. ..#.. .#.#. #....",
    n: "#.... .#..# ....# ...#. ###..",
    ka: ".#... ##### .#..# .#..# #..##",
    o: "...#. ##### ..##. .#.#. #..#.",
    ke: ".#... .#### #..#. ...#. ..#..",
    su: "####. ...#. ..#.. .#.#. #...#",
    na: "..#.. ##### ..#.. ..#.. .#...",
    tsu: "#.#.# .#..# ....# ...#. .##..",
    ku: ".#... .#### #...# ...#. .##..",
    ho: "..#.. ##### ..#.. #.#.# ..#..",
    te: "####. ..... ##### ..#.. .#...",
    ru: ".#.#. .#.#. .#.#. .#.## #..#.",
    k1: "#.### ..#.# #.### ..#.# #.###",
    k2: "##### #...# ##### #.#.. #.###",
    k3: "#.### #.#.# ###.# #.#.# ###.#",
    k4: "..#.. .#.#. ##### #.#.# #.###",
    k5: "..#.. ##### .###. #.#.# ..#.."
  };
  var SIGNS = [
    { side: -1, s: 27, hb: 2.3, w: 16, g: 2, kind: NEON, hue: PINK, text: "ra - me n", fail: 2 },
    { side: -1, s: 17.5, hb: 2.45, w: 14, g: 2, kind: PANEL, hue: AMBER, text: "k1 k2 k3" },
    { side: -1, s: 11.5, hb: 2.55, w: 9, g: 1, kind: NEON, hue: CYAN, text: "k4 k5 k1", group: 1 },
    { side: -1, s: 7.4, hb: 2.6, w: 7, g: 1, kind: WHITE, hue: RED, text: "k2 k3 k5" },
    { side: -1, s: 5, hb: 2.7, w: 4, g: 0, kind: PANEL, hue: PINK, rows: 18 },
    { side: -1, s: 5, hb: 6.6, w: 4, g: 0, kind: NEON, hue: AMBER, rows: 10 },
    { side: -1, s: 3.4, hb: 2.5, w: 3, g: 0, kind: NEON, hue: CYAN, rows: 14 },
    { side: -1, s: 2.3, hb: 2.8, w: 2, g: 0, kind: PANEL, hue: AMBER, rows: 10 },
    { side: 1, s: 24, hb: 2.55, w: 16, g: 2, kind: NEON, hue: CYAN, text: "ka ra o ke" },
    { side: 1, s: 14.5, hb: 2.5, w: 11, g: 1, kind: BULBS, hue: PINK, text: "su na tsu ku" },
    { side: 1, s: 6.6, hb: 2.6, w: 7, g: 1, kind: PANEL, hue: AMBER, text: "ho te ru" },
    { side: 1, s: 4.6, hb: 2.7, w: 4, g: 0, kind: NEON, hue: CYAN, rows: 16, group: 2 },
    { side: 1, s: 4.6, hb: 6.4, w: 4, g: 0, kind: PANEL, hue: PINK, rows: 9 },
    { side: 1, s: 3.1, hb: 2.6, w: 3, g: 0, kind: PANEL, hue: AMBER, rows: 13 },
    { side: 1, s: 2.1, hb: 2.9, w: 2, g: 0, kind: NEON, hue: PINK, rows: 10 },
    // the andon: a lit box standing on the road outside the izakaya
    { side: 1, s: 18, hb: 0.14, w: 7, g: 1, kind: WHITE, hue: RED, text: "k1 k4", edge: 2.44 }
  ];
  var LEFT = [
    [0, 2.55, 10.5, 1],
    [2.55, 4.6, 7.2, 3],
    [4.6, 7, 6.2, 2],
    [7, 10.5, 11, 3],
    [10.5, 15, 8.4, 2],
    [15, 22, 12.5, 0],
    [22, 32, 9.5, 2],
    [32, 60, 14, 0],
    [60, 1e5, 18, 0]
  ];
  var RIGHT = [
    [0, 3.2, 9.6, 4],
    [3.2, 5, 8.2, 0],
    [5, 6.4, 0, 0],
    [6.4, 9.5, 7.4, 2],
    [9.5, 14, 13.5, 3],
    [14, 20, 8, 2],
    [20, 30, 11, 0],
    [30, 1e5, 16, 0]
  ];
  var TANKS = [[-1, 5.3, 6.2, 1.7], [-1, 11.6, 12.7, 1.5], [1, 7.3, 8.1, 1.4]];
  var MASTS = [[-1, 13.8, 3], [1, 18.4, 2.4]];
  var POLES = [[2.9, 4.3, 9.4, 0.32], [-2.95, 9.6, 9.4, 0.3], [2.9, 15, 9.2, 0.28], [-2.95, 24, 9.2, 0.26]];
  var WIRES = [
    [2.9, 8.6, 4.3, -2.95, 8.9, 9.6, 0.45],
    [2.9, 8.2, 4.3, -2.95, 8.4, 9.6, 0.55],
    [2.9, 7.6, 4.3, -3.2, 5.9, 6, 0.3],
    [2.9, 9, 4.3, 2.9, 8.9, 15, 0.4],
    [2.9, 8.4, 4.3, 2.9, 8.5, 15, 0.5],
    [-2.95, 8.9, 9.6, -2.95, 8.9, 24, 0.35],
    [-2.95, 8.4, 9.6, 2.9, 8.5, 15, 0.4],
    [2.9, 8.5, 15, -2.95, 8.6, 24, 0.3],
    [2.9, 8.9, 15, 2.9, 8.8, 28, 0.3],
    [-2.95, 8.4, 24, 2.9, 8.4, 34, 0.25]
  ];
  var LANTERNS = [[26.3, 2.72, 1.88, 0], [14.8, 2.72, 1.95, 1.9]];
  var VEND_S = 16;
  function hash13(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise9(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash13(x0, yi), b = hash13(x1, yi), c = hash13(x0, yi + 1), d = hash13(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm7(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise9(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var END2 = [1, 0.7, 0.86];
  function endGlow(x, y) {
    const d = Math.hypot((x - VX) * 0.9, (y - HY2 + 2) * 1.25);
    return Math.exp(-d / 6.5) * 0.95 + Math.exp(-d / 16) * 0.26 + Math.exp(-d / 45) * 0.08;
  }
  var clamp10 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth8 = (a, b, v) => {
    const k = clamp10((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix8 = (a, b, k) => a + (b - a) * k;
  var hex8 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  function walkerShape(u, v, ph) {
    v -= 0.014 * Math.abs(Math.cos(ph));
    const R6 = 0.56, RIM3 = 1.74;
    if (v > RIM3 - 0.07) {
      const q = u / R6;
      if (q > -1 && q < 1) {
        const top3 = RIM3 + 0.4 * Math.sqrt(1 - q * q);
        const bottom3 = RIM3 - 0.05 * Math.abs(Math.cos(q * 2.5 * Math.PI));
        if (v <= top3 && v >= bottom3)
          return v > top3 - 0.06 ? 2 : 3;
      }
      if (u > -0.03 && u < 0.03 && v < RIM3 + 0.5)
        return 3;
    }
    const hy = (v - 1.6) / 0.125, hx = u / 0.1;
    if (hx * hx + hy * hy < 1)
      return 1;
    if (v >= 0.5 && v <= 1.48) {
      const hw = v > 1.36 ? 0.2 * Math.sqrt(1 - ((v - 1.36) / 0.12) ** 2) : 0.18 + 0.035 * smooth8(0.85, 0.5, v);
      if (u > -hw && u < hw)
        return 1;
    }
    if (v > 1.2 && v < RIM3 && u > 0.01 && u < 0.07)
      return 1;
    for (let i = -1; i <= 1; i += 2) {
      const lift = 0.09 * Math.max(0, Math.sin(ph + (i > 0 ? Math.PI : 0)));
      const lx = u - i * 0.075;
      if (v >= lift && v < 0.62 && lx > -0.055 && lx < 0.055)
        return 1;
    }
    return 0;
  }
  function tokyoRain() {
    const P5 = meta33.palette.map(hex8);
    const N4 = W9 * H9;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const mat = new Uint8Array(N4);
    const S4 = new Float32Array(N4);
    const ER2 = new Float32Array(N4), EG = new Float32Array(N4), EB = new Float32Array(N4);
    const AR = new Float32Array(N4), AG = new Float32Array(N4), AB = new Float32Array(N4);
    const KG = new Float32Array(N4);
    const grp = new Uint8Array(N4);
    const SR = new Float32Array(N4), SG = new Float32Array(N4), SB = new Float32Array(N4);
    const wet = new Float32Array(N4);
    const emit = (k, r, g, b) => {
      ER2[k] = r, EG[k] = g, EB[k] = b, AR[k] = 0, AG[k] = 0, AB[k] = 0;
    };
    const surface2 = (k, r, g, b, kg) => {
      ER2[k] = 0, EG[k] = 0, EB[k] = 0, AR[k] = r, AG[k] = g, AB[k] = b, KG[k] = kg;
    };
    const wallS = new Float32Array(W9), roofY = new Float32Array(W9), bareY = new Float32Array(W9), baseY = new Float32Array(W9);
    const colI = new Int8Array(W9), colH = new Float32Array(W9), tankCol = new Uint8Array(W9);
    for (let x = 0; x < W9; x++) {
      const xc = x + 0.5, side = xc < VX ? -1 : 1;
      const list = side < 0 ? LEFT : RIGHT;
      const s0 = Math.abs(xc - VX) / HALF3, z = F3 / s0;
      let i = 0;
      while (i < list.length - 1 && z >= list[i][1])
        i++;
      let s = s0, hgt = list[i][2];
      if (!hgt) {
        s = F3 / list[i][1];
        hgt = list[i + 1][2];
      }
      let extra = 0;
      for (const [ts, a, b, e] of TANKS)
        if (ts === side && z >= a && z < b)
          extra = e, tankCol[x] = 1;
      wallS[x] = s;
      baseY[x] = HY2 + EYE3 * s;
      bareY[x] = HY2 - (hgt - EYE3) * s;
      roofY[x] = HY2 - (hgt + extra - EYE3) * s;
      colI[x] = i;
      colH[x] = hgt;
    }
    for (const [ms, at, e] of MASTS) {
      const s = F3 / at, x = Math.floor(VX + ms * HALF3 * s);
      roofY[x] = Math.min(roofY[x], bareY[x] - e * s);
    }
    for (let r = 0; r < H9; r++) {
      const y = r + 0.5;
      for (let x = 0; x < W9; x++) {
        const k = r * W9 + x, xc = x + 0.5;
        const side = xc < VX ? -1 : 1;
        if (y >= baseY[x]) {
          mat[k] = ROAD2;
          const s2 = (y - HY2) / EYE3, z2 = F3 / s2, xw = (xc - VX) / s2, ax = Math.abs(xw);
          S4[k] = s2;
          let a = 0.11 + 0.07 * fbm7(xw * 2.2, z2 * 1.1, 2, 0);
          const lo = ax - 0.5 / s2, hi = ax + 0.5 / s2;
          const paint = clamp10((Math.min(hi, 2.66) - Math.max(lo, 2.52)) * s2);
          a = mix8(a, 0.75, paint);
          if (ax > 2.85)
            a = z2 % 0.55 < 0.08 ? 0.07 : 0.2;
          surface2(k, a * 0.82, a * 0.86, a, 0.6);
          ER2[k] = paint * 0.13, EG[k] = paint * 0.14, EB[k] = paint * 0.17;
          wet[k] = 0.5 + 0.5 * smooth8(0.42, 0.6, fbm7(xw * 0.9 + 3, z2 * 0.35, 3, 0));
          continue;
        }
        const tankLeg = tankCol[x] && y < bareY[x] && y > roofY[x] && (HY2 - y) / wallS[x] + EYE3 - colH[x] < 0.45 && (x & 1) === 0;
        if (y < roofY[x] || tankLeg) {
          mat[k] = SKY3;
          continue;
        }
        mat[k] = WALL;
        const s = wallS[x];
        S4[k] = s;
        const list = side < 0 ? LEFT : RIGHT;
        const i = colI[x];
        const [z0, z1, , front] = list[i];
        const h = EYE3 + (HY2 - y) / s;
        const tone = 0.75 + 0.5 * hash13(i, side + 7);
        let wr = 0.3 * tone, wg = 0.28 * tone, wb = 0.33 * tone;
        const tex = 0.8 + 0.35 * fbm7(xc * 0.6, y * 0.6, 2, 0);
        wr *= tex, wg *= tex, wb *= tex;
        if (!list[i][2]) {
          const xw = (xc - VX) / s;
          const dl = Math.hypot(xw - 3.65, (h - 2.9) * 0.8);
          if (dl < 0.1)
            emit(k, 1.2, 1, 0.7);
          else if (h > 2.95 && h < 3.05 && Math.abs(xw - 3.65) < 0.16)
            surface2(k, 0.05, 0.05, 0.06, 0.4);
          else if (Math.abs(xw - 3.36) < 0.05)
            surface2(k, 0.12, 0.12, 0.14, 0.6);
          else if (xw > 3.85 && h < 2.1)
            surface2(k, 0.06, 0.05, 0.05, 0.5);
          else {
            const pool = Math.exp(-dl / 0.9) * 0.55;
            surface2(k, wr * 0.8, wg * 0.8, wb * 0.8, 1);
            ER2[k] = pool * 0.9, EG[k] = pool * 0.62, EB[k] = pool * 0.36;
          }
          continue;
        }
        const z = F3 / s;
        if (side < 0 && i === 0) {
          const lx = VX - HALF3 * (F3 / 1.62), ly = HY2 - (2.2 - EYE3) * (F3 / 1.62);
          const dl = Math.hypot((xc - lx) / 1.4, (y - ly) / 1.1);
          if (dl < 1) {
            emit(k, 1.3, 0.95, 0.6);
            continue;
          }
          if (dl < 1.9 && y < ly - 0.6) {
            surface2(k, 0.06, 0.06, 0.07, 0.5);
            continue;
          }
        }
        if (h > 2.6) {
          const fl = Math.floor((h - 2.9) / 2.8), fh = h - 2.9 - fl * 2.8;
          const bay = Math.floor((z - z0 - 0.5) / 1.9), bz = z - z0 - 0.5 - bay * 1.9;
          if (h > 2.9 && fh > 0.55 && fh < 1.85 && bz > 0.3 && bz < 1.3 && z < z1 - 0.5 && h < colH[x] - 0.5) {
            const hh = hash13(bay * 7 + fl, side * 31 + i);
            if (hh < 0.36) {
              const v = (0.3 + 0.3 * hash13(bay, fl + 9)) * (fh % 0.17 < 0.045 ? 0.55 : 1);
              if (hh < 0.12)
                emit(k, 0.5 * v, 0.72 * v, 1 * v);
              else
                emit(k, v, 0.7 * v, 0.4 * v);
            } else
              surface2(k, 0.08, 0.09, 0.13, 0.9);
          } else if (h > 2.9 && fh < 0.14)
            surface2(k, wr * 1.25, wg * 1.25, wb * 1.25, 1);
          else
            surface2(k, wr, wg, wb, 1);
          if (side < 0 && i === 2 && z > 4.85 && z < 6.75 && h > 2.45 && h < 2.85) {
            const letter = (z - 4.85) % 0.42 > 0.1 && (z - 4.85) % 0.42 < 0.3 && h > 2.53 && h < 2.77;
            emit(k, AMBER[0] * (letter ? 0.12 : 0.9), AMBER[1] * (letter ? 0.12 : 0.9), AMBER[2] * (letter ? 0.12 : 0.9));
          }
          continue;
        }
        surface2(k, wr, wg, wb, 1);
        if (front === 1) {
          const lx = VX - HALF3 * (F3 / 1.62), ly = HY2 - (2.2 - EYE3) * (F3 / 1.62);
          const pool = Math.exp(-Math.hypot((xc - lx) * 0.7, y - ly) / 11) * 0.42;
          if (h < 2.15) {
            const rib = h % 0.11 < 0.035 ? 0.3 : 1;
            surface2(k, 0.27 * rib, 0.29 * rib, 0.35 * rib, 1);
            ER2[k] = pool * rib, EG[k] = pool * 0.72 * rib, EB[k] = pool * 0.45 * rib;
          } else
            surface2(k, 0.16, 0.16, 0.2, 1);
        } else if (front === 2) {
          const zz = z - z0;
          if (zz > 0.3 && zz < z1 - z0 - 0.3 && h > 0.1 && h < 2.15) {
            const cool = i === 4 && side < 0;
            const shelf = Math.abs(h - 0.75) < 0.05 || Math.abs(h - 1.3) < 0.05 || Math.abs(h - 1.82) < 0.05;
            const v = (zz % 1.4 < 0.07 ? 0.05 : shelf ? 0.3 : 0.62) * (0.85 + 0.3 * hash13(Math.floor(zz * 3), 5));
            if (cool)
              emit(k, 0.7 * v, 0.85 * v, 1 * v);
            else
              emit(k, v, 0.72 * v, 0.44 * v);
          }
        } else if (front === 3) {
          const zz = z - z0;
          if (zz > 0.35 && zz < 1.15) {
            if (h < 2)
              surface2(k, 0.07, 0.05, 0.04, 0.8);
            else if (h < 2.22)
              emit(k, 0.55, 0.38, 0.2);
          } else if (zz > 1.5 && zz < 2.5 && h > 1 && h < 1.9) {
            const lattice = zz % 0.12 < 0.03 || (h - 1) % 0.18 < 0.035;
            if (lattice)
              surface2(k, 0.06, 0.04, 0.03, 0.6);
            else
              emit(k, 0.5, 0.36, 0.2);
          }
        } else if (front === 4) {
          surface2(k, 0.3, 0.19, 0.12, 1);
          if (z > 2.35 && z < 3 && h < 2.05) {
            if (h > 1.42) {
              const slit = (z - 2.35) % 0.217 < 0.028;
              const crest = ((z - 2.675) / 0.09) ** 2 + ((h - 1.76) / 0.13) ** 2 < 1 && ((z - 2.675) / 0.09) ** 2 + ((h - 1.76) / 0.13) ** 2 > 0.35;
              if (slit)
                emit(k, 0.8, 0.5, 0.22);
              else if (crest)
                emit(k, 0.75, 0.74, 0.72);
              else
                emit(k, 0.09, 0.1, 0.3);
            } else {
              let v = (Math.abs(h - 0.95) < 0.06 ? 0.35 : 0.5 + 0.35 * smooth8(0.2, 1.4, h)) * (h < 0.3 ? 0.6 : 1);
              for (const pz of [2.52, 2.83]) {
                const head = ((z - pz) / 0.075) ** 2 + ((h - 1.3) / 0.1) ** 2 < 1;
                const back = h > 0.9 && h < 1.22 && Math.abs(z - pz) < 0.1 + 0.05 * smooth8(1.2, 0.95, h);
                if (head || back)
                  v = 0.07;
              }
              emit(k, v, 0.6 * v, 0.28 * v);
            }
          } else if (z > 1.5 && z < 1.85 && h > 1.05 && h < 1.8) {
            const lattice = z % 0.11 < 0.03 || (h - 1.05) % 0.19 < 0.04;
            if (lattice)
              surface2(k, 0.12, 0.07, 0.04, 0.6);
            else
              emit(k, 0.6, 0.38, 0.18);
          }
        }
      }
    }
    for (let k = 0; k < N4; k++) {
      const x = k % W9, y = Math.floor(k / W9) + 0.5;
      const v = clamp10(y / HY2);
      const glow2 = endGlow(x + 0.5, y);
      SR[k] = 0.11 + 0.16 * v ** 1.6 + glow2 * END2[0];
      SG[k] = 0.08 + 0.08 * v ** 1.6 + glow2 * END2[1];
      SB[k] = 0.24 + 0.16 * v ** 1.6 + glow2 * END2[2];
    }
    const towerTop = 15;
    for (let r = 8; r < 38; r++) {
      for (let x = 96; x <= 103; x++) {
        const k = r * W9 + x;
        if (mat[k] !== SKY3)
          continue;
        const spire = x === 99 || x === 100;
        if (r < towerTop && !(spire && r >= 9))
          continue;
        mat[k] = TOWER;
        S4[k] = 0.05;
        if (r < towerTop)
          emit(k, 0.015, 0.012, 0.025);
        else if (r < towerTop + 2)
          emit(k, 0.42, 0.36, 0.5);
        else {
          const lit = (x & 1) === 0 && (r & 1) === 1 && hash13(x, r + 5) < 0.45;
          emit(k, lit ? 0.32 : 0.015, lit ? 0.24 : 0.012, lit ? 0.18 : 0.025);
        }
      }
    }
    for (let p = 0; p < POLES.length; p++) {
      const [px, pz, top3, thick] = POLES[p];
      const s = F3 / pz, xc = VX + px * s, hw = thick / 2 * s;
      const yt = HY2 - (top3 - EYE3) * s, yb = HY2 + EYE3 * s;
      const arm = top3 - 0.45;
      for (let r = Math.max(0, Math.floor(yt - 3)); r < Math.min(H9, Math.ceil(yb)); r++) {
        const y = r + 0.5, h = EYE3 + (HY2 - y) / s;
        for (let x = Math.max(0, Math.floor(xc - 0.9 * s)); x < Math.min(W9, Math.ceil(xc + 0.9 * s)); x++) {
          const k = r * W9 + x;
          if (S4[k] >= s)
            continue;
          let cov = 0;
          if (h <= top3 && h >= 0)
            cov = clamp10(Math.min(x + 1, xc + hw) - Math.max(x, xc - hw));
          const onArm = Math.abs(h - arm) < Math.max(0.06, 0.5 / s) && Math.abs(x + 0.5 - xc) < 0.65 * s;
          const can = p === 1 && h > 6.4 && h < 7.5 && x + 0.5 - xc > 0 && x + 0.5 - xc < 0.45 * s;
          if (onArm || can)
            cov = Math.max(cov, can ? 1 : clamp10(0.12 * s));
          if (cov < 0.05)
            continue;
          let cr = 0.36, cg = 0.36, cb = 0.4;
          if (p === 0) {
            const u = (x + 0.5 - xc) / hw;
            const round = 0.55 + 0.45 * Math.sqrt(clamp10(1 - u * u));
            cr *= round, cg *= round, cb *= round;
            if (h > 0.25 && h < 1.8) {
              const stripe = (h * 4.5 + u * 0.35) % 1 < 0.5;
              if (stripe)
                cr = 0.9, cg = 0.72, cb = 0.08;
              else
                cr = 0.05, cg = 0.05, cb = 0.05;
            } else if (h > 1.95 && h < 2.35 && Math.abs(u) < 0.85) {
              const dot = (x + r) % 2 === 0 && h > 2.03 && h < 2.27;
              if (dot)
                cr = 0.85, cg = 0.88, cb = 0.95;
              else
                cr = 0.12, cg = 0.25, cb = 0.75;
            }
          } else if (can)
            cr = 0.4, cg = 0.42, cb = 0.46;
          else
            cr = 0.12, cg = 0.12, cb = 0.15;
          AR[k] = mix8(AR[k], cr, cov), AG[k] = mix8(AG[k], cg, cov), AB[k] = mix8(AB[k], cb, cov);
          ER2[k] *= 1 - cov, EG[k] *= 1 - cov, EB[k] *= 1 - cov;
          KG[k] = mix8(KG[k], 1, cov);
          if (cov > 0.5)
            mat[k] = POLE, S4[k] = s;
        }
      }
    }
    for (const [ax, ah, az, bx, bh, bz, sag] of WIRES) {
      let px = 0, py = 0, ps = 0;
      for (let i = 0; i <= 120; i++) {
        const q = i / 120;
        const wx = mix8(ax, bx, q), wz = mix8(az, bz, q), wh = mix8(ah, bh, q) - sag * 4 * q * (1 - q);
        const s = F3 / wz, sx = VX + wx * s, sy = HY2 - (wh - EYE3) * s;
        if (i > 0) {
          const minx = Math.max(0, Math.floor(Math.min(px, sx) - 1)), maxx = Math.min(W9 - 1, Math.ceil(Math.max(px, sx) + 1));
          const miny = Math.max(0, Math.floor(Math.min(py, sy) - 1)), maxy = Math.min(H9 - 1, Math.ceil(Math.max(py, sy) + 1));
          const dx = sx - px, dy = sy - py, len2 = dx * dx + dy * dy || 1e-6;
          for (let r = miny; r <= maxy; r++) {
            for (let x = minx; x <= maxx; x++) {
              const k = r * W9 + x;
              const kk = clamp10(((x + 0.5 - px) * dx + (r + 0.5 - py) * dy) / len2);
              const ex = px + dx * kk - x - 0.5, ey = py + dy * kk - r - 0.5;
              const cov = clamp10(1.15 - Math.sqrt(ex * ex + ey * ey) * 1.5) * 0.9;
              const s2 = mix8(ps, s, kk);
              if (cov < 0.05 || S4[k] >= s2)
                continue;
              AR[k] = mix8(AR[k], 0.05, cov), AG[k] = mix8(AG[k], 0.05, cov), AB[k] = mix8(AB[k], 0.07, cov);
              ER2[k] *= 1 - cov, EG[k] *= 1 - cov, EB[k] *= 1 - cov;
              KG[k] = mix8(KG[k], 0.8, cov);
              if (mat[k] === SKY3 || mat[k] === TOWER)
                SR[k] *= 1 - cov, SG[k] *= 1 - cov, SB[k] *= 1 - cov;
              if (cov > 0.45 && mat[k] !== ROAD2)
                mat[k] = mat[k] === SKY3 || mat[k] === TOWER ? WIRE : mat[k], S4[k] = Math.max(S4[k], 0.01);
            }
          }
        }
        px = sx, py = sy, ps = s;
      }
    }
    {
      const s = VEND_S, s2 = s / (1 + 0.7 * s / F3);
      const CANS = [[1, 0.16, 0.1], [0.15, 0.4, 1], [1, 0.55, 0.1], [0.2, 0.85, 0.45], [0.95, 0.95, 0.95], [1, 0.85, 0.15], [0.85, 0.2, 0.6]];
      for (let r = 0; r < H9; r++) {
        const y = r + 0.5, h0 = EYE3 + (HY2 - y) / s;
        for (let x = 40; x < 80; x++) {
          const k = r * W9 + x, xc = x + 0.5;
          const u = (xc - VX) / s + 3.15;
          if (u >= 0 && u <= 0.95 && h0 >= 0 && h0 <= 1.83 && S4[k] < s) {
            mat[k] = VEND;
            S4[k] = s;
            grp[k] = 0;
            let cr = 0.62, cg = 0.66, cb = 0.74;
            if (u > 0.05 && u < 0.9 && h0 > 0.05 && h0 < 1.78) {
              if (h0 > 1.5) {
                cr = 0.85, cg = 0.93, cb = 1;
                if (h0 > 1.6 && h0 < 1.71)
                  cr = 1, cg = 0.18, cb = 0.12;
              } else if (h0 > 0.53) {
                const band = h0 > 1.13 ? 0 : h0 > 0.83 ? 1 : 2;
                const b0 = [1.13, 0.83, 0.53][band];
                const hb = h0 - b0;
                const slot = Math.floor((u - 0.08) / 0.135), su = u - 0.08 - slot * 0.135;
                cr = 0.82, cg = 0.9, cb = 1;
                if (hb < 0.045) {
                  const lit = su > 0.05 && su < 0.09 && slot >= 0 && slot < 6;
                  cr = lit ? 0.35 : 0.2, cg = lit ? 0.75 : 0.22, cb = lit ? 1 : 0.28;
                } else if (hb > 0.07 && hb < 0.26 && slot >= 0 && slot < 6 && su > 0.02 && su < 0.1) {
                  const c = CANS[Math.floor(hash13(slot, band + 3) * CANS.length)];
                  cr = c[0] * 0.95, cg = c[1] * 0.95, cb = c[2] * 0.95;
                }
              } else {
                cr = 0.3, cg = 0.32, cb = 0.38;
                if (u > 0.12 && u < 0.62 && h0 > 0.1 && h0 < 0.26)
                  cr = 0.02, cg = 0.02, cb = 0.03;
                if (u > 0.7 && u < 0.86 && h0 > 0.3 && h0 < 0.46) {
                  const read = h0 > 0.38 && h0 < 0.44;
                  cr = read ? 0.2 : 0.06, cg = read ? 1 : 0.06, cb = read ? 0.5 : 0.08;
                }
              }
            }
            emit(k, cr, cg, cb);
          }
        }
      }
      const xin = VX - 2.2 * s, xend = VX - 2.2 * s2;
      for (let x = Math.floor(xin); x < Math.ceil(xend); x++) {
        const sc = (VX - x - 0.5) / 2.2;
        if (sc > s || sc < s2)
          continue;
        const along = (F3 / sc - F3 / s) / 0.7;
        for (let r = 0; r < H9; r++) {
          const y = r + 0.5, h = EYE3 + (HY2 - y) / sc;
          const k = r * W9 + x;
          if (h < 0 || h > 1.83 || S4[k] >= sc)
            continue;
          mat[k] = VEND;
          S4[k] = sc;
          const seam = Math.abs(along - 0.5) < 0.04;
          const v = (h > 1.72 ? 0.5 : 0.36) * (seam ? 0.6 : 1) * (1 - 0.3 * along);
          emit(k, v * 0.92, v * 0.96, v * 1.05);
        }
      }
    }
    const bulbs = [];
    const order = SIGNS.map((_, i) => i).sort((a, b) => SIGNS[a].s - SIGNS[b].s);
    for (const si of order) {
      const sg = SIGNS[si];
      const { side, s, g, kind, hue, w } = sg;
      const xo = Math.round(VX + side * (sg.edge ?? HALF3) * s);
      const x0 = side < 0 ? xo : xo - w, x1 = x0 + w;
      const y1 = Math.round(HY2 - (sg.hb - EYE3) * s);
      const text = sg.text ? sg.text.split(" ") : [];
      const n = text.length;
      const m = kind === BULBS ? 3 : g + 1;
      const step = 5 * g + g + 1;
      const hc = g ? 2 * m + n * step - g - 1 : sg.rows;
      const y0 = y1 - hc;
      const gx = x0 + Math.floor((w - 5 * g) / 2);
      const pale = [mix8(hue[0], 1, 0.32), mix8(hue[1], 1, 0.32), mix8(hue[2], 1, 0.32)];
      let ring = 0;
      for (let r = Math.max(0, y0); r < Math.min(H9, y1); r++) {
        for (let x = Math.max(0, x0); x < Math.min(W9, x1); x++) {
          const k = r * W9 + x;
          if (S4[k] >= s)
            continue;
          const i = x - x0, j = r - y0, jb = y1 - 1 - r;
          const edge = i === 0 || i === w - 1 || j === 0 || jb === 0;
          let stroke = false, gi = -1;
          if (g) {
            gi = Math.floor((j - m) / step);
            const gr = j - m - gi * step, gc = x - gx;
            if (gi >= 0 && gi < n && gr >= 0 && gr < 5 * g && gc >= 0 && gc < 5 * g) {
              stroke = FONT2[text[gi]][Math.floor(gr / g) * 6 + Math.floor(gc / g)] === "#";
            }
          } else if (w > 2 && i > 0 && i < w - 1)
            stroke = j % 4 === 1 || j % 4 === 2;
          let cr, cg, cb;
          if (kind === NEON) {
            if (edge)
              cr = hue[0], cg = hue[1], cb = hue[2];
            else if (stroke)
              cr = pale[0], cg = pale[1], cb = pale[2];
            else
              cr = 0.03 + hue[0] * 0.05, cg = 0.025 + hue[1] * 0.05, cb = 0.045 + hue[2] * 0.05;
          } else if (kind === PANEL) {
            if (stroke)
              cr = hue[0] * 0.07, cg = hue[1] * 0.07, cb = hue[2] * 0.07;
            else if (edge && w > 3)
              cr = hue[0] * 0.55, cg = hue[1] * 0.55, cb = hue[2] * 0.55;
            else
              cr = pale[0] * 0.92, cg = pale[1] * 0.92, cb = pale[2] * 0.92;
          } else if (kind === WHITE) {
            if (stroke)
              cr = hue[0] * 0.9, cg = hue[1] * 0.9, cb = hue[2] * 0.9;
            else if (edge)
              cr = hue[0] * 0.7, cg = hue[1] * 0.7, cb = hue[2] * 0.7;
            else
              cr = 0.95, cg = 0.93, cb = 0.88;
          } else {
            if (edge) {
              cr = 0.04, cg = 0.03, cb = 0.03;
              if ((i + j) % 2 === 0)
                bulbs.push([k, ring++]);
            } else if (stroke)
              cr = 1, cg = 0.95, cb = 0.86;
            else
              cr = hue[0] * 0.42, cg = hue[1] * 0.42, cb = hue[2] * 0.42;
          }
          mat[k] = SIGN;
          S4[k] = s;
          emit(k, cr, cg, cb);
          grp[k] = sg.group ?? (sg.fail !== void 0 && gi === sg.fail && stroke ? 3 : 0);
        }
      }
      const xin = side < 0 ? x1 : x0;
      const xwIn = (xin - VX) / s;
      const s2 = s / (1 + THICK * s / F3);
      const xend = VX + xwIn * s2;
      const hb = EYE3 + (HY2 - y1) / s, ht = EYE3 + (HY2 - y0) / s;
      const lo = Math.floor(Math.min(xin, xend)), hi = Math.ceil(Math.max(xin, xend));
      for (let x = Math.max(0, lo); x < Math.min(W9, hi); x++) {
        const sc = (x + 0.5 - VX) / xwIn;
        if (sc > s || sc < s2)
          continue;
        const yt = HY2 - (ht - EYE3) * sc, yb = HY2 - (hb - EYE3) * sc;
        for (let r = Math.max(0, Math.floor(yt)); r < Math.min(H9, Math.ceil(yb)); r++) {
          const y = r + 0.5;
          const k = r * W9 + x;
          if (y < yt || y >= yb || S4[k] >= sc)
            continue;
          const v = kind === NEON ? 0.14 : kind === BULBS ? 0.3 : 0.5;
          const c = kind === WHITE ? [0.95, 0.93, 0.88] : kind === NEON ? hue : pale;
          mat[k] = SIDE2;
          S4[k] = sc;
          emit(k, c[0] * v, c[1] * v, c[2] * v);
          grp[k] = sg.group ?? 0;
        }
      }
    }
    {
      const s = 18, y0 = Math.round(HY2 + (EYE3 - 0.14) * s), y1 = Math.round(HY2 + EYE3 * s);
      for (const xw of [2.1, 2.4]) {
        const x = Math.floor(VX + xw * s);
        for (let r = y0; r < y1; r++) {
          const k = r * W9 + x;
          if (S4[k] < s)
            mat[k] = POLE, S4[k] = s, surface2(k, 0.05, 0.05, 0.06, 0.5);
        }
      }
    }
    const lantern = (li, swing, put) => {
      const [s, lx, lh] = LANTERNS[li];
      const xc = VX + lx * s, yc = HY2 - (lh - EYE3) * s;
      const top3 = HY2 - (lh + 0.62 - EYE3) * s;
      for (let r = Math.max(0, Math.floor(top3)); r < Math.min(H9, Math.ceil(yc + 0.48 * s)); r++) {
        const y = r + 0.5;
        const v = (yc - y) / s;
        const off = swing * (0.62 - v);
        for (let x = Math.floor(xc - 0.36 * s - 1); x <= Math.ceil(xc + 0.36 * s + 1); x++) {
          if (x < 0 || x >= W9)
            continue;
          const u = (x + 0.5 - xc) / s - off;
          const k = r * W9 + x;
          if (v > 0.44) {
            if (Math.abs(u) < 0.5 / s)
              put(k, 0.04, 0.02, 0.02);
            continue;
          }
          if (v < -0.44)
            continue;
          if (Math.abs(v) > 0.38) {
            if (Math.abs(u) < 0.15)
              put(k, 0.06, 0.02, 0.02);
            continue;
          }
          const hw = 0.26 * Math.sqrt(1 - (v / 0.46) ** 2);
          if (Math.abs(u) > hw)
            continue;
          const q = u / hw;
          let b = 0.6 + 0.4 * (1 - q * q);
          if ((v + 0.38) % 0.095 < 0.024)
            b *= 0.5;
          const letter = Math.abs(v) < 0.24 && (Math.abs(u) < 0.02 || Math.abs(u) < 0.08 && (v + 0.24) % 0.12 < 0.03);
          if (letter)
            b *= 0.12;
          put(k, b, b * 0.27, b * 0.11);
        }
      }
    };
    const LR = new Float32Array(N4), LG = new Float32Array(N4), LB = new Float32Array(N4);
    for (let li = 0; li < LANTERNS.length; li++)
      lantern(li, 0, (k, r, g, b) => (LR[k] = r, LG[k] = g, LB[k] = b));
    const blur = (src, rad, passes) => {
      let a = src.slice();
      const b = new Float32Array(N4);
      const pre = new Float32Array(Math.max(W9, H9) + 1);
      const n = 2 * rad + 1;
      for (let p = 0; p < passes; p++) {
        for (let r = 0; r < H9; r++) {
          for (let x = 0; x < W9; x++)
            pre[x + 1] = pre[x] + a[r * W9 + x];
          for (let x = 0; x < W9; x++)
            b[r * W9 + x] = (pre[Math.min(W9, x + rad + 1)] - pre[Math.max(0, x - rad)]) / n;
        }
        for (let x = 0; x < W9; x++) {
          for (let r = 0; r < H9; r++)
            pre[r + 1] = pre[r] + b[r * W9 + x];
          for (let r = 0; r < H9; r++)
            a[r * W9 + x] = (pre[Math.min(H9, r + rad + 1)] - pre[Math.max(0, r - rad)]) / n;
        }
      }
      return a;
    };
    const glow = (e) => {
      const a = blur(e, 2, 2), b = blur(e, 6, 3), c = blur(e, 20, 2);
      for (let k = 0; k < N4; k++)
        a[k] = a[k] * 0.5 + b[k] * 1 + c[k] * 0.22;
      return a;
    };
    const fog = new Float32Array(N4);
    const HZR = new Float32Array(N4), HZG = new Float32Array(N4), HZB = new Float32Array(N4);
    for (let k = 0; k < N4; k++) {
      const s = S4[k];
      fog[k] = mat[k] === TOWER ? 0.1 : s > 0 ? 1 - Math.exp(-F3 / s / ZF) : 0;
      const x = k % W9, y = Math.floor(k / W9) + 0.5;
      const g = endGlow(x + 0.5, y) * 1.1;
      HZR[k] = 0.1 + g * END2[0], HZG[k] = 0.07 + g * END2[1], HZB[k] = 0.16 + g * END2[2];
    }
    const shade = (er, eg, eb) => {
      const gr = glow(er.map((v, k) => v + LR[k])), gg = glow(eg.map((v, k) => v + LG[k])), gb = glow(eb.map((v, k) => v + LB[k]));
      const cr = new Float32Array(N4), cg = new Float32Array(N4), cb = new Float32Array(N4);
      for (let k = 0; k < N4; k++) {
        const m = mat[k];
        let r, g, b;
        if (m === SKY3 || m === WIRE) {
          r = SR[k] + gr[k] * 0.06, g = SG[k] + gg[k] * 0.06, b = SB[k] + gb[k] * 0.06;
          if (m === WIRE)
            r = r * 0.3 + gr[k] * 0.3, g = g * 0.3 + gg[k] * 0.3, b = b * 0.3 + gb[k] * 0.3;
        } else {
          const kg = (KG[k] + (m === SIGN ? 0.05 : 0)) * 2.4;
          r = er[k] + AR[k] * (0.06 + gr[k] * kg), g = eg[k] + AG[k] * (0.05 + gg[k] * kg), b = eb[k] + AB[k] * (0.09 + gb[k] * kg);
          const f = fog[k];
          r = mix8(r, HZR[k] + gr[k] * 0.3, f), g = mix8(g, HZG[k] + gg[k] * 0.3, f), b = mix8(b, HZB[k] + gb[k] * 0.3, f);
        }
        cr[k] = r, cg[k] = g, cb[k] = b;
      }
      return [cr, cg, cb, gr, gg, gb];
    };
    const XH = H9 + EXT;
    const mirror = (cr, cg, cb) => {
      const xr = new Float32Array(W9 * XH), xg = new Float32Array(W9 * XH), xb = new Float32Array(W9 * XH);
      const xd = new Float32Array(W9 * XH).fill(-1);
      for (let k = 0; k < N4; k++) {
        const m = mat[k];
        if (m === ROAD2)
          continue;
        const x = k % W9, r = k / W9 | 0;
        const s = S4[k];
        const rr2 = Math.floor(2 * HY2 + 2 * EYE3 * s - r - 0.5);
        if (rr2 < HY2 || rr2 >= XH || rr2 < H9 && mat[rr2 * W9 + x] !== ROAD2)
          continue;
        const q = rr2 * W9 + x;
        if (s <= xd[q])
          continue;
        xd[q] = s;
        const f = GIVE[m];
        xr[q] = cr[k] * f, xg[q] = cg[k] * f, xb[q] = cb[k] * f;
      }
      const rr = new Float32Array(N4), rg = new Float32Array(N4), rb = new Float32Array(N4);
      for (let x = 0; x < W9; x++) {
        for (let r = HY2 + 1; r < XH; r++) {
          const q = r * W9 + x;
          if (xd[q] < 0 && xd[q - W9] >= 0)
            xr[q] = xr[q - W9], xg[q] = xg[q - W9], xb[q] = xb[q - W9], xd[q] = 0;
        }
        let ur = 0, ug = 0, ub = 0, dr = 0, dg = 0, db = 0;
        const upR = new Float32Array(XH), upG = new Float32Array(XH), upB = new Float32Array(XH);
        for (let r = XH - 1; r >= HY2; r--) {
          const q = r * W9 + x;
          ur = ur * 0.96 + xr[q] * 0.04, ug = ug * 0.96 + xg[q] * 0.04, ub = ub * 0.96 + xb[q] * 0.04;
          upR[r] = ur, upG[r] = ug, upB[r] = ub;
        }
        for (let r = HY2; r < H9; r++) {
          const q = r * W9 + x;
          dr = dr * 0.9 + xr[q] * 0.1, dg = dg * 0.9 + xg[q] * 0.1, db = db * 0.9 + xb[q] * 0.1;
          if (mat[q] !== ROAD2)
            continue;
          const y = r + 0.5;
          const fres = 0.45 + 0.55 * smooth8(H9 + 6, HY2 + 3, y);
          rr[q] = (xr[q] * 0.35 + dr * 0.5 + upR[r] * 1.1) * fres;
          rg[q] = (xg[q] * 0.35 + dg * 0.5 + upG[r] * 1.1) * fres;
          rb[q] = (xb[q] * 0.35 + db * 0.5 + upB[r] * 1.1) * fres;
        }
      }
      return [rr, rg, rb];
    };
    const [CR, CG, CB, GR, GG, GB] = shade(ER2, EG, EB);
    const [RR, RG, RB] = mirror(CR, CG, CB);
    const NG = 3;
    const dropC = [];
    const dropR = [];
    for (let gi = 1; gi <= NG; gi++) {
      const er = ER2.slice(), eg = EG.slice(), eb = EB.slice();
      for (let k = 0; k < N4; k++) {
        if (grp[k] !== gi)
          continue;
        if (gi === 3)
          er[k] = 0.03 + PINK[0] * 0.05, eg[k] = 0.025 + PINK[1] * 0.05, eb[k] = 0.045 + PINK[2] * 0.05;
        else
          er[k] *= 0.08, eg[k] *= 0.08, eb[k] *= 0.08;
      }
      const [cr, cg, cb] = shade(er, eg, eb);
      const ks = [], vs = [];
      for (let k = 0; k < N4; k++) {
        const d = Math.abs(CR[k] - cr[k]) + Math.abs(CG[k] - cg[k]) + Math.abs(CB[k] - cb[k]);
        if (d > 4e-3)
          ks.push(k), vs.push(CR[k] - cr[k], CG[k] - cg[k], CB[k] - cb[k]);
      }
      dropC.push([Int32Array.from(ks), Float32Array.from(vs)]);
      const [rr, rg, rb] = mirror(cr, cg, cb);
      dropR.push([RR.map((v, k) => v - rr[k]), RG.map((v, k) => v - rg[k]), RB.map((v, k) => v - rb[k])]);
    }
    for (let k = 0; k < N4; k++) {
      if (mat[k] !== ROAD2)
        continue;
      const s = S4[k], d = Math.abs(k % W9 + 0.5 - VX);
      const path2 = Math.exp(-((d / (1.4 + 0.36 * s)) ** 1.6)) * (0.16 + 0.7 * Math.exp(-s / 12));
      RR[k] += path2 * END2[0], RG[k] += path2 * END2[1], RB[k] += path2 * END2[2];
    }
    const road = [];
    for (let k = 0; k < N4; k++)
      if (mat[k] === ROAD2)
        road.push(k);
    const roadK = Int32Array.from(road);
    const sky = [];
    for (let k = 0; k < N4; k++)
      if (mat[k] === SKY3)
        sky.push(k);
    const skyK = Int32Array.from(sky);
    const CW4 = 400;
    const cloud = new Float32Array(CW4 * HY2);
    for (let r = 0; r < HY2; r++)
      for (let x = 0; x < CW4; x++)
        cloud[r * CW4 + x] = fbm7(x * 0.03, r * 0.09, 4, CW4 * 0.03);
    const LAYERS = [[150, 40, 3, 0.18, 0.1], [190, 72, 6, 0.38, 0.13], [60, 125, 11, 0.7, 0.17]];
    const drops = [];
    LAYERS.forEach(([count2, v, len, b, sl], li) => {
      for (let i = 0; i < count2; i++) {
        const h = (n) => hash13(i * 7 + li * 1001, n);
        drops.push([h(1) * (W9 + 30) - 20, h(2) * (H9 + len + 6), v * (0.85 + 0.3 * h(3)), len, b * (0.75 + 0.5 * h(4)), sl]);
      }
    });
    const FR = new Float32Array(N4), FG = new Float32Array(N4), FB = new Float32Array(N4);
    const rain = new Float32Array(N4);
    const hold = new Float32Array(N4);
    const walker = (t) => {
      const tau = ((t + 5.5) % 24 + 24) % 24;
      const k = clamp10((tau - 3) / 4);
      const ramp = tau < 3 ? 0 : tau < 7 ? 4 * (k * k * k - k * k * k * k / 2) : 2 + tau - 7;
      const z = 5.6 + 0.06 * tau + 0.5 * ramp;
      const xw = 4.4 - 4.05 * smooth8(0, 5.5, tau);
      return { xw, z, s: F3 / z, fade: smooth8(15, 12, z), ph: tau * 1.7 * Math.PI };
    };
    const flicker = (gi, t) => {
      const f = Math.floor(t * 15);
      if (gi === 1) {
        const c2 = (t + 3) % 9;
        return c2 < 0.9 ? hash13(f, 11) > 0.45 ? 1 : 0.1 : 0.96 + 0.04 * hash13(f, 12);
      }
      if (gi === 2) {
        const c2 = (t + 7) % 13;
        if (c2 < 0.7 || c2 > 4 && c2 < 4.8)
          return hash13(f, 21) > 0.5 ? 1 : 0;
        return c2 < 4 ? 0 : 1;
      }
      const c = (t + 1.5) % 7;
      return c < 1.2 ? hash13(f, 31) > 0.35 ? 1 : 0 : 1;
    };
    return (t, { color } = {}) => {
      FR.set(CR), FG.set(CG), FB.set(CB);
      const mg = [1, flicker(1, t), flicker(2, t), flicker(3, t)];
      for (let gi = 1; gi <= NG; gi++) {
        const off = 1 - mg[gi];
        if (off <= 0)
          continue;
        const [ks, vs] = dropC[gi - 1];
        for (let i = 0; i < ks.length; i++) {
          const k = ks[i];
          FR[k] -= vs[i * 3] * off, FG[k] -= vs[i * 3 + 1] * off, FB[k] -= vs[i * 3 + 2] * off;
        }
      }
      const drift = t * 0.9;
      for (let i = 0; i < skyK.length; i++) {
        const k = skyK[i], x = k % W9, r = k / W9 | 0;
        const sx = x + drift, ix = Math.floor(sx), fx2 = sx - ix;
        const c0 = cloud[r * CW4 + ix % CW4], c1 = cloud[r * CW4 + (ix + 1) % CW4];
        const c = 0.72 + 0.7 * smooth8(0.35, 0.75, c0 + (c1 - c0) * fx2);
        FR[k] *= c, FG[k] *= c, FB[k] *= c;
      }
      const wk = walker(t);
      const fs = wk.s, fx = VX + wk.xw * fs, fy = HY2 + EYE3 * fs;
      const fz = fs * 1.12;
      const seen = wk.fade * smooth8(3.5, 2.7, wk.xw);
      const bx0 = Math.max(0, Math.floor(fx - 0.62 * fz - 1)), bx1 = Math.min(W9 - 1, Math.ceil(fx + 0.62 * fz + 1));
      for (let i = 0; i < roadK.length; i++) {
        const k = roadK[i], x = k % W9, r = k / W9 | 0;
        const y = r + 0.5, v = (y - HY2) / (H9 - HY2);
        const wob = (noise9(x * 0.07 + 7, y * 0.55 - t * 0.9, 0) - 0.5) * (0.6 + 4 * v) + (noise9(x * 0.3, y * 1.3 - t * 2.1, 0) - 0.5) * (0.3 + 1.2 * v);
        let sx = x + wob;
        if (sx < 0)
          sx = 0;
        if (sx > W9 - 1.001)
          sx = W9 - 1.001;
        const j = r * W9 + (sx | 0), f = sx - (sx | 0);
        const dash = 0.3 + 1 * smooth8(0.3, 0.65, noise9(x * 0.09 + 3, y * (0.7 + 0.5 * v) - t * 1.5, 0));
        let rr = RR[j] + (RR[j + 1] - RR[j]) * f, rg = RG[j] + (RG[j + 1] - RG[j]) * f, rb = RB[j] + (RB[j + 1] - RB[j]) * f;
        for (let gi = 1; gi <= NG; gi++) {
          const off = 1 - mg[gi];
          if (off <= 0)
            continue;
          const [dr, dg, db] = dropR[gi - 1];
          rr -= (dr[j] + (dr[j + 1] - dr[j]) * f) * off, rg -= (dg[j] + (dg[j + 1] - dg[j]) * f) * off, rb -= (db[j] + (db[j + 1] - db[j]) * f) * off;
        }
        let a = dash * wet[k];
        if (seen > 0 && x >= bx0 && x <= bx1 && y > fy && y < fy + 2.3 * fz) {
          if (walkerShape((x + 0.5 - fx) / fz, (y - fy) / fz, wk.ph))
            a *= 1 - 0.8 * seen;
        }
        FR[k] += Math.max(0, rr) * a, FG[k] += Math.max(0, rg) * a, FB[k] += Math.max(0, rb) * a;
      }
      for (let li = 0; li < LANTERNS.length; li++) {
        const sw = 0.05 * Math.sin(t * 1.1 + LANTERNS[li][3]) + 0.015 * Math.sin(t * 2.7 + li);
        const ls = LANTERNS[li][0];
        lantern(li, sw, (k, r, g, b) => {
          if (S4[k] > ls)
            return;
          const f = fog[k] * 0.3;
          FR[k] = mix8(r, HZR[k], f), FG[k] = mix8(g, HZG[k], f), FB[k] = mix8(b, HZB[k], f);
        });
      }
      const chase = Math.floor(t * 6);
      for (const [k, i] of bulbs) {
        const on = (i + chase) % 3 !== 0;
        FR[k] = on ? 1 : 0.22, FG[k] = on ? 0.9 : 0.1, FB[k] = on ? 0.7 : 0.06;
      }
      {
        const c = t % 24;
        const lamp = c < 14 ? 0 : c < 17 ? 1 : 2;
        const k = 41 * W9 + 99 + lamp;
        const col = [[0.25, 1, 0.55], [1, 0.75, 0.15], [1, 0.15, 0.1]][lamp];
        FR[k] = col[0], FG[k] = col[1], FB[k] = col[2];
        for (const d of [-1, 1, -W9, W9])
          FR[k + d] += col[0] * 0.12, FG[k + d] += col[1] * 0.12, FB[k + d] += col[2] * 0.12;
        const on = t % 1.6 < 0.35;
        const kb = 8 * W9 + 99;
        FR[kb] = on ? 1 : 0.2, FG[kb] = on ? 0.15 : 0.05, FB[kb] = on ? 0.1 : 0.05;
      }
      hold.fill(0);
      if (wk.fade > 0) {
        const f = 0.7 * smooth8(8, 26, wk.z);
        const top3 = Math.max(0, Math.floor(fy - 2.3 * fz - 1));
        for (let r = top3; r <= Math.min(H9 - 1, Math.ceil(fy)); r++) {
          for (let x = bx0; x <= bx1; x++) {
            const k = r * W9 + x;
            if (S4[k] >= fs)
              continue;
            let cov = 0, lit = 0;
            for (let q = 0; q < 4; q++) {
              const u = (x + 0.25 + 0.5 * (q & 1) - fx) / fz, v = (fy - r - 0.25 - 0.5 * (q >> 1)) / fz;
              const sh = walkerShape(u, v, wk.ph);
              if (sh)
                cov += 0.25;
              if (sh === 2)
                lit += 0.25;
            }
            if (!cov)
              continue;
            const l = lit / cov;
            let cr = 6e-3 + l * GR[k] * 0.12, cg = 5e-3 + l * GG[k] * 0.12, cb = 0.01 + l * GB[k] * 0.12;
            cr = mix8(cr, HZR[k], f), cg = mix8(cg, HZG[k], f), cb = mix8(cb, HZB[k], f);
            const a = cov * wk.fade;
            FR[k] = mix8(FR[k], cr, a), FG[k] = mix8(FG[k], cg, a), FB[k] = mix8(FB[k], cb, a);
            hold[k] = a * (1 - f);
          }
        }
      }
      for (let i = 0; i < 34; i++) {
        const per = 0.7 + 0.6 * hash13(i, 301), tt = t + hash13(i, 302) * per;
        const c = Math.floor(tt / per), a = (tt - c * per) / per;
        const cy = 56 + 43 * hash13(i * 7 + c, 303), xw = (hash13(i * 5 + c, 304) * 2 - 1) * 2.7;
        const s = (cy - HY2) / EYE3, cx = VX + xw * s;
        const rad = (0.04 + 0.18 * a) * s, sq = EYE3 * s / F3;
        const ry = Math.max(0.6, rad * sq);
        const b = (1 - a) ** 1.4 * 0.8;
        for (let r = Math.floor(cy - ry - 1); r <= Math.ceil(cy + ry + 1); r++) {
          if (r < 0 || r >= H9)
            continue;
          for (let x = Math.floor(cx - rad - 1); x <= Math.ceil(cx + rad + 1); x++) {
            if (x < 0 || x >= W9)
              continue;
            const k = r * W9 + x;
            if (mat[k] !== ROAD2)
              continue;
            const d = Math.hypot((x + 0.5 - cx) / Math.max(0.6, rad), (r + 0.5 - cy) / ry);
            const ring = Math.exp(-(((d - 1) / 0.35) ** 2)) * b + (a < 0.12 && d < 0.6 ? 0.5 : 0);
            if (ring < 0.02)
              continue;
            FR[k] += ring * (0.4 + RR[k] * 2), FG[k] += ring * (0.44 + RG[k] * 2), FB[k] += ring * (0.55 + RB[k] * 2);
          }
        }
      }
      rain.fill(0);
      for (const [x0, y0, v, len, b, sl] of drops) {
        const span2 = H9 + len + 6;
        const head = (y0 + v * t) % span2 - 3;
        for (let i = 0; i < len; i++) {
          const y = head - i;
          const r = Math.floor(y);
          if (r < 0 || r >= H9)
            continue;
          const x = Math.floor(x0 + sl * y);
          if (x < 0 || x >= W9)
            continue;
          const k = r * W9 + x;
          const a = b * (1 - 0.7 * i / len);
          if (a > rain[k])
            rain[k] = a;
        }
      }
      for (let r = 0; r < H9; r++) {
        const y = r + 0.5;
        const fade = smooth8(H9 + 8, H9 - 6, y);
        for (let x = 0; x < W9; x++) {
          const k = r * W9 + x;
          let cr = FR[k], cg = FG[k], cb = FB[k];
          const rn = rain[k] * (1 - 0.85 * hold[k]);
          if (rn) {
            cr += rn * (0.42 + GR[k] * 0.8), cg += rn * (0.47 + GG[k] * 0.8), cb += rn * (0.6 + GB[k] * 0.8);
          }
          cr = Math.max(0, cr), cg = Math.max(0, cg), cb = Math.max(0, cb);
          const peak = Math.max(cr, cg, cb, 1e-4);
          const fl = FLOOR2[mat[k]] * (1 - hold[k]);
          const level = clamp10(fl + (1 - fl) * Math.pow(peak, 0.64) * 0.95) * fade;
          let step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER7[(r & 3) * 4 + (x & 3)])));
          if (rn > 0.22 && step < (rn > 0.55 ? 2 : 1))
            step = rn > 0.55 ? 2 : 1;
          out[k] = DOTS7[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER7[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp10(cr * s), clamp10(cg * s), clamp10(cb * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H9; r++)
        lines.push(out.slice(r * W9, (r + 1) * W9).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/tokyo-panorama.js
  var SIDE3 = 350;
  var COLS = 900;
  var ROWS = 100;
  function shopEnds({ options }) {
    const [rental, skate] = options?.seed ? visitInks(options) : ["#8ef3ec", "#ff9fe0"];
    function street() {
      const wall2 = surface(COLS, ROWS);
      const ctx = wall2.getContext("2d");
      ctx.translate(SIDE3, 0);
      const line = (a, b, color, width2 = 0.5) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width2;
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.lineTo(...b);
        ctx.stroke();
      };
      function neon(text, x, y, size, color, width2) {
        ctx.save();
        ctx.font = `700 ${size}px monospace`;
        ctx.textAlign = "center";
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 5;
        ctx.fillText(text, x, y, width2);
        ctx.shadowBlur = 0;
        ctx.fillText(text, x, y, width2);
        ctx.restore();
      }
      for (const [a, b] of [[-SIDE3, 0], [200, 200 + SIDE3]]) {
        ctx.fillStyle = "#11182a";
        ctx.fillRect(a, 0, b - a, 76);
        for (let y = 6; y < 76; y += 5) {
          line([a, y], [b, y], "#283044", 0.28);
          for (let x = a + (y % 10 ? 0 : 5); x < b; x += 11) line([x, y - 5], [x, y], "#1b2235", 0.3);
        }
        ctx.fillStyle = "#283047";
        ctx.fillRect(a, 11, b - a, 3);
        ctx.fillRect(a, 36, b - a, 2);
        ctx.fillRect(a, 72, b - a, 3);
        ctx.fillStyle = "#060c18";
        ctx.fillRect(a + 17, 41, b - a - 36, 29);
        line([a, 75], [b, 75], "#76818d", 0.6);
        line([a, 79], [b, 79], "#46536b", 0.45);
        for (let x = a + 14; x < b; x += 34) line([x, 80], [x - 9, 100], "#23334c", 0.28);
      }
      ctx.fillStyle = "#172b34";
      ctx.fillRect(-328, 41, 241, 29);
      for (let y = 46; y <= 66; y += 5.5) {
        ctx.fillStyle = "#33404a";
        ctx.fillRect(-325, y + 3.8, 181, 0.7);
        for (let x = -322; x < -146; x += 5) {
          ctx.fillStyle = ["#865767", "#425f88", "#927b4a", "#537a70"][Math.floor((x + 322) / 5 + y) % 4];
          ctx.fillRect(x, y, 3.3, 3.8);
          ctx.fillStyle = "#cad3c2";
          ctx.fillRect(x + 0.5, y + 0.5, 2, 0.3);
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = -139 + i * 15;
        ctx.fillStyle = ["#3b4967", "#704f64", "#42696a"][i];
        ctx.fillRect(x, 44, 12, 20);
        ctx.fillStyle = ["#f0cc7f", "#b2dcbd", "#db9cce"][i];
        ctx.beginPath();
        ctx.arc(x + 6, 50, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111c32";
        ctx.beginPath();
        ctx.moveTo(x, 63);
        ctx.lineTo(x + 4, 54);
        ctx.lineTo(x + 8, 59);
        ctx.lineTo(x + 12, 55);
        ctx.lineTo(x + 12, 64);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#d2d0c7";
        ctx.fillRect(x + 1, 65, 10, 0.5);
      }
      ctx.fillStyle = "#223447";
      ctx.fillRect(-66, 40, 43, 32);
      ctx.fillStyle = "#0b1425";
      ctx.fillRect(-62, 43, 35, 28);
      line([-45, 44], [-45, 70], "#76959b", 0.4);
      ctx.fillStyle = "#c7b185";
      ctx.fillRect(-48, 57, 1, 4);
      ctx.fillStyle = "#152434";
      ctx.fillRect(-324, 17, 289, 16);
      line([-324, 17], [-35, 17], rental, 0.6);
      line([-324, 33], [-35, 33], rental, 0.6);
      neon("VIDEO / GAME RENTAL", -180, 29, 13, rental, 270);
      neon("VHS  \xB7  GAMES  \xB7  RETURNS", -180, 39, 4, "#ecc188", 240);
      neon("OPEN", -45, 48, 5, "#edba7f", 28);
      ctx.fillStyle = "#2b1f36";
      ctx.fillRect(286, 41, 245, 29);
      for (let i = 0; i < 9; i++) {
        const x = 304 + i * 24;
        ctx.save();
        ctx.translate(x, 55);
        ctx.rotate((i % 3 - 1) * 0.1);
        ctx.fillStyle = ["#c37672", "#7bc8ba", "#ad95d4", "#d9b473"][i % 4];
        ctx.beginPath();
        ctx.roundRect(-4, -10, 8, 20, 3);
        ctx.fill();
        ctx.fillStyle = "#202238";
        ctx.fillRect(-3, -1, 6, 2);
        ctx.fillRect(-2.5, -7, 5, 0.8);
        ctx.fillRect(-2.5, 6, 5, 0.8);
        for (const y of [-6, 6]) {
          ctx.fillStyle = "#d2cabc";
          ctx.fillRect(-5, y, 2, 1.2);
          ctx.fillRect(3, y, 2, 1.2);
        }
        ctx.restore();
      }
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 ? "#9da1a0" : "#151b2a";
        ctx.fillRect(290 + i * 23, 68, 22, 2);
      }
      ctx.fillStyle = "#34283e";
      ctx.fillRect(224, 40, 43, 32);
      ctx.fillStyle = "#111727";
      ctx.fillRect(229, 43, 33, 28);
      ctx.fillStyle = "#c4a2bb";
      ctx.fillRect(251, 57, 1, 4);
      ctx.fillStyle = "#26182e";
      ctx.fillRect(234, 17, 285, 16);
      line([234, 17], [519, 17], skate, 0.6);
      line([234, 33], [519, 33], skate, 0.6);
      neon("SKATE SHOP", 377, 30, 15, skate, 266);
      neon("DECKS  \xB7  TRUCKS  \xB7  WHEELS", 377, 39, 4, "#a6d5df", 240);
      for (const [a, b, light, door] of [[-350, 0, rental, -45], [200, 550, skate, 245]]) {
        const left2 = a < 0;
        for (let x = a + 5; x < b - 24; x += 24) {
          ctx.fillStyle = "#080d19";
          ctx.fillRect(x, 0, 22, 10);
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = hash5(x, i) > 0.65 ? hash5(i, x) > 0.4 ? "#bc7952" : "#738fa6" : "#253048";
            ctx.fillRect(x + 1 + i * 7, 0, 6, 9);
          }
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = "#111024ad";
            ctx.fillRect(x, 1 + i * 2, 21, 1);
          }
        }
        ctx.fillStyle = "#030a15";
        ctx.fillRect(a, 10, b - a, 3);
        for (let x = a + 12; x < b; x += 35) {
          ctx.fillStyle = "#44516b";
          ctx.fillRect(x, 1, 2, 12);
          ctx.fillStyle = light;
          ctx.fillRect(x - 5, 13, 9, 1);
          ctx.fillStyle = light + "35";
          ctx.fillRect(x - 6, 14, 11, 1);
        }
        const glass = left2 ? a + 22 : a + 86;
        const spill = ctx.createLinearGradient(0, 41, 0, 71);
        spill.addColorStop(0, light + "99");
        spill.addColorStop(0.22, light + "17");
        spill.addColorStop(0.6, light + "03");
        spill.addColorStop(1, light + "55");
        ctx.fillStyle = spill;
        ctx.fillRect(glass, 41, 242, 30);
        for (let x = glass; x < glass + 240; x += 40) {
          ctx.fillStyle = "#090c1b";
          ctx.fillRect(x, 41, 2, 31);
          ctx.fillStyle = light + "99";
          ctx.fillRect(x + 2, 41, 1, 30);
          ctx.fillStyle = "#ffe9c3";
          ctx.fillRect(x + 6, 42, 29, 1);
          for (let j = 0; j < 2; j++) line([x + 21 + j * 5, 44], [x + 7 + j * 5, 68], "#e4fcff1c", j ? 2 : 5);
        }
        for (let x = door - 15; x <= door + 15; x += 17) {
          ctx.fillStyle = light + "42";
          ctx.fillRect(x, 44, 14, 24);
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 3 ? "#0b122b" : "#ad725a";
            ctx.fillRect(x + 1, 51 + i * 3, 12, 2);
          }
        }
        neon("OPEN", door, 49, 5, "#ffbc7b", 27);
        for (const x of [door - 20, door + 19]) {
          ctx.fillStyle = light;
          ctx.fillRect(x, 42, 1, 28);
          ctx.fillStyle = "#c28e5c";
          ctx.fillRect(x - 2, 72, 4, 1);
        }
        for (let y = 0; y < 3; y++) {
          ctx.fillStyle = ["#081120", "#61708a", "#212436"][y];
          ctx.fillRect(door - 25 - y * 3, 71 + y * 2, 50 + y * 6, 2);
        }
        ctx.fillStyle = "#0c1121";
        ctx.fillRect(a, 76, b - a, 24);
        for (let x = a; x < b; x += 19) {
          ctx.fillStyle = hash5(x, 11) > 0.6 ? "#475269" : "#323849";
          ctx.fillRect(x, 76, Math.min(18, b - x), 2);
          ctx.fillStyle = light + "ad";
          ctx.fillRect(x, 76, Math.min(9, b - x), 1);
        }
        for (const x of [a + 12, b - 16]) {
          ctx.fillStyle = "#080f1b";
          ctx.fillRect(x - 2, 0, 5, 75);
          ctx.fillStyle = "#45506a";
          ctx.fillRect(x - 1, 0, 1, 74);
          for (let y = 5; y < 74; y += 15) {
            ctx.fillStyle = "#65708c";
            ctx.fillRect(x - 2, y, 4, 1);
          }
          ctx.fillStyle = "#080c13";
          ctx.fillRect(x - 5, 19, 11, 20);
          ctx.fillStyle = "#ff894f";
          ctx.fillRect(x - 4, 21, 9, 16);
          ctx.fillStyle = "#ffe398";
          ctx.fillRect(x - 2, 22, 4, 14);
          for (let y = 23; y < 37; y += 3) {
            ctx.fillStyle = "#8c274177";
            ctx.fillRect(x - 4, y, 9, 1);
          }
        }
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = "#050916";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(a, -2 + i * 2);
          ctx.quadraticCurveTo(a + 130, 21 + i * 2, b, 1 - i * 2);
          ctx.stroke();
        }
        ctx.fillStyle = light + "ac";
        ctx.fillRect(a + 25, 34, 294, 1);
        for (let x = a + 26; x < b - 30; x += 6) {
          if (Math.abs(x - (a + 174)) < 45) continue;
          ctx.fillStyle = hash5(x, 5) > 0.5 ? light + "50" : "#feb17859";
          ctx.fillRect(x, 36, 4, 3);
        }
        for (let i = 0; i < 1850; i++) {
          const px = a + Math.floor(hash5(i, a) * 350), y = Math.floor(hash5(i, b) * 76);
          ctx.fillStyle = i % 3 ? "#0305186b" : light + "36";
          ctx.fillRect(px, y, 1, 1);
        }
      }
      ctx.fillStyle = "#182039";
      ctx.beginPath();
      ctx.moveTo(-15, 16);
      ctx.lineTo(0, 22);
      ctx.lineTo(0, 76);
      ctx.lineTo(-15, 73);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#211a33";
      ctx.beginPath();
      ctx.moveTo(200, 22);
      ctx.lineTo(215, 16);
      ctx.lineTo(215, 73);
      ctx.lineTo(200, 76);
      ctx.closePath();
      ctx.fill();
      line([-15, 16], [-15, 73], "#57b7c2", 0.45);
      line([215, 16], [215, 73], "#c677bd", 0.45);
      ctx.save();
      ctx.translate(204, 11);
      ctx.transform(1, -0.16, 0, 1, 0, 0);
      ctx.fillStyle = "#cf8cd0";
      ctx.font = "700 4px monospace";
      ctx.fillText("Neon Rentals", 0, 0, 73);
      ctx.restore();
      for (const [x, light] of [[-12, rental], [201, skate]]) {
        for (let y = 25; y < 72; y += 3) {
          ctx.fillStyle = y % 2 ? "#050919" : light + "42";
          ctx.fillRect(x, y, 11, 1);
        }
        ctx.fillStyle = "#ffbd6a";
        ctx.fillRect(x + 4, 25, 1, 41);
        ctx.fillStyle = light;
        ctx.fillRect(x + 7, 46, 2, 17);
      }
      return wall2;
    }
    let wall;
    return (ctx, w, h, t) => {
      wall ??= street();
      ctx.save();
      ctx.scale(w / COLS, h / ROWS);
      ctx.beginPath();
      ctx.rect(0, 0, SIDE3, ROWS);
      ctx.rect(COLS - SIDE3, 0, SIDE3, ROWS);
      ctx.clip();
      ctx.drawImage(wall, 0, 0);
      for (const x of [0, COLS - SIDE3]) {
        const light = x ? skate : rental;
        for (let y = 78; y < 100; y++) {
          const depth = y - 78;
          const shift = Math.round((1 + depth * 0.18) * Math.sin(y * 21 + t * 2.5));
          ctx.globalAlpha = 0.65 - depth * 0.014;
          ctx.drawImage(wall, x, 72 - depth * 2, 350, 2, x + shift, y, 350, 1);
          ctx.globalAlpha = 0.16 + 0.24 * hash5(y, 5);
          ctx.fillStyle = light;
          ctx.fillRect(x + 32 + hash5(y, 9) * 250 + shift, y, 2 + hash5(y, 12) * 15, 1);
        }
        for (let i = 0; i < 360; i++) {
          const u = x + Math.floor(hash5(i, x) * 350);
          const y = Math.floor((hash5(i, 12) * 104 + t * (50 + hash5(i, 79) * 38)) % 104);
          ctx.fillStyle = i % 3 ? light : "#ffce9b";
          ctx.globalAlpha = 0.09 + hash5(i, 8) * 0.32;
          ctx.fillRect(u, y, 1, 1 + Math.floor(hash5(i, 29) * 4));
          const row = 78 + Math.floor(hash5(i, 49) * 22);
          ctx.fillStyle = i % 2 ? "#060814" : light;
          ctx.fillRect(u + Math.round(Math.sin(row + t * 2 + i) * 3), row, 1 + Math.floor(hash5(i, 23) * 6), 1);
        }
      }
      ctx.restore();
    };
  }
  var meta34 = {
    ...meta33,
    cols: COLS,
    rows: ROWS,
    halftone: true,
    fullSource: true,
    sourceColumns: { left: SIDE3, width: meta33.cols }
  };
  function tokyo(options) {
    const alley = tokyoRain(options), field = new Uint8Array(meta33.cols * ROWS);
    const padding = " ".repeat(SIDE3);
    const render2 = (time, { color } = {}) => {
      const lines = alley(time, { color: field }).split("\n");
      for (let y = 0; y < ROWS; y++) {
        const start = y * meta33.cols;
        color?.set(field.subarray(start, start + meta33.cols), y * COLS + SIDE3);
        lines[y] = padding + lines[y] + padding;
      }
      return lines.join("\n");
    };
    render2.paint = shopEnds({ options });
    return render2;
  }

  // web/artwork/fjord-panorama.js
  var fjord_panorama_exports = {};
  __export(fjord_panorama_exports, {
    default: () => fjord_panorama_default,
    meta: () => meta36
  });

  // web/artwork/aurora-fjord.js
  var aurora_fjord_exports = {};
  __export(aurora_fjord_exports, {
    default: () => auroraFjord,
    meta: () => meta35,
    terrain: () => terrain
  });

  // web/artwork/fjord-light.js
  var clamp11 = (v) => Math.max(0, Math.min(1, v));
  var smooth9 = (a, b, v) => {
    const u = clamp11((v - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  function hash14(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise10(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), u = smooth9(0, 1, x - ix), v = smooth9(0, 1, y - iy);
    return hash14(ix, iy) * (1 - u) * (1 - v) + hash14(ix + 1, iy) * u * (1 - v) + hash14(ix, iy + 1) * (1 - u) * v + hash14(ix + 1, iy + 1) * u * v;
  }
  function fbm8(x, y, n) {
    let sum = 0, total = 0, a = 0.5;
    for (let i = 0; i < n; i++) {
      sum += a * noise10(x, y);
      total += a;
      a *= 0.5;
      x *= 2;
      y *= 2;
    }
    return sum / total;
  }
  function createFjordLight(min = -80, max = 280) {
    const columns2 = Array.from({ length: max - min + 1 }, () => ({}));
    const rayMin = min - 60, rayMax = max + 65, size = (rayMax - rayMin) * 4 + 2, A2 = new Float32Array(size), B = new Float32Array(size);
    const ray = (array, x) => {
      const p = (x - rayMin) * 4, i = Math.max(0, Math.min(size - 2, Math.floor(p))), f = p - Math.floor(p);
      return array[i] * (1 - f) + array[i + 1] * f;
    };
    let time = -1;
    const column = (x) => columns2[Math.max(0, Math.min(columns2.length - 1, Math.round(x) - min))];
    function update(t) {
      if (time === t) return;
      time = t;
      for (let i = 0; i < size; i++) {
        const x = rayMin + i / 4;
        A2[i] = 0.14 + Math.pow(fbm8(x * 0.6 + t * 0.35, t * 0.12, 3), 2.4) * 2.5;
        B[i] = 0.1 + Math.pow(fbm8(x * 0.45 - t * 0.2, 5 + t * 0.1, 3), 2.2) * 2;
      }
      for (let x = min; x <= max; x++) {
        const u = x / 200, wide = (x - min) / (max - min), c = column(x);
        c.base = 5 + 40 * Math.pow(Math.sin(clamp11(u / 0.6) * Math.PI / 2), 1.5) - 13 * smooth9(0.6, 0.95, u) + 2.6 * Math.sin(x * 0.07 - t * 0.55) + 1.4 * Math.sin(x * 0.17 + t * 0.9 + 1.3) + 2.2 * Math.sin(x * 0.22 + t * 1.2) + 4 * (fbm8(x * 0.015 + t * 0.03, 4.2, 2) - 0.5) + (x < 0 ? 25 * (1 - Math.exp(x / 28)) : 0);
        c.height = 11 + 8 * fbm8(x * 0.03 - t * 0.05, 1.7, 2);
        c.envelope = (0.35 + 0.65 * smooth9(0, 0.2, wide) * smooth9(1, 0.8, wide)) * (0.4 + 0.8 * fbm8(x * 0.022 - t * 0.07, 8.8, 3));
        c.behind = 14 + 4 * Math.sin(x * 0.035 + t * 0.3 + 2) + 1.6 * Math.sin(x * 0.11 - t * 0.7);
        c.rear = (0.18 + 0.82 * smooth9(0.32, 0.7, wide)) * (0.25 + 0.5 * fbm8(x * 0.03 + t * 0.05, 3.3, 2));
      }
    }
    function at(x, y) {
      const c = column(x), v = clamp11(y / 62), d = c.base - y, up = clamp11(d / (c.height * 1.6));
      let r = 0.025 + 0.03 * v * v, g = 0.04 + 0.07 * v * v, b = 0.1 + 0.11 * v * v;
      if (d > -4 && d < 46) {
        const lean = ray(A2, x + d * 0.22), profile = d < 0 ? Math.exp(-d * d * 0.9) : (1 - Math.exp(-(d + 0.4) * 1.1)) * Math.exp(-d / c.height);
        const band = d < 0 ? Math.exp(-d * d) : Math.exp(-d / 3), bend = Math.abs(column(x + 1).base - column(x - 1).base);
        const a = (profile * lean + 0.3 * band * (0.55 + 0.45 * Math.min(1.4, lean))) * c.envelope * (1.15 + 0.35 * bend);
        const green = 1 - smooth9(0, 0.5, up), violet = smooth9(0.4, 0.9, up), teal = 1 - green - violet;
        r += a * (0.18 * green + 0.06 * teal + 0.42 * violet);
        g += a * (green + 0.78 * teal + 0.16 * violet);
        b += a * (0.48 * green + 0.7 * teal + 0.75 * violet);
        const hem = Math.exp(-((d + 0.6) ** 2) * 1.2) * smooth9(0.3, 0.8, a) * 0.8 * (0.45 + 0.55 * Math.min(1, lean));
        r += hem * 0.95;
        g *= 1 - 0.55 * Math.min(1, hem * 1.6);
        b += hem * 0.4;
      }
      const db = c.behind - y;
      if (db > -3 && db < 30) {
        const profile = db < 0 ? Math.exp(-db * db) : (1 - Math.exp(-(db + 0.4))) * Math.exp(-db / 9), a = profile * ray(B, x + db * 0.18) * c.rear * 0.85 * smooth9(0, 8, y), u = clamp11(db / 12);
        r += a * (0.1 + 0.4 * u);
        g += a * (0.75 - 0.5 * u);
        b += a * (0.7 + 0.2 * u);
      }
      const glow = c.envelope * (y > c.base ? Math.exp(-(y - c.base) / 6) * 0.1 : Math.exp((y - c.base) / 8) * 0.18);
      r += glow * 0.12;
      g += glow * 0.62;
      b += glow * 0.52;
      return [r, g, b];
    }
    return { update, column, at };
  }

  // web/artwork/aurora-fjord.js
  var meta35 = {
    name: "aurora fjord",
    category: "scenes",
    note: "aurora curtains rippling over a still fjord, a cabin lit on the shore",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#05080f",
    palette: [
      "#0b1322",
      "#101b30",
      "#16243f",
      "#1e3050",
      "#2a3f63",
      "#0e3a33",
      "#11573f",
      "#167a4c",
      "#22a05c",
      "#3ccb73",
      "#7cf0a0",
      "#c8ffdc",
      "#0f5f5c",
      "#16877f",
      "#2cb5a6",
      "#7fe6d6",
      "#2a1f52",
      "#432b78",
      "#6a3c9f",
      "#9558c6",
      "#c48ae4",
      "#363a72",
      "#4f5596",
      "#1b4f63",
      "#1a2236",
      "#283350",
      "#3b4a6e",
      "#566a92",
      "#7d91b8",
      "#a9bad9",
      "#d6e0f2",
      "#9fc9cf",
      "#0f1a1c",
      "#173128",
      "#24493a",
      "#4a1517",
      "#7c2420",
      "#b23a2a",
      "#d65aa8",
      "#ffd27c",
      "#ffb04a",
      "#fff2c4",
      "#eef3ff"
    ]
  };
  var W10 = meta35.cols;
  var H10 = 100;
  var OFFSET2 = 80;
  var WL = 62;
  var DOTS8 = " \xB7\u2022\u25CF";
  var COVER8 = [0, 0.3, 0.6, 1];
  var BAYER8 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var AIR = 0;
  var NEAR2 = 1;
  var FAR5 = 2;
  var SHORE = 3;
  var WALL2 = 4;
  var ROOF3 = 5;
  var PANE3 = 6;
  var TREE2 = 7;
  var DOOR = 8;
  var CAB = [222, 241];
  var PANES = [[225, 228], [236, 239]];
  var DOOR_X = [230, 232];
  var LAMPS = [[227, 1], [238, 0.8]];
  function hash15(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise11(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash15(xi, yi), b = hash15(xi + 1, yi), c = hash15(xi, yi + 1), d = hash15(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm9(x, y, octaves) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise11(x * f, y * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp12 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth10 = (a, b, v) => {
    const k = clamp12((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix9 = (a, b, k) => a + (b - a) * k;
  var hex9 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var LEFT2 = [[-38, 30, 0.9], [25, 38, 1.3], [6, 29, 0.9], [50, 25, 1], [72, 13, 0.6]];
  var RIGHT2 = [[250, 29, 0.9], [172, 30, 1.15], [194, 24, 0.85], [151, 16, 1], [212, 22, 0.6]];
  var DISTANT = [[100, 10, 0.5], [119, 12, 0.55], [86, 7, 0.45], [134, 8, 0.5]];
  function range(x, peaks, seed, rough) {
    let m = -99, px = 0;
    for (const [cx, h, s] of peaks) {
      const v = h - Math.abs(x - cx) * s;
      if (v > m)
        m = v, px = cx;
    }
    const j = rough * (fbm9(x * 0.09, seed, 3) - 0.5) + rough * 0.45 * (noise11(x * 0.45, seed + 5) - 0.5);
    return [m + j * Math.min(1, Math.max(0, m) / 6), px];
  }
  function terrain(x) {
    const [hl, pl] = range(x + 0.5, LEFT2, 3.1, 4), [hr, pr] = range(x + 0.5, RIGHT2, 7.7, 4);
    return { top: WL - Math.max(hl, hr, 0), peak: hl > hr ? pl : pr };
  }
  function auroraFjord() {
    const backdrop = hex9(meta35.ground);
    const P5 = meta35.palette.map(hex9);
    const N4 = W10 * H10;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const mat = new Uint8Array(N4);
    const sr = new Float32Array(N4), sg = new Float32Array(N4), sb = new Float32Array(N4);
    const rec = new Float32Array(N4);
    const rim = new Float32Array(N4);
    const nearTop = new Float32Array(W10), farTop = new Float32Array(W10), peakX = new Float32Array(W10);
    for (let x = 0; x < W10; x++) {
      const [hl, pl] = range(x - OFFSET2 + 0.5, LEFT2, 3.1, 4);
      const [hr, pr] = range(x - OFFSET2 + 0.5, RIGHT2, 7.7, 4);
      const [hd] = range(x - OFFSET2 + 0.5, DISTANT, 11.3, 2.2);
      nearTop[x] = WL - Math.max(hl, hr, 0);
      peakX[x] = OFFSET2 + (hl > hr ? pl : pr);
      farTop[x] = WL - Math.max(hd, 0);
    }
    const shoreTop = (x) => WL - 2.2 * smooth10(214, 220, x) * smooth10(258, 248, x) - 0.6 * noise11(x * 0.3, 2);
    const cabBase = WL - 2.2;
    for (let r = 0; r < WL; r++) {
      for (let x = 0; x < W10; x++) {
        const k = r * W10 + x;
        const y = r + 0.5;
        if (y >= nearTop[x]) {
          mat[k] = NEAR2;
          const px = peakX[x];
          const side = x + 0.5 - px;
          const depth = y - nearTop[x];
          const height2 = WL - nearTop[x];
          const ridge3 = px + (depth + 1) * 0.6 * (noise11(y * 0.1, px) - 0.5);
          const inward = px < W10 / 2 ? 1 : -1;
          const face = smooth10(-4, 4, (x + 0.5 - ridge3) * inward);
          const u = x + depth * 0.45 * Math.sign(side || 1);
          const rib = (v) => fbm9(v * 0.13, px * 0.37, 3);
          const grad = (rib(u + 1) - rib(u - 1)) * 7 * inward;
          const reach2 = 3 + height2 * (0.62 + 0.42 * rib(u + 40));
          const streak = smooth10(0.56, 0.64, fbm9(u * 0.32, y * 0.035 + px, 3)) * smooth10(1, 5, depth);
          const cx = x + 0.5 - 232;
          const wood = WL - 18.5 + 9 * (cx / 19) ** 2 + 1.5 * (noise11(x * 0.7, 9) - 0.5) - 2.6 * hash15(x, 77) * (x & 1 ? 1 : 0.3);
          const snow = smooth10(reach2 + 1.6, reach2 - 1.6, depth) * (1 - smooth10(WL - 3, WL - 0.5, y)) * (1 - 0.5 * streak);
          const lit = clamp12(0.35 + 0.55 * face + grad * 0.5);
          const rv = 0.75 + 0.5 * fbm9(x * 0.4, y * 0.4, 2);
          const rr = (0.05 + 0.03 * lit) * rv, rg = (0.065 + 0.035 * lit) * rv, rb = (0.11 + 0.05 * lit) * rv;
          const s = 0.34 + 0.66 * Math.pow(lit, 1.5);
          sr[k] = mix9(rr, 0.62 * s + 0.04, snow);
          sg[k] = mix9(rg, 0.7 * s + 0.05, snow);
          sb[k] = mix9(rb, 0.86 * s + 0.09, snow);
          rec[k] = snow * (0.25 + 0.75 * lit) + 0.06;
          rim[k] = smooth10(2.2, 0.3, depth) * 0.5;
          if (y > wood && cx > -14 - 2 * hash15(r, 3) && cx < 13 + 2 * hash15(r, 4)) {
            mat[k] = TREE2;
            const h = hash15(x * 13 + r, 5);
            sr[k] = 0.02 + 0.03 * h, sg[k] = 0.045 + 0.045 * h, sb[k] = 0.06 + 0.04 * h;
            rec[k] = 0.05;
            rim[k] = smooth10(wood + 1.6, wood + 0.2, y) * (0.7 + 0.3 * h);
          }
        } else if (y >= farTop[x]) {
          mat[k] = FAR5;
          const depth = y - farTop[x];
          const snow = smooth10(0.5, 0.62, fbm9(x * 0.18, y * 0.25, 3) * 0.6 + (1 - depth / 7) * 0.55);
          const lit = 0.5 + 0.3 * (noise11(x * 0.25, y * 0.1) - 0.5);
          sr[k] = mix9(0.075, 0.22 * lit + 0.12, snow);
          sg[k] = mix9(0.1, 0.27 * lit + 0.15, snow);
          sb[k] = mix9(0.17, 0.36 * lit + 0.24, snow);
          rec[k] = 0.2 + 0.3 * snow;
        }
        if (x > 212 && x < 260 && y >= shoreTop(x)) {
          mat[k] = SHORE;
          const f = 0.6 + 0.3 * fbm9(x * 0.3, y * 0.5, 2);
          sr[k] = 0.26 * f, sg[k] = 0.3 * f, sb[k] = 0.42 * f;
          rec[k] = 0.4;
          rim[k] = 0;
        }
      }
    }
    const spruce = (tx, th, tw, tb, guard) => {
      for (let r = Math.max(0, Math.floor(tb - th)); r < WL; r++) {
        const y = r + 0.5, dy = y - (tb - th);
        if (dy < 0 || y >= tb + 0.5)
          continue;
        const tier = (dy + th * 0.3) / 1.8;
        const w = dy / th * tw * (0.7 + 0.45 * (tier - Math.floor(tier))) + 0.35;
        for (let x = Math.max(0, Math.floor(tx - tw - 1)); x <= Math.min(W10 - 1, tx + tw + 1); x++) {
          const k = r * W10 + x;
          const ex = x + 0.5 - tx;
          if (Math.abs(ex) > w || guard && guard(k))
            continue;
          mat[k] = TREE2;
          const h = hash15(x * 13 + r, 5);
          const s = ex < 0 ? 0.7 : 0.3;
          sr[k] = 0.02 + 0.03 * s * h, sg[k] = 0.04 + 0.05 * s, sb[k] = 0.055 + 0.045 * s;
          rec[k] = 0.05;
          rim[k] = Math.max(smooth10(1.6, 0.2, dy), ex < 0 && ex < -w + 1 ? 0.45 * smooth10(th, 0, dy) : 0);
        }
      }
    };
    const solid = (k) => mat[k] === WALL2 || mat[k] === ROOF3 || mat[k] === PANE3 || mat[k] === DOOR || mat[k] === SHORE;
    for (let x = -1; x < W10 + 2; ) {
      const h = hash15(Math.floor(x * 7), 21);
      const open = smooth10(176, 160, x) + smooth10(202, 216, x);
      const onShelf = x > 212 && x < 260;
      if (open > 0.05 && !(x > 216 && x < 246)) {
        const th = (3.2 + hash15(Math.floor(x * 3), 5) * 3 + (hash15(Math.floor(x * 5), 8) > 0.7 ? 2.4 : 0)) * Math.min(1, open) * (onShelf ? 0.7 : 1);
        if (th > 1.5)
          spruce(x + hash15(Math.floor(x), 2), th, 1 + hash15(Math.floor(x), 4) * 0.6, onShelf ? shoreTop(x) - 0.4 : WL + 0.3, onShelf ? solid : null);
      }
      x += 2 + 2.2 * h;
    }
    for (const x of [7, 14, 19, 58, 65, 309, 315, 327, 342, 349, 355])
      spruce(x, 8 + hash15(x, 9) * 8, 2 + hash15(x, 3) * 1.5, WL, null);
    for (let x = 23; x < 52; x++) {
      const post = x === 25 || x === 40 || x === 50;
      for (let r = post ? WL - 5 : WL - 2; r < WL; r++) {
        const k = r * W10 + x, snow = r === (post ? WL - 5 : WL - 2);
        mat[k] = SHORE;
        sr[k] = snow ? 0.39 : 0.12;
        sg[k] = snow ? 0.53 : 0.105;
        sb[k] = snow ? 0.65 : 0.11;
        rec[k] = 0.4;
        rim[k] = snow ? 0.5 : 0;
      }
    }
    const eave = cabBase - 7;
    const roofTop = eave - 8;
    const CHIM = CAB[1] - 5, CHIM_TOP = eave - 8.5;
    for (let r = 0; r < WL; r++) {
      for (let x = CAB[0] - 3; x <= CAB[1] + 3; x++) {
        const k = r * W10 + x;
        const y = r + 0.5;
        const cx = (CAB[0] + CAB[1] + 1) / 2;
        if (x >= CAB[0] && x <= CAB[1] && y >= eave && y < cabBase + 0.5) {
          mat[k] = WALL2;
          const boards = r & 1 ? 0.82 : 1;
          const s = (0.5 + 0.5 * ((CAB[1] - x) / (CAB[1] - CAB[0]))) * boards;
          sr[k] = 0.7 * s, sg[k] = 0.14 * s, sb[k] = 0.11 * s;
          rim[k] = 0;
          for (const [a, b] of PANES)
            if (x >= a && x <= b && y >= eave + 1.5 && y < cabBase - 2)
              mat[k] = PANE3;
          if (x >= DOOR_X[0] && x <= DOOR_X[1] && y >= eave + 1.5) {
            mat[k] = DOOR;
            sr[k] = 0.16, sg[k] = 0.06, sb[k] = 0.05;
          }
        }
        const half = 12.5 - (eave - y) * 1.45;
        if (y >= roofTop && y < eave && Math.abs(x + 0.5 - cx) <= half) {
          mat[k] = ROOF3;
          const snowy = y < eave - 1;
          const s = 0.78 + 0.22 * ((cx - x - 0.5) / 12);
          if (snowy)
            sr[k] = 0.78 * s, sg[k] = 0.84 * s, sb[k] = 0.96 * s;
          else
            sr[k] = 0.12, sg[k] = 0.05, sb[k] = 0.06;
          rec[k] = snowy ? 0.5 : 0;
          rim[k] = 0;
        }
        if (x >= CHIM && x <= CHIM + 1 && y >= CHIM_TOP && y < eave - 4) {
          mat[k] = WALL2;
          const s = x === CHIM ? 1 : 0.55;
          sr[k] = 0.2 * s, sg[k] = 0.21 * s, sb[k] = 0.27 * s;
          rim[k] = 0;
        }
      }
    }
    for (const [tx, th] of [[214, 7], [217.8, 10], [246.5, 9], [250, 6], [254.5, 8]]) {
      spruce(tx, th, 2.2, shoreTop(tx) + 0.5, (k) => mat[k] === WALL2 || mat[k] === ROOF3 || mat[k] === PANE3 || mat[k] === DOOR);
    }
    const lampLand = new Float32Array(WL * W10);
    for (let r = 0; r < WL; r++) {
      for (let x = 0; x < W10; x++) {
        const k = r * W10 + x, m = mat[k];
        if (m === PANE3 || m === WALL2 || m === ROOF3 || m === DOOR)
          continue;
        let g = 0;
        for (const [lx, s] of LAMPS) {
          const wx = x + 0.5 - lx, wy = r + 0.5 - (cabBase - 2.5);
          const d = Math.sqrt(wx * wx * 0.6 + wy * wy * 2.2);
          g += s * Math.exp(-d / 5.5) * 0.6;
        }
        lampLand[k] = g * (m === AIR ? 0.3 : m === TREE2 ? 0.4 : 0.75 + 0.5 * hash15(x, r + 31));
      }
    }
    const haze = new Float32Array(WL * W10);
    for (let k = 0; k < WL * W10; k++)
      haze[k] = fbm9(k % W10 * 0.04, Math.floor(k / W10) * 0.07, 3);
    const star = new Float32Array(WL * W10);
    for (let k = 0; k < WL * W10; k++) {
      const h = hash15(k % W10, Math.floor(k / W10) + 101);
      if (h > 0.986)
        star[k] = 0.35 + (h - 0.986) * 45;
    }
    const gap = new Uint8Array(H10);
    for (let r = WL; r < H10; r++)
      gap[r] = hash15(r, 404) < 0.3 ? 1 : 0;
    const baseA = new Float32Array(W10), tallA = new Float32Array(W10), envA = new Float32Array(W10);
    const baseB = new Float32Array(W10), envB = new Float32Array(W10);
    const RAYS = 4 * W10;
    const raysA = new Float32Array(RAYS + 2), raysB = new Float32Array(RAYS + 2);
    const R6 = new Float32Array(WL * W10), G3 = new Float32Array(WL * W10), B = new Float32Array(WL * W10);
    const lightX = new Float32Array(W10);
    const ray = (arr, u) => {
      const s = u * 4;
      let i = Math.floor(s);
      const f = s - i;
      i = (i % RAYS + RAYS) % RAYS;
      return arr[i] + (arr[i + 1] - arr[i]) * f;
    };
    const light = createFjordLight();
    const render2 = (t, { color } = {}) => {
      light.update(t);
      for (let x = 0; x < W10; x++) {
        const column = light.column(x - OFFSET2);
        baseA[x] = column.base;
        tallA[x] = column.height;
        envA[x] = column.envelope;
        baseB[x] = column.behind;
        envB[x] = column.rear;
      }
      for (let x = 0; x < W10; x++) {
        let s = 0;
        for (let d = -24; d <= 24; d += 6) {
          const xx = Math.min(W10 - 1, Math.max(0, x + d));
          s += envA[xx] + 0.4 * envB[xx];
        }
        lightX[x] = s / 9;
      }
      const flick = 0.92 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 7.1);
      for (let r = 0; r < WL; r++) {
        const y = r + 0.5;
        const v = y / WL;
        for (let x = 0; x < W10; x++) {
          const k = r * W10 + x;
          const m = mat[k];
          let cr, cg, cb;
          if (m === AIR) {
            [cr, cg, cb] = light.at(x - OFFSET2, y);
            const a = envA[x];
            const st = star[k];
            if (st > 0) {
              const tw = 0.7 + 0.3 * Math.sin(t * (1.3 + 3 * hash15(x, r)) + 6.28 * hash15(r, x));
              const s = st * tw * clamp12(1 - a * 1.6) * smooth10(WL - 2, 30, y);
              cr = Math.max(cr, s * 0.9), cg = Math.max(cg, s * 0.94), cb = Math.max(cb, s);
            }
          } else {
            cr = sr[k], cg = sg[k], cb = sb[k];
            const L3 = lightX[x] * rec[k];
            cr += L3 * 0.03, cg += L3 * 0.14, cb += L3 * 0.1;
            const e = rim[k];
            if (e > 0) {
              const q = e * (m === TREE2 ? 0.2 + 0.45 * lightX[x] : 0.05 + 0.22 * lightX[x]);
              cr += q * 0.25, cg += q * 0.95, cb += q * 0.7;
            }
            if (m === PANE3) {
              const f = flick + 0.04 * Math.sin(t * 5.3 + x);
              cr = f, cg = 0.76 * f, cb = 0.38 * f;
            } else if (m === DOOR) {
              if (x === DOOR_X[1] && r > eave + 1)
                cr = 0.55 * flick, cg = 0.36 * flick, cb = 0.14 * flick;
            }
          }
          const lg = lampLand[k] * flick;
          if (lg > 0)
            cr += lg, cg += lg * 0.62, cb += lg * 0.26;
          R6[k] = cr, G3[k] = cg, B[k] = cb;
        }
      }
      for (let r = 0; r < H10; r++) {
        const y = r + 0.5;
        let floor = 0.1, fade = 1;
        const dw = y - WL;
        const deep = r >= WL ? mix9(1, 0.45, dw / (H10 - WL)) : 1;
        const ry = WL - 1 - (r - WL) - Math.round(0.4 * Math.sin(r * 0.9 + t * 0.6));
        const r0 = Math.max(0, ry) * W10, r1 = Math.max(0, ry - 1) * W10, r2 = Math.max(0, ry - 2) * W10;
        for (let x = 0; x < W10; x++) {
          const k = r * W10 + x;
          let cr, cg, cb;
          if (r < WL) {
            cr = R6[k], cg = G3[k], cb = B[k];
            const m = mat[k];
            floor = m === AIR ? 0.1 : m === NEAR2 ? 0.05 : m === TREE2 ? 0.04 : 0.06;
          } else {
            const wave2 = noise11(x * 0.04 + t * 0.05, r * 0.55 - t * 0.35);
            const sx = x + (0.5 + dw * 0.12) * Math.sin(r * 1.3 + t * 1.6 + wave2 * 4);
            let ix = Math.floor(sx);
            const fx = sx - ix;
            ix = Math.max(0, Math.min(W10 - 2, ix));
            const a0 = r0 + ix, a1 = r1 + ix, a2 = r2 + ix;
            const sky = mat[a0] === AIR;
            let kr = (sky ? 0.55 : 0.64) * (0.82 + 0.3 * wave2) * deep;
            if (sky && gap[r] && wave2 < 0.45)
              kr *= 0.12;
            const ms = mat[a0];
            if (ms === PANE3)
              kr *= 0.4;
            else if (ms === WALL2 || ms === ROOF3 || ms === DOOR)
              kr *= 0.7;
            const gx = 1 - fx;
            cr = ((R6[a0] * gx + R6[a0 + 1] * fx) * 0.5 + (R6[a1] * gx + R6[a1 + 1] * fx) * 0.3 + (R6[a2] * gx + R6[a2 + 1] * fx) * 0.2) * kr;
            cg = ((G3[a0] * gx + G3[a0 + 1] * fx) * 0.5 + (G3[a1] * gx + G3[a1 + 1] * fx) * 0.3 + (G3[a2] * gx + G3[a2 + 1] * fx) * 0.2) * kr;
            cb = ((B[a0] * gx + B[a0 + 1] * fx) * 0.5 + (B[a1] * gx + B[a1 + 1] * fx) * 0.3 + (B[a2] * gx + B[a2 + 1] * fx) * 0.2) * kr;
            if (ms !== WALL2 && ms !== DOOR)
              cr += 0.02, cg += 0.035, cb += 0.065;
            if (r === WL) {
              const e = 0.3 * (0.3 + 0.7 * smooth10(0.25, 0.75, noise11(x * 0.3, t * 0.4)));
              cr += e * 0.6, cg += e * 0.85, cb += e;
            }
            if (dw < 14 && x > 218 && x < 246) {
              const rip = noise11(x * 0.5 - t * 0.2, r * 1.4 - t * 1.5);
              for (const [lx, s] of LAMPS) {
                const lw = 1 + dw * 0.1;
                const q = (x + 0.5 - lx) / lw;
                const g = Math.exp(-q * q) * Math.exp(-dw / 8) * smooth10(0.3, 0.65, rip) * s * 1.6 * flick;
                cr += g, cg += g * 0.68, cb += g * 0.28;
              }
            }
            if (dw < 5 && (x === 25 || x === 40 || x === 50)) {
              cr = 0.09;
              cg = 0.075;
              cb = 0.08;
            }
            floor = sky ? 0.07 * deep : 0.03;
            fade = smooth10(H10 + 3, H10 - 12, y);
          }
          const peak = Math.max(cr, cg, cb, 1e-4);
          const level = clamp12(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95) * fade;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER8[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS8[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER8[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp12(cr * s), clamp12(cg * s), clamp12(cb * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H10; r++)
        lines.push(out.slice(r * W10, (r + 1) * W10).join(""));
      return lines.join("\n");
    };
    render2.light = light;
    render2.shade = (rgb3, x, y, floor) => {
      const peak = Math.max(...rgb3, 1e-4), level = clamp12(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95);
      const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER8[(y & 3) * 4 + (x & 3)])));
      const want = step ? Math.min(1, (level + 0.06) / COVER8[step]) : 0, s = (0.3 + 0.7 * want) / peak;
      const ink = P5[nearest(...rgb3.map((v) => clamp12(v * s)))];
      return ink.map((v, i) => backdrop[i] + (v - backdrop[i]) * COVER8[step]);
    };
    return render2;
  }

  // web/artwork/fjord-panorama.js
  var scene3 = wideScene(aurora_fjord_exports, 18, 59);
  var meta36 = scene3.meta;
  var fjord_panorama_default = scene3.default;

  // web/artwork/prism-city.ts
  var prism_city_exports = {};
  __export(prism_city_exports, {
    default: () => prismCity,
    meta: () => meta37
  });
  var meta37 = {
    name: "prism city",
    category: "scenes",
    note: "a black spire and an orange cloud over a blue hour city and its river",
    cols: 386,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#06080f",
    palette: [
      "#111a33",
      "#16213f",
      "#1c2a50",
      "#233463",
      "#2b4077",
      "#364e8b",
      "#445f9f",
      "#5874b2",
      "#7089c0",
      "#8a9cc4",
      "#a3b1cf",
      "#c8d2e4",
      "#eef1f6",
      "#ffffff",
      "#ffe9ae",
      "#ffd27c",
      "#4a2a2a",
      "#6e3a24",
      "#9a4a1c",
      "#c85f17",
      "#f38020",
      "#f8a040",
      "#fbc06e",
      "#ffdca6",
      "#3a3352",
      "#544766",
      "#0e1220",
      "#1a2030",
      "#283044",
      "#9c2a26",
      "#ff4b3e"
    ]
  };
  var W11 = meta37.cols;
  var H11 = 100;
  var LOOP4 = 12;
  var TAU6 = Math.PI * 2;
  var BANK = 64;
  var WL2 = 70;
  var TX2 = W11 / 2 + 0.5;
  var SHAFT_HALF = 7;
  var HALF4 = 10;
  var SHOULDER = 37;
  var APEX = SHOULDER - HALF4 * Math.sqrt(3);
  var CLOUD_BASE = 42;
  var DOTS9 = " \xB7\u2022\u25CF";
  var COVER9 = [0, 0.3, 0.6, 1];
  var BAYER9 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SKY4 = 0;
  var CLOUD = 1;
  var BACK4 = 2;
  var FRONT2 = 3;
  var TOWER2 = 4;
  var SPIRE = 5;
  var DECK = 6;
  var ARCH = 7;
  var WATER3 = 8;
  function hash16(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise12(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash16(xi, yi), b = hash16(xi + 1, yi), c = hash16(xi, yi + 1), d = hash16(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm10(x, y, octaves) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise12(x * f, y * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp13 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth11 = (a, b, v) => {
    const k = clamp13((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix10 = (a, b, k) => a + (b - a) * k;
  var hex10 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  function cloudDist(x, y) {
    const circ = (cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
    const bx = Math.max(62 - x, x - 128, 0), by = Math.max(32 - y, 0);
    let d = Math.min(circ(84, 25, 17), circ(114, 30, 11), circ(64, 35, 7), circ(126, 36, 6), Math.hypot(bx, by) - 0.01);
    d += (fbm10(x * 0.13, y * 0.13, 3) - 0.5) * 3.2 * smooth11(CLOUD_BASE, CLOUD_BASE - 6, y);
    return Math.max(d, y - CLOUD_BASE);
  }
  function prismCity() {
    const P5 = meta37.palette.map(hex10);
    const N4 = W11 * H11;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const back = [];
    for (let x = -2, i = 0; x < W11; i++) {
      const w = 5 + Math.floor(hash16(i, 1) * 7);
      const top3 = 55 + Math.floor(hash16(i, 2) * 6) - Math.round(7 * Math.exp(-(((x - W11 / 2) / 45) ** 2)));
      back.push({ x0: x, x1: x + w, top: top3, kind: hash16(i, 3) < 0.5 ? 2 : 0 });
      x += w;
    }
    const front = [
      // a few tall ones, so the skyline has a shape and frames the tower
      { x0: 28, x1: 37, top: 41, kind: 0 },
      { x0: 59, x1: 67, top: 46, kind: 1 },
      { x0: 234, x1: 243, top: 44, kind: 0 },
      { x0: 259, x1: 266, top: 39, kind: 1 }
    ];
    for (let x = -3, i = 0; x < W11; i++) {
      const w = 6 + Math.floor(hash16(i, 11) * 9);
      let top3 = 52 + Math.floor(hash16(i, 12) * 10);
      if (x + w > TX2 - 14 && x < TX2 + 15) top3 = Math.max(top3, 58);
      front.push({ x0: x, x1: x + w, top: top3, kind: Math.floor(hash16(i, 13) * 3) });
      x += w + Math.floor(hash16(i, 14) * 2);
    }
    const mat = new Uint8Array(N4);
    const sR = new Float32Array(N4), sG = new Float32Array(N4), sB = new Float32Array(N4);
    const flo = new Float32Array(N4);
    const win = new Float32Array(N4);
    const edge = new Float32Array(N4).fill(-1);
    const stars = [];
    const reds = [];
    const SHAFT = BANK - SHOULDER, SIDE5 = 2 * HALF4;
    const PATH = SHAFT + SIDE5;
    for (let r = 0; r < WL2; r++) {
      for (let x = 0; x < W11; x++) {
        const k = r * W11 + x;
        const xc = x + 0.5, y = r + 0.5;
        const v = y / BANK;
        const veil = 0.9 + 0.2 * fbm10(x * 0.04, y * 0.07, 3);
        const low = Math.exp(-(BANK - y) / 7) * 0.2;
        let cr = (0.025 + 0.2 * v * v) * veil + low * 0.75;
        let cg = (0.045 + 0.29 * v * v) * veil + low * 0.55;
        let cb = (0.12 + 0.48 * Math.pow(v, 1.5)) * veil + low * 0.5;
        let m = SKY4, fl = 0.15;
        const d = cloudDist(xc - 93, y);
        if (d < 1.2) {
          const c = smooth11(1.2, -1.2, d);
          const lb = Math.pow(smooth11(6, CLOUD_BASE, y), 1.6);
          const hb = Math.exp(-(((xc - TX2 + 2.5) / 40) ** 2));
          const puff = fbm10(x * 0.09, y * 0.12, 4) - fbm10(x * 0.09, (y + 2.5) * 0.12, 4);
          const belly = smooth11(CLOUD_BASE - 7, CLOUD_BASE - 1, y) * 0.25;
          const b = clamp13(0.1 + 0.8 * lb * (0.55 + 0.45 * hb) + 1 * puff + belly);
          let kr, kg, kb;
          if (b < 0.35) kr = mix10(0.28, 0.6, b / 0.35), kg = mix10(0.14, 0.27, b / 0.35), kb = mix10(0.16, 0.12, b / 0.35);
          else if (b < 0.72) kr = mix10(0.6, 0.95, (b - 0.35) / 0.37), kg = mix10(0.27, 0.5, (b - 0.35) / 0.37), kb = mix10(0.12, 0.12, (b - 0.35) / 0.37);
          else kr = mix10(0.95, 1, (b - 0.72) / 0.28), kg = mix10(0.5, 0.85, (b - 0.72) / 0.28), kb = mix10(0.12, 0.6, (b - 0.72) / 0.28);
          const s = 0.35 + 0.65 * b;
          cr = mix10(cr, kr * s, c), cg = mix10(cg, kg * s, c), cb = mix10(cb, kb * s, c);
          if (c > 0.5) m = CLOUD;
        }
        if (m === SKY4) {
          const halo = Math.exp(-Math.max(0, d) / 4.5) * (0.08 + 0.22 * smooth11(20, CLOUD_BASE + 4, y)) * Math.exp(-(((xc - TX2 + 4.5) / 50) ** 2));
          cr += halo, cg += halo * 0.45, cb += halo * 0.12;
          if (y < 26 && d > 3 && hash16(x, r * 3 + 11) > 0.99) stars.push([k, 1 + Math.floor(hash16(x, r) * 3), hash16(r, x) * TAU6]);
        }
        for (const b of back) {
          if (xc < b.x0 || xc >= b.x1 || y < b.top || y >= BANK) continue;
          m = BACK4;
          const lx = x - Math.floor(b.x0), ry = r - b.top;
          cr = 0.06, cg = 0.085, cb = 0.16;
          if (ry === 0) cr += 0.04, cg += 0.05, cb += 0.08;
          if (lx === 0) cr -= 0.02, cg -= 0.025, cb -= 0.04;
          const hz = smooth11(BANK - 14, BANK, y) * 0.04;
          cr += hz, cg += hz * 1.1, cb += hz * 1.4;
          fl = 0.05;
          if (ry >= 2 && ry % 2 === 0 && lx % 2 === 1 && xc < b.x1 - 1 && hash16(k, 4) < (b.kind === 2 ? 0.18 : 0.3)) win[k] = (hash16(k, 5) < 0.3 ? -1 : 1) * (0.35 + 0.2 * hash16(k, 6));
        }
        for (let bi = 0; bi < front.length; bi++) {
          const b = front[bi];
          if (xc < b.x0 || xc >= b.x1 || y < b.top || y >= BANK) continue;
          m = FRONT2;
          const lx = x - Math.floor(b.x0), ry = r - b.top, bw = b.x1 - b.x0;
          const tone = 0.85 + 0.3 * hash16(bi, 31);
          cr = 0.025 * tone, cg = 0.033 * tone, cb = 0.065 * tone;
          if (ry === 0) cr += 0.07, cg += 0.09, cb += 0.14;
          if (lx === bw - 1) cr += 0.03, cg += 0.04, cb += 0.07;
          fl = 0.02;
          win[k] = 0;
          if (ry >= 2 && lx >= 1 && lx < bw - 1) {
            let lit = 0;
            if (b.kind === 0) lit = ry % 2 === 0 && lx % 2 === 1 && hash16(k, 7) < 0.4 ? 1 : 0;
            else if (b.kind === 1) lit = ry % 3 === 0 && hash16(bi * 64 + ry, 8) < 0.4 && hash16(k, 8) < 0.75 ? 1 : 0;
            else lit = ry % 2 === 0 && lx % 3 === 1 && hash16(k, 9) < 0.3 ? 1 : 0;
            if (lit) win[k] = (hash16(bi, 10) < 0.35 ? -1 : 1) * (0.6 + 0.35 * hash16(k, 11));
          }
          if (b.top < 50 && ry === 0 && lx === Math.floor(bw / 2)) reds.push([x, r - 1, hash16(bi, 12) * 2]);
        }
        const dx = Math.abs(xc - TX2);
        if (y >= SHOULDER && y < BANK && dx <= SHAFT_HALF) {
          m = TOWER2;
          win[k] = 0;
          cr = 0.01, cg = 0.012, cb = 0.022;
          if (xc - TX2 > SHAFT_HALF - 1) cr += 0.05, cg += 0.07, cb += 0.11;
          if (r % 4 === 0) cr += 8e-3, cg += 0.01, cb += 0.016;
          fl = 0;
          if (dx > SHAFT_HALF - 1) edge[k] = (BANK - y) / PATH;
        }
        if (y >= APEX && y < SHOULDER) {
          const hw = (y - APEX) / (SHOULDER - APEX) * HALF4;
          if (dx <= hw + 0.25) {
            m = SPIRE;
            win[k] = 0;
            cr = 0.012, cg = 0.012, cb = 0.02;
            fl = 0;
            if (dx > hw - 1) {
              edge[k] = (SHAFT + (SHOULDER - y) / (SHOULDER - APEX) * SIDE5) / PATH;
              cr += 0.05, cg += 0.05, cb += 0.065;
            }
          }
        }
        if (y >= BANK) {
          const ax = x % 16;
          const crown = BANK + 2.2 + 2.6 * ((ax - 8.5) / 6.5) ** 2;
          if (y < BANK + 2 || ax < 2 || y < crown) {
            m = DECK;
            const s = r === BANK ? 0.1 : 0.03 + 0.015 * fbm10(x * 0.4, y * 0.4, 2);
            cr = s * 0.9, cg = s, cb = s * 1.5;
            fl = 0.02;
            if (ax === 0 && r === BANK + 2) cr = 0.95, cg = 0.72, cb = 0.4, fl = 0.3;
          } else {
            m = ARCH;
            cr = 0.012, cg = 0.016, cb = 0.03;
            fl = 0.02;
          }
        }
        mat[k] = m;
        sR[k] = cr, sG[k] = cg, sB[k] = cb, flo[k] = fl;
      }
    }
    const ph1 = new Float32Array(N4), ph2 = new Float32Array(N4);
    for (let r = WL2; r < H11; r++) {
      for (let x = 0; x < W11; x++) {
        const k = r * W11 + x;
        mat[k] = WATER3;
        ph1[k] = fbm10(x * 0.05, r * 0.4, 3) * 9;
        ph2[k] = fbm10(x * 0.03 + 40, r * 0.25, 3) * 7;
      }
    }
    const fR = new Float32Array(N4), fG = new Float32Array(N4), fB = new Float32Array(N4);
    const fF = new Float32Array(N4);
    const w1 = TAU6 * 3 / LOOP4, w2 = TAU6 * 2 / LOOP4;
    const TRAIN = 4 * 13 - 1;
    const lc = new Uint8Array(W11);
    const lRow = new Float32Array(W11 * 8), lA = new Float32Array(W11 * 8);
    const lR = new Float32Array(W11 * 8), lG = new Float32Array(W11 * 8), lB = new Float32Array(W11 * 8);
    const glow = (lx, ly, rad, a, gr, gg, gb, skipTower) => {
      const n = Math.ceil(rad * 3);
      for (let r = Math.max(0, Math.floor(ly - n)); r < Math.min(WL2, ly + n); r++) {
        for (let x = Math.max(0, Math.floor(lx - n)); x < Math.min(W11, lx + n); x++) {
          const k = r * W11 + x;
          if (skipTower && (mat[k] === TOWER2 || mat[k] === SPIRE)) continue;
          const dd = Math.hypot(x + 0.5 - lx, r + 0.5 - ly);
          const g = a * Math.exp(-dd / rad);
          fR[k] += g * gr, fG[k] += g * gg, fB[k] += g * gb;
        }
      }
    };
    return (t, { color } = {}) => {
      const tl = (t % LOOP4 + LOOP4) % LOOP4;
      const run = tl % 4 / 1.6;
      const flare = Math.exp(-(((tl % 4 - 1.75) / 0.35) ** 2));
      const blink = tl % 1.5 < 0.3 ? 1 : 0.15;
      const head = (t * 25 + W11 / 2 + 30) % (W11 + 100) - 10;
      fF.set(flo);
      for (let r = 0; r < WL2; r++) {
        for (let x = 0; x < W11; x++) {
          const k = r * W11 + x;
          let cr = sR[k], cg = sG[k], cb = sB[k];
          const wv = win[k];
          if (wv !== 0) {
            const ph = hash16(k, 21) * LOOP4;
            const on = hash16(k, 22) < 0.7 ? true : hash16(k, 23 + Math.floor((tl + ph) / 3) % 4) < 0.55;
            if (on) {
              const s = Math.abs(wv);
              if (wv > 0) cr += s, cg += s * 0.78, cb += s * 0.42;
              else cr += s * 0.82, cg += s * 0.88, cb += s;
            }
          }
          const e = edge[k];
          if (e >= 0 && run < 1.5) {
            const hold = run <= 1 ? 1 : smooth11(1.5, 1, run);
            const g = (e <= run ? 0.3 + 0.7 * Math.exp(-(run - e) * 10) : Math.exp(-(((e - run) * 40) ** 2))) * hold;
            cr += g, cg += g, cb += g;
          }
          fR[k] = cr, fG[k] = cg, fB[k] = cb;
        }
      }
      for (const [k, rate, ph] of stars) {
        const s = 0.35 + 0.3 * Math.sin(TAU6 * rate * tl / LOOP4 * 3 + ph);
        fR[k] = Math.max(fR[k], s * 0.9), fG[k] = Math.max(fG[k], s * 0.93), fB[k] = Math.max(fB[k], s);
      }
      for (const [x, r, ph] of reds) {
        const on = (tl + ph) % 2 < 0.45 ? 1 : 0;
        if (!on) continue;
        const k = r * W11 + x;
        fR[k] = 1, fG[k] = 0.3, fB[k] = 0.25;
        glow(x + 0.5, r + 0.5, 1.2, 0.35, 1, 0.25, 0.2, false);
      }
      for (let x = Math.max(0, Math.floor(head - TRAIN)); x < Math.min(W11, head + 1); x++) {
        const u = Math.floor(head - x);
        if (u < 0 || u >= TRAIN || u % 13 === 12) continue;
        const c = u % 13;
        for (let r = BANK - 4; r < BANK; r++) {
          const k = r * W11 + x;
          let cr = 0.12, cg = 0.14, cb = 0.2;
          const row = r - (BANK - 4);
          if (row === 0) cr = 0.2, cg = 0.23, cb = 0.3;
          else if (row === 3) cr = 0.04, cg = 0.05, cb = 0.08;
          else if (c > 0 && c < 11 && c % 3 !== 0) cr = 0.8, cg = 0.68, cb = 0.45;
          if (u === 0 && row === 2) cr = 1, cg = 1, cb = 1;
          fR[k] = cr, fG[k] = cg, fB[k] = cb;
          fF[k] = 0.1;
        }
      }
      if (head >= 0 && head < W11 + 6) glow(head + 1, BANK - 1.5, 2.2, 0.45, 1, 0.95, 0.85, false);
      const bk = Math.floor(APEX - 1) * W11 + Math.floor(TX2);
      const bv = Math.max(blink, flare);
      fR[bk] += bv, fG[bk] += bv, fB[bk] += bv;
      glow(TX2, APEX - 0.5, 1.4 + 2.2 * flare, 0.3 * blink + 0.75 * flare, 1, 0.98, 0.95, true);
      lc.fill(0);
      for (let x = 0; x < W11; x++) {
        for (let r = WL2 - 1; r > CLOUD_BASE && lc[x] < 8; r--) {
          const k = r * W11 + x;
          const train2 = r >= BANK - 4 && head - x >= 0 && head - x < TRAIN;
          if ((mat[k] === SKY4 || mat[k] === CLOUD) && !train2) continue;
          const pk = Math.max(fR[k], fG[k], fB[k]);
          if (pk < 0.45) continue;
          const i = x * 8 + lc[x]++;
          lRow[i] = r, lA[i] = 0.55 * Math.min(0.8, pk - 0.3) / pk;
          lR[i] = fR[k], lG[i] = fG[k], lB[i] = fB[k];
        }
      }
      {
        const x = Math.floor(TX2), i = x * 8 + Math.min(7, lc[x]);
        lc[x] = Math.min(8, lc[x] + 1);
        lRow[i] = APEX - 1, lA[i] = 0.5 * bv + 0.2;
        lR[i] = 1, lG[i] = 1, lB[i] = 1;
      }
      for (let r = WL2; r < H11; r++) {
        const d = r - WL2 + 0.5;
        const src = WL2 - 0.5 - d * 2.1 - d * d * 0.015;
        const near = d / (H11 - WL2);
        for (let x = 0; x < W11; x++) {
          const k = r * W11 + x;
          const w = 0.55 * Math.sin(x * 0.09 + r * 1.3 + ph1[k] - w1 * tl) + 0.45 * Math.sin(x * 0.04 - r * 0.7 + ph2[k] + w2 * tl);
          const swell = 0.5 + 0.45 * w;
          let cr = (0.045 - 0.015 * near) * swell, cg = (0.085 - 0.025 * near) * swell, cb = (0.2 - 0.06 * near) * swell;
          const wob = (0.55 * Math.sin(r * 0.8 + 1.7 * Math.sin(x * 0.05) - w1 * 2 * tl) + 0.45 * Math.sin(r * 0.37 + x * 0.03 + w2 * tl)) * (0.6 + 2.6 * near);
          const sx = Math.min(W11 - 1, Math.max(0, Math.round(x + wob)));
          let rr = 0, gg = 0, bb = 0;
          for (let i = 0; i < 3; i++) {
            const j = Math.max(0, Math.min(WL2 - 1, Math.round(src - i * 1.2))) * W11 + sx;
            rr += fR[j], gg += fG[j], bb += fB[j];
          }
          const dash = 0.3 + 0.9 * smooth11(-0.2, 0.6, Math.sin(r * 1.1 + ph2[k] - w1 * 2 * tl));
          const ma = 0.16 * (0.5 + 0.5 * swell + 0.3 * dash);
          rr *= ma, gg *= ma, bb *= ma;
          for (let i = sx * 8, e = i + lc[sx]; i < e; i++) {
            const dm = (WL2 - lRow[i]) / 2.1;
            const g = lA[i] * dash * smooth11(-1.5, dm * 0.4 + 0.5, d) * Math.exp(-Math.max(0, d - dm) / 9) * (0.85 - 0.3 * near);
            rr += lR[i] * g, gg += lG[i] * g, bb += lB[i] * g;
          }
          const kill = 1 - 0.85 * clamp13((rr - bb) * 3);
          cr = cr * kill + rr, cg = cg * kill + gg, cb = cb * kill + bb;
          const haze = Math.exp(-d / 2.2) * 0.06;
          cr += haze * 0.7, cg += haze * 0.85, cb += haze;
          fR[k] = cr, fG[k] = cg, fB[k] = cb;
          fF[k] = 0.14;
        }
      }
      for (let r = 0; r < H11; r++) {
        const fade = r >= WL2 ? smooth11(H11, H11 - 16, r + 0.5) : 1;
        for (let x = 0; x < W11; x++) {
          const k = r * W11 + x;
          const source = r * W11 + x;
          const cr = fR[source], cg = fG[source], cbl = fB[source];
          const floor = fF[source];
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const level = clamp13(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95) * fade;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER9[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS9[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER9[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp13(cr * s), clamp13(cg * s), clamp13(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H11; r++) lines.push(out.slice(r * W11, (r + 1) * W11).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/lava-lounge.js
  var lava_lounge_exports = {};
  __export(lava_lounge_exports, {
    default: () => lamps,
    meta: () => meta38
  });
  var width = 36;
  var count = 15;
  var rows = 60;
  var cols = width * count;
  var wax = ["#55efdb", "#80aaff", "#c690ff", "#ff75ae", "#ff9156", "#ffd678"];
  var meta38 = {
    name: "lava wall",
    aliases: ["lava-lounge"],
    category: "scenes",
    halftone: true,
    clearGaps: true,
    cols,
    rows,
    cell: 1,
    fps: 12,
    ground: "#090b17",
    palette: [...wax, "#48516c", "#bacbe2", "#202a44"]
  };
  function lamps({ seed = 0 } = {}) {
    const glass = Array.from({ length: count }, (_, i) => ({
      ink: (i + seed % wax.length) % wax.length,
      phase: i * 2.4 + seed % 17,
      speed: 0.32 + 0.025 * (i % 5)
    }));
    return (time, { color } = {}) => {
      const lines = Array.from({ length: rows }, () => "");
      for (const [i, lamp] of glass.entries()) {
        const t = time * lamp.speed + lamp.phase;
        const drops = [0, 2.1, 4.2].map((p, j) => ({
          x: Math.sin(t * 1.4 + p) * 3,
          y: 28 + Math.cos(t + p) * 18,
          radius: [21, 12, 31][j]
        }));
        for (let y = 0; y < rows; y++) {
          const edge = 5 + Math.min(y - 7, 31) * 0.21 - Math.max(0, y - 38) * 0.55;
          for (let col = 0; col < width; col++) {
            const x = col - 17.5, d = Math.abs(x);
            let level = 0, ink = lamp.ink;
            if (y === 56 || y === 58) {
              ink = 6;
              level = y === 56 ? 2 : 1;
            } else if (y >= 7 && y <= 47 && d <= edge) {
              let heat = 12 / (49 - y) + 4 / (y - 5);
              for (const drop of drops) heat += drop.radius / (1 + (x - drop.x) ** 2 + ((y - drop.y) * 0.78) ** 2);
              level = heat > 2 ? 3 : heat > 1.25 ? 2 : 1;
              if (edge - d < 1) {
                ink = x < 0 ? 7 : 6;
                level = 2;
              }
            } else if (y >= 3 && y < 7 && d < 5 || y >= 48 && y < 56 && d < 5 + (y - 48) * 0.65) {
              ink = x < -2 ? 7 : 6;
              level = y === 48 || y === 6 ? 3 : 2;
            } else if (y > 6 && y < 48 && d < edge + 3) {
              ink = 8;
              level = 2;
            }
            lines[y] += " \xB7\u2022\u25CF"[level];
            if (color) color[y * cols + i * width + col] = ink;
          }
        }
      }
      return lines.join("\n");
    };
  }

  // web/artwork/caldera-prism.js
  var caldera_prism_exports = {};
  __export(caldera_prism_exports, {
    default: () => calderaPrism,
    meta: () => meta41
  });

  // web/artwork/volcano-night.ts
  var meta39 = {
    name: "volcano night",
    category: "scenes",
    note: "a volcano erupting at night, lava rivers, an ash plume full of lightning",
    cols: 200,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#070405",
    palette: [
      "#5a1a10",
      "#7a2410",
      "#982e0e",
      "#b8380b",
      "#d4480b",
      "#ea5e10",
      "#f77a18",
      "#ff9628",
      "#ffb244",
      "#ffcc63",
      "#ffe28c",
      "#fff3c0",
      "#fffcec",
      "#4a3a37",
      "#63504b",
      "#7d6863",
      "#98827b",
      "#b39d94",
      "#cdb9af",
      "#8a4a3a",
      "#a85a40",
      "#c87048",
      "#3c4258",
      "#5d6280",
      "#8a90b4",
      "#b4b9dc",
      "#dfe2f7",
      "#b9a8ff",
      "#f4f0ff",
      "#1a1012",
      "#2c1a18"
    ]
  };
  var W12 = 200;
  var H12 = 100;
  var CX4 = 100;
  var RIM2 = 40;
  var BASE4 = 86;
  var HIGH = BASE4 - RIM2;
  var SPAN2 = 32;
  var PLAIN2 = 76;
  var SHORE2 = 81;
  var DOTS10 = " \xB7\u2022\u25CF";
  var COVER10 = [0, 0.3, 0.6, 1];
  var BAYER10 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SKY5 = 0;
  var ROCK = 1;
  var LAKE = 2;
  function hash17(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise13(x, y, px = 0, py = 0) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1, y0 = yi, y1 = yi + 1;
    if (px) x0 = (xi % px + px) % px, x1 = (x0 + 1) % px;
    if (py) y0 = (yi % py + py) % py, y1 = (y0 + 1) % py;
    const a = hash17(x0, y0), b = hash17(x1, y0), c = hash17(x0, y1), d = hash17(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm11(x, y, octaves, py = 0) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise13(x * f, y * f, 0, py * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp14 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth12 = (a, b, v) => {
    const k = clamp14((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix11 = (a, b, k) => a + (b - a) * k;
  var hex11 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var coneY = (x) => {
    const d = Math.abs(x - CX4);
    if (d < 6) return RIM2 + 0.9 * (1 - (d / 6) ** 2) - 0.6;
    return BASE4 - HIGH / (1 + ((d - 6) / SPAN2) ** 1.6) + 1.4 * (fbm11(x * 0.13, 1.3, 3) - 0.5) * smooth12(6, 20, d);
  };
  var reach = (y) => {
    const f = (BASE4 - y) / HIGH;
    if (f >= 1) return 6;
    if (f <= 0.05) return 95;
    return Math.min(95, 6 + SPAN2 * Math.pow(1 / f - 1, 1 / 1.6));
  };
  var plumeX = (y) => CX4 + 0.01 * (RIM2 - y) ** 2;
  var plumeW = (y) => 8 + 27 * Math.pow(Math.max(0, RIM2 - y) / RIM2, 0.55) + 16 * smooth12(14, -3, y);
  function volcanoNight() {
    const P5 = meta39.palette.map(hex11);
    const N4 = W12 * H12;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const mat = new Uint8Array(N4);
    const rock = new Float32Array(N4);
    const crack = new Float32Array(N4);
    const phase2 = new Float32Array(N4);
    const shoreAt = new Float32Array(W12);
    const topAt = new Float32Array(W12);
    for (let x = 0; x < W12; x++) {
      shoreAt[x] = SHORE2 + 2 * (fbm11(x * 0.045, 9, 3) - 0.5) * 2 + 0.7 * noise13(x * 0.3, 2);
      topAt[x] = Math.min(coneY(x + 0.5), PLAIN2 + 1.6 * (fbm11(x * 0.06, 5, 3) - 0.5));
    }
    const cellPt = (i, j) => [i + hash17(i, j * 7 + 1), j + hash17(i * 3 + 5, j)];
    for (let r = 0; r < H12; r++) {
      for (let x = 0; x < W12; x++) {
        const k = r * W12 + x;
        const y = r + 0.5;
        if (y >= shoreAt[x]) mat[k] = LAKE;
        else if (y >= topAt[x]) {
          mat[k] = ROCK;
          rock[k] = 0.55 * fbm11(x * 0.3 + y * 0.04 * (x < CX4 ? -1 : 1) * 3, y * 0.07, 3) + 0.45 * fbm11(x * 0.5, y * 0.5, 2);
          if (y > PLAIN2 - 3) {
            const sx = x / 7, sy = (y - PLAIN2) / 2.6 + 40;
            const ix = Math.floor(sx), iy = Math.floor(sy);
            let f1 = 9, f2 = 9;
            for (let j = iy - 1; j <= iy + 1; j++)
              for (let i = ix - 1; i <= ix + 1; i++) {
                const [px, py] = cellPt(i, j);
                const d = Math.hypot(px - sx, py - sy);
                if (d < f1) f2 = f1, f1 = d;
                else if (d < f2) f2 = d;
              }
            const near = smooth12(PLAIN2 - 3, PLAIN2 + 3, y);
            crack[k] = smooth12(0.16, 0.02, f2 - f1) * near * (0.4 + 0.6 * fbm11(x * 0.08, y * 0.2, 2));
            phase2[k] = fbm11(x * 0.05, y * 0.1, 2) * 12;
          }
        }
      }
    }
    const RIVERS = [
      [41.5, 75, -0.55, -0.5, 1, 0.09, 0.3],
      [41.5, 77, 0.45, 0.32, 1, 0.08, 2.1],
      [42, 80, -0.08, -0.22, 1.3, 0.06, 4],
      [43, 70, 0.15, 0.7, 0.8, 0.07, 5.2],
      [45, 73, -0.3, -0.85, 0.75, 0.05, 1.4]
    ];
    const rivId = new Uint8Array(N4).fill(255);
    const rivS = new Float32Array(N4);
    const rivA = new Float32Array(N4);
    const rivK = new Float32Array(N4);
    const rivGlow = new Float32Array(N4);
    RIVERS.forEach(([y0, y1, f0, f1, wm, amp, ph], id) => {
      const pts = [];
      let s = 0, lx = 0, ly = 0;
      for (let y = y0; y <= y1; y += 0.25) {
        const k = (y - y0) / (y1 - y0);
        const f = f0 + (f1 - f0) * smooth12(0, 1, k) + amp * Math.sin(k * Math.PI * 4 + ph) + 0.05 * (noise13(k * 7, id * 7) - 0.5);
        const x = CX4 + f * reach(y);
        if (pts.length) s += Math.hypot(x - lx, y - ly);
        pts.push([x, y, s, k]);
        lx = x, ly = y;
      }
      for (let r = Math.floor(y0) - 3; r < Math.min(H12, y1 + 5); r++) {
        for (let x = 0; x < W12; x++) {
          const k = r * W12 + x;
          if (mat[k] !== ROCK) continue;
          const y = r + 0.5;
          let bd = 1e9, bi = 0;
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            if (Math.abs(p[1] - y) > 7) continue;
            const d2 = (p[0] - x - 0.5) ** 2 + (p[1] - y) ** 2;
            if (d2 < bd) bd = d2, bi = i;
          }
          if (bd > 1e8) continue;
          const [px, , ps, pk] = pts[bi];
          const d = Math.sqrt(bd);
          const hw = (0.55 + 1.3 * pk + 1.4 * smooth12(0.85, 1, pk)) * wm;
          const heat = 1 - 0.55 * pk;
          rivGlow[k] = Math.max(rivGlow[k], Math.exp(-Math.max(0, d - hw) / 2.2) * heat);
          if (d < hw && (rivId[k] === 255 || d / hw < Math.abs(rivA[k]))) {
            rivId[k] = id;
            rivS[k] = ps;
            rivA[k] = (x + 0.5 < px ? -1 : 1) * (d / hw);
            rivK[k] = pk;
          }
        }
      }
    });
    const PH2 = 160;
    const texA = new Float32Array(W12 * PH2);
    const texB = new Float32Array(W12 * PH2);
    for (let r = 0; r < PH2; r++)
      for (let x = 0; x < W12; x++) {
        const q = fbm11(x * 0.03, r * 0.03, 3, PH2 * 0.03);
        texA[r * W12 + x] = fbm11(x * 0.07 + q * 1.5, r * 0.07, 4, PH2 * 0.07);
        texB[r * W12 + x] = fbm11(x * 0.12 + 40, r * 0.12, 3, PH2 * 0.12);
      }
    const sample = (tex, x, y) => {
      const yi = Math.floor(y), fy = y - yi;
      const r0 = (yi % PH2 + PH2) % PH2, r1 = (r0 + 1) % PH2;
      const xi = Math.max(0, Math.min(W12 - 1, x | 0));
      return tex[r0 * W12 + xi] + (tex[r1 * W12 + xi] - tex[r0 * W12 + xi]) * fy;
    };
    const haze = new Float32Array(N4);
    for (let k = 0; k < N4; k++) haze[k] = fbm11(k % W12 * 0.04, Math.floor(k / W12) * 0.07, 3);
    const ARCS = 34;
    const SPARKS2 = 110;
    const G3 = 50;
    const sp = Array.from({ length: ARCS + SPARKS2 }, (_, i) => ({
      vx: (hash17(i, 1) - 0.5) * 2,
      vy: hash17(i, 2),
      period: 2.6 + 1.4 * hash17(i, 3),
      off: hash17(i, 4) * 10,
      x0: (hash17(i, 5) - 0.5) * 4
    }));
    const R6 = new Float32Array(N4), Gc = new Float32Array(N4), B = new Float32Array(N4);
    const floorAt = new Float32Array(N4);
    const fadeAt = new Float32Array(N4).fill(1);
    for (let k = 0; k < N4; k++) {
      const r = Math.floor(k / W12);
      floorAt[k] = 0;
      if (mat[k] === LAKE) fadeAt[k] = smooth12(H12 + 6, H12 - 6, r + 0.5);
    }
    const addR = new Float32Array(N4), addG = new Float32Array(N4), addB = new Float32Array(N4);
    const splat = (x, y, a, cr, cg, cb) => {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || xi >= W12 || yi < 0 || yi >= H12) return;
      const k = yi * W12 + xi;
      if (mat[k] === LAKE) return;
      if (cr * a > addR[k]) addR[k] = cr * a, addG[k] = cg * a, addB[k] = cb * a;
    };
    return (t, { color } = {}) => {
      addR.fill(0), addG.fill(0), addB.fill(0);
      const surge = 0.65 + 0.35 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1);
      for (let i = 0; i < ARCS + SPARKS2; i++) {
        const s = sp[i];
        const tt = t + s.off;
        const n = Math.floor(tt / s.period);
        const tau = tt - n * s.period;
        const arc = i < ARCS;
        const kick = (0.82 + 0.3 * hash17(i, n + 99)) * (0.8 + 0.25 * surge);
        const vy = (arc ? 30 + 18 * s.vy : 18 + 24 * s.vy) * kick;
        const vx = (arc ? (0.35 + 0.65 * Math.abs(s.vx)) * Math.sign(s.vx) * 20 : s.vx * 11) * kick + 1;
        const life = 2 * vy / G3 + 0.7;
        if (tau > life) continue;
        const tail = arc ? 0.34 : 0.04;
        const steps = arc ? 26 : 2;
        for (let j = 0; j <= steps; j++) {
          const u = tau - j / steps * tail;
          if (u < 0) break;
          const x = CX4 + s.x0 + vx * u;
          const y = RIM2 - 0.8 - vy * u + 0.5 * G3 * u * u;
          if (y > coneY(x) + 1.5) continue;
          const age = u / life;
          const f = j / steps;
          const a = (1 - 0.75 * f) * (1 - 0.5 * age) * (arc ? 1.1 : 0.75);
          splat(x, y, a, 1, mix11(0.95, 0.35, Math.min(1, age + f * 0.6)), mix11(0.65, 0.04, Math.min(1, age * 1.4 + f)));
        }
      }
      const slot = Math.floor(t / 0.3), sf = t / 0.3 - slot;
      let bolt = 0, bx = 0, by = 0;
      const boltCells = [];
      if (hash17(slot, 77) > 0.8) {
        bolt = sf < 0.15 ? 1 : sf < 0.3 ? 0.25 : sf < 0.5 ? 0.85 : Math.max(0, 0.85 - (sf - 0.5) * 2);
        let y = RIM2 - 10 + hash17(slot, 3) * 2;
        let x = plumeX(y) + (hash17(slot, 4) - 0.5) * plumeW(y) * 1.1;
        const len = 5 + hash17(slot, 5) * 5;
        bx = x, by = y + len / 2;
        const branchAt = 3 + Math.floor(hash17(slot, 6) * 5);
        let brx = 0, bry = 0;
        for (let i = 0; i < len; i++) {
          const nx = x + (hash17(slot * 31 + i, 8) - 0.5) * 3.2;
          const ny = y + 1;
          for (let q = 0; q <= 2; q++) boltCells.push(Math.round(mix11(x, nx, q / 2)) + Math.round(mix11(y, ny, q / 2)) * W12);
          x = nx, y = ny;
          if (i === branchAt) brx = x, bry = y;
        }
        for (let i = 0; i < 6 && brx; i++) {
          brx += hash17(slot, 40 + i) < 0.5 ? 1.3 : -1.3;
          bry += 0.8;
          boltCells.push(Math.round(brx) + Math.round(bry) * W12);
        }
      }
      const rise = t * 3.2;
      for (let r = 0; r < H12; r++) {
        const y = r + 0.5;
        for (let x = 0; x < W12; x++) {
          const k = r * W12 + x;
          const m = mat[k];
          let cr = 0, cg = 0, cb = 0;
          const dcx = x + 0.5 - CX4, dcy = (y - RIM2 + 1) * 1.4;
          const dc = Math.sqrt(dcx * dcx + dcy * dcy);
          if (m === SKY5) {
            const v = y / PLAIN2;
            const veil = 0.85 + 0.3 * haze[k];
            const gx = dcx / 66, gy = (y - RIM2 - 12) / 38;
            const glow = 0.5 * Math.exp(-(gx * gx + gy * gy) * 2.2) + 0.16 * Math.exp(-dc / 14) + 0.2 * Math.pow(v, 6);
            const warm = smooth12(0, RIM2 + 20, y);
            cr = (5e-3 + glow) * veil;
            cg = (5e-3 + glow * (0.1 + 0.22 * warm)) * veil;
            cb = (0.012 + glow * 0.05) * veil;
            let c = 0;
            if (y < RIM2 + 1) {
              const px = plumeX(y), pw = plumeW(y) * (1 + 0.13 * Math.sin((y + rise) * 0.42) + 0.07 * Math.sin((y + rise) * 0.9 + 2));
              const e = 1 - Math.abs(x + 0.5 - px) / pw;
              if (e > -0.5) {
                const a = sample(texA, x, y + rise);
                const b = sample(texB, x - t * 1.5, y + rise * 1.6);
                const d = 0.65 * a + 0.35 * b;
                c = smooth12(0, 0.2, e + (a - 0.5) * 2.5 + (b - 0.5) * 0.7) * smooth12(-1, 3, y);
                if (c > 0.01) {
                  const below = 0.65 * sample(texA, x, y + 3.5 + rise) + 0.35 * sample(texB, x - t * 1.5, y + 3.5 + rise * 1.6);
                  const lb = clamp14(0.45 + (d - below) * 13);
                  const up = RIM2 - y;
                  const heat = Math.exp(-up / 10) * 0.6 + 0.16 * Math.exp(-up / 30);
                  const young = 0.3 + 0.7 * smooth12(RIM2 - 4, RIM2 - 20, y);
                  const l2 = lb * lb;
                  const body = (0.15 + 0.5 * l2) * (0.7 + 0.3 * clamp14(e * 2)) * young;
                  const fire = heat * (0.2 + 1.1 * l2) * (0.45 + 0.55 * smooth12(RIM2 - 2, RIM2 - 12, y));
                  let pr = body + fire * 0.95;
                  let pg = body * 0.86 + fire * (0.18 + 0.25 * Math.exp(-up / 6));
                  let pb = body * 0.8 + fire * 0.05;
                  if (bolt) {
                    const dl = Math.hypot(x + 0.5 - bx, (y - by) * 0.8);
                    const L3 = bolt * (Math.exp(-dl / 5) * 0.6 + Math.exp(-dl / 16) * 0.22) * (0.3 + 0.9 * lb);
                    pr += 0.7 * L3, pg += 0.66 * L3, pb += 0.95 * L3;
                  }
                  const al = Math.min(1, c * 1.15);
                  cr = mix11(cr, pr, al);
                  cg = mix11(cg, pg, al);
                  cb = mix11(cb, pb, al);
                }
              }
            }
            if (c < 0.05 && hash17(x, r * 3 + 11) > 0.982) {
              const tw = 0.6 + 0.4 * Math.sin(t * (1.5 + hash17(x, r) * 3) + hash17(r, x) * 6.28);
              const s = (0.35 + 0.5 * tw) * smooth12(0.25, 0.04, glow) * smooth12(PLAIN2 - 4, 20, y);
              cr = Math.max(cr, s * 0.85), cg = Math.max(cg, s * 0.87), cb = Math.max(cb, s);
            }
          } else if (m === ROCK) {
            const s = rock[k];
            cr = 0.012 + 0.04 * s;
            cg = 0.01 + 0.024 * s;
            cb = 0.012 + 0.024 * s;
            const rg = rivGlow[k];
            const up = Math.exp(-dc / 6) * 0.9 + Math.exp(-dc / 22) * 0.06;
            const brow = smooth12(topAt[x] + 1.4, topAt[x], y) * 0.55 * Math.exp(-dc / 90);
            const lit = (rg * 0.22 + rg * rg * 0.3 + up + brow) * (0.4 + 0.9 * s);
            cr += lit * 0.9;
            cg += lit * 0.22;
            cb += lit * 0.05;
            const id = rivId[k];
            if (id !== 255) {
              const a = rivA[k], kk = rivK[k];
              const sv = rivS[k];
              const heat = clamp14((1 - 0.75 * a * a) * (1 - 0.5 * kk) + 0.2 * (noise13(sv * 0.9 - t * 4.5, a * 2 + id * 9) - 0.5));
              let lr = 0.75 + 0.3 * heat, lg = 0.12 + 0.75 * heat * heat, lb = 0.02 + 0.35 * heat ** 4;
              const pn = noise13(sv * 0.32 - t * 0.95, a * 1.3 + id * 13) * 0.7 + noise13(sv * 0.8 - t * 2.4, a * 2.6 + id * 5) * 0.3;
              const th = 0.6 - 0.22 * kk + 0.12 * a * a;
              const plate = smooth12(th, th + 0.05, pn);
              const seam = smooth12(th - 0.05, th, pn) * (1 - plate);
              const dark = 0.13 + 0.12 * noise13(sv * 1.5 - t * 0.95 * 4.7, a * 4);
              lr = mix11(lr, dark, plate) + seam * 0.3;
              lg = mix11(lg, dark * 0.3, plate) + seam * 0.15;
              lb = mix11(lb, dark * 0.2, plate);
              const edge = smooth12(1, 0.75, Math.abs(a));
              cr = mix11(cr, lr, edge);
              cg = mix11(cg, lg, edge);
              cb = mix11(cb, lb, edge);
            } else if (crack[k] > 0.01) {
              const pulse = 0.55 + 0.45 * Math.sin(t * 0.9 + phase2[k]);
              const g = crack[k] * pulse * (0.5 + rg);
              cr += 0.75 * g;
              cg += 0.18 * g;
              cb += 0.03 * g;
            }
          } else {
            const sh = shoreAt[x];
            const depth = y - sh;
            const w = noise13(x * 0.05 + t * 0.15, y * 0.9 - t * 0.9) * 0.6 + noise13(x * 0.15 - t * 0.3, y * 1.6 - t * 1.6) * 0.4;
            const sx = Math.max(1, Math.min(W12 - 2, Math.round(x + (w - 0.5) * 4)));
            const sy = Math.max(0, Math.min(Math.floor(shoreAt[sx]) - 1, Math.round(sh - depth * 3 - 1 - (w - 0.5) * 4)));
            const sk = sy * W12 + sx;
            const band = 0.3 + 1.1 * smooth12(0.35, 0.7, w);
            const dim2 = 1.05 * (1 - depth / 45);
            const rr = 0.5 * R6[sk] + 0.25 * (R6[sk - 1] + R6[sk + 1]);
            const rg = 0.5 * Gc[sk] + 0.25 * (Gc[sk - 1] + Gc[sk + 1]);
            const rb = 0.5 * B[sk] + 0.25 * (B[sk - 1] + B[sk + 1]);
            cr = 0.01 + rr * band * dim2;
            cg = 0.01 + rg * band * dim2 * 0.9;
            cb = 0.02 + rb * band * dim2 * 0.9;
            const lip = smooth12(1.5, 0, depth);
            cr *= 1 - 0.7 * lip, cg *= 1 - 0.7 * lip, cb *= 1 - 0.7 * lip;
          }
          if (m !== LAKE) {
            const vg = Math.exp(-dc / 1.4) * 1.3 + Math.exp(-dc / 5) * 0.2;
            cr += vg + addR[k];
            cg += vg * 0.55 + addG[k];
            cb += vg * 0.18 + addB[k];
          }
          R6[k] = cr, Gc[k] = cg, B[k] = cb;
        }
      }
      for (const c of boltCells) {
        if (c < 0 || c >= N4 || mat[c] !== SKY5) continue;
        const v = Math.min(1, bolt * 1.4);
        R6[c] = mix11(R6[c], 0.92, v), Gc[c] = mix11(Gc[c], 0.9, v), B[c] = mix11(B[c], 1, v);
      }
      for (let r = 0; r < H12; r++) {
        for (let x = 0; x < W12; x++) {
          const k = r * W12 + x;
          const cr = Math.max(0, R6[k] - 0.025), cg = Math.max(0, Gc[k] - 0.025), cbl = Math.max(0, B[k] - 0.025);
          const floor = floorAt[k];
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const level = clamp14(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95) * fadeAt[k];
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER10[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS10[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER10[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp14(cr * s), clamp14(cg * s), clamp14(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H12; r++) lines.push(out.slice(r * W12, (r + 1) * W12).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/salt-flat.ts
  var meta40 = {
    name: "salt flat",
    category: "scenes",
    note: "the vercel triangle over a mirror of salt, the sun rising behind its tip",
    cols: 200,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#000000",
    palette: [
      "#0d0d0e",
      "#161617",
      "#1f1f21",
      "#2a2a2c",
      "#363638",
      "#444446",
      "#555557",
      "#69696b",
      "#808082",
      "#9a9a9c",
      "#b8b8ba",
      "#d8d8da",
      "#ffffff",
      // Vercel's spectrum, at full strength, pale and dim
      "#50e3c2",
      "#0070f3",
      "#7928ca",
      "#ff0080",
      "#ff4d4d",
      "#f9cb28",
      "#b0f2e3",
      "#8cbcf9",
      "#bb94e4",
      "#ff8cc0",
      "#ffa6a6",
      "#fce59a",
      "#24665a",
      "#00326d",
      "#36125b",
      "#73003a",
      "#732323",
      "#705b12"
    ]
  };
  var W13 = 200;
  var H13 = 100;
  var CX5 = 100;
  var HW = 22;
  var PH = HW * Math.sqrt(3);
  var HORIZON2 = 57;
  var LIFT = 1.7;
  var BASE5 = HORIZON2 - LIFT;
  var APEX2 = BASE5 - PH;
  var SUNY = APEX2 + 3.2;
  var S3 = Math.sqrt(3) / 2;
  var LOOP5 = 24;
  var TAU7 = Math.PI * 2;
  var DOTS11 = " \xB7\u2022\u25CF";
  var COVER11 = [0, 0.3, 0.6, 1];
  var BAYER11 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var SPECTRUM = [
    [0.31, 0.89, 0.76],
    [0, 0.44, 0.95],
    [0.47, 0.16, 0.79],
    [1, 0, 0.5],
    [1, 0.3, 0.3],
    [0.98, 0.8, 0.16]
  ];
  function hash18(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise14(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash18(xi, yi), b = hash18(xi + 1, yi), c = hash18(xi, yi + 1), d = hash18(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  var clamp15 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth13 = (a, b, v) => {
    const k = clamp15((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var hex12 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var spec = [0, 0, 0];
  function spectrum(h) {
    const p = (h % 1 + 1) % 1 * 6;
    const i = Math.floor(p), f = p - i;
    const a = SPECTRUM[i], b = SPECTRUM[(i + 1) % 6];
    for (let c = 0; c < 3; c++) spec[c] = a[c] + (b[c] - a[c]) * f;
  }
  function sideL(x, y) {
    return -(x - (CX5 - HW)) * S3 - (y - BASE5) * 0.5;
  }
  function sideR(x, y) {
    return (x - (CX5 + HW)) * S3 - (y - BASE5) * 0.5;
  }
  function saltFlat() {
    const P5 = meta40.palette.map(hex12);
    const N4 = W13 * H13;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255) return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < P5.length; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd) bd = d, best = i;
      }
      return lut[k] = best;
    };
    const CAM2 = 250, F4 = 64, SIZE = 2;
    const ridge3 = new Float32Array(N4);
    const stars = new Float32Array(N4);
    for (let r = 0; r < H13; r++) {
      for (let x = 0; x < W13; x++) {
        const k = r * W13 + x;
        const y = r + 0.5;
        if (y < HORIZON2) {
          if (y < HORIZON2 - 14 && hash18(x, r * 5 + 3) > 0.988) stars[k] = 0.4 + 0.6 * hash18(r, x);
          continue;
        }
        const d = y - HORIZON2;
        const Z = CAM2 / d, X = (x + 0.5 - CX5) * Z / F4;
        const wx = X + 0.16 * (noise14(X * 0.5, Z * 0.5) - 0.5);
        const wz = Z + 0.16 * (noise14(X * 0.5 + 7.3, Z * 0.5 + 1.9) - 0.5);
        const q = 2 / 3 * wx / SIZE, rr = (-1 / 3 * wx + Math.sqrt(3) / 3 * wz) / SIZE;
        let cx = Math.round(q), cz = Math.round(rr), cy = Math.round(-q - rr);
        const dx = Math.abs(cx - q), dz = Math.abs(cz - rr), dy = Math.abs(cy + q + rr);
        if (dx > dz && dx > dy) cx = -cz - cy;
        else if (dz > dy) cz = -cx - cy;
        const vx = wx - SIZE * 1.5 * cx, vz = wz - SIZE * Math.sqrt(3) * (cz + cx / 2);
        const a0 = Math.abs(vz), a1 = Math.abs(S3 * vx + 0.5 * vz), a2 = Math.abs(S3 * vx - 0.5 * vz);
        let nx = 0, nz = Math.sign(vz), h = a0;
        if (a1 > h) h = a1, nx = S3 * Math.sign(S3 * vx + 0.5 * vz), nz = 0.5 * Math.sign(S3 * vx + 0.5 * vz);
        if (a2 > h) h = a2, nx = S3 * Math.sign(S3 * vx - 0.5 * vz), nz = -0.5 * Math.sign(S3 * vx - 0.5 * vz);
        const e = SIZE * S3 - h;
        const dZy = -(Z * Z) / CAM2, dXx = Z / F4, dXy = (x + 0.5 - CX5) / F4 * dZy;
        const gx = nx * dXx, gy = nx * dXy + nz * dZy;
        const px = e / Math.sqrt(gx * gx + gy * gy + 1e-9);
        const tall = SIZE * 2 * S3 / Math.abs(dZy);
        ridge3[k] = smooth13(0.95, 0.25, px) * smooth13(5, 15, tall);
      }
    }
    const FANS = 1024;
    const fans = new Float32Array(FANS);
    const still = new Float32Array(N4), corona = new Float32Array(N4), fall = new Float32Array(N4);
    const angle2 = new Uint16Array(N4);
    const shine = new Float32Array(N4);
    for (let r = 0; r < H13; r++) {
      for (let x = 0; x < W13; x++) {
        const k = r * W13 + x;
        const xc = x + 0.5;
        const y = r + 0.5 < HORIZON2 ? r + 0.5 : 2 * HORIZON2 - r - 0.5;
        const dx = xc - CX5, ds = y - SUNY;
        const dist = Math.sqrt(dx * dx + ds * ds);
        const up = HORIZON2 - y;
        still[k] = 0.22 * Math.exp(-up / 3) + 0.025 * Math.exp(-up / 10) + 0.8 * Math.exp(-(up * up) / 0.7) + 0.35 * Math.exp(-(ds * ds) / 0.5) * Math.exp(-Math.abs(dx) / 32) + (dist < 4.5 ? 1 : 0);
        corona[k] = 0.9 * Math.exp(-dist / 2.5) + 0.25 * Math.exp(-dist / 8);
        const th = Math.atan2(dx, -ds);
        fall[k] = smooth13(4, 12, dist) * Math.exp(-dist / 50) * smooth13(2.35, 1.75, Math.abs(th));
        angle2[k] = Math.min(FANS - 1, Math.floor((th + Math.PI) / TAU7 * FANS));
        shine[k] = (0.3 + 0.25 * Math.exp(-(dx * dx) / 2500)) * smooth13(HORIZON2 + 2, HORIZON2 + 12, r + 0.5);
      }
    }
    return (t, { color } = {}) => {
      const w = TAU7 / LOOP5;
      const breathe = 0.92 + 0.08 * Math.sin(t * w * 2);
      const spin = t * w;
      const gp = t % 6 / 1.4;
      const ge = Math.min(1, gp);
      const gI = gp < 1 ? 0.5 + 0.5 * gp : gp < 1.5 ? 1 - (gp - 1) * 2 : 0;
      const gy = BASE5 - PH * ge * ge;
      const flare = gp > 0.8 && gp < 1.5 ? Math.sin((gp - 0.8) / 0.7 * Math.PI) : 0;
      for (let i = 0; i < FANS; i++) {
        const th = i / FANS * TAU7 - Math.PI;
        let a = 0.5 + 0.5 * Math.cos(14 * th + spin + 1.4 * Math.sin(5 * th - spin * 2));
        let b = 0.5 + 0.5 * Math.cos(23 * th - spin * 3 + 0.9 * Math.sin(3 * th + spin));
        a *= a, a *= a, a *= a;
        b *= b, b *= b, b *= b, b *= b;
        fans[i] = (a * 0.55 + b * 0.18) * breathe;
      }
      let R6 = 0, G3 = 0, B = 0, COV = 0;
      const world = (x, y, k, near) => {
        const dx = x - CX5;
        let l = still[k] + corona[k] * breathe + fall[k] * fans[angle2[k]];
        if (gI > 0) {
          const gh = HW * (1 - (BASE5 - gy) / PH), gdy = y - gy;
          const gl = Math.min((x - CX5 + gh) ** 2, (x - CX5 - gh) ** 2) + gdy * gdy;
          l += Math.exp(-gl / 5) * gI * 0.7;
        }
        if (flare > 0) {
          const da = y - APEX2;
          l += flare * (Math.exp(-(da * da) / 0.35) * Math.exp(-Math.abs(dx) / 16) + Math.exp(-(dx * dx) / 0.35) * Math.exp(-Math.abs(da) / 12)) * 0.9;
        }
        if (near) {
          const s = stars[Math.floor(y) * W13 + Math.floor(x)];
          if (s) l = Math.max(l, s * (0.65 + 0.35 * Math.sin(t * w * (2 + (s * 10 | 0)) + s * 40)) * smooth13(0.25, 0.04, l));
        }
        R6 = l, G3 = l, B = l;
        COV = 0;
        const sl = sideL(x, y), sr = sideR(x, y), sb = y - BASE5;
        const edge = Math.max(sl, sr);
        const sd = Math.max(edge, sb);
        if (sd > 4) return;
        const cov = clamp15(0.5 - sd * 1.4);
        COV = clamp15(0.5 - sd * 0.5);
        R6 *= 1 - cov, G3 *= 1 - cov, B *= 1 - cov;
        const hgt = clamp15((BASE5 - y) / PH);
        if (sb < 0.4) {
          let rim = Math.exp(-((edge + 0.55) * (edge + 0.55)) / 0.3) * (0.8 + 0.4 * hgt);
          if (gI > 0) rim += Math.exp(-((y - gy) * (y - gy)) / 3) * gI * Math.exp(-((edge + 0.5) * (edge + 0.5)) / 0.6) * 1.2;
          rim *= smooth13(0.4, -0.6, sb);
          R6 += rim, G3 += rim, B += rim;
          if (edge > -0.5) {
            const fr = Math.exp(-((edge - 0.7) * (edge - 0.7)) / 0.5) * (0.45 + 0.3 * hgt) * smooth13(0.4, -1.2, sb);
            spectrum(edge * 0.18 + hgt * 0.9 - t / 6 + (sl > sr ? 0 : 0.5));
            R6 += fr * spec[0], G3 += fr * spec[1], B += fr * spec[2];
          }
        }
        const under = Math.exp(-((sb + 0.5) * (sb + 0.5)) / 0.2) * (edge < 0 ? 1 : 0) * 0.32;
        R6 += under, G3 += under, B += under;
      };
      for (let r = 0; r < H13; r++) {
        for (let x = 0; x < W13; x++) {
          const k = r * W13 + x;
          const y = r + 0.5;
          const xc = x + 0.5;
          let floor = 0;
          if (y < HORIZON2) {
            world(xc, y, k, true);
            floor = 0.05 * smooth13(10, HORIZON2, y);
          } else {
            const d = y - HORIZON2;
            const amp = 0.06 + d * 0.011;
            const ph = t * w;
            const sx = xc + amp * (Math.sin(y * 0.8 - ph * 6 + Math.sin(xc * 0.05) * 2) * 0.7 + Math.sin(xc * 0.11 + y * 1.3 - ph * 4) * 0.35);
            const sy = 2 * HORIZON2 - y + amp * 0.4 * Math.sin(xc * 0.07 - ph * 3 + y * 0.6);
            world(sx, sy, k, false);
            const film = 0.8 - 0.5 * smooth13(HORIZON2, H13, y);
            R6 *= film, G3 *= film, B *= film;
            const rg = ridge3[k] * (1 - 0.85 * COV);
            if (rg > 0) {
              const lit = shine[k];
              const sh = 1 - 0.55 * rg;
              R6 = R6 * sh + rg * lit, G3 = G3 * sh + rg * lit, B = B * sh + rg * lit;
            }
            floor = 0.02;
          }
          const cr = R6, cg = G3, cbl = B;
          const peak = Math.max(cr, cg, cbl, 1e-4);
          const level = peak < 8e-3 ? 0 : clamp15(floor + (1 - floor) * Math.pow(peak, 0.85) * 0.95);
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER11[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS11[step];
          if (color) {
            const want = step ? Math.min(1, (level + 0.06) / COVER11[step]) : 0;
            const s = (0.3 + 0.7 * want) / peak;
            color[k] = nearest(clamp15(cr * s), clamp15(cg * s), clamp15(cbl * s));
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H13; r++) lines.push(out.slice(r * W13, (r + 1) * W13).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/caldera-prism.js
  var SIDE4 = 120;
  var CENTER = 200;
  var COLS2 = SIDE4 * 2 + CENTER;
  var ROWS2 = 100;
  var hues = [18, 175, 275, 325];
  function tint(hex14, hue) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex14.slice(i, i + 2), 16) / 255);
    if (r < 0.2 || r < g * 1.12 || r < b * 1.3) return hex14;
    const high = Math.max(r, g, b), low = Math.min(r, g, b), c = high - low;
    const h = hue / 60, x = c * (1 - Math.abs(h % 2 - 1));
    const rgb3 = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
    return "#" + rgb3.map((value) => Math.round((value + low) * 255).toString(16).padStart(2, "0")).join("");
  }
  var palettes = hues.map((hue) => meta39.palette.map((color) => tint(color, hue)));
  var meta41 = {
    ...meta40,
    cols: COLS2,
    rows: ROWS2,
    cell: COLS2 / (9 * ROWS2),
    halftone: true,
    aliases: ["volcano-night", "caldera-prism"],
    note: "a spectral salt-flat prism between two cloud-crowned calderas; lava hue changes on each visit",
    ground: "#050408",
    palette: [...meta40.palette, ...palettes.flat()]
  };
  if (meta41.palette.length > 256) throw new Error("The caldera palette must fit color indices");
  function calderaPrism({ seed = 0 } = {}) {
    const chosen = Math.floor(random(seed)() * hues.length);
    const lavaOffset = meta40.palette.length + chosen * meta39.palette.length;
    const erupt = volcanoNight(), prism = saltFlat();
    const lavaColor = new Uint8Array(200 * 100), prismColor = new Uint8Array(200 * 100);
    const blend = Array.from({ length: ROWS2 }, (_, y) => {
      const offsets = [];
      for (let x = 0; x < 40; x++) {
        const t = x / 40;
        if (hash5(x, y) >= t * t * (3 - 2 * t)) offsets.push(x);
      }
      return offsets;
    });
    const render2 = (time, { color } = {}) => {
      const lava = erupt(time, { color: lavaColor }).split("\n");
      const middle = prism(time, { color: prismColor }).split("\n");
      const lines = [];
      for (let y = 0; y < ROWS2; y++) {
        const flank = lava[y].slice(40, 40 + SIDE4);
        const sky = [...middle[y]];
        for (const x of blend[y]) sky[x] = sky[CENTER - 1 - x] = lava[y][160 + x];
        lines.push(flank + sky.join("") + [...flank].reverse().join(""));
        if (color) {
          const at = y * COLS2, sourceAt = y * 200;
          color.set(prismColor.subarray(sourceAt, sourceAt + CENTER), at + SIDE4);
          for (const x of blend[y]) {
            const ink = lavaOffset + lavaColor[sourceAt + 160 + x];
            color[at + SIDE4 + x] = color[at + SIDE4 + CENTER - 1 - x] = ink;
          }
          for (let x = 0; x < SIDE4; x++) {
            const ink = lavaOffset + lavaColor[sourceAt + 40 + x];
            color[at + x] = ink;
            color[at + COLS2 - 1 - x] = ink;
          }
        }
      }
      return lines.join("\n");
    };
    render2.appearance = { lavaHue: hues[chosen] };
    return render2;
  }

  // web/artwork/varanasi-ghats.js
  var varanasi_ghats_exports = {};
  __export(varanasi_ghats_exports, {
    default: () => varanasiGhats,
    meta: () => meta42
  });
  var meta42 = {
    name: "varanasi ghats",
    category: "scenes",
    note: "dusk aarti on the ganga, lamps on the steps and diyas on the water",
    cols: 360,
    rows: 100,
    cell: 1,
    fps: 15,
    ground: "#0b0812",
    palette: [
      // the sky, indigo through violet
      "#141230",
      "#1d1a42",
      "#272257",
      "#332b6a",
      "#45357a",
      "#5a4388",
      "#7259a8",
      // plum, orchid, mauve and rose
      "#6d3a73",
      "#8a4677",
      "#a8527a",
      "#c4607a",
      "#d97a92",
      "#b866a0",
      "#9a68c8",
      "#c868b0",
      "#e8707a",
      // coral to gold
      "#d9705f",
      "#e88552",
      "#f29f4a",
      "#f8b85a",
      "#fcd07a",
      "#ffe3a6",
      "#fff2d2",
      // stone in shadow, and the violet treads
      "#1a1220",
      "#24182a",
      "#301f33",
      "#3f2838",
      "#523340",
      "#3a2c4c",
      "#4d3a64",
      // stone in lamplight
      "#5e3524",
      "#7d4527",
      "#a0582a",
      "#c06e2e",
      "#d98a46",
      // flame
      "#ffffff",
      "#fff6d8",
      "#ffd860",
      "#ff9f2a",
      "#f06a1e",
      "#c8401a",
      "#8a2a16",
      // dark water
      "#0f1a2c",
      "#162540",
      "#20325a",
      // starlight, set directly and never matched
      "#d6d4ee"
    ]
  };
  var W14 = meta42.cols;
  var H14 = meta42.rows;
  var HZ4 = 60;
  var END3 = 230;
  var GLOW = [236, HZ4 - 1.5];
  var DOTS12 = " \xB7\u2022\u25CF";
  var COVER12 = [0, 0.3, 0.6, 1];
  var LIFT2 = [0, 2.5, 1.7, 1.35];
  var BAYER12 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var FLAME = [1, 0.62, 0.22];
  var WASH = [1, 0.5, 0.2];
  var SKY6 = 0;
  var WATER4 = 1;
  var BANK2 = 2;
  var STEPS2 = 3;
  var BLD = 4;
  var SPIRE2 = 5;
  var UMB = 6;
  var FIG = 7;
  var PLAT = 8;
  var RAMP7 = [
    [0, 0.085, 0.07, 0.24],
    [0.14, 0.13, 0.1, 0.34],
    [0.28, 0.22, 0.14, 0.44],
    [0.42, 0.34, 0.17, 0.48],
    [0.52, 0.47, 0.21, 0.47],
    [0.62, 0.6, 0.26, 0.42],
    [0.7, 0.7, 0.31, 0.36],
    [0.78, 0.8, 0.39, 0.3],
    [0.86, 0.88, 0.5, 0.26],
    [0.92, 0.95, 0.65, 0.32],
    [0.97, 1, 0.8, 0.48],
    [1, 1, 0.92, 0.7]
  ];
  function hash19(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise15(x, y, period) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    let x0 = xi, x1 = xi + 1;
    if (period) {
      x0 = (xi % period + period) % period;
      x1 = (x0 + 1) % period;
    }
    const a = hash19(x0, yi), b = hash19(x1, yi), c = hash19(x0, yi + 1), d = hash19(x1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm12(x, y, octaves, period) {
    let s = 0, n = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      s += amp * noise15(x * f, y * f, period * f);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / n;
  }
  var clamp16 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth14 = (a, b, v) => {
    const k = clamp16((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  var mix12 = (a, b, k) => a + (b - a) * k;
  var hex13 = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  var RL = 256;
  var RT = new Float32Array((RL + 1) * 3);
  for (let i = 0; i <= RL; i++) {
    const h = i / RL;
    let j = 0;
    while (j < RAMP7.length - 2 && h > RAMP7[j + 1][0])
      j++;
    const [h0, r0, g0, b0] = RAMP7[j], [h1, r1, g1, b1] = RAMP7[j + 1];
    const k = clamp16((h - h0) / (h1 - h0));
    RT[i * 3] = mix12(r0, r1, k), RT[i * 3 + 1] = mix12(g0, g1, k), RT[i * 3 + 2] = mix12(b0, b1, k);
  }
  var rampAt = (h) => (h < 0 ? 0 : h > 1 ? 1 : h) * RL + 0.5 | 0;
  var wlF = (x) => x < END3 ? HZ4 + 0.5 + 20 * Math.pow(1 - x / END3, 1.6) : HZ4 + 0.5;
  var scF = (x) => 0.45 + 1.75 * Math.pow(Math.max(0, 1 - x / END3), 1.3);
  var stepTopF = (x) => wlF(x) - 9.5 * scF(x) * (0.3 + 0.7 * smooth14(END3, END3 - 16, x));
  function skyHeat(x, y) {
    const v = clamp16(y / HZ4);
    const dx = Math.abs(x - GLOW[0]), dy = Math.abs(GLOW[1] - y);
    const wide = 0.46 * Math.exp(-dx / 55 - dy / 23);
    const core = 0.24 * Math.exp(-Math.sqrt((dx / 13) ** 2 + (dy / 4.5) ** 2));
    return 0.06 + 0.42 * v * v + wide + core;
  }
  function varanasiGhats() {
    const P5 = meta42.palette.map(hex13);
    const STAR = P5.length - 1;
    const N4 = W14 * H14;
    const out = new Array(N4);
    const lut = new Uint8Array(32768).fill(255);
    const nearest = (r, g, b) => {
      const k = Math.min(31, r * 31.99 | 0) << 10 | Math.min(31, g * 31.99 | 0) << 5 | Math.min(31, b * 31.99 | 0);
      if (lut[k] !== 255)
        return lut[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < STAR; i++) {
        const dr = P5[i][0] - r, dg = P5[i][1] - g, db = P5[i][2] - b;
        const d = 0.3 * dr * dr + 0.5 * dg * dg + 0.2 * db * db;
        if (d < bd)
          bd = d, best = i;
      }
      return lut[k] = best;
    };
    const blds = [];
    for (let x = -6; x < END3 - 10; ) {
      const s = scF(Math.max(0, x));
      const w = (8 + 10 * hash19(x | 0, 3)) * s;
      const low = (x > 190 ? 0.8 : 1) * (0.45 + 0.55 * smooth14(END3 - 8, END3 - 34, x));
      blds.push([x, x + w, (7 + 9 * hash19(x | 0, 4)) * low, hash19(x | 0, 5)]);
      x += w;
    }
    const spires = [[38, 21, 5], [198, 33, 5.2], [144, 19, 4], [111, 15, 3.6], [219, 8, 1.6], [170, 11, 2.4], [209, 10, 2]];
    const aarti = [[11, 1.15, 1], [58, 1, 1], [91, 1.15, 1.25], [104, 0.8, 0.85], [119, 1.25, 1.1], [134, 0.75, 0.75]];
    const umbs = [150, 163, 178, 189];
    const mat = new Uint8Array(N4);
    const sR = new Float32Array(N4), sG = new Float32Array(N4), sB = new Float32Array(N4);
    const flo = new Float32Array(N4);
    const alb = new Float32Array(N4);
    const skyH = new Float32Array(N4);
    const warm = new Float32Array(N4);
    const roofOf = (x) => {
      for (const [x0, x1, h] of blds)
        if (x >= x0 && x < x1)
          return stepTopF(x) - h * scF(x);
      return stepTopF(x);
    };
    for (let r = 0; r < H14; r++) {
      for (let x = 0; x < W14; x++) {
        const k = r * W14 + x;
        const xc = x + 0.5, y = r + 0.5;
        const wl = wlF(xc);
        if (y >= wl) {
          mat[k] = WATER4;
          alb[k] = 0.25;
          continue;
        }
        let m = SKY6, cr = 0, cg = 0, cb = 0, fl = 0.06, al = 0;
        const s = scF(xc);
        const clump = smooth14(0.42, 0.72, fbm12(xc * 0.11, 3, 3, 0)) * smooth14(240, 252, xc);
        const bankTop = HZ4 - 2.2 - 0.6 * fbm12(xc * 0.4, 7, 2, 0) - 4 * clump;
        if (xc >= END3 - 4 && y >= bankTop)
          m = BANK2, cr = 0.1, cg = 0.07, cb = 0.125, fl = 0.03;
        if (xc < END3) {
          const st = stepTopF(xc);
          let roof = st, bi = -1;
          for (let i = 0; i < blds.length; i++)
            if (xc >= blds[i][0] && xc < blds[i][1])
              roof = st - blds[i][2] * s, bi = i;
          let top3 = roof;
          if (bi >= 0) {
            const [x0, x1, , hb] = blds[bi];
            const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
            if (hb > 0.45) {
              const cx = hb > 0.75 ? x0 + half * 0.4 : mid;
              const dx = Math.abs(xc - cx) / (1.6 * s);
              if (dx < 1)
                top3 = Math.min(top3, roof - 1.4 * s - 1.5 * s * Math.sqrt(1 - dx * dx));
              if (dx < 1.1 && dx > 0.7)
                top3 = Math.min(top3, roof - 1.4 * s);
            }
            if (Math.abs(xc - x0) < 0.6 * s || Math.abs(xc - x1) < 0.6 * s)
              top3 = Math.min(top3, roof - 0.6 * s);
          }
          if (y >= top3 && y < st) {
            m = BLD;
            cr = 0.075, cg = 0.05, cb = 0.09;
            const fy = (y - top3) / Math.max(1, st - top3);
            cr *= 1.1 - 0.4 * fy, cg *= 1.1 - 0.4 * fy, cb *= 1.1 - 0.3 * fy;
            al = 0.5;
            if (bi >= 0 && s > 0.6) {
              const fx = (xc - blds[bi][0]) / (2.4 * s), fz = (st - y) / (3 * s);
              const ix = Math.floor(fx), iz = Math.floor(fz);
              if (fx - ix > 0.35 && fx - ix < 0.7 && fz - iz > 0.25 && fz - iz < 0.75 && iz >= 1 && st - y < blds[bi][2] * s - 1.5 * s) {
                const lit = hash19(bi * 31 + ix, iz * 7) < (s > 1.2 ? 0.28 : 0.2);
                if (lit)
                  cr += 0.5, cg += 0.28, cb += 0.08;
                else
                  cr *= 0.55, cg *= 0.55, cb *= 0.65, al = 0.2;
              }
            }
            fl = 0.14;
          }
          if (y >= st) {
            m = STEPS2;
            const sp = 1.6 * s;
            const near = (wl - y) / (wl - st);
            if (sp < 2.2) {
              const odd = Math.floor(wl - y) & 1;
              cr = 0.19, cg = 0.13, cb = 0.25;
              if (odd)
                cr *= 0.55, cg *= 0.55, cb *= 0.58;
              al = odd ? 0.4 : 0.75;
            } else {
              const ph = (wl - y) / sp % 1;
              if (ph < 0.6)
                cr = 0.24 + 0.05 * (1 - near), cg = 0.15, cb = 0.2, al = 1;
              else
                cr = 0.05, cg = 0.035, cb = 0.06, al = 0.3;
            }
            if (wl - y < 1.2 * s)
              cr *= 0.6, cg *= 0.6, cb *= 0.75, al *= 0.6;
            fl = 0.12;
          }
        }
        for (const [sx, sh, sw] of spires) {
          const base = roofOf(sx) + 1;
          const h = base - y;
          if (h < -1 || h > sh + 2.5)
            continue;
          const dx = Math.abs(xc - sx);
          const f = h / sh;
          let hw = f <= 1 ? sw * Math.pow(Math.max(0, 1 - Math.pow(f, 1.8)), 0.6) : 0;
          if (f > 0.92 && f < 1.02)
            hw = Math.max(hw, sw * 0.32);
          if (f >= 1.02 && h < sh + 2.2)
            hw = Math.max(hw, 0.35 + 0.2 * Math.sin((h - sh) / 2.2 * Math.PI));
          if (h >= -1 && h < 0.5)
            hw = sw * 1.15;
          if (dx <= hw) {
            m = SPIRE2;
            const band = Math.floor(h / 1.6) % 2 ? 0.8 : 1;
            cr = 0.085 * band, cg = 0.055 * band, cb = 0.095 * band;
            fl = 0.12, al = 0.35;
          }
        }
        for (const ux of umbs) {
          const s2 = scF(ux), wl2 = wlF(ux);
          const cy = wl2 - (wl2 - stepTopF(ux)) * 0.55;
          const dx = (xc - ux) / (3 * s2), dy = (cy - y) / (1.4 * s2);
          if (dy > 0 && dy < 1 && Math.abs(dx) < Math.sqrt(1 - dy * dy))
            m = UMB, cr = 0.07, cg = 0.045, cb = 0.075, al = 0.4;
          if (dy <= 0 && dy > -0.25 && Math.abs(dx) < 1)
            m = UMB, cr = 0.05, cg = 0.03, cb = 0.05, al = 0.2;
          if (Math.abs(xc - ux) < 0.5 && y > cy && y < cy + 2.2 * s2)
            m = UMB, cr = 0.04, cg = 0.03, cb = 0.04, al = 0.1;
        }
        for (const [ax] of aarti) {
          const s2 = scF(ax), u = 1.3 * s2, base = wlF(ax) - 2.6 * s2;
          const dx = (xc - ax) / u;
          const fy = (base - y) / u;
          const bw = fy < 0 ? -1 : fy < 2.2 ? 0.66 - 0.04 * fy : fy < 4.1 ? 0.58 + 0.32 * smooth14(2.2, 3.7, fy) : fy < 4.5 ? 0.28 : -1;
          const head = Math.hypot(dx * 1.05, fy - 5.05) < 0.62;
          if (Math.abs(dx) < bw || head)
            m = FIG, cr = 0.035, cg = 0.022, cb = 0.035, fl = 0.02, al = 0.04;
          if (y >= base && y < base + 0.7 * s2 && Math.abs(xc - ax) < 2.3 * u)
            m = PLAT, cr = 0.12, cg = 0.07, cb = 0.06, fl = 0.04, al = 0.8;
        }
        if (m === SKY6) {
          const veil = 0.92 + 0.16 * fbm12(x * 0.05, r * 0.1, 3, 0);
          const hh = skyHeat(xc, y) + 0.05 * (fbm12(x * 0.07 + 11, r * 0.16, 2, 0) - 0.5) + 0.1 * (fbm12(x * 0.025 + 3, r * 0.09 + 5, 3, 0) - 0.5);
          skyH[k] = hh;
          warm[k] = smooth14(0.3, 0.9, hh);
          const i = rampAt(hh) * 3;
          cr = RT[i] * veil, cg = RT[i + 1] * veil, cb = RT[i + 2] * veil;
          fl = 0.2;
        }
        mat[k] = m;
        sR[k] = cr, sG[k] = cg, sB[k] = cb, flo[k] = fl, alb[k] = al;
      }
    }
    const rimR = new Float32Array(N4), rimG = new Float32Array(N4), rimB = new Float32Array(N4);
    for (let r = 1; r < H14 - 1; r++) {
      for (let x = 2; x < W14 - 2; x++) {
        const k = r * W14 + x;
        const m = mat[k];
        if (m === SKY6 || m === WATER4)
          continue;
        const toward = x < GLOW[0] ? 1 : -1;
        const strong = 0.75 * Math.exp(-Math.abs(x - GLOW[0]) / 42);
        let a = 0;
        if (mat[k + toward] === SKY6)
          a = strong;
        else if (mat[k + 2 * toward] === SKY6)
          a = strong * 0.4;
        if (a > 0)
          rimR[k] = 0.85 * a, rimG[k] = 0.45 * a, rimB[k] = 0.26 * a;
        if (mat[k - W14] === SKY6)
          rimR[k] += sR[k - W14] * 0.3, rimG[k] += sG[k - W14] * 0.3, rimB[k] += sB[k - W14] * 0.3;
      }
    }
    for (let k = 0; k < N4; k++)
      sR[k] += rimR[k], sG[k] += rimG[k], sB[k] += rimB[k];
    const stepLamps = [];
    for (let x = 2; x < 198; x++) {
      const s = scF(x + 0.5);
      for (let r = Math.floor(stepTopF(x + 0.5)); r < wlF(x + 0.5) - 1; r++) {
        const k = r * W14 + x;
        if (mat[k] !== STEPS2)
          continue;
        const near = Math.exp(-(((x - 113) / 36) ** 2));
        if (hash19(x * 3 + 7, r * 5) < 0.035 * near + 6e-3 && (wlF(x + 0.5) - r - 0.5) / (1.6 * s) % 1 < 0.3)
          stepLamps.push([k, hash19(x, r) * 40]);
      }
    }
    const sref = new Float32Array(N4);
    for (let x = 138; x < END3 - 3; ) {
      const s = scF(x);
      const ly = stepTopF(x) - 0.4 * s + (wlF(x) - stepTopF(x)) * 0.55 * hash19(x | 0, 78) ** 2;
      const halo = 1 + 3.2 * s, R6 = Math.ceil(halo * 3);
      for (let r = Math.max(0, Math.floor(ly - R6)); r < Math.min(H14, ly + R6); r++) {
        for (let xx = Math.max(0, Math.floor(x - R6)); xx < Math.min(W14, x + R6); xx++) {
          const k = r * W14 + xx;
          if (mat[k] === WATER4 || mat[k] === SKY6)
            continue;
          const dx = xx + 0.5 - x, dy = r + 0.5 - ly;
          const d = Math.sqrt(dx * dx + dy * dy);
          const v = Math.exp(-((d / 0.6) ** 2)) * 1.3 + Math.exp(-d / 1.4) * 0.12;
          const p = Math.exp(-d / halo) * 0.3 * alb[k];
          sR[k] += v + p * WASH[0], sG[k] += v * 0.76 + p * WASH[1], sB[k] += v * 0.42 + p * WASH[2];
        }
      }
      const wl = wlF(x), width2 = 0.35 + 0.35 * s, len = 9 * s;
      for (let r = Math.floor(wl); r < H14; r++) {
        const a = Math.exp(-(r + 0.5 - wl) / len) * 0.5;
        if (a < 0.01)
          break;
        for (let xx = Math.floor(x - 3); xx < x + 3; xx++)
          sref[r * W14 + xx] += a * Math.exp(-(((xx + 0.5 - x) / width2) ** 2));
      }
      x += (5 + 10 * hash19(x | 0, 77)) * Math.max(0.8, s);
    }
    const refl = [new Float32Array(N4), new Float32Array(N4), new Float32Array(N4)];
    const mirK = new Int32Array(N4).fill(-1);
    for (let r = 0; r < H14; r++) {
      for (let x = 0; x < W14; x++) {
        const k = r * W14 + x;
        if (mat[k] !== WATER4)
          continue;
        const wl = wlF(x + 0.5), d = r + 0.5 - wl;
        let ar = 0, ag = 0, ab = 0;
        for (let o = 0; o < 2; o++) {
          const ym = wl - d * 0.85 - 0.4 - o * 0.8;
          let cr, cg, cb;
          const q = ym < 0 ? -1 : Math.floor(ym) * W14 + x;
          const i = rampAt(skyHeat(x + 0.5, Math.max(0, wl - d * 0.36 - 1 - o * 0.6))) * 3;
          if (q < 0 || mat[q] === WATER4 || mat[q] === SKY6)
            cr = RT[i], cg = RT[i + 1], cb = RT[i + 2];
          else {
            cr = sR[q] + RT[i] * 0.22, cg = sG[q] + RT[i + 1] * 0.22, cb = sB[q] + RT[i + 2] * 0.22;
            if (o === 0)
              mirK[k] = q;
          }
          ar += cr, ag += cg, ab += cb;
        }
        const a = 0.8 - 0.4 * smooth14(HZ4, H14, r);
        refl[0][k] = ar / 2 * a, refl[1][k] = ag / 2 * a, refl[2][k] = ab / 2 * a;
      }
    }
    const CW4 = 800, CH = HZ4 - 6;
    const cover = new Float32Array(CW4 * CH);
    const clit = new Float32Array(CW4 * CH);
    const density = (x, y) => {
      const q = fbm12(x * 5e-3, y * 0.03, 3, 4);
      const d = fbm12(x * 0.0125 + q * 1.8, y * 0.09 + q * 0.9, 5, 10);
      const env = 0.03 * Math.exp(-(((y - 13) / 4) ** 2)) + 0.1 * Math.exp(-(((y - 29) / 5.5) ** 2));
      const c = 46.5 + 3 * (fbm12(x * 0.01, 9.5, 2, 8) - 0.5);
      const th = 1 + 0.9 * fbm12(x * 0.05, 3.5, 2, 40);
      const streak = Math.exp(-(((y - c) / th) ** 2)) * smooth14(0.42, 0.6, fbm12(x * 0.0125, 21.5, 3, 10)) * (0.75 + 0.5 * fbm12(x * 0.05, y * 0.3, 3, 40));
      return Math.max(d + env - 0.08, 0.36 + 0.3 * streak);
    };
    for (let r = 0; r < CH; r++) {
      for (let x = 0; x < CW4; x++) {
        const y = r + 0.5;
        const d = density(x, y);
        cover[r * CW4 + x] = smooth14(0.47, 0.62, d);
        clit[r * CW4 + x] = clamp16(0.4 + (d - density(x, y + 2)) * 5.5 + (density(x, y - 2.5) - d) * 1.5);
      }
    }
    const diyas = [];
    for (let i = 0; i < 56; i++) {
      const q = hash19(i, 61);
      const y = HZ4 + 5 + 34 * Math.pow(q, 1.3);
      diyas.push([hash19(i, 62) * (W14 + 60) - 30, y, hash19(i, 63) * 50, 0.6 + 0.6 * hash19(i, 64)]);
    }
    const dyn = [new Float32Array(N4), new Float32Array(N4), new Float32Array(N4)];
    const dref = new Float32Array(N4);
    const arm = new Uint8Array(N4);
    const addGlow = (fx, fy, core, halo, amp) => {
      const R6 = Math.ceil(halo * 3.2);
      for (let r = Math.max(0, Math.floor(fy - R6)); r < Math.min(H14, fy + R6); r++) {
        for (let x = Math.max(0, Math.floor(fx - R6)); x < Math.min(W14, fx + R6); x++) {
          const k = r * W14 + x;
          const dx = x + 0.5 - fx, dy = (r + 0.5 - fy) * 0.85;
          const d = Math.sqrt(dx * dx + dy * dy);
          const am = mat[k] === FIG ? amp * 0.15 : amp;
          const c = Math.exp(-((d / core) ** 2)) * 1.6 * am, v = Math.exp(-d / halo) * 0.35 * am;
          dyn[0][k] += c + v * FLAME[0], dyn[1][k] += c * 0.86 + v * FLAME[1], dyn[2][k] += c * 0.55 + v * FLAME[2];
        }
      }
    };
    const addWash = (fx, fy, halo, amp) => {
      const R6 = Math.ceil(halo * 2.6);
      for (let r = Math.max(0, Math.floor(fy - R6)); r < Math.min(H14, fy + R6); r++) {
        for (let x = Math.max(0, Math.floor(fx - R6)); x < Math.min(W14, fx + R6); x++) {
          const k = r * W14 + x;
          const a = alb[k];
          if (!a)
            continue;
          const dx = x + 0.5 - fx, dy = r + 0.5 - fy;
          const v = Math.exp(-Math.sqrt(dx * dx + dy * dy) / halo) * amp * a;
          dyn[0][k] += v * WASH[0], dyn[1][k] += v * WASH[1], dyn[2][k] += v * WASH[2];
        }
      }
    };
    const addStreak = (fx, wl, width2, len, amp) => {
      for (let r = Math.max(0, Math.floor(wl)); r < H14; r++) {
        const dy = r + 0.5 - wl;
        const a = Math.exp(-dy / len) * amp * smooth14(-0.5, 1, dy);
        if (a < 0.01)
          break;
        for (let x = Math.max(0, Math.floor(fx - 3 * width2 - 1)); x < Math.min(W14, fx + 3 * width2 + 1); x++) {
          const k = r * W14 + x;
          if (mat[k] === WATER4)
            dref[k] += a * Math.exp(-(((x + 0.5 - fx) / width2) ** 2));
        }
      }
    };
    const BS = 0.85;
    const boatAt = (lx, ly) => {
      const L3 = 9;
      if (Math.abs(lx) < L3 && ly > -0.6 && ly < 1.2 + 1.4 * Math.pow(Math.abs(lx) / L3, 3))
        return 1;
      if (lx > 4.6 && lx < 5.8 && ly > 0 && ly < 6.6)
        return 1;
      if (Math.abs(lx - 5.2) < 0.7 && Math.abs(ly - 7.2) < 0.7)
        return 1;
      const ox = lx - 5.6, oy = ly - 5.4;
      const along = ox * 0.42 - oy * 0.91;
      if (along > 0 && along < 8 && Math.abs(ox * 0.91 + oy * 0.42) < 0.32)
        return 1;
      if (lx > -4 && lx < -0.5 && ly > 0 && ly < 2.6 - 0.25 * Math.abs(lx + 2.2))
        return 1;
      return 0;
    };
    return (t, { color } = {}) => {
      for (let c = 0; c < 3; c++)
        dyn[c].fill(0);
      dref.fill(0);
      arm.fill(0);
      aarti.forEach(([ax, sw, sl], i) => {
        const s = scF(ax), u = 1.3 * s, base = wlF(ax) - 2.6 * s;
        const ph = t * 1.1 + i * 1.3;
        const fx = ax + 0.9 * u + Math.cos(ph) * 1.1 * u, fy = base - 7.2 * u + Math.sin(ph) * 0.6 * u;
        const sx0 = ax + 0.62 * u, sy0 = base - 3.8 * u;
        const ex = fx - sx0, ey = fy + 0.6 * u - sy0, el = ex * ex + ey * ey;
        for (let r = Math.floor(Math.min(sy0, fy) - 1); r <= Math.max(sy0, fy) + 1; r++) {
          for (let x = Math.floor(Math.min(sx0, fx) - 1); x <= Math.max(sx0, fx) + 1; x++) {
            if (x < 0 || x >= W14 || r < 0 || r >= H14)
              continue;
            const px = x + 0.5 - sx0, py = r + 0.5 - sy0;
            const q = clamp16((px * ex + py * ey) / el);
            if (Math.hypot(px - q * ex, py - q * ey) < 0.28 * u)
              arm[r * W14 + x] = 1;
          }
        }
        const fl = 0.85 + 0.15 * Math.sin(t * 13 + i * 5) * Math.sin(t * 7.3 + i);
        addGlow(fx, fy, 0.6 * u, 1.7 * u, fl);
        addWash(fx, fy + 2 * u, 7.5 * s, 0.34 * fl);
        addStreak(fx, wlF(fx), 0.8 * s * sw, 15 * s * sl, 0.75 * fl);
      });
      for (const [k, ph] of stepLamps) {
        const v = 0.7 + 0.3 * Math.sin(t * 5 + ph);
        dyn[0][k] += v * FLAME[0], dyn[1][k] += v * FLAME[1] * 0.95, dyn[2][k] += v * FLAME[2];
      }
      for (const [x0, y, ph, sz] of diyas) {
        const near = (y - HZ4) / (H14 - HZ4);
        const x = ((x0 + t * (0.25 + 0.9 * near)) % (W14 + 60) + (W14 + 60)) % (W14 + 60) - 30;
        if (x < -3 || x > W14 + 3 || y < wlF(x) + 0.8)
          continue;
        const fl = 0.8 + 0.2 * Math.sin(t * 9 + ph);
        const s = (0.35 + 0.9 * near) * sz;
        addGlow(x, y - 0.3, 0.45 + 0.3 * s, 0.6 + 1.2 * s, fl * 0.8);
        addStreak(x, y + 0.2, 0.3 + 0.35 * s, 2 + 5 * s, 0.6 * fl);
      }
      const drift = t * 0.9 + 720;
      const bx = ((239 - t * 0.1 + 24) % (W14 + 50) + (W14 + 50)) % (W14 + 50) - 24, by = 71 + Math.sin(t * 0.9) * 0.15;
      for (let r = 0; r < H14; r++) {
        const y = r + 0.5;
        for (let x = 0; x < W14; x++) {
          const k = r * W14 + x;
          const m = mat[k];
          let cr = sR[k], cg = sG[k], cb = sB[k], floor = flo[k], fade = 1, star = false;
          if (m === SKY6) {
            if (r < CH) {
              const sx = x + drift, ix = Math.floor(sx), fx = sx - ix;
              const i0 = r * CW4 + ix % CW4, i1 = r * CW4 + (ix + 1) % CW4;
              const c = cover[i0] + (cover[i1] - cover[i0]) * fx;
              if (c > 0.01) {
                const l = clit[i0] + (clit[i1] - clit[i0]) * fx;
                const lo = smooth14(12, 30, y);
                const lit = mix12(0.3 + 0.7 * l, 0.9 * l * l, lo);
                const i = rampAt(0.56 + 0.38 * warm[k] + 0.08 * l) * 3;
                const kr = mix12(0.075, RT[i], lit), kg = mix12(0.05, RT[i + 1], lit), kb = mix12(0.15, RT[i + 2], lit);
                cr = mix12(cr, kr, c), cg = mix12(cg, kg, c), cb = mix12(cb, kb, c);
                floor = mix12(floor, 0.06, c * (1 - lit));
              } else if (y < 24 && hash19(x, r * 3 + 11) > 0.993) {
                const tw = 0.4 + 0.25 * Math.sin(t * (1.3 + hash19(x, r) * 2) + hash19(r, x) * 6.28);
                cr = Math.max(cr, tw * 0.9), cg = Math.max(cg, tw * 0.88), cb = Math.max(cb, tw);
                star = true;
              }
            }
          } else if (m === WATER4) {
            const v = (y - HZ4) / (H14 - HZ4);
            const w = 0.6 * noise15(x * 0.05 + t * 0.08, y * 0.45 - t * 0.45, 0) + 0.4 * noise15(x * 0.16 - t * 0.15, y * 0.95 - t * 0.9, 0);
            const swell = 0.55 + 0.9 * w;
            cr = 0.035 * swell, cg = 0.045 * swell, cb = 0.12 * swell;
            const wob = (noise15(x * 0.04 + 7, y * 0.3 - t * 0.6, 0) - 0.5) * (1.2 + 4 * v);
            let sx = x + wob;
            if (sx < 0)
              sx = 0;
            if (sx > W14 - 1.001)
              sx = W14 - 1.001;
            const i0 = r * W14 + (sx | 0), fx = sx - (sx | 0);
            const dash = smooth14(0.25, 0.75, noise15(x * 0.12 + 3, y * 0.8 - t * 1.1, 0));
            const ref = (a) => a[i0] + (a[i0 + 1] - a[i0]) * fx;
            const reach2 = Math.exp(-(((x + 0.5 - GLOW[0]) / 15) ** 2)) * smooth14(HZ4 + 2.5, HZ4 + 5.5, y);
            const da = mix12(0.15 + 1.1 * dash, 0.7 + 0.5 * dash, reach2);
            cr += ref(refl[0]) * da, cg += ref(refl[1]) * da, cb += ref(refl[2]) * da;
            const q = mirK[k];
            if (q >= 0)
              cr += dyn[0][q] * 0.4 * da, cg += dyn[1][q] * 0.4 * da, cb += dyn[2][q] * 0.4 * da;
            const fl = (ref(dref) + ref(sref)) * (0.2 + 1.1 * dash);
            cr += fl * FLAME[0], cg += fl * FLAME[1], cb += fl * FLAME[2];
            const gw = 1.3 + (y - HZ4) * 0.15;
            const gx = (x + 0.5 - GLOW[0]) / gw;
            if (gx > -3 && gx < 3) {
              const road = Math.exp(-gx * gx) * Math.exp(-(y - HZ4) / 24);
              const rip = noise15(x * 0.45 + y * 0.1 - t * 0.3, y * 1.3 - t * 1.6, 0);
              const glint = smooth14(0.42, 0.78, 0.45 * w + 0.55 * rip) * road;
              cr += 1 * glint + 0.12 * road, cg += 0.78 * glint + 0.07 * road, cb += 0.42 * glint + 0.04 * road;
            }
            floor = 0.12;
            fade = smooth14(H14 + 4, H14 - 16, y);
          }
          const lx = x + 0.5 - bx;
          if (lx > -14 && lx < 15 && r > by - 11 && r < by + 11) {
            let cov = 0, rc = 0;
            for (let sy2 = 0; sy2 < 2; sy2++)
              for (let sx2 = 0; sx2 < 2; sx2++) {
                const px = (lx - 0.25 + sx2 * 0.5) / BS, py = (by - (r + 0.25 + sy2 * 0.5)) / BS;
                cov += boatAt(px, py);
                if (m === WATER4)
                  rc += boatAt(px, -py * 0.9);
              }
            cov /= 4, rc /= 4;
            if (cov > 0) {
              cr = mix12(cr, 0.035, cov), cg = mix12(cg, 0.022, cov), cb = mix12(cb, 0.035, cov);
              floor = mix12(floor, 0.02, cov), star = false;
            } else if (rc > 0)
              cr *= 1 - 0.8 * rc, cg *= 1 - 0.8 * rc, cb *= 1 - 0.75 * rc;
          }
          if (arm[k])
            cr = 0.035 + dyn[0][k] * 0.12, cg = 0.022 + dyn[1][k] * 0.12, cb = 0.035 + dyn[2][k] * 0.12, floor = 0.02;
          else
            cr += dyn[0][k], cg += dyn[1][k], cb += dyn[2][k];
          const peak = Math.max(cr, cg, cb, 1e-4);
          const level = clamp16(floor + (1 - floor) * Math.pow(peak, 0.72) * 0.95) * fade;
          const step = Math.max(0, Math.min(3, Math.round(level * 3 + BAYER12[(r & 3) * 4 + (x & 3)])));
          out[k] = DOTS12[step];
          if (color) {
            if (star)
              color[k] = STAR;
            else {
              const want = step ? Math.min(1, (level + 0.06) / COVER12[step]) : 0;
              const s = Math.min(LIFT2[step], (0.3 + 0.7 * want) / peak);
              color[k] = nearest(clamp16(cr * s), clamp16(cg * s), clamp16(cb * s));
            }
          }
        }
      }
      const lines = [];
      for (let r = 0; r < H14; r++)
        lines.push(out.slice(r * W14, (r + 1) * W14).join(""));
      return lines.join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/wind.js
  var wind_exports = {};
  __export(wind_exports, {
    default: () => wind,
    meta: () => meta43
  });
  var meta43 = {
    name: "wind",
    category: "nature",
    note: "gusts streaming along bending lines, curling at the head",
    cols: 64,
    rows: 14,
    fps: 15
  };
  var GAP = 2;
  var BAR = "\u2594\u2500\u2581";
  var END4 = "'\xB7.";
  var MIN = 8;
  var TIP2 = 14;
  var CURL = 16;
  var MAX_CURLS = 3;
  var FLAT = 4;
  var hash20 = (x, y, z) => {
    let h = Math.imul(x, 668265261) ^ Math.imul(y, 374761393) ^ Math.imul(z, 625341585);
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var ease4 = (t) => t * t * (3 - 2 * t);
  var mix13 = (a, b, t) => a + (b - a) * t;
  function noise16(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const u = ease4(x - i), v = ease4(y - j), w = ease4(z - k);
    const n = (a, b, c) => hash20(i + a, j + b, k + c);
    return mix13(mix13(mix13(n(0, 0, 0), n(1, 0, 0), u), mix13(n(0, 1, 0), n(1, 1, 0), u), v), mix13(mix13(n(0, 0, 1), n(1, 0, 1), u), mix13(n(0, 1, 1), n(1, 1, 1), u), v), w);
  }
  var psi = (x, y, t) => y + 5 * (noise16(x * 0.04 - t * 0.05, y * 0.18, t * 0.02) + 0.35 * noise16(x * 0.07 + 4, y * 0.4, t * 0.04));
  function wind() {
    const { cols: cols3, rows: rows3 } = meta43;
    const g = Array.from({ length: rows3 }, () => new Array(cols3));
    const gusts = (k, t) => {
      const mask = new Uint8Array(cols3), spans = [];
      for (let c = 0, from = -1; c <= cols3; c++) {
        const on = c < cols3 && noise16(c * 0.09 - t * 0.5, k * 1.7, t * 0.05) * Math.min(1, (c + 1) / 8, (cols3 - c) / 8) > 0.5;
        if (on && from < 0)
          from = c;
        if (!on && from >= 0) {
          if (c - from >= MIN) {
            mask.fill(2, from, c);
            if (c - from >= TIP2)
              mask[from] = 1;
            spans.push([from, c - 1]);
          }
          from = -1;
        }
      }
      return { mask, spans, row: new Int16Array(cols3).fill(-1), cells: [] };
    };
    const free = (r, c) => r >= 0 && r < rows3 && c >= 0 && c < cols3 && g[r][c] === " ";
    return (t) => {
      for (const row of g)
        row.fill(" ");
      const lines = [];
      for (let c = 0; c < cols3; c++) {
        let was = Math.floor(psi(c + 0.5, 0, t) / GAP);
        for (let j = 0; j < rows3 * 3; j++) {
          const now = Math.floor(psi(c + 0.5, (j + 1) / 3, t) / GAP), k = Math.max(now, was), same = now === was;
          was = now;
          if (same)
            continue;
          const line = lines[k] ??= gusts(k, t);
          if (line.row[c] < 0)
            line.row[c] = Math.floor(j / 3);
          const on = line.mask[c];
          if (on)
            g[Math.floor(j / 3)][c] = (on === 1 ? END4 : BAR)[j % 3], line.cells.push(c, Math.floor(j / 3));
        }
      }
      for (const line of lines) {
        if (!line)
          continue;
        const { cells } = line;
        let i = 0;
        for (const [from, to] of line.spans) {
          while (i < cells.length && cells[i] < from)
            i += 2;
          let n = i;
          while (n < cells.length && cells[n] <= to)
            n += 2;
          if (n - i <= 10)
            for (let k = i; k < n; k += 2)
              g[cells[k + 1]][cells[k]] = " ";
          i = n;
        }
      }
      const heads = [];
      lines.forEach((line, k) => {
        for (const [from, to] of line.spans)
          if (to - from + 1 >= CURL && line.row[to] >= 0)
            heads.push([to - from, k, to]);
      });
      heads.sort((a, b) => b[0] - a[0]);
      const curls = [];
      const room = (r, to, d) => {
        if (!free(r + d, to - 2) || !free(r, to + 1))
          return false;
        for (const rr of [r + d, r + 2 * d])
          for (let c = to - 5; c <= to + 2; c++)
            if (rr >= 0 && rr < rows3 && c >= 0 && c < cols3 && g[rr][c] !== " ")
              return false;
        return true;
      };
      for (const [, k, to] of heads) {
        const line = lines[k], r = line.row[to], d = k % 2 ? 1 : -1;
        if (curls.length >= MAX_CURLS || to < FLAT + 2 || r + d < 0 || r + d >= rows3)
          continue;
        let level = true;
        for (let c = to - FLAT; c < to; c++)
          if (line.row[c] !== r || !BAR.includes(g[r][c]))
            level = false;
        if (!level || !room(r, to, d))
          continue;
        if (curls.some(([cr, cc]) => Math.abs(cr - r) < 5 && Math.abs(cc - to) < 16))
          continue;
        curls.push([r, to]);
        for (let c = to - FLAT; c < to; c++)
          g[r][c] = "\u2500";
        g[r][to] = d > 0 ? "\u256E" : "\u256F";
        g[r + d][to] = d > 0 ? "\u256F" : "\u256E";
        g[r + d][to - 1] = "\u2500";
        g[r + d][to - 2] = d > 0 ? "\u2570" : "\u256D";
      }
      return g.map((row) => row.join("")).join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/snake.js
  var meta44 = {
    name: "snake",
    category: "creatures",
    note: "a snake slithering along an s-curve, flicking its tongue",
    cols: 64,
    rows: 15,
    fps: 20
  };
  var RAMP8 = " .:-=+*#%@";
  var W15 = 64;
  var LAMBDA = 32;
  var AMP = 3.5;
  var MID2 = 7;
  var LEN4 = 44;
  var SPEED6 = 6.4;
  var K4 = 2 * Math.PI / LAMBDA;
  var HEAD = [
    "  ___      ",
    "-'  o`--._ ",
    "==::=====:>",
    "-.__o.--'' "
  ];
  var HL = HEAD[0].length;
  var NECK = 9;
  var TIP3 = 6;
  var ease5 = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  var trackY = (x) => MID2 + AMP * Math.sin(K4 * x);
  var girth = (d) => {
    if (d < HL + 4)
      return 2.1;
    const f = d / LEN4;
    if (f < 0.45)
      return 2.1 + 0.9 * Math.sin((d - HL - 4) / (0.45 * LEN4 - HL - 4) * (Math.PI / 2));
    return 3 * Math.max(0, 1 - ((f - 0.45) / 0.55) ** 1.3);
  };
  function snake() {
    const { cols: cols3, rows: rows3 } = meta44;
    const out = new Array(cols3 * rows3);
    const put = (c, r, ch) => {
      if (r >= 0 && r < rows3)
        out[r * cols3 + (c % cols3 + cols3) % cols3] = ch;
    };
    return (t, { paper = false } = {}) => {
      const head = ((t * SPEED6 + 50) % W15 + W15) % W15;
      const tip = Math.floor(head);
      const R6 = Math.round(trackY(tip - HL + 0.5) - 0.5);
      const midY = (d) => {
        const x = tip + 1 - d, m = ease5((d - HL) / NECK);
        return R6 + 0.5 + (trackY(x) - R6 - 0.5) * m;
      };
      const across = (x, y) => {
        const d = ((tip + 1 - x) % W15 + W15) % W15;
        if (d < HL - 1 || d >= LEN4 - TIP3)
          return 2;
        const g = girth(d);
        if (g < 0.05)
          return 2;
        const s = (midY(d - 0.5) - midY(d + 0.5)) * 2;
        return (y - midY(d)) * 2 / Math.hypot(1, s) / g;
      };
      const ink = (v) => RAMP8[paper ? RAMP8.length - v : v];
      out.fill(" ");
      for (let r = 0; r < rows3; r++) {
        for (let c = 0; c < cols3; c++) {
          let n = 0, sx = 0, sy = 0;
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 3; i++)
              if (Math.abs(across(c + (i + 0.5) / 3, r + (j + 0.5) / 4)) < 1)
                n++, sx += i - 1, sy += 1.5 - j;
          if (!n)
            continue;
          const k = r * cols3 + c;
          if (n < 7) {
            const ux = sx / n, uy = sy / n;
            if (Math.abs(uy) > Math.abs(ux) * 1.2)
              out[k] = uy < 0 ? n < 4 ? "_" : "-" : n < 4 ? "'" : "-";
            else if (Math.abs(ux) > Math.abs(uy) * 2)
              out[k] = ux > 0 ? "(" : ")";
            else
              out[k] = ux * uy < 0 ? "/" : "\\";
            continue;
          }
          const x = c + 0.5, d = ((tip + 1 - x) % W15 + W15) % W15;
          const v = Math.abs(across(x, r + 0.5));
          out[k] = v < 0.4 && d < 0.8 * LEN4 ? Math.floor(d) & 1 ? "<" : ">" : ink(v > 0.62 || d > 0.88 * LEN4 ? 2 : 4);
        }
      }
      const slot = /* @__PURE__ */ new Map();
      for (let d = LEN4 - TIP3; d < LEN4; d += 0.05) {
        const x = tip + 1 - d, y = midY(d), s = (midY(d - 0.05) - midY(d + 0.05)) * 20, steep = Math.abs(s) > 1.2;
        const key = steep ? "r" + Math.floor(y) : "c" + Math.floor(x);
        const off = steep ? Math.abs(y - Math.floor(y) - 0.5) : Math.abs(x - Math.floor(x) - 0.5);
        if (!slot.has(key) || off < slot.get(key)[0])
          slot.set(key, [off, x, y, s, steep]);
      }
      for (const [, x, y, s, steep] of slot.values()) {
        const r = Math.floor(y), f = y - r;
        put(Math.floor(x), r, steep ? s > 0 ? "\\" : "/" : Math.abs(s) > 0.5 ? f < 0.5 ? s > 0 ? "`" : "'" : "." : f < 0.3 ? "'" : f > 0.7 ? "_" : "-");
      }
      HEAD.forEach((l, j) => {
        const a = l.search(/\S/), b = l.trimEnd().length;
        for (let i = a; i < b; i++)
          put(tip - HL + 1 + i, R6 - 2 + j, l[i] === "=" ? ink(4) : l[i] === ":" ? ink(2) : l[i]);
      });
      const fl = t % 2.2;
      const len = fl > 0.2 && fl < 0.55 ? 3 : fl > 0.75 && fl < 1 ? 2 : 0;
      for (let i = 1; i <= len; i++)
        put(tip + i, R6, i === len ? "<" : "-");
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // node_modules/ascii.rest/dist/pieces/starlings.js
  var starlings_exports = {};
  __export(starlings_exports, {
    default: () => starlings,
    meta: () => meta45
  });
  var meta45 = {
    name: "starlings",
    category: "creatures",
    note: "a murmuration wheeling about, split by a passing falcon",
    cols: 64,
    rows: 16,
    fps: 30
  };
  var CW3 = 0.6;
  var RH2 = 1.2;
  var N2 = 320;
  var DT = 1 / 30;
  var WARM3 = 200;
  var PASS = 210;
  var FIRST2 = WARM3 - 10;
  var R5 = 1.6;
  var SEP = 0.85;
  var LOOK = 0.6;
  var TURN2 = 90;
  var FLEE = 4.2;
  var osc = (t, p) => {
    const u = 1 - Math.abs(2 * (t / p - Math.floor(t / p)) - 1);
    return 2 * u * u * (3 - 2 * u) - 1;
  };
  function starlings() {
    const { cols: cols3, rows: rows3 } = meta45;
    const W16 = cols3 * CW3, H15 = rows3 * RH2;
    const MX = 1.5, MY = 1.2;
    const GX = Math.ceil(W16 / R5), GY = Math.ceil(H15 / R5);
    let seed = 26;
    const rnd = () => {
      seed = seed + 1831565813 | 0;
      let z = Math.imul(seed ^ seed >>> 15, 1 | seed);
      z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z;
      return ((z ^ z >>> 14) >>> 0) / 4294967296;
    };
    const x = new Float64Array(N2), y = new Float64Array(N2), vx = new Float64Array(N2), vy = new Float64Array(N2);
    for (let i = 0; i < N2; i++) {
      x[i] = W16 * (0.3 + 0.3 * rnd());
      y[i] = H15 * (0.3 + 0.4 * rnd());
      vx[i] = 6 + 2 * rnd();
      vy[i] = 2 * rnd() - 1;
    }
    const head = new Int32Array(GX * GY), next = new Int32Array(N2);
    let k = 0, fx = NaN, fy = 0, fd = -1;
    const step = () => {
      const t = k * DT, ph = (k - FIRST2 + PASS * 9) % PASS, hunting = k++ >= FIRST2 && ph < 90;
      const tx = W16 * (0.5 + 0.12 * osc(t, 23)), ty = H15 * (0.5 + 0.1 * osc(t + 4, 11));
      let cy = 0;
      for (let i = 0; i < N2; i++)
        cy += y[i] / N2;
      if (hunting && ph === 0)
        [fd, fx, fy] = [-fd, fd < 0 ? -2 : W16 + 2, cy];
      fx = hunting ? fx + fd * 20 * DT : NaN;
      if (hunting)
        fy += (cy - fy) * 3 * DT;
      head.fill(-1);
      for (let i = 0; i < N2; i++) {
        const c = Math.min(GY - 1, Math.max(0, Math.floor(y[i] / R5))) * GX + Math.min(GX - 1, Math.max(0, Math.floor(x[i] / R5)));
        next[i] = head[c];
        head[c] = i;
      }
      for (let i = 0; i < N2; i++) {
        const gx0 = Math.floor(x[i] / R5), gy0 = Math.floor(y[i] / R5);
        let n = 0, sx = 0, sy = 0, svx = 0, svy = 0, px = 0, py = 0;
        for (let gy = Math.max(0, gy0 - 1); gy <= Math.min(GY - 1, gy0 + 1); gy++) {
          for (let gx = Math.max(0, gx0 - 1); gx <= Math.min(GX - 1, gx0 + 1); gx++) {
            for (let j = head[gy * GX + gx]; j >= 0; j = next[j]) {
              const dx2 = x[j] - x[i], dy2 = y[j] - y[i], d22 = dx2 * dx2 + dy2 * dy2;
              if (j === i || d22 > R5 * R5)
                continue;
              n++;
              sx += dx2;
              sy += dy2;
              svx += vx[j];
              svy += vy[j];
              if (d22 < SEP * SEP)
                px -= dx2 / (d22 + 0.02), py -= dy2 / (d22 + 0.02);
            }
          }
        }
        let ax = (tx - x[i]) * 0.25, ay = (ty - y[i]) * 0.5;
        if (n) {
          ax += (svx / n - vx[i]) * 3 + sx / n * 0.5 + px * 4;
          ay += (svy / n - vy[i]) * 3 + sy / n * 0.5 + py * 4;
        }
        const lx = (x[i] + vx[i] * LOOK - W16 / 2) / (W16 / 2 - MX), ly = (y[i] + vy[i] * LOOK - H15 / 2) / (H15 / 2 - MY);
        const out = Math.hypot(lx, ly) - 0.6;
        if (out > 0) {
          const s2 = Math.hypot(vx[i], vy[i]);
          const side = vx[i] * (H15 / 2 - y[i]) - vy[i] * (W16 / 2 - x[i]) > 0 ? 1 : -1;
          ax += -vy[i] / s2 * side * TURN2 * out;
          ay += vx[i] / s2 * side * TURN2 * out;
        }
        let top4 = 10;
        const dx = x[i] - fx, dy = y[i] - fy, d2 = dx * dx + dy * dy;
        if (d2 < FLEE * FLEE) {
          ax += dx / (d2 + 0.4) * 90;
          ay += dy / (d2 + 0.4) * 90;
          top4 = 15;
        }
        const ux = vx[i] + ax * DT, uy = vy[i] + ay * DT;
        const s = Math.sqrt(ux * ux + uy * uy), m = s > top4 ? top4 / s : s < 5 ? 5 / s : 1;
        vx[i] = ux * m;
        vy[i] = uy * m;
      }
      for (let i = 0; i < N2; i++)
        x[i] += vx[i] * DT, y[i] += vy[i] * DT;
    };
    while (k < WARM3)
      step();
    const top3 = new Uint8Array(cols3 * rows3), bot = new Uint8Array(cols3 * rows3);
    const RAMP9 = "  :;+*%%##";
    const draw = () => {
      top3.fill(0);
      bot.fill(0);
      for (let i = 0; i < N2; i++) {
        const c = Math.floor(x[i] / CW3), r = Math.floor(y[i] / RH2 * 2);
        if (c >= 0 && c < cols3 && r >= 0 && r < rows3 * 2)
          (r & 1 ? bot : top3)[(r >> 1) * cols3 + c]++;
      }
      const lines = [];
      for (let r = 0; r < rows3; r++) {
        let line = "";
        for (let c = 0; c < cols3; c++) {
          const i = r * cols3 + c, n = top3[i] + bot[i];
          line += n === 1 ? top3[i] ? "'" : "." : RAMP9[Math.min(RAMP9.length - 1, n)];
        }
        lines.push(line);
      }
      const fc = Math.round(fx / CW3), fr = Math.floor(fy / RH2);
      if (fc > -2 && fc < cols3 + 1 && fr >= 0 && fr < rows3) {
        const bird = k >> 2 & 1 ? "\\v/" : "-v-";
        const row = lines[fr].split("");
        for (let i = 0; i < 3; i++)
          if (fc - 1 + i >= 0 && fc - 1 + i < cols3)
            row[fc - 1 + i] = bird[i];
        lines[fr] = row.join("");
      }
      return lines.join("\n");
    };
    return (t) => {
      const want = WARM3 + Math.floor(t / DT + 1e-6);
      for (let s = 0; s < 12 && k < want; s++)
        step();
      return draw();
    };
  }

  // node_modules/ascii.rest/dist/pieces/pendulum-wave.js
  var pendulum_wave_exports = {};
  __export(pendulum_wave_exports, {
    default: () => pendulumWave,
    meta: () => meta46
  });
  var meta46 = {
    name: "pendulum wave",
    category: "physics",
    note: "a row of pendulums drifting in and out of step, from above",
    cols: 67,
    rows: 19,
    fps: 30
  };
  var N3 = 21;
  var GAP2 = 3;
  var CYCLE2 = 150;
  var BASE6 = 60;
  var BLUR = 0.07;
  var T02 = 1.5 * CYCLE2 / (N3 - 1);
  function pendulumWave() {
    const { cols: cols3, rows: rows3 } = meta46;
    const left2 = Math.floor((cols3 - (N3 - 1) * GAP2 - 1) / 2);
    const mid = (rows3 - 1) / 2;
    const right2 = left2 + (N3 - 1) * GAP2;
    const rail = new Array(cols3).fill(" ");
    for (let c = left2 - 1; c <= right2 + 1; c++)
      rail[c] = "\u2500";
    rail[left2 - 1] = "\u2576";
    rail[right2 + 1] = "\u2574";
    const out = new Array(cols3 * rows3);
    const row = (n, t) => 1 + (1 - Math.cos(2 * Math.PI * (BASE6 + n) * t / CYCLE2)) * (rows3 - 3) / 2;
    return (time) => {
      const t = time + T02;
      out.fill(" ");
      for (let c = 0; c < cols3; c++)
        out[mid * cols3 + c] = rail[c];
      for (let n = 0; n < N3; n++) {
        const c = left2 + n * GAP2;
        const now = Math.round(row(n, t));
        const then = Math.round(row(n, t - BLUR));
        const [a, b] = now < then ? [now + 1, then] : [then, now - 1];
        for (let r = a; r <= b; r++)
          if (r !== mid)
            out[r * cols3 + c] = Math.abs(r - now) === 1 ? ":" : "\xB7";
        out[now * cols3 + c] = "o";
      }
      const lines = [];
      for (let r = 0; r < rows3; r++)
        lines.push(out.slice(r * cols3, (r + 1) * cols3).join(""));
      return lines.join("\n");
    };
  }

  // web/artwork/chladni-wall.js
  var chladni_wall_exports = {};
  __export(chladni_wall_exports, {
    default: () => chladniWall,
    meta: () => meta48
  });

  // node_modules/ascii.rest/dist/pieces/chladni.js
  var meta47 = {
    name: "chladni plate",
    category: "physics",
    note: "sand travelling to the nodal lines of a ringing plate",
    cols: 45,
    rows: 23,
    fps: 12
  };
  var MODES = [
    [1, 3, -1],
    [1, 5, -1],
    [3, 5, -1],
    [3, 7, -1],
    [5, 7, -1],
    [3, 7, 1],
    [3, 5, 1],
    [1, 5, 1]
  ];
  var MOVE = 2.8;
  var HOLD = 2.2;
  var CYCLE3 = MOVE + HOLD;
  var START2 = 4 * CYCLE3 - 0.2;
  var GRAINS = 1e3;
  var LOOSE = 0.1;
  var P4 = Math.PI;
  function wave([n, m, s], x, y) {
    const a = Math.cos(n * P4 * x), b = Math.cos(m * P4 * y);
    const c = Math.cos(m * P4 * x), d = Math.cos(n * P4 * y);
    return [
      a * b + s * c * d,
      -P4 * (n * Math.sin(n * P4 * x) * b + s * m * Math.sin(m * P4 * x) * d),
      -P4 * (m * a * Math.sin(m * P4 * y) + s * n * c * Math.sin(n * P4 * y))
    ];
  }
  function mulberry329(a) {
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function figure(mode, ic, ir) {
    const N4 = ic * ir;
    const V2 = new Float64Array(N4), EX = new Float64Array(N4), EY = new Float64Array(N4);
    for (let i = 0; i < N4; i++) {
      const [v, fx, fy] = wave(mode, (i % ic + 0.5) / ic, (Math.floor(i / ic) + 0.5) / ir);
      V2[i] = Math.abs(v) < 1e-9 ? 0 : v, EX[i] = fx / ic / 0.6, EY[i] = fy / ir / 1.2;
    }
    const marks = new Array(N4).fill("");
    const at = new Float64Array(N4).fill(NaN);
    const slant = (i) => EX[i] * EY[i] > 0 ? "/" : "\\";
    const steep = (i, x) => {
      at[i] = x;
      marks[i] = Math.abs(EY[i]) > 0.4 * Math.abs(EX[i]) ? slant(i) : "|";
    };
    const flat = (i, oy) => {
      if (marks[i])
        return;
      marks[i] = Math.abs(EX[i]) > 0.7 * Math.abs(EY[i]) ? slant(i) : oy < -0.22 ? "'" : oy < 0.14 ? "-" : oy < 0.34 ? "." : "_";
    };
    for (let i = 0; i < N4; i++) {
      const c = i % ic, r = Math.floor(i / ic);
      if (V2[i] === 0) {
        if (Math.hypot(EX[i], EY[i]) < 1e-6)
          marks[i] = Math.abs(wave(mode, (c + 0.85) / ic, (r + 0.85) / ir)[0]) < 1e-6 ? "*" : "+";
        else if (Math.abs(EX[i]) >= Math.abs(EY[i]))
          steep(i, c + 0.5);
        else
          flat(i, 0);
        continue;
      }
      const j = i + 1, k = i + ic;
      if (c < ic - 1 && V2[i] * V2[j] < 0 && Math.abs(EX[i] + EX[j]) >= 0.8 * Math.abs(EY[i] + EY[j])) {
        const u = V2[i] / (V2[i] - V2[j]);
        steep(u < 0.5 ? i : j, c + 0.5 + u);
      }
      if (r < ir - 1 && V2[i] * V2[k] < 0 && Math.abs(EY[i] + EY[k]) >= 0.8 * Math.abs(EX[i] + EX[k])) {
        const u = V2[i] / (V2[i] - V2[k]);
        u < 0.5 ? flat(i, u) : flat(k, u - 1);
      }
    }
    const near = (r, x) => {
      for (let c = Math.floor(x) - 1; c <= Math.floor(x) + 1; c++)
        if (r >= 0 && r < ir && c >= 0 && c < ic && at[r * ic + c] === at[r * ic + c])
          return at[r * ic + c];
      return NaN;
    };
    for (let i = 0; i < N4; i++) {
      if (marks[i] !== "|")
        continue;
      const r = Math.floor(i / ic), bow = at[i] - (near(r - 1, at[i]) + near(r + 1, at[i])) / 2;
      if (bow > 0.2)
        marks[i] = ")";
      else if (bow < -0.2)
        marks[i] = "(";
    }
    return { marks, EX, EY };
  }
  function chladni() {
    const { cols: cols3, rows: rows3 } = meta47;
    const IC = cols3 - 2, IR = rows3 - 2;
    const N4 = IC * IR;
    const rnd = mulberry329(18);
    const figs = MODES.map((m) => figure(m, IC, IR));
    const rest = figs.map(({ marks, EX, EY }) => {
      const on = [];
      marks.forEach((m, i) => m && on.push(i));
      for (let i = on.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [on[i], on[j]] = [on[j], on[i]];
      }
      const xy = new Float64Array(2 * GRAINS);
      for (let g = 0; g < GRAINS; g++) {
        const loose = rnd() < LOOSE;
        const i = loose ? on[Math.floor(rnd() * on.length)] : on[g % on.length];
        let c = i % IC, r = Math.floor(i / IC);
        if (loose) {
          const ex = EX[i], ey = EY[i], side = rnd() < 0.5 ? -1 : 1;
          if (Math.abs(ex) >= Math.abs(ey))
            c += side;
          else
            r += side;
          if (Math.abs(ex) > 0.4 * Math.abs(ey) && Math.abs(ey) > 0.4 * Math.abs(ex))
            c += side, r -= side * Math.sign(ex * ey);
          c = Math.min(IC - 1, Math.max(0, c));
          r = Math.min(IR - 1, Math.max(0, r));
        }
        xy[2 * g] = c + 0.15 + 0.7 * rnd();
        xy[2 * g + 1] = r + 0.15 + 0.7 * rnd();
      }
      return xy;
    });
    const trips = MODES.map((_, k) => {
      const a = rest[(k + MODES.length - 1) % MODES.length], b = rest[k];
      const to = new Int32Array(GRAINS), free = new Uint8Array(GRAINS).fill(1);
      const order = Array.from({ length: GRAINS }, (_2, g) => g);
      for (let g = GRAINS - 1; g > 0; g--) {
        const j = Math.floor(rnd() * (g + 1));
        [order[g], order[j]] = [order[j], order[g]];
      }
      for (const g of order) {
        let best = -1, bd = Infinity;
        for (let h = 0; h < GRAINS; h++) {
          if (!free[h])
            continue;
          const dx = (b[2 * h] - a[2 * g]) * 0.6, dy = (b[2 * h + 1] - a[2 * g + 1]) * 1.2;
          const d = dx * dx + dy * dy;
          if (d < bd)
            bd = d, best = h;
        }
        free[best] = 0;
        to[g] = best;
      }
      const delay = new Float64Array(GRAINS), span2 = new Float64Array(GRAINS), sway = new Float64Array(GRAINS);
      for (let g = 0; g < GRAINS; g++) {
        const shake = Math.min(1, Math.abs(wave(MODES[k], a[2 * g] / IC, a[2 * g + 1] / IR)[0]) / 0.9);
        const len = Math.hypot((b[2 * to[g]] - a[2 * g]) * 0.6, (b[2 * to[g] + 1] - a[2 * g + 1]) * 1.2);
        delay[g] = 0.15 + 0.8 * (1 - shake) + 0.3 * rnd();
        span2[g] = len < 0.8 ? 1e-6 : Math.min(MOVE - 0.2 - delay[g], 0.35 + 0.16 * len + 0.2 * rnd());
        sway[g] = (rnd() - 0.5) * 1.6;
      }
      return { a, b, to, delay, span: span2, sway };
    });
    const lying = new Uint16Array(N4), landed = new Uint16Array(N4), all = new Uint16Array(N4);
    return (t) => {
      const tt = START2 + t;
      const n = Math.floor(tt / CYCLE3), tau = tt - n * CYCLE3;
      const k = n % MODES.length;
      const { a, b, to, delay, span: span2, sway } = trips[k];
      lying.fill(0), landed.fill(0), all.fill(0);
      for (let g = 0; g < GRAINS; g++) {
        const u = Math.min(1, Math.max(0, (tau - delay[g]) / span2[g]));
        const e = u * u * (3 - 2 * u);
        const x0 = a[2 * g], y0 = a[2 * g + 1], x1 = b[2 * to[g]], y1 = b[2 * to[g] + 1];
        const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) + 1e-9;
        const s = sway[g] * Math.sin(P4 * e) * Math.min(1, len / 3);
        const x = x0 + dx * e - dy / len * s * 0.5, y = y0 + dy * e + dx / len * s * 0.25;
        const c = Math.min(IC - 1, Math.max(0, Math.floor(x))), r = Math.min(IR - 1, Math.max(0, Math.floor(y)));
        const i = r * IC + c;
        all[i]++;
        if (u === 0)
          lying[i]++;
        else if (u === 1)
          landed[i]++;
      }
      const was = figs[(k + MODES.length - 1) % MODES.length].marks, is = figs[k].marks;
      const lines = ["\u250C" + "\u2500".repeat(IC) + "\u2510"];
      for (let r = 0; r < IR; r++) {
        let row = "\u2502";
        for (let c = 0; c < IC; c++) {
          const i = r * IC + c, q = all[i];
          row += landed[i] && is[i] || lying[i] && was[i] || (q === 0 ? " " : q < 3 ? "\xB7" : ":");
        }
        lines.push(row + "\u2502");
      }
      lines.push("\u2514" + "\u2500".repeat(IC) + "\u2518");
      return lines.join("\n");
    };
  }

  // web/artwork/chladni-wall.js
  var COUNT = 9;
  var GAP3 = 2;
  var { cols: cols2, rows: rows2 } = meta47;
  var columns = COUNT * (cols2 + GAP3) - GAP3;
  var meta48 = {
    ...meta47,
    cols: columns,
    cell: columns / (10 * rows2),
    palette: ["#a3e5ce"],
    ground: "#071318"
  };
  function chladniWall() {
    const frame = chladni();
    const order = [0, 1, 2, 1, 2, 0, 2, 0, 1];
    return (time) => {
      const phases = [0, 5, 10].map((offset) => frame(time + offset).split("\n"));
      return Array.from({ length: rows2 }, (_, y) => order.map((phase2) => phases[phase2][y]).join(" ".repeat(GAP3))).join("\n");
    };
  }

  // web/artwork/morse.js
  var morse_exports = {};
  __export(morse_exports, {
    default: () => morse,
    meta: () => meta49,
    morsePlan: () => morsePlan
  });
  var meta49 = {
    name: "morse",
    cols: 1,
    rows: 1,
    fps: 12,
    halftone: true,
    options: { text: "HELLO WORLD CHAT STAY CURIOUS" },
    ground: "#07141d",
    palette: ["#91e4d3"]
  };
  var CODE = {
    A: ".-",
    B: "-...",
    C: "-.-.",
    D: "-..",
    E: ".",
    F: "..-.",
    G: "--.",
    H: "....",
    I: "..",
    J: ".---",
    K: "-.-",
    L: ".-..",
    M: "--",
    N: "-.",
    O: "---",
    P: ".--.",
    Q: "--.-",
    R: ".-.",
    S: "...",
    T: "-",
    U: "..-",
    V: "...-",
    W: ".--",
    X: "-..-",
    Y: "-.--",
    Z: "--..",
    0: "-----",
    1: ".----",
    2: "..---",
    3: "...--",
    4: "....-",
    5: ".....",
    6: "-....",
    7: "--...",
    8: "---..",
    9: "----."
  };
  var FONT3 = {
    A: ["01110", "10001", "11111", "10001", "10001"],
    B: ["11110", "10001", "11110", "10001", "11110"],
    C: ["01111", "10000", "10000", "10000", "01111"],
    D: ["11110", "10001", "10001", "10001", "11110"],
    E: ["11111", "10000", "11110", "10000", "11111"],
    F: ["11111", "10000", "11110", "10000", "10000"],
    G: ["01111", "10000", "10111", "10001", "01111"],
    H: ["10001", "10001", "11111", "10001", "10001"],
    I: ["11111", "00100", "00100", "00100", "11111"],
    J: ["00111", "00010", "00010", "10010", "01100"],
    K: ["10001", "10010", "11100", "10010", "10001"],
    L: ["10000", "10000", "10000", "10000", "11111"],
    M: ["10001", "11011", "10101", "10001", "10001"],
    N: ["10001", "11001", "10101", "10011", "10001"],
    O: ["01110", "10001", "10001", "10001", "01110"],
    P: ["11110", "10001", "11110", "10000", "10000"],
    Q: ["01110", "10001", "10101", "10010", "01101"],
    R: ["11110", "10001", "11110", "10010", "10001"],
    S: ["01111", "10000", "01110", "00001", "11110"],
    T: ["11111", "00100", "00100", "00100", "00100"],
    U: ["10001", "10001", "10001", "10001", "01110"],
    V: ["10001", "10001", "10001", "01010", "00100"],
    W: ["10001", "10001", "10101", "11011", "10001"],
    X: ["10001", "01010", "00100", "01010", "10001"],
    Y: ["10001", "01010", "00100", "00100", "00100"],
    Z: ["11111", "00010", "00100", "01000", "11111"],
    0: ["01110", "10011", "10101", "11001", "01110"],
    1: ["00100", "01100", "00100", "00100", "01110"],
    2: ["01110", "10001", "00010", "00100", "11111"],
    3: ["11110", "00001", "01110", "00001", "11110"],
    4: ["10010", "10010", "11111", "00010", "00010"],
    5: ["11111", "10000", "11110", "00001", "11110"],
    6: ["01111", "10000", "11110", "10001", "01110"],
    7: ["11111", "00010", "00100", "01000", "01000"],
    8: ["01110", "10001", "01110", "10001", "01110"],
    9: ["01110", "10001", "01111", "00001", "11110"]
  };
  function morsePlan(text, seed = 0) {
    const words = String(text).toUpperCase().match(/[A-Z0-9]{1,12}/g) || ["HELLO"];
    const offset = (seed >>> 0) % words.length;
    const pages = [];
    let at = 0;
    for (const word of words.slice(offset).concat(words.slice(0, offset))) {
      const start = at;
      const letters = [...word].map((ch) => {
        const from = at;
        const marks = [...CODE[ch]].map((symbol) => {
          const mark2 = { symbol, start: at, end: at + (symbol === "." ? 1 : 3) };
          at = mark2.end + 1;
          return mark2;
        });
        at += 2;
        return { ch, from, marks };
      });
      at += 4;
      pages.push({ word, letters, start, end: at });
    }
    const unit = Math.max(1 / meta49.fps, Math.min(0.2, 15 / (pages[1]?.end ?? at)));
    function sample(time) {
      const now = Math.floor(time / unit + 1e-8) % at;
      const page = pages.find((p) => now < p.end);
      const current = page.letters.findLastIndex((letter) => letter.from <= now);
      const pulse = page.letters[current].marks.findIndex((mark2) => now >= mark2.start && now < mark2.end);
      return { page, current, pulse };
    }
    return { pages, unit, sample };
  }
  var mint2 = "#8cead6";
  var gold2 = "#ffbf63";
  var white2 = "#f1f8ed";
  function block(ctx, word, cx, cy, size, active = -1) {
    const left2 = Math.round(cx - (word.length * 6 - 1) * size / 2);
    const top3 = Math.round(cy - 2.5 * size);
    for (let i = 0; i < word.length; i++) {
      ctx.fillStyle = i === active ? gold2 : white2;
      FONT3[word[i]].forEach((row, y) => {
        for (let x = 0; x < 5; x++) if (row[x] === "1")
          ctx.fillRect(left2 + (i * 6 + x) * size, top3 + y * size, size, size);
      });
    }
  }
  function mark(ctx, symbol, x, y, diameter, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const width2 = symbol === "." ? diameter : diameter * 3;
    ctx.roundRect(x - width2 / 2, y - diameter / 2, width2, diameter, diameter / 2);
    ctx.fill();
  }
  function morse({ text = meta49.options.text, seed = 0 } = {}) {
    const { sample } = morsePlan(text, seed);
    const frame = () => " ";
    frame.paint = (ctx, w, h, time) => {
      const { page, current, pulse } = sample(time);
      ctx.save();
      ctx.scale(w / 1854, h / 206);
      ctx.textBaseline = "middle";
      ctx.font = "bold 23px monospace";
      ctx.fillStyle = "#102938";
      ctx.fillRect(0, 0, 434, 206);
      ctx.fillStyle = mint2;
      ctx.fillText("MORSE CODE", 163, 35);
      mark(ctx, ".", 137, 34, 15, pulse >= 0 ? gold2 : "#557782");
      block(ctx, page.word, 217, 101, Math.min(14, Math.floor(390 / (page.word.length * 6 - 1))), current);
      ctx.fillStyle = mint2;
      ctx.fillText("DOT", 124, 170);
      ctx.fillText("DASH", 273, 170);
      mark(ctx, ".", 100, 169, 16, mint2);
      mark(ctx, "-", 229, 169, 16, mint2);
      const lane = 1380 / page.letters.length;
      page.letters.forEach(({ ch, marks }, i) => {
        const x = 454 + lane * (i + 0.5);
        const active = i === current;
        if (active) {
          ctx.fillStyle = "#2a2823";
          ctx.fillRect(x - lane / 2 + 6, 12, lane - 12, 182);
          ctx.fillStyle = gold2;
          ctx.fillRect(x - lane / 2 + 6, 188, lane - 12, 6);
        } else if (i && i !== current + 1) {
          ctx.fillStyle = "#26424c";
          ctx.fillRect(Math.round(x - lane / 2), 39, 2, 128);
        }
        block(ctx, ch, x, 66, 11, active ? 0 : -1);
        const units = marks.reduce((n, m) => n + m.end - m.start, 0) + (marks.length - 1) * 0.65;
        const size = Math.min(24, (lane - 42) / units);
        let left2 = x - units * size / 2;
        marks.forEach(({ symbol, start, end }, j) => {
          const width2 = size * (end - start);
          const center = left2 + width2 / 2;
          mark(ctx, symbol, center, 139, size, active ? pulse === j ? white2 : gold2 : mint2);
          if (active && pulse === j) {
            ctx.fillStyle = white2;
            ctx.fillRect(center - width2 / 2, 162, width2, 4);
          }
          left2 += width2 + 0.65 * size;
        });
      });
      ctx.restore();
    };
    return frame;
  }

  // web/panel-layout.js
  var PANEL_EXTRA = 18;
  var PANEL_FRAME = { x: 32, y: 12, width: 1856, height: 208 };
  var ART_VIEW = { x: 33, y: 13, width: 1854, height: 206 };
  var ART_ASPECT = ART_VIEW.width / ART_VIEW.height;
  var SPECTRUM_VIEW = { x: 0, y: PANEL_FRAME.y - PANEL_EXTRA / 2, width: 1920, height: PANEL_FRAME.height };

  // web/artwork/landscape-ends.js
  function path(ctx, points, color, width2 = 0.55) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width2;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }
  function orbitEnds({ cols: cols3, rows: rows3 }) {
    return (ctx, w, h, t) => {
      ctx.save();
      ctx.scale(w / cols3, h / rows3);
      ctx.fillStyle = "#657086";
      for (let i = 0; i < 12; i++) {
        const px = cols3 - 71 + hash5(i, 4) * 68, py = 4 + hash5(i, 5) * 34;
        ctx.fillRect(px + Math.sin(t * 0.025 + i) * 0.6, py, 0.45, 0.5);
      }
      const x = (t * 1.25 + 41) % (cols3 + 34) - 17;
      ctx.translate(x, 12 + 5 * Math.sin(x * 0.047));
      ctx.rotate(-0.23 + 0.08 * Math.sin(t * 0.22));
      ctx.fillStyle = "#868387";
      ctx.fillRect(-9, 0, 18, 0.6);
      for (const a of [-10, 3]) {
        ctx.fillStyle = "#7b8891";
        ctx.fillRect(a, -2, 7, 4);
        ctx.fillStyle = "#193762";
        for (let i = 0; i < 3; i++) for (let y of [-1.7, 0.2]) ctx.fillRect(a + 0.25 + 2.25 * i, y, 2, 1.6);
        ctx.fillStyle = "#ffbe75";
        ctx.fillRect(a, -2, 7, 0.38);
      }
      ctx.fillStyle = "#535869";
      ctx.fillRect(-2, -2, 4, 5);
      ctx.fillStyle = "#c5c6b5";
      ctx.fillRect(-2, -2, 1, 4);
      path(ctx, [[-2, -3], [0, -2], [2, -3]], "#fff1ca", 0.7);
      if (t % 3 < 0.35) {
        ctx.fillStyle = "#ffa24f";
        ctx.fillRect(-0.5, -3.8, 1, 0.9);
      }
      ctx.restore();
    };
  }

  // web/art-scenes.js
  function strip2(piece, columns2, layers, options = {}) {
    const rows3 = piece.meta.rows;
    return {
      meta: {
        ...piece.meta,
        cols: columns2,
        rows: rows3,
        cell: columns2 / (ART_ASPECT * rows3),
        palette: ["#a3e5ce"],
        ground: "#071318"
      },
      default() {
        const players = layers.map(() => piece.default(options));
        return (time) => {
          const output = Array.from({ length: rows3 }, () => Array(columns2).fill(" "));
          layers.forEach(({ left: left2, offset = 0, spacing = 1 }, index) => {
            const x = typeof left2 === "function" ? left2(time) : left2;
            const lines = players[index](time + offset).split("\n");
            lines.forEach((line, y) => {
              for (let i = 0; i < line.length; i++) {
                output[y][x + i * spacing] = line[i];
                if (line[i] === "\u2500") {
                  for (let gap = 1; gap < spacing; gap++) output[y][x + i * spacing + gap] = "\u2500";
                }
              }
            });
          });
          return output.map((row) => row.join("")).join("\n");
        };
      }
    };
  }
  var travelingSnake = {
    meta: meta44,
    default() {
      const frame = snake();
      return (time) => {
        const lines = frame(time).split("\n");
        const head = Math.floor(50 + time * 6.4);
        const cut = (head + 4) % meta44.cols;
        return lines.map((line) => line.slice(cut) + line.slice(0, cut)).join("\n");
      };
    }
  };
  function bank(piece, count2, period) {
    const gap = 2;
    const stride = piece.meta.cols + gap;
    return strip2(piece, count2 * stride - gap, Array.from({ length: count2 }, (_, i) => ({
      left: i * stride,
      offset: i * (count2 - 1) % count2 * period / count2
    })), piece.meta.options);
  }
  var panoramicPieces = [
    heatmap_exports,
    marquee_exports,
    bouncing_balls_exports,
    aurora_exports,
    train_exports,
    skyline_exports,
    lighthouse_exports,
    maze_exports,
    plasma_exports,
    voronoi_exports,
    synthwave_exports
  ].map((piece) => ({
    ...piece,
    meta: {
      ...piece.meta,
      cell: piece.meta.cols / (ART_ASPECT * piece.meta.rows),
      palette: piece.meta.palette ?? ["#a3e5ce"],
      ground: piece.meta.ground ?? "#071318"
    }
  }));
  var scenes = [
    wideScene(edge_orbit_exports, 34, 48, 80, orbitEnds),
    wideScene(desert_night_exports, 24, 54),
    wideScene(storm_plains_exports, 19, 58),
    wideScene(prism_city_exports, 10, 71, 93),
    wideScene(varanasi_ghats_exports, 22, 62),
    snow_panorama_exports,
    tokyo_panorama_exports,
    fjord_panorama_exports,
    lava_lounge_exports,
    caldera_prism_exports,
    earthrise_panorama_exports,
    wideScene(night_highway_exports, 0, 62, 81),
    woodland_watch_exports,
    ...panoramicPieces,
    tv_wall_exports,
    system_monitor_exports,
    bank(radar_exports, 8, 5),
    dna_helix_exports,
    bank(three_body_exports, 4, 6),
    hilbert_curve_exports,
    mandelbrot_exports,
    { ...reaction_diffusion_exports, meta: { ...meta26, palette: ["#a3e5ce"], ground: "#071318" } },
    strip2(wind_exports, 280, [7, 74, 141, 208].map((left2, i) => ({ left: left2, offset: i * 3.7 }))),
    strip2(travelingSnake, 300, [{ left: (t) => Math.round(236 * Math.min(t / 15, 1)) }]),
    strip2(starlings_exports, 160, [{ left: (t) => Math.round(48 - 47 * Math.cos(t * Math.PI / 10)) }]),
    strip2(pendulum_wave_exports, 200, [{ left: 1, spacing: 3 }]),
    chladni_wall_exports,
    morse_exports
  ].map((scene4) => ({
    ...scene4,
    // Every renderer, including the main-thread fallback, fills the same frame.
    meta: { ...scene4.meta, cell: scene4.meta.cols / (ART_ASPECT * scene4.meta.rows) }
  }));

  // web/scenic-renderer.js
  var COVER13 = [0, 0.3, 0.6, 1];
  var DOTS13 = " \xB7\u2022\u25CF";
  var rgb2 = (hex14) => [1, 3, 5].map((i) => parseInt(hex14.slice(i, i + 2), 16));
  function createScenicRenderer(canvas, scene4, {
    width: width2,
    height: height2 = width2 * scene4.meta.rows * (scene4.meta.cell ?? 1) / scene4.meta.cols,
    scale = 1,
    options = {}
  }) {
    const { cols: cols3, rows: rows3, palette, ground: ground2 } = scene4.meta;
    const inks = palette.map(rgb2), background = rgb2(ground2);
    canvas.width = Math.round(width2 * scale);
    canvas.height = Math.round(height2 * scale);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const field = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(cols3, rows3) : Object.assign(canvas.ownerDocument.createElement("canvas"), { width: cols3, height: rows3 });
    const source = field.getContext("2d");
    const image = source.createImageData(cols3, rows3);
    const shades = new Uint8ClampedArray(inks.length * 4 * 4);
    for (let ink = 0; ink < inks.length; ink++) for (let level = 0; level < 4; level++) {
      const at = (ink * 4 + level) * 4;
      for (let c = 0; c < 3; c++) shades[at + c] = background[c] + (inks[ink][c] - background[c]) * COVER13[level];
      shades[at + 3] = scene4.meta.clearGaps && !level ? 0 : 255;
    }
    const packed = new Uint32Array(shades.buffer), pixels = new Uint32Array(image.data.buffer);
    const color = new Uint8Array(cols3 * rows3);
    let frame = scene4.default({ ...scene4.meta.options, ...options });
    return {
      render(time) {
        const lines = frame(time, { paper: false, color }).split("\n");
        for (let y = 0; y < rows3; y++) for (let x = 0; x < cols3; x++) {
          const at = y * cols3 + x, level = Math.max(0, DOTS13.indexOf(lines[y][x]));
          const ink = color[at] < inks.length ? color[at] : 0;
          pixels[at] = packed[ink * 4 + level];
        }
        source.putImageData(image, 0, 0);
        if (scene4.meta.clearGaps) ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(field, 0, 0, canvas.width, canvas.height);
        frame.paint?.(ctx, canvas.width, canvas.height, time);
        return frame.events?.(time) || [];
      },
      reset(options2) {
        frame = scene4.default({ ...scene4.meta.options, ...options2 });
      },
      update(data) {
        frame.update?.(data);
      },
      media(data) {
        frame.media?.(data);
      },
      radarSnapshot() {
        return frame.radarSnapshot?.();
      }
    };
  }

  // web/ascii-art-worker-entry.js
  var render;
  var timer;
  var changeOptions;
  var updateState;
  var updateMedia;
  var radarSnapshot;
  var fps = 12;
  self.onmessage = ({ data }) => {
    if (data.surface) {
      let glyph = function(character, colorIndex, width2, height2) {
        const key = character + ":" + colorIndex + ":" + width2 + ":" + height2;
        let position2 = slots.get(key);
        if (position2) return position2;
        if (slots.size === 4096) {
          slots.clear();
          ink.clearRect(0, 0, atlas.width, atlas.height);
        }
        const index = slots.size;
        const x = index % 64 * pitchX + 1, y = Math.floor(index / 64) * pitchY + 1;
        ink.save();
        ink.beginPath();
        ink.rect(x, y, width2, height2);
        ink.clip();
        if (ground2) {
          ink.fillStyle = ground2;
          ink.fillRect(x, y, width2, height2);
        }
        ink.fillStyle = palette[colorIndex] || palette[0];
        if (scene4.meta.fitText && /[a-z0-9]/i.test(character)) {
          ink.translate(x + width2 / 2, y + height2 / 2);
          ink.scale(1, Math.min(1, h / (w / 0.6)));
          ink.fillText(character, 0, 0);
        } else {
          ink.fillText(character, x + width2 / 2, y + height2 / 2);
        }
        ink.restore();
        position2 = [x, y];
        slots.set(key, position2);
        return position2;
      };
      fps = data.fps === 30 ? 30 : 12;
      const scene4 = sceneForVisit(scenes[data.index], data.options);
      if (scene4.meta.halftone) {
        const painter = createScenicRenderer(data.surface, scene4, data);
        let time2 = 0;
        render = () => {
          for (const cue of painter.render(time2)) self.postMessage(cue);
          time2 += 1 / fps;
        };
        changeOptions = (options) => {
          painter.reset(options);
          time2 = 0;
          render();
        };
        updateState = (state) => {
          painter.update(state);
          painter.render(time2);
        };
        updateMedia = (media) => {
          painter.media(media);
          if (media.track) painter.render(time2);
        };
        radarSnapshot = painter.radarSnapshot;
        render();
        return;
      }
      const { cols: cols3, rows: rows3, cell, palette, ground: ground2 } = scene4.meta;
      const canvas = data.surface;
      const w = data.width * data.scale / cols3;
      const h = data.height === void 0 ? w * cell : data.height * data.scale / rows3;
      canvas.width = Math.round(w * cols3);
      canvas.height = Math.round(h * rows3);
      const ctx = canvas.getContext("2d");
      let frame = scene4.default({ ...scene4.meta.options, ...data.options });
      const color = new Uint8Array(cols3 * rows3);
      const previousColor = new Uint8Array(color.length);
      let previous = "";
      let time = 0;
      ctx.font = w / 0.6 + "px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const pitchX = Math.ceil(w) + 2, pitchY = Math.ceil(h) + 2;
      const atlas = new OffscreenCanvas(pitchX * 64, pitchY * 64);
      const ink = atlas.getContext("2d");
      ink.font = ctx.font;
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      const slots = /* @__PURE__ */ new Map();
      render = () => {
        const lines = frame(time, { paper: false, color }).split("\n");
        const glyphs = lines.join("");
        for (let i = 0; i < color.length; i++) {
          if (glyphs[i] === previous[i] && color[i] === previousColor[i]) continue;
          const col = i % cols3, row = Math.floor(i / cols3);
          const x = Math.round(col * w), y = Math.round(row * h);
          const width2 = Math.round((col + 1) * w) - x, height2 = Math.round((row + 1) * h) - y;
          if (!ground2) ctx.clearRect(x, y, width2, height2);
          if (glyphs[i] && glyphs[i] !== " ") {
            const [sx, sy] = glyph(glyphs[i], color[i], width2, height2);
            ctx.drawImage(atlas, sx, sy, width2, height2, x, y, width2, height2);
          } else if (ground2) {
            ctx.fillStyle = ground2;
            ctx.fillRect(x, y, width2, height2);
          }
        }
        previous = glyphs;
        previousColor.set(color);
        time += 1 / 12;
      };
      changeOptions = (options) => {
        frame = scene4.default({ ...scene4.meta.options, ...options });
        time = 0;
        render();
      };
      render();
    } else if (data.radarSnapshot) {
      self.postMessage({ radarRequest: data.radarSnapshot, snapshot: radarSnapshot?.() });
    } else if (data.state) {
      updateState?.(data.state);
    } else if (data.media) {
      updateMedia?.(data.media);
    } else if (data.options) {
      changeOptions?.(data.options);
    } else if (data.play && !timer) {
      timer = setInterval(render, 1e3 / fps);
    } else if (data.play === false) {
      clearInterval(timer);
      timer = null;
    }
  };
})();
