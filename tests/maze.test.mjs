import assert from 'node:assert/strict';
import test from 'node:test';
import maze, { meta, mazePlan, mazeTiming, mazeState, MW, MH } from '../web/artwork/maze.js';

test('seeded wide mazes have one connected, legal route and enough time to finish', () => {
  for (let seed=0;seed<100;seed++) {
    const {walls,way}=mazePlan(seed), reached=new Set([0]), queue=[0];
    let doors=0;
    for(let n=0;n<walls.length;n++) {
      for(const [bit,other,inverse,inside] of [[1,n-1,2,n%MW>0],[2,n+1,1,n%MW<MW-1],
        [4,n-MW,8,n>=MW],[8,n+MW,4,n<walls.length-MW]]) {
        if(walls[n]&bit)continue;
        assert.ok(inside,'no passages through the outside wall');
        assert.equal(walls[other]&inverse,0,'passage is open in both directions');
        doors++;
      }
    }
    while(queue.length) {
      const n=queue.pop();
      for(const [bit,other] of [[1,n-1],[2,n+1],[4,n-MW],[8,n+MW]]) {
        if(!(walls[n]&bit)&&!reached.has(other)){reached.add(other);queue.push(other);}
      }
    }
    assert.equal(walls.length,63*7);
    assert.equal(walls.length,MW*MH);
    assert.equal(reached.size,walls.length);
    assert.ok(way.length>=120, 'a winding route of at least 120 cells');
    assert.equal(doors/2,walls.length-1,'tree maze has exactly one route');
    assert.equal(way[0],0);assert.equal(way.at(-1),walls.length-1);
    assert.equal(new Set(way).size,way.length);
    for(let i=1;i<way.length;i++) {
      const delta=way[i]-way[i-1],bit=delta===1?2:delta===-1?1:delta===MW?8:delta===-MW?4:0;
      assert.ok(bit);assert.equal(walls[way[i-1]]&bit,0);
    }
    assert.ok(mazeTiming.think+mazeTiming.reveal<=meta.seconds-4);
    assert.deepEqual(mazePlan(seed),mazePlan(seed));
  }
});

test('seeded puzzles offer multiple long, winding false trails off the solution', () => {
  for (const seed of [...Array.from({ length: 100 }, (_, seed) => seed), 1009, 0xffffffff]) {
    const { walls, way } = mazePlan(seed);
    const solution = new Set(way);
    const forks = new Set();
    for (const junction of way) {
      const stack = [{ cell: junction, previous: -1, distance: 0, bends: 0 }];
      while (stack.length) {
        const { cell, previous, distance, bends } = stack.pop();
        if (distance >= 9 && bends >= 3) {
          forks.add(junction);
          break;
        }
        for (const [wall, direction] of [[1, -1], [2, 1], [4, -MW], [8, MW]]) {
          const next = cell + direction;
          if ((walls[cell] & wall) || next === previous || solution.has(next)) continue;
          const turn = distance > 0 && cell - previous !== direction;
          stack.push({ cell: next, previous: cell, distance: distance + 1, bends: bends + Number(turn) });
        }
      }
    }
    assert.ok(forks.size >= 8, `seed ${seed} should have multiple convincing forks`);
  }
});

test('viewers have twenty seconds to solve, sixteen to follow and four to review', () => {
  const {way}=mazePlan(0);
  const state=t=>mazeState(t,way.length);
  assert.deepEqual(state(0),{remaining:20,steps:0});
  assert.deepEqual(state(19.99),{remaining:1,steps:0});
  assert.deepEqual(state(20),{remaining:0,steps:0});
  assert.equal(state(28).steps,Math.floor((way.length+1)/2));
  assert.deepEqual(state(36),{remaining:0,steps:way.length+1});
  assert.deepEqual(state(39.99),state(36));
  assert.deepEqual(state(40),state(0));
});

test('the drawn path reaches the exit and resets cleanly at the next puzzle', () => {
  const frame=maze({seed:0});
  const lines=[];
  const ctx=new Proxy({}, {get:(_,key)=> key==='lineTo' ? (...args)=>lines.push(args) : ()=>{}});
  const draw=t=>{
    lines.length=0;
    frame.paint(ctx,1854,206,t);
    return lines.slice();
  };
  const empty=draw(0);
  assert.deepEqual(draw(19.99),empty);
  const solved=draw(36);
  assert.equal(solved.length-empty.length,mazePlan(0).way.length+2);
  assert.deepEqual(solved.at(-1),[1766,181]);
  assert.deepEqual(draw(39.9),solved);
  assert.notDeepEqual(draw(40),empty);
});
