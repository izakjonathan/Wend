import Link from 'next/link';
import Game from './game';
import Settings from './settings';
import {generate} from '../../../lib/puzzle.mjs';

const initialPuzzle = generate(20261205);

export default function Page(){
  return <>
    <a className="skip" href="#game">Skip to puzzle</a>
    <header className="top"><div className="top-inner">
      <Link className="logo" href="/unlimited/8x8">wordweave<span className="dot">.</span></Link>
      <Settings/>
    </div></header>
    <main id="game" tabIndex={-1} aria-label="8 by 8 puzzle">
      <Game initialPuzzle={initialPuzzle}/>
    </main>
  </>;
}
