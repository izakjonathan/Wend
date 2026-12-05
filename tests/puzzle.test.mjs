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

test('legacy links keep their exact letters, word order and paths',async()=>{
  const {createHash}=await import('node:crypto');
  const fixtures=[
    [0,'68f378626eb85264751b1c6ebdbe710f1430eb605293063a3682c3bdc4cc3d4a'],
    [20261205,'bc3d728afee3b26fe496d15e0c5b53fcb3e3ccc5fd597160f86faaaff9af6245'],
    [4294967295,'f8d1f3b12539eeff32e554cb298edca85ec63369e77d8011962f2691eed61c09'],
  ];
  for(const [seed,digest] of fixtures){
    const {cells,entries}=generate(seed,1);
    assert.equal(createHash('sha256').update(JSON.stringify({cells,entries})).digest('hex'),digest);
  }
});
test('new boards feature familiar words without trading away coverage or uniqueness',async()=>{
  const {EVERYDAY_WORDS}=await import('../lib/everyday-words.mjs');
  const allowed=new Set(EVERYDAY_WORDS), boards=new Set();
  let short=0,total=0;
  for(let i=0;i<500;i++){
    const seed=Math.imul(i,0x9e3779b9)>>>0;
    const {cells,entries}=generate(seed,2);
    boards.add(cells.join('.'));
    assert.equal(entries.length,7);
    const lengths=entries.map(e=>e.word.length);
    assert.ok(lengths.filter(len=>len<=5).length>=1);
    const used=entries.flatMap(e=>e.trace);
    assert.equal(new Set(used).size,cells.filter(Boolean).length);
    assert.equal(used.length,new Set(used).size);
    assert.ok(used.length>=47&&used.length<=57);
    assert.equal(solutionCount(cells,lengths,2),1);
    for(const entry of entries){
      assert.ok(allowed.has(entry.word));
      assert.equal(entry.trace.map(n=>cells[n]).join(''),entry.word);
      assert.ok(entry.trace.slice(1).every((n,j)=>NEIGHBORS[entry.trace[j]].includes(n)));
    }
    short+=lengths.filter(len=>len<=6).length;
    total+=lengths.length;
  }
  assert.equal(boards.size,500);
  assert.ok(short/total>=.29&&short/total<=.36);
  assert.deepEqual(generate(4294967295,2),generate(4294967295,2));
});

test('version 3 starts at three letters and never repeats a word length',async()=>{
  const {FAMILIAR_WORDS}=await import('../lib/familiar-words.mjs');
  const words=new Set(FAMILIAR_WORDS), mixes=new Set();
  for(let i=0;i<1000;i++){
    const {cells,entries}=generate(Math.imul(i,0x9e3779b9)>>>0,3);
    const lengths=entries.map(e=>e.word.length);
    assert.equal(lengths[0],3);
    assert.ok(lengths.length===6||lengths.length===7);
    assert.ok(lengths.at(-1)<=11);
    assert.deepEqual(lengths,[...new Set(lengths)].sort((a,b)=>a-b));
    mixes.add(lengths.join(','));
    const used=entries.flatMap(e=>e.trace);
    assert.equal(used.length,cells.filter(Boolean).length);
    assert.equal(new Set(used).size,used.length);
    assert.equal(solutionCount(cells,lengths,3),1);
    for(const entry of entries){
      assert.ok(words.has(entry.word));
      assert.equal(entry.trace.map(n=>cells[n]).join(''),entry.word);
      assert.ok(entry.trace.slice(1).every((n,j)=>NEIGHBORS[entry.trace[j]].includes(n)));
    }
  }
  assert.ok(mixes.size>=10);
});

test('version 2 challenge links keep their exact boards',async()=>{
  const {createHash}=await import('node:crypto');
  for(const [seed,expected] of [
    [0,'b3bb1ac18e2d00f6929d4648309b0b2cab3ff866a3b23a07c82da63ed8db0c4a'],
    [20261206,'a5c682d60dcf8c53eb27f786b60613ccd1b7f4f4eeff8a90c4d0854ad17b60d7'],
    [4294967295,'6cf8ff3506ed7b7484bcd57d24157a6e3431072bce64333e141a7df3e7cfd044'],
  ]){
    assert.equal(createHash('sha256').update(JSON.stringify(generate(seed,2))).digest('hex'),expected);
  }
});

test('version 4 varies the shortest answer without ever repeating a length',()=>{
  const CURRENT_VERSION=4;
  const starts=new Map();
  for(let i=0;i<1000;i++){
    const {cells,entries}=generate(Math.imul(i,0x9e3779b9)>>>0,CURRENT_VERSION);
    const lengths=entries.map(e=>e.word.length);
    assert.deepEqual(lengths,[...new Set(lengths)].sort((a,b)=>a-b));
    assert.ok(lengths[0]>=3 && lengths.at(-1)<=11);
    assert.ok(lengths.length>=6&&lengths.length<=7);
    assert.equal(lengths.reduce((sum,n)=>sum+n,0),cells.filter(Boolean).length);
    assert.equal(solutionCount(cells,lengths,CURRENT_VERSION),1);
    starts.set(lengths[0],(starts.get(lengths[0])??0)+1);
  }
  assert.deepEqual([...starts.keys()].sort(),[3,4,5]);
  assert.ok(starts.get(3)>=350&&starts.get(3)<=650);
});

test('version 3 challenge links keep their exact boards',async()=>{
  const {createHash}=await import('node:crypto');
  for(const [seed,digest] of [
    [0,'62f9dc8b10ef813534086d5dbce88abbbfb67fb3f717101c5f767f6b4f85d797'],
    [20261209,'15217bf605dc1a0e6c88e97a0aa795872091d8fdcbfa05c2fffee8918f188785'],
    [4294967295,'6d8109c23ea9d8af1af2db99dd08fea1995902a95e2506ef8b74817869e88c35'],
  ])assert.equal(createHash('sha256').update(JSON.stringify(generate(seed,3))).digest('hex'),digest);
});

test('editorial boards keep distinct lengths, a recognizable opening and fewer dead ends',async()=>{
  const {CURRENT_VERSION,assessPuzzle}=await import('../lib/puzzle.mjs');
  const {STARTER_WORDS,answerEligible,relatedAnswers}=await import('../lib/word-selection.mjs');
  const {FAMILIAR_WORDS}=await import('../lib/familiar-words.mjs');
  const dictionary=new Set(FAMILIAR_WORDS);
  const minima=new Set();let recent=0,previous=0;
  for(let i=0;i<320;i++){
    const seed=Math.imul(i,0x9e3779b9)>>>0;
    const puzzle=generate(seed,CURRENT_VERSION);
    const lengths=puzzle.entries.map(e=>e.word.length);
    assert.deepEqual(lengths,[...new Set(lengths)].sort((a,b)=>a-b));
    assert.equal(lengths.reduce((sum,n)=>sum+n,0),puzzle.cells.filter(Boolean).length);
    minima.add(lengths[0]);
    assert.ok(STARTER_WORDS.has(puzzle.entries[0].word));
    for(const [j,{word,trace}] of puzzle.entries.entries()){
      assert.ok(answerEligible(word,dictionary));
      assert.ok(puzzle.entries.slice(0,j).every(other=>!relatedAnswers(word,other.word)));
      assert.equal(trace.map(n=>puzzle.cells[n]).join(''),word);
    }
    const q=assessPuzzle(puzzle);
    assert.ok(q.starter);
    assert.equal(q.solutions,1);
    recent+=q.decoys;
    previous+=assessPuzzle(generate(seed,4)).decoys;
  }
  assert.ok(recent < previous*.68);
  assert.deepEqual([...minima].sort(),[3,4,5]);
});

test('version 4 challenge links keep their exact boards',async()=>{
  const {createHash}=await import('node:crypto');
  for(const [seed,digest] of [
    [0,'c87d08d04106548b2b054e43e90a25b7c2c775e34eb04b293f7c9a8499b5b342'],
    [20261212,'9a32cff3316641641219b22c54e132a39c9d1e3c80594665fa3c2b2993aaea5e'],
    [4294967295,'d116975ed961a3ff1d387bc4f855479800e059fee8e2d0e11280d6871aaccc9d'],
  ])assert.equal(createHash('sha256').update(JSON.stringify(generate(seed,4))).digest('hex'),digest);
});
