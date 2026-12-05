'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {addTile,generate,hint,matching} from '../../../lib/puzzle.mjs';

const KEY = 'wordweave-v1';
const initial = seed => ({seed,found:[],hints:0,start:null,finish:null});
const wordColor = i => 'var(--word-'+(i+1)+')';
const paths = {
  new:'M20 6v5h-5M4 18v-5h5M5 10a7 7 0 0 1 11-5l4 4M19 14a7 7 0 0 1-11 5l-4-4',
  bulb:'M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0l-1 1H9z',
  undo:'M9 7 4 12l5 5M4 12h11a4 4 0 0 0 0-8',
  reset:'M4 5v5h5M4 10a8 8 0 1 1 0 5',
};
function Icon({name}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
function elapsed(ms) {
  const sec=Math.max(0,Math.floor(ms/1000));
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function point(n){return [n%8+.5,Math.floor(n/8)+.5];}

function Clock({start,finish}) {
  const [now,setNow]=useState(0);
  useEffect(()=>{
    if(!start||finish)return;
    const sync=()=>setNow(Date.now());
    sync();
    const t=setInterval(sync,500);
    window.addEventListener('focus',sync);
    return ()=>{clearInterval(t);window.removeEventListener('focus',sync);};
  },[start,finish]);
  const time=elapsed(start?(finish||now)-start:0);
  return <span className="clock" aria-label={'Time '+time}>{time}</span>;
}

export default function Game({initialPuzzle}){
  const [game,setGame]=useState(()=>initial(initialPuzzle.seed));
  const [trace,setTrace]=useState([]);
  const [cursor,setCursor]=useState(null);
  const [bad,setBad]=useState(false);
  const [message,setMessage]=useState('');
  const [ready,setReady]=useState(false);
  const [best,setBest]=useState(null);
  const [staleBest,setStaleBest]=useState(null);
  const puzzle=useMemo(()=>game.seed===initialPuzzle.seed?initialPuzzle:generate(game.seed),[game.seed,initialPuzzle]);
  const found=game.found;
  const traceRef=useRef([]);
  const gesture=useRef(null);
  const board=useRef(null);
  const confirmDialog=useRef(null);
  const pending=useRef(null);
  const done=found.length===puzzle.entries.length;
  const time=elapsed(game.finish&&game.start ? game.finish-game.start : 0);

  useEffect(()=>{
    try {
      const qi=new URLSearchParams(location.search).get('p');
      const q=qi!==null && /^\d{1,10}$/.test(qi) && Number(qi)<=4294967295 ? Number(qi):null;
      const saved=JSON.parse(localStorage.getItem(KEY)||'null');
      if(saved && Number.isInteger(saved.seed) && saved.seed>=0 && saved.seed<=4294967295 && (q===null||q===saved.seed)){
        const n=generate(saved.seed).entries.length;
        const placed=Array.isArray(saved.found)?[...new Set(saved.found.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[];
        const t=x=>Number.isFinite(x)&&x>0&&x<=Date.now()?x:null;
        const start=t(saved.start), finish=t(saved.finish);
        setGame({seed:saved.seed,found:placed,hints:Math.max(0,Math.floor(Number(saved.hints)||0)),start,finish:placed.length===n&&finish>=start?finish:null});
      } else if(q!==null) setGame(initial(q));
      const b=JSON.parse(localStorage.getItem(KEY+'-best')||'null');
      if(typeof b==='number' && b>=0) setBest(b);
    } catch {}
    setReady(true);
  },[]);
  useEffect(()=>{
    const grid=board.current;
    // Touch moves keep their original target even if the finger leaves the grid.
    // Cancel only those moves; touches elsewhere still scroll, and taps still work.
    const stopBoardScroll=event=>{
      if(event.cancelable)event.preventDefault();
    };
    grid.addEventListener('touchmove',stopBoardScroll,{passive:false});
    return ()=>grid.removeEventListener('touchmove',stopBoardScroll);
  },[]);
  useEffect(()=>{
    if(ready) try {localStorage.setItem(KEY,JSON.stringify(game));} catch {}
  },[game,ready]);

  function draw(next){traceRef.current=next;setTrace(next);setBad(false);}
  function commit(next,check=false,addedHint=false){
    const i=matching(puzzle,next,found);
    if(i<0){
      if(check && next.length>1){setBad(true);setMessage('Not a hidden word on this path.');}
      return false;
    }
    const at=Date.now();
    const won=found.length+1===puzzle.entries.length;
    const start=game.start||at;
    const hints=game.hints+Number(addedHint);
    setGame({...game,found:[...found,i],start,finish:won?at:null,hints});
    if(won && !hints && (best===null||at-start<best)) {
      setStaleBest(game.seed);setBest(at-start);
      try {localStorage.setItem(KEY+'-best',String(at-start));} catch {}
    }
    draw([]);setMessage(won?'Puzzle solved!':puzzle.entries[i].word+' locked in.');
    return true;
  }
  function tap(i,before=bad?[]:traceRef.current){
    if(before.at(-1)===i && before.length>1){draw(before);commit(before,true);return;}
    let next=addTile(puzzle,before,i,found);
    if(next===before && before.length) next=addTile(puzzle,[],i,found);
    if(next===before||!next.length) return;
    setMessage('');draw(next);commit(next);
  }
  function boardRect(){
    const node=board.current, rect=node.getBoundingClientRect();
    return {left:rect.left+node.clientLeft,top:rect.top+node.clientTop,
      width:node.clientWidth,height:node.clientHeight};
  }
  function cellAt(x,y,rect) {
    const col=Math.floor((x-rect.left)*8/rect.width);
    const row=Math.floor((y-rect.top)*8/rect.height);
    return row>=0&&row<8&&col>=0&&col<8 ? row*8+col:null;
  }
  function pointerDown(e){
    if(!ready||!e.isPrimary||e.button!==0||done||gesture.current) return;
    const rect=boardRect(), i=cellAt(e.clientX,e.clientY,rect);
    if(i===null || !addTile(puzzle,[],i,found).length)return;
    e.preventDefault();
    board.current.setPointerCapture(e.pointerId);
    setCursor(i);
    const before=bad?[]:traceRef.current;
    const next=addTile(puzzle,before,i,found);
    const preview=before.at(-1)===i ? before : next===before ? [i] : next;
    gesture.current={id:e.pointerId,from:i,before,moved:false,rect,
      x:e.clientX,y:e.clientY,last:i};
    draw(preview);setMessage('');
  }
  function extend(g,x,y) {
    const dx=x-g.x,dy=y-g.y;
    const steps=Math.max(1,Math.min(96,Math.ceil(Math.hypot(dx,dy)/(g.rect.width/32))));
    let next=traceRef.current;
    for(let i=1;i<=steps;i++){
      const n=cellAt(g.x+dx*i/steps,g.y+dy*i/steps,g.rect);
      if(n===g.last)continue;
      g.last=n;
      if(n===null)continue;
      if(n!==g.from)g.moved=true;
      next=addTile(puzzle,next,n,found);
    }
    g.x=x;g.y=y;
    return next;
  }
  function pointerMove(e) {
    const g=gesture.current;
    if(!g||g.id!==e.pointerId) return;
    let next=traceRef.current;
    const events=e.nativeEvent.getCoalescedEvents?.();
    if(events?.length){
      for(const sample of events){
        next=extend(g,sample.clientX,sample.clientY);
        traceRef.current=next;
      }
    }
    next=extend(g,e.clientX,e.clientY);
    draw(next);
  }
  function pointerEnd(e,release){
    const g=gesture.current;
    if(!g||g.id!==e.pointerId)return;
    gesture.current=null;
    if(!release){draw(g.before);return;}
    const next=extend(g,e.clientX,e.clientY);
    if(!g.moved){tap(g.from,g.before);return;}
    draw(next);commit(next,true);
  }
  function keys(e,i){
    const delta={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
    if(delta){
      e.preventDefault();
      for(let j=i+delta;j>=0&&j<64&&(Math.abs(delta)===8||Math.floor(j/8)===Math.floor(i/8));j+=delta){
        if(puzzle.cells[j]){
          setCursor(j);
          board.current.querySelector('[data-cell="'+j+'"]')?.focus();break;
        }
      }
    } else if(['Enter',' ','Escape','Backspace'].includes(e.key)) {
      e.preventDefault();
      if(e.key==='Escape'){draw([]);setMessage('Trace cleared.');}
      else if(e.key==='Backspace'){draw(traceRef.current.slice(0,-1));setMessage('');}
      else if(!done)tap(i);
    }
  }
  function giveHint(){
    if(done)return;
    const next=hint(puzzle,bad?[]:traceRef.current,found);
    draw(next);
    if(!commit(next,false,true)){
      setGame({...game,hints:game.hints+1});
      setMessage('Hint: '+next.map(i=>puzzle.cells[i]).join(''));
    }
  }
  function undo(){
    if(traceRef.current.length){draw([]);setMessage('Trace cleared.');return;}
    if(!found.length)return;
    setGame({...game,found:found.slice(0,-1),finish:null});
    setMessage('Last word removed.');
  }
  function reset(newBoard){
    let seed=game.seed;
    if(newBoard) do {seed=crypto.getRandomValues(new Uint32Array(1))[0];} while(seed===game.seed);
    if(newBoard) history.replaceState(null,'','?p='+seed);
    setGame(initial(seed));draw([]);setCursor(null);setStaleBest(null);
    setMessage(newBoard?'New puzzle loaded.':'Puzzle reset.');
  }
  function ask(newBoard){
    if(!done&&(found.length||traceRef.current.length||game.hints)){
      pending.current=newBoard;confirmDialog.current.showModal();
    } else reset(newBoard);
  }
  async function share(){
    const url=new URL(location.href);
    url.searchParams.set('p',game.seed);
    const text=done?'I solved Wordweave 8×8 in '+time+' ('+game.hints+' '+(game.hints===1?'hint':'hints')+').':'Try my Wordweave 8×8 puzzle.';
    try {
      if(navigator.share){await navigator.share({text,url:url.href});return;}
      if(navigator.clipboard){await navigator.clipboard.writeText(text+' '+url.href);setMessage('Puzzle link copied.');return;}
    } catch(e) {if(e.name==='AbortError')return;}
    setMessage('You can share this puzzle from the address bar.');
    history.replaceState(null,'',url.href);
  }

  const ownership=new Map();
  found.forEach(i=>puzzle.entries[i].trace.forEach(n=>ownership.set(n,i)));
  const activeCell=cursor??puzzle.cells.findIndex(Boolean);
  return <>
      <div className="desk">
        <section className="play" aria-label="Puzzle board">
          <div className="game-meta"><div><span className="badge">8 × 8</span> <span className="mode">Puzzle {game.seed.toString(36).toUpperCase()}</span></div><Clock start={game.start} finish={game.finish}/></div>
          <div className="board-slot">
          <div ref={board} className="board" aria-label="Letter board" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>pointerEnd(e,true)} onPointerCancel={e=>pointerEnd(e,false)} onLostPointerCapture={e=>pointerEnd(e,false)}>
            {puzzle.cells.map((letter,i)=>letter
              ? <button className={'cell '+(ownership.has(i)?'locked':'')+(trace.includes(i)?bad?' invalid':' tracing':'')} key={i} data-cell={i} tabIndex={activeCell===i?0:-1} onFocus={()=>setCursor(i)}
                  aria-label={letter+', row '+(Math.floor(i/8)+1)+', column '+(i%8+1)+(ownership.has(i)?', found':'')} aria-pressed={trace.includes(i)||ownership.has(i)}
                  onKeyDown={e=>keys(e,i)} onClick={e=>{if(e.detail===0&&!done)tap(i);}}><span>{letter}</span></button>
              : <span className="wall" key={i} aria-hidden="true"/>)}
            <svg className="ribbons" viewBox="0 0 8 8" aria-hidden="true">
              {found.map(i=><polyline key={i} points={puzzle.entries[i].trace.map(n=>point(n).join(',')).join(' ')} stroke={wordColor(i)} />)}
              {trace.length>0&&(trace.length===1?<circle cx={point(trace[0])[0]} cy={point(trace[0])[1]} r=".39" fill={bad?'var(--invalid)':'var(--trace)'}/>:<polyline points={trace.map(n=>point(n).join(',')).join(' ')} stroke={bad?'var(--invalid)':'var(--trace)'}/>)}
            </svg>
          </div>
          </div>
          <div className="controls">
            <button onClick={giveHint} disabled={!ready||done}><Icon name="bulb"/> Hint{game.hints>0&&' '+game.hints}</button>
            <button onClick={undo} disabled={!ready||done||(!found.length&&!trace.length)}><Icon name="undo"/> Undo</button>
            <button onClick={()=>ask(false)} disabled={!found.length&&!trace.length&&!game.hints}><Icon name="reset"/> Reset</button>
          </div>
          <p className="live" role="status">{message}</p>
        </section>
        <aside className="side">
          <div className="progress"><h1>{done?'All found':'Hidden words'}</h1><span>{found.length} / {puzzle.entries.length}</span></div>
          <div className="clue-space" data-word-count={puzzle.entries.length} style={{
            '--word-count':puzzle.entries.length,
            '--clue-rows':Math.ceil(puzzle.entries.length/2),
            '--longest-word':puzzle.entries.at(-1).word.length,
          }}>
          <ol className="words">
            {puzzle.entries.map(({word},i)=><li className={found.includes(i)?'revealed':''} key={i} aria-label={found.includes(i)?word:word.length+' letters'} style={{'--chip':wordColor(i)}}>
              <span className="slots" aria-hidden="true">{Array.from(word,(c,j)=><span key={j}>{found.includes(i)?c:''}</span>)}</span>
            </li>)}
          </ol>
          </div>
          {done&&<div className="result"><strong>{staleBest===game.seed?'New best time!':'Puzzle solved!'}</strong><span>{time} · {game.hints} {game.hints===1?'hint':'hints'}</span></div>}
          {best!==null&&!done&&<p className="best">Best without hints: {elapsed(best)}</p>}
          <div className="game-actions">
            <button className="primary" onClick={()=>ask(true)} disabled={!ready}><Icon name="new"/> New puzzle</button>
            <button className="quiet share" onClick={share} aria-label={done?'Share result':'Share this puzzle'}>
              <span className="share-wide">{done?'Share result':'Share this puzzle'}</span><span className="share-short">Share</span> ↗
            </button>
          </div>
        </aside>
      </div>
    <dialog ref={confirmDialog}>
      <h2>Clear this progress?</h2>
      <p>Your current words, time and hints won’t carry over.</p>
      <form method="dialog" className="confirm">
        <button className="quiet" autoFocus>Cancel</button>
        <button className="primary" onClick={()=>reset(pending.current)}>Clear progress</button>
      </form>
    </dialog>
  </>;
}
