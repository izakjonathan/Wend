import {GeistSans} from 'geist/font/sans';
import './style.css';

export const metadata = {
  title: 'Wordweave · 8×8 Word Puzzle',
  description: 'Trace hidden words around the blocks and use every letter. Play unlimited 8×8 puzzles for free.',
  appleWebApp: {capable:true, title:'Wordweave', statusBarStyle:'default'},
};
export const viewport = {themeColor:'#f6f1e7',viewportFit:'cover'};

export default function Layout({children}) {
  const licensedFont = process.env.WORDWEAVE_WEBFONT_KEY ? " agilera-enabled" : "";
  return <html lang="en" className={GeistSans.variable + licensedFont}><body>{children}</body></html>;
}
