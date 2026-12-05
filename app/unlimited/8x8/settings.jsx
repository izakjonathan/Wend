'use client';
import {useEffect,useRef,useState} from 'react';
import {THEME_KEY, colorGroups, contrast, defaults, isHex, lowContrast, normalizeTheme} from '../../../lib/theme.mjs';

function Icon({type}) {
  const paths={
    settings:'M9.8 3.2h4.4l.6 2.4 1.7 1 2.4-.7 2.2 3.8-1.8 1.7v2l1.8 1.7-2.2 3.8-2.4-.7-1.7 1-.6 2.4H9.8l-.6-2.4-1.7-1-2.4.7-2.2-3.8 1.8-1.7v-2L2.9 9.7l2.2-3.8 2.4.7 1.7-1zM15 12.4a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    palette:'M12 3a9 9 0 0 0 0 18h1.1a1.8 1.8 0 0 0 1.2-3.1 1.6 1.6 0 0 1 1.1-2.8h1.7A3.9 3.9 0 0 0 21 11c0-4.4-4.1-8-9-8zM7 11h.01M10 7.5h.01M14.4 7.5h.01M17.3 10.7h.01',
    help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01',
    close:'m6 6 12 12M18 6 6 18',
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[type]}/></svg>;
}

function applyTheme(theme) {
  const root=document.documentElement;
  for(const [id,color] of Object.entries(theme)) root.style.setProperty('--'+id,color);
  root.style.colorScheme=contrast('#ffffff',theme.bg)>contrast('#000000',theme.bg)?'dark':'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme.bg);
}

function ColorField({id,label,color,change}) {
  const [hex,setHex]=useState(null);
  function commit() {
    if(hex!==null){
      const value=hex.trim();
      const normalized=value.startsWith('#')?value:'#'+value;
      if(isHex(normalized))change(id,normalized);
      setHex(null);
    }
  }
  return <div className="studio-field">
    <label htmlFor={'pick-'+id}>{label}</label>
    <div className="studio-inputs">
      <input id={'pick-'+id} type="color" value={color}
        onInput={e=>{setHex(null);change(id,e.currentTarget.value);}} onChange={e=>change(id,e.currentTarget.value)}/>
      <input aria-label={label+' hex'} type="text" maxLength={7} value={hex??color.toUpperCase()}
        autoComplete="off" autoCapitalize="characters" spellCheck={false}
        onChange={e=>setHex(e.target.value)} onBlur={commit}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();} if(e.key==='Escape'&&hex!==null){e.preventDefault();e.stopPropagation();setHex(null);}}}/>
    </div>
  </div>;
}

export default function Settings(){
  const [menu,setMenu]=useState(false);
  const [theme,setTheme]=useState(defaults);
  const [saved,setSaved]=useState(true);
  const root=useRef(null), trigger=useRef(null), studio=useRef(null), help=useRef(null);
  useEffect(()=>{
    function restore(raw){
      let next=defaults;
      try {next=normalizeTheme(JSON.parse(raw));} catch {}
      setTheme(next);applyTheme(next);
    }
    try {restore(localStorage.getItem(THEME_KEY));} catch {setSaved(false);}
    function sync(e){if(e.key===THEME_KEY || e.key===null)restore(e.newValue);}
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);
  useEffect(()=>{
    if(!menu)return;
    const outside=e=>{if(!root.current?.contains(e.target))setMenu(false);};
    const keys=e=>{if(e.key==='Escape'){setMenu(false);trigger.current?.focus();}};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    document.addEventListener('keydown',keys);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      document.removeEventListener('keydown',keys);
    };
  },[menu]);
  function save(next){
    setTheme(next); applyTheme(next);
    try {localStorage.setItem(THEME_KEY,JSON.stringify(next));setSaved(true);}
    catch {setSaved(false);}
  }
  function change(id,value){if(isHex(value))save({...theme,[id]:value.toLowerCase()});}
  function open(ref){setMenu(false);ref.current.showModal();}
  function dialogProps(){return {
    onClose:()=>trigger.current?.focus(),
    onClick:e=>{
      if(e.target!==e.currentTarget)return;
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close();
    },
  };}
  const warnings=lowContrast(theme);
  return <div className="settings" ref={root}>
    <button className="settings-trigger" aria-label="Settings" aria-expanded={menu} aria-controls="settings-options"
      ref={trigger} onClick={()=>setMenu(!menu)} type="button"><Icon type="settings"/></button>
    <div id="settings-options" className="settings-options" hidden={!menu} aria-label="Settings options">
      <button type="button" onClick={()=>open(studio)}><Icon type="palette"/> UI Studio</button>
      <button type="button" onClick={()=>open(help)}><Icon type="help"/> How to play</button>
    </div>
    <dialog ref={help} className="settings-dialog" aria-labelledby="rules-title" {...dialogProps()}>
      <div className="dialog-heading">
        <h2 id="rules-title">How to play</h2>
        <button className="settings-trigger" type="button" aria-label="Close How to play" onClick={()=>help.current.close()}><Icon type="close"/></button>
      </div>
      <ol className="rules-list"><li>Each row of rounded markers shows one hidden word’s length.</li><li>Drag or tap letters to trace a word, moving horizontally or vertically. Release to check a drag.</li><li>Go around the blocked tiles. Every open tile belongs to exactly one word.</li></ol>
      <p><strong>Keyboard:</strong> Tab to the board. Move with arrows, add or submit with Enter or Space, and use Backspace to shorten the trace or Esc to clear it.</p>
    </dialog>
    <dialog ref={studio} className="settings-dialog studio" aria-labelledby="studio-title" {...dialogProps()}>
      <div className="dialog-heading">
        <div><h2 id="studio-title">UI Studio</h2><p>{saved?'Changes save on this device.':'Changes apply here, but this browser is not saving them.'}</p></div>
        <button className="settings-trigger" type="button" aria-label="Close UI Studio" onClick={()=>studio.current.close()}><Icon type="close"/></button>
      </div>
      <div className="studio-preview" aria-hidden="true"><div className="preview-board">
        <span>W</span><span>E</span><span/><span>A</span><span>V</span><span>E</span>
      </div><span className="preview-clue"/><span className="preview-clue"/><span className="preview-found"/><span className="preview-found"/><span className="preview-action">Aa</span></div>
      {warnings.length>0&&<p className="studio-warning" role="status">Low contrast: {warnings.join(', ')}.</p>}
      <div className="studio-groups">
        {colorGroups.map(([group,fields],i)=><details key={group} open={i===0?true:undefined}>
          <summary>{group}</summary>
          {fields.map(([id,label])=><ColorField key={id} id={id} label={label} color={theme[id]} change={change}/>)}
        </details>)}
      </div>
      <div className="studio-footer">
        <button className="quiet" type="button" onClick={()=>save(defaults)}>Reset colors</button>
        <button className="primary" type="button" onClick={()=>studio.current.close()}>Done</button>
      </div>
    </dialog>
  </div>;
}
