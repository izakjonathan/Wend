export default function manifest() {
  return {
    id: '/unlimited/8x8',
    name: 'Wordweave 8×8',
    short_name: 'Wordweave',
    description: 'Unlimited 8×8 word-path puzzles.',
    start_url: '/unlimited/8x8',
    scope: '/',
    display: 'standalone',
    background_color: '#f6f1e7',
    theme_color: '#f6f1e7',
    icons: [{src:'/icon.svg?v=2', sizes:'any', type:'image/svg+xml'}],
  };
}
