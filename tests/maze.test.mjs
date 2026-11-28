import assert from 'node:assert/strict';
import test from 'node:test';
import maze, { meta, mazePlan, mazeTiming } from '../web/artwork/maze.js';

test('seeded small mazes have one connected, legal route and enough time to finish', () => {
  for (let seed=0;seed<100;seed++) {
    const {walls,way}=mazePlan(seed), reached=new Set([0]), queue=[0];
    let doors=0;
    for(let n=0;n<walls.length;n++) {
      for(const [bit,other,inverse,inside] of [[1,n-1,2,n%28>0],[2,n+1,1,n%28<27],
        [4,n-28,8,n>=28],[8,n+28,4,n<56]]) {
        if(walls[n]&bit)continue;
        assert.ok(inside,'no passages through the outside wall');
        assert.equal(walls[other]&inverse,0,'passage is open in both directions');
        doors++;
      }
    }
    while(queue.length) {
      const n=queue.pop();
      for(const [bit,other] of [[1,n-1],[2,n+1],[4,n-28],[8,n+28]]) {
        if(!(walls[n]&bit)&&!reached.has(other)){reached.add(other);queue.push(other);}
      }
    }
    assert.equal(reached.size,walls.length);
    assert.equal(doors/2,walls.length-1,'tree maze has exactly one route');
    assert.equal(way[0],0);assert.equal(way.at(-1),walls.length-1);
    assert.equal(new Set(way).size,way.length);
    for(let i=1;i<way.length;i++) {
      const delta=way[i]-way[i-1],bit=delta===1?2:delta===-1?1:delta===28?8:delta===-28?4:0;
      assert.ok(bit);assert.equal(walls[way[i-1]]&bit,0);
    }
    assert.ok(mazeTiming.think+way.length*mazeTiming.step<=meta.seconds-4);
    assert.deepEqual(mazePlan(seed),mazePlan(seed));
  }
});

test('viewers get quiet thinking, discrete trace steps and a completed-route hold', () => {
  const render=maze({seed:0}), initial=render(0);
  assert.equal(render(7.99),initial);
  assert.equal(render(8.01),render(8.3));
  assert.notEqual(render(8.01),render(8.4));
  assert.equal(render(36),render(39.9));
  assert.notEqual(render(40),initial,'next puzzle begins only after the full visit');
  for(const time of [0,8,12,24,36,40,79.9]) {
    const lines=render(time).split('\n');
    assert.equal(lines.length,meta.rows);
    assert.ok(lines.every(line=>line.length===meta.cols));
    assert.match(lines[0],/^START →/);assert.match(lines.at(-1),/→ EXIT$/);
  }
});
