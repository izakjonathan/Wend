import {EVERYDAY_WORDS} from './everyday-words.mjs';
import {FAMILIAR_WORDS} from './familiar-words.mjs';

export const CURRENT_VERSION=4;
export const SIZE = 8;
const bank = `
ACORN AMBER ANKLE APPLE BEACH BIRCH BLOOM BREAD BRICK BRUSH CHAIR CHALK CHESS CLOUD COAST CORAL CRANE CREEK CROWN DAISY DELTA DUNES EAGLE EARTH EMBER FABLE FLAME FLINT FLOCK FLOUR FLUTE FROST GLASS GLOVE GRAIN GRAPE GROVE HAVEN HONEY IVORY LEMON LILAC MAPLE MELON MOSSY MURAL OASIS OLIVE OTTER PEACH PEARL PIANO PINEY PLAZA PLUME QUAIL REEDS RIVER ROBIN SCARF SHADE SHELL SHORE SLATE SMOKE SNOWY SOLAR SPARK SPOON SPRIG STONE STORK STORM SUGAR THYME TIGER TOAST TRACE TRAIL TULIP UNCLE VIOLA WALTZ WHALE WHEAT WISPY ZEBRA
ANCHOR APRICOT AUTUMN BAMBOO BANANA BEACON BEETLE BREEZE BUTTON CACTUS CANVAS CARROT CASTLE CHERRY CINDER CLOVER COPPER CRADLE CROCUS DAGGER DAHLIA DESERT FALCON FIDDLE FOREST FOSSIL GALAXY GARDEN GARLIC GINGER GRANDE HARBOR HAZELNUT HORIZON IGLOOS JACKET JUNGLE KETTLE LAGOON LANTERN LAVENDER LICHEN LIZARD MAGNET MARBLE MARINA MEADOW METEOR MINTED MOSAIC NAPKIN NATURE NECTAR NETTLE NOODLE NUGGET ORANGE ORCHID OSPREY OYSTER PALACE PALLET PEBBLE PENCIL PEPPER PLANET PLASMA POETRY POPLAR PUMICE QUARTZ RABBIT RADISH RAFFLE RIBBON ROCKET SADDLE SALMON SALTED SATURN SHADOW SHOVEL SIGNAL SILVER SKETCH SORREL SPIRAL SPRING SPRUCE STREAM SUMMER TEMPLE THRUSH THUNDER TIMBER TOMATO TUNDRA TURTLE VELVET VIOLET WALNUT WILLOW WINTER WRENCH YARROW ZEPHYR
ALBATROSS ALPENGLOW AMETHYST ANTELOPE AQUAMARINE ARTICHOKE ASPARAGUS AVALANCHE BACKGAMMON BADMINTON BARNACLES BLACKBERRY BLACKSMITH BLUEBERRY BOARDWALK BRAINSTORM BREADFRUIT BUTTERCUP BUTTERMILK BUTTERFLY CANDLESTICK CANTALOUPE CARAMEL CARDAMOM CAROUSEL CATERPILLAR CELLOPHANE CHARCOAL CHESTNUT CHICKADEE CHOCOLATE CHRYSALIS CINNAMON CLOUDBURST COBBLESTONE COCOANUT COFFEEMAKER COMPASS CONEFLOWER CONSTELLATE CORIANDER CORNFLOWER COTTONGRASS CROCODILE CROSSWORDS CUCUMBER CUTTLEFISH DANDELION DRAGONFLY DRIFTWOOD EDELWEISS ELDERBERRY EUCALYPTUS EVERGREEN FEATHER FIRECRACKER FIREPLACE FIREFLIES FIREWEED FISHERMAN FLAMINGO FLOODLIGHT FOGHORN FORGETMENOT FRACTALS GAZELLE GERANIUM GINGERBREAD GLOWWORMS GOLDFINCH GOLDFISH GOOSEBERRY GRAPEFRUIT GRASSHOPPER GREENHOUSE GREYHOUND HARMONICA HAWTHORN HEDGEHOG HELICOPTER HIBISCUS HICKORY HONEYSUCKLE HUMMINGBIRD HURRICANE ICEBREAKER JACKFRUIT JASMINE JELLYFISH KALEIDOSCOPE KINGFISHER LADYBIRD LADYBUG LAKESHORE LANDSCAPE LEMONWOOD LIGHTHOUSE LIMESTONE LIONFISH LOBSTER MACADAMIA MAGNOLIA MANDARIN MANDOLIN MANGROVE MARIGOLD MARSHMALLOW MARZIPAN MARMALADE MAYFLOWER MEADOWLARK METEORITE MIDSUMMER MILKWEED MISTLETOE MONARCH MOONFLOWER MOONLIGHT MOONSTONE MORNINGGLORY MOUNTAIN MULBERRY MUSHROOM NARCISSUS NIGHTFALL NIGHTINGALE NUTCRACKER OAKWOOD OCTAGON OCTOPUS OLIVEWOOD OREGANO ORIGAMI PAINTBRUSH PAPRIKA PARAKEET PARSNIP PEACOCK PELICAN PEPPERCORN PEPPERMINT PERSIMMON PINEAPPLE PINECONE PISTACHIO PLATYPUS PLUMERIA POMEGRANATE POPCORN PORCUPINE PORTOBELLO PRIMROSE PUMPKIN QUICKSILVER RAINBOW RAINDROP RAINFOREST RAINSTORM RASPBERRY RHODODENDRON ROADMAPPER ROSEMARY ROOTSTOCK ROSEWOOD SANDCASTLE SANDPIPER SANDSTONE SCARECROW SCORPION SEAGRASS SEAHORSE SEASHELL SEAWEED SERPENT SHAMROCK SILHOUETTE SILVERFISH SKYLIGHT SNOWDROP SNOWFLAKE SNOWSTORM SOAPBUBBLE SONGTHRUSH SPEARMINT SPIDERWEB SPINNAKER STARFISH STARLIGHT STEAMBOAT STONECROP STRAWBERRY STREAMBED SUNFLOWER SUNLIGHT SUNSHINE SWALLOW SWORDFISH TAMARIND TANGERINE TELESCOPE TERRACOTTA THIMBLE THISTLE THUNDERBOLT THYMELEAF TIDEWATER TOADSTOOL TORTOISE TOURMALINE TRAMPOLINE TREETOPS TUMBLEWEED UMBRELLA VANILLA VERMILION VINEYARD VOLCANO WATERFALL WATERLILY WATERMELON WATERWHEEL WATERCRESS WEATHERBIRD WHEATFIELD WHIRLPOOL WILDFLOWER WILLOWHERB WINDBREAKER WINDCHIME WINDMILL WISTERIA WOODLAND WOODPECKER WOODWIND XYLOPHONE
`;
export const WORDS = [...new Set(bank.trim().split(/\s+/).filter(w => w.length >= 5 && w.length <= 11))];
export const NEIGHBORS = Array.from({length:64}, (_,i) => [
  i >= 8 ? i-8 : -1, i < 56 ? i+8 : -1, i%8 ? i-1 : -1, i%8<7 ? i+1 : -1
].filter(n => n >= 0));
function trie(bank){
  const root=new Map();
  for(const word of bank){
    let node=root;
    for(const c of word){
      if(!node.has(c))node.set(c,new Map());
      node=node.get(c);
    }
    node.word=word;
  }
  return root;
}
const familiarRoot=trie(new Set([...WORDS,...EVERYDAY_WORDS,...FAMILIAR_WORDS]));
const roots={
  1:trie(WORDS),
  2:trie(new Set([...WORDS,...EVERYDAY_WORDS])),
  3:familiarRoot,
  4:familiarRoot,
};
function rng(seed) {
  let t = seed >>> 0;
  return n => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ t >>> 15, t | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) % n;
  };
}
export function solutionCount(cells,lengths,version=1) {
  const root=roots[version];
  const wants = Array(12).fill(0);
  lengths.forEach(len => wants[len]++);
  const byCell = cells.map(() => []);
  const bits = cells.map((_,i) => 1n << BigInt(i));
  let all = 0n;
  const walk = (i,node,path,mask) => {
    const next = node.get(cells[i]);
    if (!next) return;
    path.push(i); mask |= bits[i];
    if (next.word && wants[path.length]) {
      const row = { mask, length:path.length };
      for (const at of path) byCell[at].push(row);
    }
    for (const j of NEIGHBORS[i]) if (!(mask & bits[j])) walk(j,next,path,mask);
    path.pop();
  };
  cells.forEach((v,i) => {if (v) {all |= bits[i]; walk(i,root,[],0n);}});
  const find = remaining => {
    if (!remaining) return wants.some(Boolean) ? 0 : 1;
    let best;
    for (let i=0;i<64;i++) if (remaining & bits[i]) {
      const options = byCell[i].filter(s => wants[s.length] && (s.mask & remaining) === s.mask);
      if (!options.length) return 0;
      if (!best || options.length < best.length) best=options;
      if (best.length===1) break;
    }
    let count = 0;
    for (const {mask,length} of best) {
      wants[length]--;
      count += find(remaining ^ mask);
      wants[length]++;
      if (count >= 2) return 2;
    }
    return count;
  };
  return find(all);
}
const groups=Object.fromEntries([[1,WORDS],[2,EVERYDAY_WORDS],[3,FAMILIAR_WORDS],[4,FAMILIAR_WORDS]].map(([v,words])=>
  [v,Array.from({length:12},(_,len)=>words.filter(w=>w.length===len))]));
const lengthMixes=[
  [4,5,7,7,8,8,9],
  [4,5,6,7,7,9,10],
  [4,4,7,7,8,9,10],
  [4,5,5,7,8,9,10],
  [4,6,7,7,8,9,10],
  [5,5,7,7,8,8,9],
  [4,5,7,7,8,9,10],
];
const distinctMixes=[
  [3,4,5,6,7,8,9],
  [3,4,5,6,8,9,10],
  [3,4,5,7,8,9,11],
  [3,4,6,7,8,9,10],
  [3,4,5,7,8,10,11],
  [3,5,6,7,8,9,10],
  [3,5,6,7,9,10,11],
  [3,6,7,8,9,10],
  [3,5,7,8,9,10],
  [3,4,6,8,10,11],
  [3,5,6,8,9,11],
  [3,4,7,8,9,11],
];
const variedMixes=[
  ...distinctMixes,
  [4,5,6,7,8,9],
  [4,5,6,7,8,10],
  [4,5,6,8,9,10],
  [4,5,7,8,9,11],
  [4,6,7,8,9,10],
  [4,5,6,7,8,9,10],
  [4,5,6,7,8,9,11],
  [4,5,6,7,8,10,11],
  [5,6,7,8,9,10],
  [5,6,7,8,9,11],
  [5,6,7,8,10,11],
  [5,6,7,8,9,10,11],
];
export function generate(seed,version=1) {
  if(!groups[version])throw new Error('Unsupported puzzle version.');

  const random = rng(seed);
  for (let attempt=0;attempt<256;attempt++) {
    let path=Array.from({length:64},(_,i)=> i%16<8 ? i : i-i%8+7-i%8);
    for(let i=0;i<340;i++) {
      if(random(2)) path.reverse();
      const p=path.indexOf(NEIGHBORS[path[0]][random(NEIGHBORS[path[0]].length)]);
      if(p>1) path=path.slice(0,p).reverse().concat(path.slice(p));
    }
    const legacyCount=version===1 ? 5+random(3) : 0;
    const mixes=version===2 ? lengthMixes : version===3 ? distinctMixes : variedMixes;
    const lengths = version===1
      ? Array.from({length:legacyCount},()=>11-random(legacyCount===5?4:6))
      : [...mixes[random(mixes.length)]];
    if(version!==1)for(let i=lengths.length-1;i>0;i--){
      const j=random(i+1);
      [lengths[i],lengths[j]]=[lengths[j],lengths[i]];
    }
    const count=lengths.length;
    const total = lengths.reduce((n,x)=>n+x,0);
    if(total<(version>=3?42:47) || total>57) continue;
    const gaps = Array(count+1).fill(0);
    for(let i=total;i<64;i++) gaps[random(gaps.length)]++;
    let offset=gaps[0];
    const cells=Array(64).fill(null), entries=[], taken=new Set();
    lengths.forEach((len,i)=>{
      const options=groups[version][len].filter(w=>!taken.has(w));
      const word=options[random(options.length)];
      const trace=path.slice(offset,offset+len);
      trace.forEach((tile,j)=>{cells[tile]=word[j];});
      taken.add(word); entries.push({word,trace}); offset+=len+gaps[i+1];
    });
    if(solutionCount(cells,lengths,version)===1) {
      entries.sort((a,b)=>a.word.length-b.word.length);
      return {cells,entries,seed:seed>>>0,version};
    }
  }
  throw new Error('No unique board for seed');
}
export function matching(puzzle,trace,found=[]) {
  return puzzle.entries.findIndex(({trace:p},i) => !found.includes(i) &&
    p.length===trace.length && (p.every((n,j)=>trace[j]===n) ||
      p.every((n,j)=>trace[j]===p[p.length-1-j] && puzzle.cells[n]===puzzle.cells[trace[j]])));
}
export function addTile(puzzle,trace,cell,found=[]) {
  if(!puzzle.cells[cell] || found.some(i=>puzzle.entries[i].trace.includes(cell))) return trace;
  if(trace.includes(cell)) return trace.slice(0,trace.indexOf(cell)+1);
  if(!trace.length || NEIGHBORS[trace.at(-1)].includes(cell)) return [...trace,cell];
  return trace;
}
export function hint(puzzle,trace,found=[]) {
  const candidates=puzzle.entries.filter((_,i)=>!found.includes(i)).map(e=>e.trace);
  if(!candidates.length) return [];
  for(let n=trace.length;n>0;n--) {
    const prefix=trace.slice(0,n);
    const match=candidates.find(p=>prefix.every((cell,i)=>p[i]===cell));
    if(match) return n===trace.length ? match.slice(0,n+1) : prefix;
  }
  return [candidates[0][0]];
}
