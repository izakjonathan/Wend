import {unstable_cache} from 'next/cache';
import {defaults} from './theme.mjs';
import {canPublish,readTheme} from './theme-storage.mjs';

export const paletteTag='wordweave-site-palette-v1';
const readCached=unstable_cache(readTheme,[paletteTag],{tags:[paletteTag],revalidate:60});

export async function readPublishedTheme(){
  try {
    const local=process.env.VERCEL!=='1' && process.env.WORDWEAVE_LOCAL_THEME_FILE;
    const palette=local?await readTheme():await readCached();
    return {...palette,enabled:canPublish(),available:true};
  } catch {
    return {theme:defaults,revision:null,enabled:false,available:false};
  }
}
