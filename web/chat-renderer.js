export function mountChat(log, { ttlMs = 5 * 60_000, maxRows = 80 } = {}) {
  const doc = log.ownerDocument;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const entries = [];
  const prompt = doc.createElement('div');
  prompt.className = 'chat-prompt';
  const cursor = doc.createElement('span');
  cursor.className = 'chat-cursor';
  cursor.textContent = '▌';
  cursor.setAttribute('aria-hidden', 'true');
  prompt.append(cursor);
  log.append(prompt);
  let active = null, typingTimer = null, expiryTimer = null, blinkTimer = null;
  let visible = !doc.hidden, destroyed = false;
  log.classList.toggle('chat-paused', !visible);
  const stopBlink = () => { clearTimeout(blinkTimer); blinkTimer = null; cursor.classList.remove('is-off'); };
  const scroll = () => { if (visible && !destroyed) log.scrollTop = log.scrollHeight; };
  function blink() {
    stopBlink();
    if (!visible || destroyed || active || reduced.matches) return;
    function tick() {
      cursor.classList.toggle('is-off');
      blinkTimer = setTimeout(tick, 600);
    }
    blinkTimer = setTimeout(tick, 600);
  }
  function reveal(entry, budget) {
    for (const part of entry.parts) {
      const count = Math.max(0, Math.min(part.length, budget - part.start));
      if (count === part.shown) continue;
      part.shown = count;
      if (part.image) part.node.hidden = !count;
      else part.node.data = count ? part.text.slice(0, part.ends[count - 1]) : '';
    }
  }
  function complete() {
    clearTimeout(typingTimer); typingTimer = null;
    if (active) {
      reveal(active, active.units);
      active.row.style.minHeight = '';
      active = null;
    }
    prompt.append(cursor);
    prompt.hidden = false;
    scroll();
    blink();
  }
  function sweep(skipFade = false) {
    clearTimeout(expiryTimer); expiryTimer = null;
    const now = Date.now();
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i];
      if (entry.deadline > now) continue;
      if (!entry.fading && !skipFade && visible && !reduced.matches) {
        entry.fading = true;
        entry.row.classList.add('chat-expired');
        entry.deadline = now + 800;
      } else {
        entry.row.remove(); entries.splice(i, 1);
      }
    }
    if (visible && !destroyed && entries.length) {
      const deadline = Math.min(...entries.map(entry => entry.deadline));
      expiryTimer = setTimeout(sweep, Math.max(0, deadline - Date.now()));
    }
  }
  function append(message = {}) {
    if (destroyed) return;
    if (message.id && entries.some(entry => entry.id === message.id)) return;
    complete();
    const row = doc.createElement('div');
    row.className = 'chat-row';
    const ink = doc.createElement('span');
    ink.className = 'chat-message';
    const name = doc.createElement('span');
    name.className = 'chat-author';
    name.textContent = (message.user || 'anon') + ': ';
    name.style.color = /^#[0-9a-f]{6}$/i.test(message.color) ? message.color : '#ffffff';
    ink.append(name); row.append(ink);
    const parts = [];
    let units = 0;
    const segments = Array.isArray(message.segments) ? message.segments : [{ type: 'text', value: message.text || '' }];
    for (const segment of segments) {
      if (segment.type === 'emote') {
        const node = doc.createElement('img');
        node.className = 'chat-emote';
        node.alt = segment.code || '[emote]';
        node.title = segment.code || '';
        node.decoding = 'async';
        node.addEventListener('load', () => { if (row.isConnected && entries.at(-1)?.row === row) scroll(); }, { once: true });
        node.addEventListener('error', () => {
          node.removeAttribute('src'); node.classList.add('chat-emote-missing');
        }, { once: true });
        node.src = segment.url;
        ink.append(node);
        parts.push({ node, image: true, length: 1, start: units++, shown: 1 });
      } else {
        const text = String(segment.value || '');
        let offset = 0;
        const ends = segmenter ? Array.from(segmenter.segment(text), part => part.index + part.segment.length)
          : Array.from(text, ch => offset += ch.length);
        const node = doc.createTextNode(text);
        ink.append(node);
        parts.push({ node, text, ends, length: ends.length, start: units, shown: ends.length });
        units += ends.length;
      }
    }
    const entry = { row, parts, units, id: message.id, userId: message.user_id, deadline: Date.now() + ttlMs };
    log.insertBefore(row, prompt);
    entries.push(entry);
    while (entries.length > maxRows) entries.shift().row.remove();
    if (visible && !reduced.matches && units > 0 && units <= 240) {
      stopBlink();
      active = entry;
      prompt.hidden = true;
      ink.append(cursor);
      // Reserve the final message height once, avoiding scrollHeight/layout
      // reads on every typing step. Long messages appear immediately.
      row.style.minHeight = row.getBoundingClientRect().height + 'px';
      reveal(entry, 0);
      const start = performance.now(), duration = Math.min(850, Math.max(220, units * 14));
      const tick = () => {
        const progress = Math.min(1, (performance.now() - start) / duration);
        reveal(entry, Math.floor(units * progress));
        if (progress >= 1) complete();
        else typingTimer = setTimeout(tick, 32);
      };
      typingTimer = setTimeout(tick, 32);
    }
    scroll();
    sweep(!visible);
  }
  function setVisible(value) {
    if (visible === value || destroyed) return;
    visible = value;
    log.classList.toggle('chat-paused', !visible);
    complete();
    sweep(true);
  }
  const motionChanged = () => { complete(); sweep(true); };
  function removeWhere(matches) {
    if (destroyed) return;
    if (active && matches(active)) complete();
    for (let i = entries.length - 1; i >= 0; i--) {
      if (matches(entries[i])) { entries[i].row.remove(); entries.splice(i, 1); }
    }
    sweep(); scroll();
  }
  reduced.addEventListener('change', motionChanged);
  blink();
  return {
    append, setVisible,
    remove(id) { if (id) removeWhere(entry => entry.id === id); },
    clearUser(id) { if (id) removeWhere(entry => entry.userId === id); },
    clear() { removeWhere(() => true); },
    destroy() {
      destroyed = true;
      complete(); stopBlink(); clearTimeout(expiryTimer);
      reduced.removeEventListener('change', motionChanged);
      for (const entry of entries) entry.row.remove();
      entries.length = 0; prompt.remove(); cursor.remove();
    },
  };
}
