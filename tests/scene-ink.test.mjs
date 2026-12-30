import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneForVisit} from '../web/artwork/scene-ink.js';
import {scenes} from '../web/art-scenes.js';

const inks=['#ff8855','#22dcd0','#9a58f9'];
test('seeded theme inks affect sparse art and keep functional backings',()=>{
  for(const name of ['dna helix','wind','snake','starlings','three-body','pendulum wave','hilbert curve','bouncing balls','voronoi','lighthouse','woodland watch']){
    const scene=scenes.find(s=>s.meta.name===name);
    const a=sceneForVisit(scene,{seed:1,inks}), b=sceneForVisit(scene,{seed:2,inks});
    assert.equal(a.meta.ground,null);
    assert.equal(Boolean(a.meta.backing),['lighthouse','woodland watch'].includes(name));
    assert.notDeepEqual(a.meta.palette,b.meta.palette);
    const color=new Uint8Array(a.meta.cols*a.meta.rows);
    a.default(a.meta.options)(0,{color});
    assert.ok(color.every(n=>n<a.meta.palette.length));
  }
  for(const name of ['gauge','morse','radar','tv static','maze','heatmap']){
    const scene=scenes.find(s=>s.meta.name===name);
    assert.equal(sceneForVisit(scene,{seed:2,inks}),scene);
  }
});
test('artwork retains its original palette outside selected lights and seed zero reproduces original colors',()=>{
  for(const i of [0,1,2,3,4,5,7,11]){
    const scene=scenes[i], original=scene.meta.palette.slice();
    const variant=sceneForVisit(scene,{seed:1,inks}).meta.palette;
    assert.notDeepEqual(variant,original);
    assert.ok(variant.filter((c,j)=>c===original[j]).length>original.length/2);
    assert.deepEqual(variant,sceneForVisit(scene,{seed:1,inks}).meta.palette);
    assert.deepEqual(sceneForVisit(scene,{seed:0,inks}).meta.palette,original);
  }
});

test('layered ASCII scenes separate scenery, subject and light with valid visit inks',()=>{
  for(const name of ['train','lighthouse','skyline','synthwave']){
    const scene=sceneForVisit(scenes.find(s=>s.meta.name===name),{seed:4,inks});
    const {cols,rows,palette}=scene.meta;
    const frame=scene.default(), color=new Uint8Array(cols*rows);
    for (const t of [0,4.5,12]){
      color.fill(255);
      const lines=frame(t,{color}).split('\n');
      assert.equal(lines.length,rows);
      assert.ok(lines.every(row=>row.length===cols),name);
      assert.equal(palette.length,3);
      assert.deepEqual(new Set(color),new Set([0,1,2]),name);
    }
  }
});
