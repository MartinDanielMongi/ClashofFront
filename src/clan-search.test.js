import test from 'node:test';
import assert from 'node:assert/strict';
import { lookupType, mergeClans } from './clan-search.js';

test('distingue nombres, tags y textos ambiguos sin prefijo', () => {
  assert.equal(lookupType('  Dark Elf '), 'name');
  assert.equal(lookupType('守护者'), 'name');
  assert.equal(lookupType(' #2pp '), 'tag');
  assert.equal(lookupType('2pp'), 'either');
  assert.equal(lookupType('PUG'), 'either');
});

test('conserva clanes homónimos, evita duplicados y prioriza coincidencias exactas y niveles', () => {
  const previous = [
    { name: 'Dark Elf II', tag: '#YYY', clanLevel: 35 },
    { name: 'DARK ELF', tag: '#PPP', clanLevel: 7 },
  ];
  const page = [
    { name: 'Dark Elf', tag: '#QQQ', clanLevel: 16 },
    { name: 'Dark Elf', tag: '#PPP', clanLevel: 8 },
  ];
  const result = mergeClans(previous, page, 'Dark Elf');
  assert.deepEqual(result.map(c => c.tag), ['#QQQ', '#PPP', '#YYY']);
  assert.deepEqual(result.map(c => c.exact), [true, true, false]);
  assert.equal(result[1].clanLevel, 8);
});
