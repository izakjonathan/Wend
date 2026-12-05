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
        <summary className="quiet">How to play</summary>
        <div className="rules">
          <h2>One grid. No spare letters.</h2>
          <ol><li>Find the hidden words. The slots show each word’s length.</li><li>Drag or tap letters to trace a word. Go up, down, left or right, never diagonally.</li><li>Go around the dark blocks. Every letter belongs to exactly one answer.</li></ol>
          <p><strong>Keyboard:</strong> Tab to the board. Move with arrows, add or submit with Enter or Space, and use Backspace to shorten the trace or Esc to clear it.</p>
        </div>
      </details>
    </div></header>
    <main id="game" tabIndex={-1}>
      <div className="kicker"><span className="light"/> UNLIMITED PUZZLES</div>
      <div className="intro"><h1>Wordweave <em>8×8</em></h1><p>Find the words. Fill the board.</p></div>
      <Game initialPuzzle={initialPuzzle}/>
    </main>
    <footer>WORDWEAVE <span>01 / THE WORD GRID</span></footer>
  </>;
}
