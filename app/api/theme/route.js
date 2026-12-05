import {revalidateTag} from 'next/cache';
import {paletteTag,readPublishedTheme} from '../../../lib/published-theme';
import {canPublish,ThemeConflict,validCode,writeTheme} from '../../../lib/theme-storage.mjs';
import {normalizeTheme,validPalette} from '../../../lib/theme.mjs';

export const runtime='nodejs';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});

export async function GET(){
  const palette=await readPublishedTheme();
  return json(palette,palette.available?200:503);
}
async function smallJson(request){
  const reader=request.body?.getReader();
  if(!reader)throw new Error('Missing body.');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',bytes=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>4096)throw new Error('Body too large.');
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  } finally { await reader.cancel().catch(()=>{}); }
}
function sameOrigin(request){
  const origin=request.headers.get('origin');
  if(!origin)return false;
  try {
    const source=new URL(origin), server=new URL(request.url);
    const host=request.headers.get('host');
    // Next can normalize its request URL to the listener hostname behind a proxy.
    return source.origin===origin && (origin===server.origin ||
      (source.host===host && (source.protocol==='https:' ||
        (process.env.VERCEL!=='1' && source.protocol==='http:'))));
  } catch {return false;}
}
export async function PUT(request){
  if(!sameOrigin(request))return json({error:'Publish from Wordweave UI Studio.'},403);
  if(!canPublish())return json({error:'Publishing is not configured.'},503);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Expected JSON.'},415);
  const auth=request.headers.get('authorization');
  if(!auth?.startsWith('Bearer ')||!validCode(auth.slice(7)))return json({error:'That publishing code is not correct.'},401);
  let draft;
  try {draft=await smallJson(request);}
  catch {return json({error:'Invalid palette request.'},400);}
  if(!validPalette(draft?.theme) ||
     !(draft.revision===null || (typeof draft.revision==='string' && draft.revision.length<=160))){
    return json({error:'Expected all site colors and a palette revision.'},400);
  }
  try {
    const next=await writeTheme(normalizeTheme(draft.theme),draft.revision);
    revalidateTag(paletteTag,{expire:0});
    return json({...next,available:true,enabled:true});
  } catch(error) {
    if(error instanceof ThemeConflict){
      revalidateTag(paletteTag,{expire:0});
      return json({error:'The live palette changed. Reopen UI Studio to get the latest colors.'},409);
    }
    return json({error:'Could not publish the colors. Please try again.'},503);
  }
}
