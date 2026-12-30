import { sceneForVisit } from './artwork/scene-ink.js';
import { scenes } from './art-scenes.js';
import { createScenicRenderer } from './scenic-renderer.js';

let render;
let timer;
let changeOptions;
let updateState;
let updateMedia;
let radarSnapshot;
let fps=12;
self.onmessage = ({ data }) => {
  if (data.surface) {
    fps=data.fps===30?30:12;
    const scene = sceneForVisit(scenes[data.index], data.options);
    if (scene.meta.halftone) {
      const painter = createScenicRenderer(data.surface, scene, data);
      let time = 0;
      render = () => { for(const cue of painter.render(time)) self.postMessage(cue); time += 1 / fps; };
      changeOptions = options => { painter.reset(options); time = 0; render(); };
      updateState = state => { painter.update(state); painter.render(time); };
      updateMedia = media => { painter.media(media); if(media.track)painter.render(time); };
      radarSnapshot = painter.radarSnapshot;
      render();
      return;
    }
    const { cols, rows, cell, palette, ground } = scene.meta;
    const canvas = data.surface;
    const w = data.width * data.scale / cols;
    const h = data.height === undefined ? w * cell : data.height * data.scale / rows;
    canvas.width = Math.round(w * cols);
    canvas.height = Math.round(h * rows);
    const ctx = canvas.getContext('2d');
    let frame = scene.default({ ...scene.meta.options, ...data.options });
    const color = new Uint8Array(cols * rows);
    const previousColor = new Uint8Array(color.length);
    let previous = '';
    let time = 0;
    ctx.font = (w / 0.6) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Integer cell sizes vary by one pixel when the grid lands between pixels.
    // Cache each exact size so atlas blits retain the original glyph placement.
    const pitchX = Math.ceil(w) + 2, pitchY = Math.ceil(h) + 2;
    const atlas = new OffscreenCanvas(pitchX * 64, pitchY * 64);
    const ink = atlas.getContext('2d');
    ink.font = ctx.font;
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    const slots = new Map();
    function glyph(character, colorIndex, width, height) {
      const key = character + ':' + colorIndex + ':' + width + ':' + height;
      let position = slots.get(key);
      if (position) return position;
      if (slots.size === 4096) {
        slots.clear();
        ink.clearRect(0, 0, atlas.width, atlas.height);
      }
      const index = slots.size;
      const x = index % 64 * pitchX + 1, y = Math.floor(index / 64) * pitchY + 1;
      ink.save();
      ink.beginPath();
      ink.rect(x, y, width, height);
      ink.clip();
      if (ground) {
        ink.fillStyle = ground;
        ink.fillRect(x, y, width, height);
      }
      ink.fillStyle = palette[colorIndex] || palette[0];
      if (scene.meta.fitText && /[a-z0-9]/i.test(character)) {
        // Short panoramic cells otherwise crop the tops and bottoms off the
        // Morse labels and tape. Fit their letters without changing the block
        // art or the glyph placement in any other scene.
        ink.translate(x + width / 2, y + height / 2);
        ink.scale(1, Math.min(1, h / (w / 0.6)));
        ink.fillText(character, 0, 0);
      } else {
        ink.fillText(character, x + width / 2, y + height / 2);
      }
      ink.restore();
      position = [x, y];
      slots.set(key, position);
      return position;
    }
    render = () => {
      const lines = frame(time, { paper: false, color }).split('\n');
      const glyphs = lines.join('');
      for (let i = 0; i < color.length; i++) {
        if (glyphs[i] === previous[i] && color[i] === previousColor[i]) continue;
        const col = i % cols, row = Math.floor(i / cols);
        const x = Math.round(col * w), y = Math.round(row * h);
        const width = Math.round((col + 1) * w) - x, height = Math.round((row + 1) * h) - y;
        if (!ground) ctx.clearRect(x, y, width, height);
        if (glyphs[i] && glyphs[i] !== ' ') {
          const [sx, sy] = glyph(glyphs[i], color[i], width, height);
          ctx.drawImage(atlas, sx, sy, width, height, x, y, width, height);
        } else if (ground) {
          ctx.fillStyle = ground;
          ctx.fillRect(x, y, width, height);
        }
      }
      previous = glyphs;
      previousColor.set(color);
      time += 1 / 12;
    };
    changeOptions = options => {
      frame = scene.default({ ...scene.meta.options, ...options });
      time = 0;
      render();
    };
    render();
  } else if (data.radarSnapshot) {
    self.postMessage({radarRequest: data.radarSnapshot, snapshot: radarSnapshot?.()});
  } else if (data.state) {
    updateState?.(data.state);
  } else if (data.media) {
    updateMedia?.(data.media);
  } else if (data.options) {
    changeOptions?.(data.options);
  } else if (data.play && !timer) {
    timer = setInterval(render, 1000 / fps);
  } else if (data.play === false) {
    clearInterval(timer);
    timer = null;
  }
};
