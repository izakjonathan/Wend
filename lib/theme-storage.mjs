import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {BlobAccessError,BlobPreconditionFailedError,get,put} from '@vercel/blob';
import {defaults,normalizeTheme,validPalette} from './theme.mjs';

const path='site-palette.json';
const empty=()=>({theme:defaults,revision:null});

function localFile(){
  return process.env.VERCEL!=='1' ? process.env.WORDWEAVE_LOCAL_THEME_FILE : undefined;
}
export function canPublish(){
  return Boolean((localFile()||process.env.BLOB_READ_WRITE_TOKEN) &&
    /^[a-f0-9]{64}$/.test(process.env.WORDWEAVE_PUBLISH_HASH||''));
}
export function validCode(code) {
  if(typeof code!=='string'||code.length>128||!canPublish())return false;
  const digest=createHash('sha256').update(code).digest();
  return timingSafeEqual(digest,Buffer.from(process.env.WORDWEAVE_PUBLISH_HASH,'hex'));
}
function paletteRecord(data,revision) {
  if(!validPalette(data)||typeof revision!=='string'||!revision)throw new Error('Stored palette is invalid.');
  return {theme:normalizeTheme(data),revision};
}
export async function readTheme(){
  const file=localFile();
  if(file) {
    try {
      const row=JSON.parse(await readFile(file,'utf8'));
      return paletteRecord(row.theme,row.revision);
    } catch (error) {
      if(error.code==='ENOENT')return empty();
      throw error;
    }
  }
  if(!process.env.BLOB_READ_WRITE_TOKEN)return empty();
  const result=await get(path,{access:'private',useCache:false,abortSignal:AbortSignal.timeout(4500)});
  if(!result)return empty();
  if(result.statusCode!==200)throw new Error('Theme storage returned an unexpected status.');
  return paletteRecord(await new Response(result.stream).json(),result.blob.etag);
}
export class ThemeConflict extends Error {}
let localQueue=Promise.resolve();
export async function writeTheme(theme,revision){
  const file=localFile();
  if(file){
    const job=localQueue.then(async()=>{
      if((await readTheme()).revision!==revision)throw new ThemeConflict();
      const row={theme,revision:randomUUID()};
      const tmp=file+'.'+row.revision;
      await writeFile(tmp,JSON.stringify(row),{mode:0o600});
      await rename(tmp,file);
      return row;
    });
    localQueue=job.catch(()=>{});
    return job;
  }
  const current=await readTheme();
  if(current.revision!==revision)throw new ThemeConflict();
  try {
    const blob=await put(path,JSON.stringify(theme),{
      access:'private',contentType:'application/json',addRandomSuffix:false,
      ...(current.revision===null?{allowOverwrite:false}:{ifMatch:current.revision}),
      abortSignal:AbortSignal.timeout(6000),
    });
    return {theme,revision:blob.etag};
  } catch(error) {
    if(error instanceof BlobPreconditionFailedError ||
       (current.revision===null && (await readTheme()).revision!==null && !(error instanceof BlobAccessError))){
      throw new ThemeConflict();
    }
    throw error;
  }
}
