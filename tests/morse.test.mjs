import assert from 'node:assert/strict';
import test from 'node:test';
import morse, { meta, morsePlan } from '../web/artwork/morse.js';

test('the active word, letter and pulse share one Morse clock', () => {
  const { sample, pages, unit } = morsePlan('SOS 3');
  const codes = pages.map(p => p.letters.map(l => l.marks.map(m => m.symbol).join('')));
  assert.deepEqual(codes, [['...', '---', '...'], ['...--']]);
  const at = n => sample(n*unit);
  assert.equal(at(0).page.word, 'SOS');
  assert.equal(at(0).pulse, 0);
  assert.equal(at(1).pulse, -1);
  assert.equal(at(2).pulse, 1);
  assert.equal(at(7).pulse, -1);
  assert.equal(at(8).current, 1);
  assert.equal(at(10).pulse, 0);
  assert.equal(at(11).pulse, -1);
  assert.equal(at(pages[0].end).page.word, '3');
  assert.equal(at(pages[1].end).page.word, 'SOS');
});

test('every default starting seed fits two complete words and preserves dot and dash spacing', () => {
  const words = meta.options.text.split(' ');
  for (let seed=0;seed<words.length;seed++) {
    const { pages, unit, sample } = morsePlan(meta.options.text,seed);
    assert.equal(sample(0).page.word,words[seed]);
    assert.equal(sample(14.99).page.word,words[(seed+1)%words.length]);
    assert.ok(unit >= 1/meta.fps);
    assert.ok(Math.abs(pages[1].end*unit-15)<1e-8);
    for (const page of pages) {
      const letters=page.letters;
      assert.equal(page.end-letters.at(-1).marks.at(-1).end,7);
      for (const [i,letter] of letters.entries()) {
        if(i) assert.equal(letter.from-letters[i-1].marks.at(-1).end,3);
        for(const [j,m] of letter.marks.entries()) {
          if(j) assert.equal(m.start-letter.marks[j-1].end,1);
          assert.equal(m.end-m.start,m.symbol==='.'?1:3);
        }
      }
    }
  }
});

test('single words, digits and long input keep all symbols on the strip', () => {
  assert.equal(morsePlan('...').sample(0).page.word,'HELLO');
  const text = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const {pages,unit} = morsePlan(text);
  assert.equal(pages.map(p=>p.word).join(''),text);
  const ctx=new Proxy({}, {get:(_,key)=>key==='roundRect' ? (x,y,w,h)=>{
    assert.ok(w>0 && h>0 && x>=0 && x+w<=1854 && y>=0 && y+h<=206);
  } : ()=>{}});
  const frame=morse({text});
  for (const page of pages) frame.paint(ctx,1854,206,page.start*unit);
});
