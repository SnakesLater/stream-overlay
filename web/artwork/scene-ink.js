// Choose once per visit. A seed reproduces both the simulation and its inks.
const clear = new Set(['dna helix', 'three-body', 'wind', 'snake', 'starlings',
  'hilbert curve', 'pendulum wave', 'bouncing balls', 'voronoi']);
const dim = new Set(['train', 'skyline', 'lighthouse', 'aurora', 'synthwave', 'woodland watch']);
const lights = {
  'snow train': [13, 16],       // panes and their warm spill
  'edge orbit': [15, 18],       // atmospheric rim
  'night highway': [26, 28],    // roadside signs
  'prism city': [14, 15],       // window and rail lights
  'aurora fjord': [6, 15],      // curtains and the water below
  'storm plains': [37, 39],     // lightning
  'desert night': [32, 35],     // violet band of the Milky Way
  'varanasi ghats': [8, 15],    // afterglow and reflections
};
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = triplet => '#' + triplet.map(n => Math.min(255, Math.round(n)).toString(16).padStart(2, '0')).join('');
export function visitInks({seed = 0, inks = []} = {}) {
  const choices = inks.filter(s => /^#[a-f0-9]{6}$/i.test(s) && Math.max(...channels(s)) >= 150);
  if (choices.length < 2) choices.push('#69f1da', '#ffc379', '#dc98ff', '#77ceff');
  const bright = color => hex(channels(color).map(v => 74 + v * .71));
  return [bright(choices[seed % choices.length]), bright(choices[(seed + 1) % choices.length])];
}

export function sceneForVisit(scene, options) {
  const {meta} = scene, {name} = meta;
  const range = lights[name];
  if (!range && !clear.has(name) && !dim.has(name)) return scene;
  const [primary, accent] = visitInks(options);
  if (range) {
    // Tint only the authored light ramp, preserving its value gradient.
    if (!options?.seed) return scene;
    const tint = channels(primary);
    const palette = meta.palette.map((ink, i) => {
      if (i < range[0] || i > range[1]) return ink;
      const rgb = channels(ink), level = Math.max(...rgb) / Math.max(...tint);
      return hex(rgb.map((v, k) => .43 * v + .57 * level * tint[k]));
    });
    return {...scene, meta:{...meta, palette}};
  }
  // Empty cells are genuinely clear. The partial backing is a CSS layer
  // beneath the glyphs, so repeated paints never accumulate opacity.
  const layered = ['train','lighthouse','skyline','synthwave'].includes(name);
  const palette = name === 'woodland watch'
    ? meta.palette.map((v, i) => i === 0 ? primary : i === 6 ? accent : v)
    : layered ? [primary, accent, hex(channels(primary).map(value=>value*.7))] : [primary, accent];
  return {...scene, meta:{...meta, palette, ground:null, backing:dim.has(name) ? '#06131aca' : ''},
    default(settings) {
      const frame = scene.default(settings);
      if (layered || name === 'woodland watch') return frame;
      return (time, env) => {
        const text = frame(time, env);
        if (env?.color) {
          let i = 0;
          for (const ch of text) if (ch !== '\n') env.color[i++] = '●•✦*@#█'.includes(ch) ? 1 : 0;
        }
        return text;
      };
    }};
}
