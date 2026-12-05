import Link from 'next/link';
import Game from './game';
import Settings from './settings';
import {generate} from '../../../lib/puzzle.mjs';

const initialPuzzle = generate(20261205);

export default function Page(){
  return <>
    <a className="skip" href="#game">Skip to puzzle</a>
    <header className="top"><div className="top-inner">
      <Link className="logo" href="/unlimited/8x8"><span className="mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V4h8v8h8V4M4 12h8v8h8"/></svg>
      </span> wordweave<span className="dot">.</span></Link>
      <Settings/>
    </div></header>
    <main id="game" tabIndex={-1} aria-label="8 by 8 puzzle">
      <Game initialPuzzle={initialPuzzle}/>
    </main>
  </>;
}
