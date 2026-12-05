import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,solutionCount,NEIGHBORS,matching,addTile,hint} from '../lib/puzzle.mjs';

test('500 diverse 8×8 seeds: exact cover, unique paths, and no reuse',()=>{
  const boards=new Set();
  for(let i=0;i<500;i++){
    const p=generate(Math.imul(i,0x9e3779b9)>>>0);
    boards.add(p.cells.join('.'));
    assert.equal(p.cells.length,64);
    assert.ok(p.entries.length>=5&&p.entries.length<=7);
    const all=p.entries.flatMap(e=>e.trace);
    assert.equal(all.length,p.cells.filter(Boolean).length);
    assert.equal(new Set(all).size,all.length);
    assert.ok(all.length>=47&&all.length<=57);
    for(const entry of p.entries){
      assert.ok(entry.word.length>=5&&entry.word.length<=11);
      assert.equal(entry.trace.map(n=>p.cells[n]).join(''),entry.word);
      assert.ok(entry.trace.slice(1).every((n,j)=>NEIGHBORS[entry.trace[j]].includes(n)));
    }
    assert.equal(solutionCount(p.cells,p.entries.map(e=>e.word.length)),1);
  }
  assert.equal(boards.size,500);
});
test('seeded links are deterministic, including the maximum seed',()=>{
  const p=generate(4294967295);
  assert.deepEqual(p,generate(4294967295));
  assert.notDeepEqual(p,generate(4294967294));
});
test('locking, walls, diagonals, reverse spelling and backtracking',()=>{
  const p=generate(20261205);
  const a=p.entries[0].trace;
  const wall=p.cells.indexOf(null);
  assert.equal(matching(p,a),0);
  assert.equal(matching(p,a,[0]),-1);
  assert.equal(matching(p,[...a].reverse()),-1);
  assert.deepEqual(addTile(p,[],wall),[]);
  assert.deepEqual(addTile(p,[],a[0],[0]),[]);
  const far=p.entries[1].trace.find(n=>!NEIGHBORS[a[0]].includes(n));
  assert.deepEqual(addTile(p,[a[0]],far),[a[0]]);
  assert.deepEqual(addTile(p,a.slice(0,3),a[1]),a.slice(0,2));
  assert.deepEqual(addTile(p,a.slice(0,2),a[2]),a.slice(0,3));
});
test('hints reveal the shortest, extend, correct, and skip found words',()=>{
  const p=generate(20261205);
  const a=p.entries[0].trace;
  assert.deepEqual(hint(p,[]),[a[0]]);
  assert.deepEqual(hint(p,[a[0]]),a.slice(0,2));
  assert.deepEqual(hint(p,[a[0],p.entries[1].trace[0]]),[a[0]]);
  assert.deepEqual(hint(p,[],[0]),[p.entries[1].trace[0]]);
});
