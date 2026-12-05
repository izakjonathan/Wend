'use client';
import {useEffect,useRef,useState} from 'react';
import {THEME_KEY, colorGroups, defaults, isHex, lowContrast, normalizeTheme, themeProperties, validPalette} from '../../../lib/theme.mjs';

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
  Object.entries(themeProperties(theme)).forEach(([key,value])=>{
    document.documentElement.style.setProperty(key==='colorScheme'?'color-scheme':key,value);
  });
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

export default function Settings({initialTheme}){
  const [menu,setMenu]=useState(false);
  const [site,setSite]=useState(initialTheme);
  const [draft,setDraft]=useState(null);
  const [legacy,setLegacy]=useState(null);
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const theme=draft?.theme??site.theme;
  const root=useRef(null), trigger=useRef(null), studio=useRef(null), help=useRef(null);
  const sequence=useRef(0);

  useEffect(()=>{
    try {
      const previous=JSON.parse(localStorage.getItem(THEME_KEY));
      if(previous && Object.values(previous).some(isHex))setLegacy(normalizeTheme(previous));
    } catch {}
  },[]);
  useEffect(()=>{applyTheme(theme);},[theme]);
  async function checkLive(){
    const seq=++sequence.current;
    try {
      const result=await fetch('/api/theme',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!result.ok)return null;
      const current=await result.json();
      if(seq!==sequence.current||!validPalette(current.theme))return null;
      setSite(current);
      return current;
    } catch {return null;}
  }
  useEffect(()=>{
    let timer;
    const sync=()=>{
      clearTimeout(timer);
      if(!document.hidden)timer=setTimeout(()=>void checkLive(),120);
    };
    window.addEventListener('focus',sync);
    window.addEventListener('pageshow',sync);
    document.addEventListener('visibilitychange',sync);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('focus',sync);
      window.removeEventListener('pageshow',sync);
      document.removeEventListener('visibilitychange',sync);
    };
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
  function preview(next){setDraft(current=>({...current,theme:next}));setNotice('');}
  function change(id,value){if(isHex(value))preview({...theme,[id]:value.toLowerCase()});}
  function open(ref){setMenu(false);ref.current.showModal();}
  async function openStudio(){
    setNotice('');setCode('');setDraft({theme:site.theme,revision:site.revision});
    open(studio);
    // Don't overwrite a draft if editing starts before the refresh finishes.
    const current=await checkLive();
    if(current)setDraft(previous=>previous?.theme===site.theme?
      {theme:current.theme,revision:current.revision}:previous);
  }
  function closeStudio(){
    setDraft(null);setCode('');trigger.current?.focus();
  }
  async function publish(event){
    event.preventDefault();
    if(busy||!draft||!code.trim())return;
    setBusy(true);setNotice('');sequence.current++;
    try {
      const result=await fetch('/api/theme',{
        method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+code.trim()},
        body:JSON.stringify(draft),signal:AbortSignal.timeout(12000),
      });
      const value=await result.json();
      if(!result.ok){setNotice(value.error||'Could not publish the palette.');return;}
      if(!validPalette(value.theme))throw new Error('Invalid response.');
      sequence.current++;setSite(value);setDraft({theme:value.theme,revision:value.revision});
      setNotice('Published. All devices now use this palette.');
    } catch {setNotice('Could not confirm publishing. Check the live palette before retrying.');}
    finally {setCode('');setBusy(false);}
  }
  function dialogProps(close=()=>trigger.current?.focus()){return {
    onClose:close,
    onClick:e=>{
      if(e.target!==e.currentTarget || (busy&&e.currentTarget===studio.current))return;
      const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close();
    },
  };}
  const warnings=lowContrast(theme);
  return <div className="settings" ref={root}>
    <button className="settings-trigger" aria-label="Settings" aria-expanded={menu} aria-controls="settings-options"
      ref={trigger} onClick={()=>setMenu(!menu)} type="button"><Icon type="settings"/></button>
    <div id="settings-options" className="settings-options" hidden={!menu} aria-label="Settings options">
      <button type="button" onClick={openStudio}><Icon type="palette"/> UI Studio</button>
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
    <dialog ref={studio} className="settings-dialog studio" aria-labelledby="studio-title"
      onCancel={event=>{if(busy)event.preventDefault();}} {...dialogProps(closeStudio)}>
      <div className="dialog-heading">
        <div><h2 id="studio-title">UI Studio</h2><p>Preview here, then publish one palette for everyone.</p></div>
        <button className="settings-trigger" type="button" aria-label="Close UI Studio" disabled={busy} onClick={()=>studio.current.close()}><Icon type="close"/></button>
      </div>
      <div className="studio-preview" aria-hidden="true"><div className="preview-board">
        <span>W</span><span>E</span><span/><span>A</span><span>V</span><span>E</span>
      </div><span className="preview-clue"/><span className="preview-clue"/><span className="preview-found"/><span className="preview-found"/><span className="preview-action">Aa</span></div>
      {warnings.length>0&&<p className="studio-warning" role="status">Low contrast: {warnings.join(', ')}.</p>}
      <form className="studio-publish" onSubmit={publish}>
      <fieldset disabled={busy} className="studio-fields">
      <legend className="studio-label">Theme colors</legend>
      <div className="studio-groups">
        {colorGroups.map(([group,fields],i)=><details key={group} open={i===0?true:undefined}>
          <summary>{group}</summary>
          {fields.map(([id,label])=><ColorField key={id} id={id} label={label} color={theme[id]} change={change}/>)}
        </details>)}
      </div>
      <div className="studio-tools">
        <button className="quiet" type="button" onClick={()=>preview(defaults)}>Reset to defaults</button>
        {legacy&&<button className="quiet" type="button" onClick={()=>preview(legacy)}>Import this device’s old colors</button>}
      </div>
      {site.enabled&&
        <div className="studio-footer">
          <label htmlFor="theme-publish-code">Publishing code</label>
          <input id="theme-publish-code" type="password" autoComplete="off" maxLength={128}
            value={code} onChange={event=>setCode(event.target.value)} required/>
          <button className="primary" type="submit">{busy?'Publishing…':'Publish site colors'}</button>
        </div>}
      {!site.enabled&&<p className="studio-warning">Publishing is unavailable. Changes are preview only.</p>}
      </fieldset>
      {notice&&<p className="studio-notice" role="status">{notice}</p>}
      </form>
    </dialog>
  </div>;
}
