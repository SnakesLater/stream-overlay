const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export function graphemes(text) {
  if (segmenter) return Array.from(segmenter.segment(text), part => part.segment);
  // Older CEF builds still keep combining marks, emoji modifiers and ZWJ
  // sequences attached; supported browsers use the Unicode segmenter above.
  const result = [];
  for (const point of Array.from(text)) {
    if (result.length && (/\p{M}|\p{Emoji_Modifier}|\uFE0F/u.test(point) || point === '\u200d' || result.at(-1).endsWith('\u200d'))) result[result.length - 1] += point;
    else result.push(point);
  }
  return result;
}
export const spectrumTrackKey = track => JSON.stringify([track?.status, track?.title, track?.artist]);
const clean = value => typeof value === 'string' ? value.replace(/[\r\n\t]/g, ' ').trim() : '';
export const SPECTRUM_TEXT_PLACEMENTS = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'bottom-center', 'center', 'artist-split'];

// Leave one complete bar clear at each side of the lettering.
export const spectrumCreditColumns = columns => columns > 2 ? columns - 2 : columns;

export function spectrumCreditFields(track) {
  const title = clean(track.title);
  const quoted = /^(".+"|“.+”)$/u.test(title);
  return { artist: clean(track.artist), title: title && !quoted ? `"${title}"` : title };
}

export function spectrumTextPlacement(choice, page) {
  const placement = choice.placement ?? 'bottom-center';
  return placement === 'artist-split' && !page.artistSplit ? 'bottom-center' : placement;
}

export function spectrumRowOffset(columns, length, placement) {
  if (placement.endsWith('-left')) return 0;
  if (placement.endsWith('-right')) return columns - length;
  return Math.floor((columns - length) / 2);
}

export function spectrumPages(track, columns, format = 'auto', { placement = 'bottom-center' } = {}) {
  columns = Math.max(1, Math.floor(columns));
  const { title, artist } = spectrumCreditFields(track);
  const available = ['playing', 'paused'].includes(track.status) && (title || artist);
  const prefix = track.status === 'paused' ? '[PAUSED] ' : '';
  const missing = track.status === 'stopped' ? 'Nothing playing' : prefix + 'Track info unavailable';
  const double = ['double', 'split'].includes(format);
  const wrap = (text, width = columns) => {
    const units = graphemes(text), pages = [];
    let start = 0;
    while (start < units.length) {
      let end = Math.min(units.length, start + width);
      if (end < units.length) {
        let word = end;
        while (word > start + Math.floor(width / 3) && !/^\s$/u.test(units[word])) word--;
        if (word > start + Math.floor(width / 3)) end = word;
      }
      const page = units.slice(start, end);
      while (page.length && /^\s$/u.test(page.at(-1))) page.pop();
      pages.push(page);
      start = end;
      while (start < units.length && /^\s$/u.test(units[start])) start++;
    }
    return pages.length ? pages : [[]];
  };
  const page = (rows, extra = {}, reading = rows.reduce((n, r) => n + r.length, 0)) =>
    ({ rows, ...extra, seconds: Math.max(5, reading / 18 + 1.5) });
  if (available && artist && title) {
    const artistRow = prefix + artist;
    const artistUnits = graphemes(artistRow), titleUnits = graphemes(title);
    const length = artistUnits.length + 3 + titleUnits.length;
    if (!double && length <= columns) {
      if (placement === 'artist-split') {
        const gap = Array(columns - length + 1).fill(' ');
        return [page([[...artistUnits, ...gap, '·', ' ', ...titleUnits]], { artistSplit: true }, length)];
      }
      const line = placement.endsWith('-right') && length + 1 <= columns
        ? prefix + title + ' by ' + artist : artistRow + ' · ' + title;
      return [page([graphemes(line)])];
    }
    // Keep the artist above every title fragment, even when either field pages.
    const artists = wrap(artistRow);
    let titles = [titleUnits];
    if (titleUnits.length > columns) {
      titles = columns > 2
        ? wrap(title.slice(1, -1), columns - 2).map(row => [title[0], ...row, title.at(-1)])
        : wrap(title);
    }
    return Array.from({ length: Math.max(artists.length, titles.length) }, (_, i) =>
      page([artists[i % artists.length], titles[i % titles.length]]));
  }
  const full = available ? prefix + (title || artist) : missing;
  let lines = wrap(full);
  // With only a title, each page can use both rows for one quoted excerpt.
  const quotePage = available && title && lines.length > 1 && columns > prefix.length + 2;
  if (quotePage) lines = wrap(title.slice(1, -1), columns - prefix.length - 2);
  if (double && available && title && lines.length === 1) {
    const units = lines[0];
    const breaks = units.map((c, i) => /^\s$/u.test(c) && i > 0 && i < units.length - 1 ? i : -1).filter(i => i >= 0);
    breaks.sort((a, b) => Math.abs(a - units.length / 2) - Math.abs(b - units.length / 2));
    if (breaks.length) lines = [units.slice(0, breaks[0]), units.slice(breaks[0] + 1)];
  }
  const twoRows = lines.length > 1;
  return Array.from({ length: Math.ceil(lines.length / 2) }, (_, i) => {
    const rows = lines.slice(i * 2, i * 2 + 2);
    if (quotePage) {
      rows[0].unshift(...prefix, title[0]);
      rows.at(-1).push(title.at(-1));
    }
    if (twoRows && rows.length === 1) rows.push([]); // Keep a stable two-row box on the final page.
    return page(rows);
  });
}
