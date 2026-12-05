export const THEME_KEY = 'wordweave-theme-v1';
export const colorGroups = [
  ['Site', [
    ['bg','Page & panel background','#f6f1e7'],
    ['ink','Main text & board letters','#221a32'],
    ['muted','Secondary text','#62596b'],
    ['accent','Accent, links & primary buttons','#5737a0'],
    ['on-accent','Primary button text','#fff8ee'],
    ['accent-hover','Primary button hover','#43247e'],
    ['rule','Dividers & control borders','#cec3d4'],
    ['hover','Menu & tool hover','#ece0f1'],
    ['focus','Keyboard focus ring','#5737a0'],
    ['scrim','Popup backdrop tint','#241936'],
  ]],
  ['Board & clues', [
    ['tile','Open tiles','#fcf7ed'],
    ['tile-hover','Open tile hover','#eee3f7'],
    ['grid','Grid lines','#cec3d4'],
    ['outline','Board outline','#332548'],
    ['wall','Blocked tiles','#332548'],
    ['wall-grid','Blocked tile dividers','#554364'],
    ['clue','Empty word markers','#e9e1d9'],
    ['trace','Active path','#d7cafa'],
    ['invalid','Invalid path','#ffcbc1'],
    ['result','Solved result background','#dceacb'],
  ]],
  ['Found words', [
    ['word-1','Word 1','#dbe4ff'],['word-2','Word 2','#ffdea0'],
    ['word-3','Word 3','#f9dced'],['word-4','Word 4','#c6efd9'],
    ['word-5','Word 5','#ffdcd4'],['word-6','Word 6','#e8dfff'],
    ['word-7','Word 7','#ceeff3'],
  ]],
];
export const defaults = Object.freeze(Object.fromEntries(colorGroups.flatMap(([,group]) =>
  group.map(([id,,color])=>[id,color])
)));
export const isHex = value => typeof value==='string' && /^#[a-f\d]{6}$/i.test(value);

export function normalizeTheme(saved) {
  return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[
    k, isHex(saved?.[k]) ? saved[k].toLowerCase() : v,
  ]));
}
export function contrast(a,b) {
  if(!isHex(a)||!isHex(b)) return 0;
  const lightness=value=>{
    const [r,g,b]=value.substring(1).match(/../g).map(hex=>{
      const c=parseInt(hex,16)/255;
      return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  };
  const x=lightness(a),y=lightness(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function lowContrast(theme) {
  const combos=[
    ['Main text','ink','bg'],['Secondary text','muted','bg'],
    ['Links','accent','bg'],['Button text','on-accent','accent'],
    ['Board letters','ink','tile'],['Active path letters','ink','trace'],
    ['Invalid path letters','ink','invalid'],['Result text','ink','result'],
    ...Array.from({length:7},(_,i)=>['Found word '+(i+1),'ink','word-'+(i+1)]),
  ];
  return combos.filter(([,a,b])=>contrast(theme[a],theme[b])<4.5).map(([label])=>label);
}

// Publishing requires a full known palette, never arbitrary CSS or partial patches.
export function validPalette(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === Object.keys(defaults).length &&
    Object.keys(defaults).every(key=>Object.hasOwn(value,key) && isHex(value[key]));
}

export function themeProperties(palette) {
  const theme=normalizeTheme(palette);
  return {
    ...Object.fromEntries(Object.entries(theme).map(([id,color])=>['--'+id,color])),
    colorScheme:contrast('#ffffff',theme.bg)>contrast('#000000',theme.bg)?'dark':'light',
  };
}
