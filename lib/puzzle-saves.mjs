import {CURRENT_VERSION,generate} from './puzzle.mjs';

export const LEGACY_SAVE='wordweave-v1';
const RESUME='wordweave-resume-v2';
const isSeed=seed=>Number.isInteger(seed)&&seed>=0&&seed<=4294967295;
const supported=v=>Number.isInteger(v)&&v>=1&&v<=CURRENT_VERSION;
const slot=({seed,version})=>'wordweave-board-'+version+'-'+seed;
export const blank=({seed,version})=>({seed,version,found:[],hints:0,start:null,finish:null});

export function challenge(search){
  const q=new URLSearchParams(search);
  const seed=q.get('p'), v=q.get('v');
  if(seed===null||!/^\d{1,10}$/.test(seed)||!isSeed(Number(seed)))return null;
  if(v!==null && (!/^\d+$/.test(v)||!supported(Number(v))))return null;
  return {seed:Number(seed),version:v===null?1:Number(v)};
}
export function boardURL(url,{seed,version}){
  const u=new URL(url);
  u.searchParams.set('p',seed);
  if(version===1)u.searchParams.delete('v');
  else u.searchParams.set('v',version);
  return u;
}

function read(storage,key){
  try {return JSON.parse(storage.getItem(key));}catch{return null;}
}
function boardId(value){
  const version=value?.version??1;
  return isSeed(value?.seed)&&supported(version)?{seed:value.seed,version}:null;
}
function clean(saved,id){
  const next=blank(id);
  if(!saved)return next;
  const n=generate(id.seed,id.version).entries.length;
  const placed=Array.isArray(saved.found)?[...new Set(saved.found.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[];
  const validTime=x=>Number.isFinite(x)&&x>0&&x<=Date.now()?x:null;
  const start=validTime(saved.start),finish=validTime(saved.finish);
  return {...next,found:placed,hints:Number.isSafeInteger(saved.hints)&&saved.hints>0?saved.hints:0,
    start,finish:placed.length===n&&start&&finish>=start?finish:null};
}
export function storeGame(storage,game,resume){
  storage.setItem(slot(game),JSON.stringify(game));
  if(resume)storage.setItem(RESUME,JSON.stringify({seed:game.seed,version:game.version}));
}
export function restoreGame(storage,linked,fallback){
  const old=read(storage,LEGACY_SAVE);
  const oldId=boardId(old);
  const resume=boardId(read(storage,RESUME));
  // Preserve the previous saved game even if the first page opened is someone else's link.
  if(oldId&&!read(storage,slot(oldId))){
    try {storeGame(storage,clean(old,oldId),!resume);}catch {}
  }
  const id=linked??resume??oldId??fallback;
  const own=read(storage,slot(id));
  return clean(own??(oldId?.seed===id.seed&&oldId?.version===id.version?old:null),id);
}
