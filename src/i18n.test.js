import assert from 'node:assert/strict';
import test from 'node:test';
import english from './en.js';
import { formatNumber, getLanguage, locale, readLanguage, setLanguage, subscribeLanguage, t } from './i18n.js';
import { schedule } from './schedule.js';
import { asCsv, starSheet } from './starSheet.js';

test('language changes persist, notify the UI and fall back to Spanish', (context) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const saved = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
  });
  const changes = [];
  const unsubscribe = subscribeLanguage(() => changes.push(getLanguage()));
  context.after(() => {
    unsubscribe();
    setLanguage('es');
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  assert.equal(readLanguage(), 'es');
  setLanguage('en');
  assert.equal(readLanguage(), 'en');
  assert.equal(locale, 'en-US');
  assert.equal(formatNumber(12345.5), '12,345.5');
  assert.equal(t('Mi aldea'), 'My village');
  setLanguage('fr');
  assert.deepEqual(changes, ['en']);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
  setLanguage('es');
  assert.equal(t('Mi aldea'), 'Mi aldea');
  assert.equal(locale, 'es-AR');
  assert.equal(formatNumber(6.5), '6,5');
  assert.equal(readLanguage(), 'es');
});

test('English keeps placeholders, user input, timer types and CSV data intact', (context) => {
  context.after(() => setLanguage('es'));
  setLanguage('en');
  for (const [key, value] of Object.entries(english)) {
    assert.equal(key.split('{}').length, value.split('{}').length, key);
    assert.ok(value.trim(), key);
  }
  assert.equal(t('¿Eliminar la base «{}»?', 'Guerra {} $&'), 'Delete base “Guerra {} $&”?');
  assert.equal(t('No encontramos ese tag.'), 'Tag not found.');
  assert.equal(t('Edificio #678'), 'Building #678');
  assert.equal(t('  Mi clan nuevo  '), '  Mi clan nuevo  ');
  assert.equal(t(' · Ronda {}', 4), ' · Round 4');
  const alert = { name: 'Guerra', due: 2000, kind: 'Constructor' };
  assert.deepEqual(schedule([alert], 1000).builders, [alert]);
  const { entries } = starSheet([{ name: 'Guerra', tag: '#P0' }], []);
  const csv = asCsv(entries, [], entries);
  assert.match(csv, /"Player";"Tag";"Stars"/);
  assert.match(csv, /"Guerra";"#P0";"0";"0";"In the clan";"Yes"/);
});
