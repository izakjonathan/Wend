'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {addTile,generate,hint,matching} from '../../../lib/puzzle.mjs';

const DEFAULT = 20261205;
const KEY = 'wordweave-v1';
const initial = seed => ({seed,found:[],hints:0,start:null,finish:null});
const palette = [
  ['#4160b9','#dbe4ff'],['#90610f','#ffdea0'],['#8d4073','#f9dced'],['#1a735f','#c6efd9'],
  ['#ac4837','#ffdcd4'],['#6651a0','#e8dfff'],['#34717e','#ceeff3']
];
const paths = {
  weave:'M4 20V4h8v8h8V4M4 12h8v8h8',
  new:'M20 6v5h-5M4 18v-5h5M5 10a7 7 0 0 1 11-5l4 4M19 14a7 7 0 0 1-11 5l-4-4',
  bulb:'M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0l-1 1H9z',
  undo:'M9 7 4 12l5 5M4 12h11a4 4 0 0 0 0-8',
  reset:'M4 5v5h5M4 10a8 8 0 1 1 0 5',
  help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01',
};
function Icon({name}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
function elapsed(ms) {
  const sec=Math.max(0,Math.floor(ms/1000));
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function point(n){return [n%8+.5,Math.floor(n/8)+.5];}

export default function Game(){
  const [game,setGame]=useState(()=>initial(DEFAULT));
  const [trace,setTrace]=useState([]);
  const [cursor,setCursor]=useState(null);
  const [bad,setBad]=useState(false);
  const [message,setMessage]=useState('');
  const [now,setNow]=useState(0);
  const [ready,setReady]=useState(false);
  const [best,setBest]=useState(null);
  const [staleBest,setStaleBest]=useState(null);
  const puzzle=useMemo(()=>generate(game.seed),[game.seed]);
  const found=game.found;
  const traceRef=useRef([]);
  const gesture=useRef(null);
  const board=useRef(null);
  const helpDialog=useRef(null);
  const confirmDialog=useRef(null);
  const pending=useRef(null);
  const done=found.length===puzzle.entries.length;
  const time=elapsed(game.start ? (game.finish||now)-game.start : 0);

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
    setNow(Date.now()); setReady(true);
  },[]);
  useEffect(()=>{
    if(ready) try {localStorage.setItem(KEY,JSON.stringify(game));} catch {}
  },[game,ready]);
  useEffect(()=>{
    if(!game.start||game.finish) return;
    const t=setInterval(()=>setNow(Date.now()),250);
    return ()=>clearInterval(t);
  },[game.start,game.finish]);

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
    setNow(at);
    setGame({...game,found:[...found,i],start,finish:won?at:null,hints});
    if(won && !hints && (best===null||at-start<best)) {
      setStaleBest(game.seed);setBest(at-start);
      try {localStorage.setItem(KEY+'-best',String(at-start));} catch {}
    }
    draw([]);setMessage(won?'Puzzle solved!':puzzle.entries[i].word+' locked in.');
    return true;
  }
  function tap(i){
    const before=bad?[]:traceRef.current;
    if(before.at(-1)===i && before.length>1){commit(before,true);return;}
    let next=addTile(puzzle,before,i,found);
    if(next===before && before.length) next=addTile(puzzle,[],i,found);
    if(next===before||!next.length) return;
    setMessage('');draw(next);commit(next);
  }
  function cellAt(e) {
    const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
    return tile&&board.current?.contains(tile) ? Number(tile.dataset.cell):null;
  }
  function pointerDown(e){
    if(!e.isPrimary||e.button!==0||done||gesture.current) return;
    const i=cellAt(e);
    if(i===null || !addTile(puzzle,[],i,found).length)return;
    e.preventDefault();
    board.current.setPointerCapture(e.pointerId);
    setCursor(i);
    gesture.current={id:e.pointerId,from:i,before:traceRef.current,moved:false};
  }
  function pointerMove(e) {
    const g=gesture.current;
    if(!g||g.id!==e.pointerId) return;
    const i=cellAt(e);
    if(i===null) return;
    if(!g.moved){
      if(i===g.from) return;
      g.moved=true;
      const start=!bad?g.before:[];
      const next=start.at(-1)===g.from?start:addTile(puzzle,start,g.from,found);
      draw(next===start && start.at(-1)!==g.from?[g.from]:next);
      setMessage('');
    }
    draw(addTile(puzzle,traceRef.current,i,found));
  }
  function pointerEnd(e,release){
    const g=gesture.current;
    if(!g||g.id!==e.pointerId)return;
    gesture.current=null;
    if(!release){if(g.moved)draw(g.before);return;}
    if(!g.moved){tap(g.from);return;}
    const end=cellAt(e), next= end===null ? traceRef.current:addTile(puzzle,traceRef.current,end,found);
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
    setGame({...game,found:found.slice(0,-1),finish:null});setNow(Date.now());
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
    <a className="skip" href="#game">Skip to puzzle</a>
    <header className="top"><div className="top-inner">
      <a className="logo" href="/unlimited/8x8"><span className="mark"><Icon name="weave"/></span> wordweave<span className="dot">.</span></a>
      <button className="quiet help" onClick={()=>helpDialog.current.showModal()}><Icon name="help"/> <span>How to play</span></button>
    </div></header>
    <main id="game">
      <div className="kicker"><span className="light"/> UNLIMITED PUZZLES</div>
      <div className="intro"><h1>Wordweave <em>8×8</em></h1><p>Find the words. Fill the board.</p></div>
      <div className="desk">
        <section className="play" aria-label="Puzzle board">
          <div className="game-meta"><div><span className="badge">8 × 8</span> <span className="mode">Puzzle {game.seed.toString(36).toUpperCase()}</span></div><span className="clock" aria-label={'Time '+time}>{time}</span></div>
          <div ref={board} className="board" aria-label="Letter board" aria-describedby="instruction" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>pointerEnd(e,true)} onPointerCancel={e=>pointerEnd(e,false)} onLostPointerCapture={e=>pointerEnd(e,false)}>
            {puzzle.cells.map((letter,i)=>letter
              ? <button className={'cell '+(ownership.has(i)?'locked':'')+(trace.includes(i)?bad?' invalid':' tracing':'')} key={i} data-cell={i} tabIndex={activeCell===i?0:-1} onFocus={()=>setCursor(i)}
                  aria-label={letter+', row '+(Math.floor(i/8)+1)+', column '+(i%8+1)+(ownership.has(i)?', found':'')} aria-pressed={trace.includes(i)||ownership.has(i)}
                  onKeyDown={e=>keys(e,i)} onClick={e=>{if(e.detail===0&&!done)tap(i);}}><span>{letter}</span></button>
              : <span className="wall" key={i} aria-hidden="true"/>)}
            <svg className="ribbons" viewBox="0 0 8 8" aria-hidden="true">
              {found.map(i=><polyline key={i} points={puzzle.entries[i].trace.map(n=>point(n).join(',')).join(' ')} stroke={palette[i][1]} />)}
              {trace.length>0&&(trace.length===1?<circle cx={point(trace[0])[0]} cy={point(trace[0])[1]} r=".39" fill={bad?'#ffcbc1':'#d7cafa'}/>:<polyline points={trace.map(n=>point(n).join(',')).join(' ')} stroke={bad?'#ffcbc1':'#d7cafa'}/>)}
            </svg>
          </div>
          <div className="controls">
            <button onClick={giveHint} disabled={done}><Icon name="bulb"/> Hint{game.hints>0&&' '+game.hints}</button>
            <button onClick={undo} disabled={done||(!found.length&&!trace.length)}><Icon name="undo"/> Undo</button>
            <button onClick={()=>ask(false)} disabled={!found.length&&!trace.length&&!game.hints}><Icon name="reset"/> Reset</button>
          </div>
          <p className="live" role="status">{message}</p>
        </section>
        <aside className="side">
          <div className="progress"><div><p className="eyebrow">THE GRID</p><h2>{done?'All found':'Hidden words'}</h2></div><span>{found.length} / {puzzle.entries.length}</span></div>
          <ol className="words">
            {puzzle.entries.map(({word},i)=><li className={found.includes(i)?'revealed':''} key={i} aria-label={found.includes(i)?word:word.length+' letters'} style={{'--ink':palette[i][0],'--chip':palette[i][1]}}>
              <span className="word-num">{String(i+1).padStart(2,'0')}</span>
              <span className="slots" aria-hidden="true">{Array.from(word,(c,j)=><span key={j}>{found.includes(i)?c:''}</span>)}</span>
            </li>)}
          </ol>
          {done&&<div className="result"><strong>{staleBest===game.seed?'New best time!':'Puzzle solved!'}</strong><span>{time} · {game.hints} {game.hints===1?'hint':'hints'}</span><button className="quiet" onClick={share}>Share result ↗</button></div>}
          <button className="primary" onClick={()=>ask(true)}><Icon name="new"/> New puzzle</button>
          {!done&&<button className="quiet share" onClick={share}>Share this puzzle ↗</button>}
          {best!==null&&!done&&<p className="best">Best without hints: {elapsed(best)}</p>}
          <p className="instruction" id="instruction">Drag or tap letters to trace a word. Go up, down, left or right, and use every open tile once.</p>
        </aside>
      </div>
    </main>
    <footer>WORDWEAVE <span>01 / THE WORD GRID</span></footer>
    <dialog ref={helpDialog}>
      <form method="dialog"><button className="close" aria-label="Close">×</button></form>
      <p className="eyebrow">THE RULES</p><h2>One grid. No spare letters.</h2>
      <ol><li>Find the hidden words. Each row of slots shows one word’s length.</li><li>Trace with a finger or mouse and release, or tap letters one at a time. Letters connect horizontally or vertically, never diagonally.</li><li>Go around the dark blocks. Every letter belongs to exactly one answer.</li></ol>
      <p><strong>Keyboard:</strong> Tab to the board. Move with arrows, add or submit with Enter or Space, and use Backspace to shorten the trace or Esc to clear it.</p>
      <form method="dialog"><button className="primary">Play</button></form>
    </dialog>
    <dialog ref={confirmDialog}>
      <p className="eyebrow">START OVER?</p><h2>Clear this progress?</h2>
      <p>Your current words, time and hints won’t carry over.</p>
      <form method="dialog" className="confirm">
        <button className="quiet" autoFocus>Keep playing</button>
        <button className="primary" onClick={()=>reset(pending.current)}>Clear progress</button>
      </form>
    </dialog>
  </>;
}
