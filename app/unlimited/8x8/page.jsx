import Link from 'next/link';
import Game from './game';
import Settings from './settings';
import {connection} from 'next/server';
import {cache} from 'react';
import {readPublishedTheme} from '../../../lib/published-theme';
import {themeProperties} from '../../../lib/theme.mjs';
import {CURRENT_VERSION,generate} from '../../../lib/puzzle.mjs';

const initialPuzzle = generate(20261213,CURRENT_VERSION);

const palette=cache(async()=>{
  await connection();
  return readPublishedTheme();
});

export async function generateViewport(){
  const {theme}=await palette();
  return {themeColor:theme.bg,viewportFit:'cover'};
}

export default async function Page(){
  const initialTheme=await palette();
  const css=Object.entries(themeProperties(initialTheme.theme)).map(([key,value])=>
    (key==='colorScheme'?'color-scheme':key)+':'+value
  ).join(';');
  return <>
    <style>{'html:root{'+css+'}'}</style>
    <a className="skip" href="#game">Skip to puzzle</a>
    <header className="top"><div className="top-inner">
      <Link className="logo" href="/unlimited/8x8">wordweave<span className="dot">.</span></Link>
      <Settings initialTheme={initialTheme}/>
    </div></header>
    <main id="game" tabIndex={-1} aria-label="8 by 8 puzzle">
      <Game initialPuzzle={initialPuzzle}/>
    </main>
  </>;
}
