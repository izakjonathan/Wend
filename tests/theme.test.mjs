import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {colorGroups,defaults,normalizeTheme,contrast,lowContrast} from '../lib/theme.mjs';

test('UI Studio covers exactly the default CSS colors',()=>{
  const css = readFileSync(new URL('../app/style.css',import.meta.url),'utf8');
  const cssColors = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(([,id,hex])=>[id,hex]));
  assert.deepEqual(cssColors, defaults);
  assert.equal(Object.keys(defaults).length,colorGroups.flatMap(([,fields])=>fields).length);
});
test('stored palette accepts only known six-digit hex colors',()=>{
  assert.deepEqual(normalizeTheme(null), defaults);
  assert.deepEqual(normalizeTheme({bg:'#ABCDEF',ink:'url(junk)',accent:'#123',evil:'#000000'}), {...defaults,bg:'#abcdef'});
});
test('contrast warning differentiates readable and low-contrast pairs',()=>{
  assert.equal(contrast('#ffffff','#000000'),21);
  assert.equal(contrast('#123456','#123456'),1);
  assert.deepEqual(lowContrast(defaults),[]);
  assert.ok(lowContrast({...defaults,ink:defaults.bg}).includes('Main text'));
});

test('publish validation allows only a complete known palette of hex colors',async()=>{
  const {validPalette,themeProperties}=await import('../lib/theme.mjs');
  assert.equal(validPalette({...defaults}),true);
  assert.equal(validPalette({bg:'#ffffff'}),false);
  assert.equal(validPalette({...defaults,unknown:'#ffffff'}),false);
  assert.equal(validPalette({...defaults,bg:'red;display:none'}),false);
  assert.equal(themeProperties({...defaults,bg:'#101010'}).colorScheme,'dark');
  assert.equal(themeProperties({...defaults,bg:'red;display:none'})['--bg'],defaults.bg);
});
