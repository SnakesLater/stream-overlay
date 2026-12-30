import assert from 'node:assert/strict';
import test from 'node:test';
import { QUOTES, DEMO_QUOTE } from '../web/quote-catalog.js';
import { layoutTimedLyric, timedLyric } from '../web/timed-lyrics.js';

test('the active timed lyrics have unique sources and complete cards', () => {
  const songNames = new Set();
  for (const quote of [...QUOTES, DEMO_QUOTE]) {
    const { source, wordStarts, songSeconds, wordReleases = {} } = quote;
    if (!wordStarts) continue;
    assert.ok(source?.trim(), 'every timed lyric needs a source for its preview pin');
    assert.ok(Number.isFinite(songSeconds) && songSeconds > 0, source);
    assert.ok(!songNames.has(source), `duplicate song pin: ${source}`);
    songNames.add(source);
    const tokens = quote.text.trim().split(/\s+/u);
    assert.equal(wordStarts.length, tokens.length, source);
    assert.ok(wordStarts.every((start, index) => Number.isFinite(start) &&
      start >= (wordStarts[index - 1] ?? 0) && start < songSeconds), source);
    for (const [key, release] of Object.entries(wordReleases)) {
      const index = Number(key);
      assert.ok(Number.isInteger(index) && release > wordStarts[index] &&
        release <= (wordStarts[index + 1] ?? songSeconds), source);
    }
    const { cards } = layoutTimedLyric(timedLyric(quote), (line, size) => line.length * size * 0.6);
    assert.deepEqual(cards.flatMap(card => card.words.map(word => word.text)), tokens, source);
  }
  assert.ok(songNames.size > 0);
});

test('the fictional timed preview is not in the public rotation', () => {
  assert.ok(!QUOTES.includes(DEMO_QUOTE));
  assert.equal(DEMO_QUOTE.source, 'Demo');
});
