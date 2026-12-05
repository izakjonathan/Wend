import Link from 'next/link';
import Game from './game';
import {generate} from '../../../lib/puzzle.mjs';

const initialPuzzle = generate(20261205);

export default function Page(){
  return <>
    <a className="skip" href="#game">Skip to puzzle</a>
    <header className="top"><div className="top-inner">
      <Link className="logo" href="/unlimited/8x8"><span className="mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V4h8v8h8V4M4 12h8v8h8"/></svg>
      </span> wordweave<span className="dot">.</span></Link>
      <details className="help">
        <summary className="quiet">Rules</summary>
        <div className="rules">
          <h2>One grid. No spare letters.</h2>
          <ol><li>Find the hidden words. The slots show each word’s length.</li><li>Drag or tap letters to trace a word. Go up, down, left or right, never diagonally.</li><li>Go around the dark blocks. Every letter belongs to exactly one answer.</li></ol>
          <p><strong>Keyboard:</strong> Tab to the board. Move with arrows, add or submit with Enter or Space, and use Backspace to shorten the trace or Esc to clear it.</p>
        </div>
      </details>
    </div></header>
    <main id="game" tabIndex={-1} aria-label="8 by 8 puzzle">
      <Game initialPuzzle={initialPuzzle}/>
    </main>
  </>;
}
