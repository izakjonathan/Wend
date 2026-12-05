import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,boardURL,challenge,LEGACY_SAVE,restoreGame,storeGame} from '../lib/puzzle-saves.mjs';

const memory=()=>{
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
};
test('shared URLs preserve both puzzle versions',()=>{
  const url='https://example.test/unlimited/8x8';
  const original={seed:4294967295,version:1}, current={seed:0,version:3};
  const previous={seed:0,version:2};
  assert.deepEqual(challenge(boardURL(url,previous).search),previous);
  assert.deepEqual(challenge(boardURL(url,original).search),original);
  assert.deepEqual(challenge(boardURL(url,current).search),current);
  assert.equal(challenge('?p=4294967296&v=2'),null);
});
test('opening a new-version link does not replace legacy progress or the board to resume',()=>{
  const storage=memory(), linked={seed:20261205,version:2}, fallback={seed:20261206,version:2};
  const old={seed:20261205,found:[0],hints:1,start:Date.now()-4000,finish:null};
  storage.setItem(LEGACY_SAVE,JSON.stringify(old));
  assert.deepEqual(restoreGame(storage,linked,fallback),blank(linked));
  storeGame(storage,{...blank(linked),found:[2]},false);
  assert.deepEqual(restoreGame(storage,null,fallback),{...old,version:1});
  assert.deepEqual(restoreGame(storage,linked,fallback).found,[2]);
  storeGame(storage,blank(linked),true);
  assert.deepEqual(restoreGame(storage,null,fallback),blank(linked));
  assert.deepEqual(restoreGame(storage,{seed:old.seed,version:1},fallback),{...old,version:1});
});
