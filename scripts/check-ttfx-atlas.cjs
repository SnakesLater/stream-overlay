// Optional Chromium integration check for the vendored xterm WebGL renderer.
// Run with playwright-core on NODE_PATH. No server or stream credentials needed.
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');

async function stressAtlas() {
  const cols = 95, rows = 24;
  const term = new Terminal({
    cols, rows, fontSize: 35, fontFamily: 'monospace', lineHeight: 1,
    allowTransparency: true, scrollback: 0, theme: { background: 'transparent' },
  });
  term.open(document.querySelector('#ttfx'));
  const addon = new WebglAddon.WebglAddon();
  term.loadAddon(addon);
  async function write(data) {
    await new Promise(done => term.write(data, done));
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  }
  await write('\x1b[?25l');
  const renderer = addon._renderer;
  const glyphs = renderer._glyphRenderer.value;
  const gl = glyphs._gl;
  const atlas = renderer._charAtlas;
  const merge = atlas._mergePages.bind(atlas);
  const update = glyphs.updateCell.bind(glyphs);
  const draw = glyphs.render.bind(glyphs);
  const cells = new Map();
  let merges, updates, stale, draws;
  atlas._mergePages = (...args) => {
    merges++;
    return merge(...args);
  };
  // The atlas moves glyph objects in place. Compare their final positions to
  // the 11-float cell records about to be uploaded, including the merge frame.
  glyphs.updateCell = (x, y, code, bg, fg, ext, ...rest) => {
    update(x, y, code, bg, fg, ext, ...rest);
    const offset = (y * cols + x) * 11;
    if (!code) return cells.delete(offset);
    updates++;
    cells.set(offset, atlas.getRasterizedGlyph(code, bg, fg, ext, false));
  };
  glyphs.render = model => {
    const attrs = glyphs._vertices.attributes;
    for (const [i, glyph] of cells) {
      if (attrs[i + 4] !== glyph.texturePage ||
          attrs[i + 5] !== Math.fround(glyph.texturePositionClipSpace.x) ||
          attrs[i + 6] !== Math.fround(glyph.texturePositionClipSpace.y)) stale++;
    }
    draws++;
    draw(model);
  };
  const count = () => atlas.pages.reduce((n, page) => n + page.glyphs.length, 0);
  const rounds = [];
  let seq = 0;
  for (let round = 0; round < 2; round++) {
    merges = updates = stale = draws = 0;
    // Unique foreground colors force new cache entries without changing font metrics.
    for (let frame = 0; frame < 24 && merges < 2; frame++) {
      let data = '\x1b[H';
      for (let y = 0; y < rows; y++) {
        if (y) data += '\r\n';
        for (let x = 0; x < cols; x++) {
          const v = (++seq * 39119) & 0xffffff;
          data += '\x1b[38;2;' + (v >> 16) + ';' + (v >> 8 & 255) + ';' + (v & 255) + 'm' + (x % 2 ? '3' : 'W');
        }
      }
      await write(data);
    }
    updates = 0;
    await write('\x1b[H3');
    const incremental = updates, before = count(), tracked = cells.size;
    cells.clear();
    await write('\x1bc\x1b[?25l');
    rounds.push({
      merges, draws, tracked, stale, incremental, before, after: count(), pages: atlas.pages.length,
      sameContext: addon._renderer._glyphRenderer.value._gl === gl && !gl.isContextLost(),
      glError: gl.getError(),
    });
  }
  addon.dispose();
  term.dispose();
  return rounds;
}

async function main() {
  const web = resolve(__dirname, '..', 'web');
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<div id="ttfx"></div>');
    await page.addStyleTag({ path: resolve(web, 'xterm.css') });
    for (const file of ['xterm.min.js', 'addon-webgl.js']) {
      await page.addScriptTag({ path: resolve(web, file) });
    }
    const rounds = await page.evaluate(stressAtlas);
    console.table(rounds);
    assert.deepEqual(errors, []);
    for (const round of rounds) {
      assert.ok(round.merges >= 2 && round.draws > 2);
      assert.equal(round.tracked, 95 * 24);
      assert.equal(round.stale, 0);
      assert.equal(round.incremental, 1);
      assert.equal(round.after, 0);
      assert.equal(round.pages, 1);
      assert.ok(round.sameContext);
      assert.equal(round.glError, 0);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
