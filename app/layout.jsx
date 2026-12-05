import './style.css';

export const metadata = {
  title: 'Wordweave · 8×8 Word Puzzle',
  description: 'Trace hidden words around the blocks and use every letter. Play unlimited 8×8 puzzles for free.',
  icons: {icon:'/icon.svg'},
};
export const viewport = {themeColor:'#f6f1e7'};

export default function Layout({children}) {
  return <html lang="en"><body>{children}</body></html>;
}
