import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inventory, filterCollection, completeDesign } from './collection.js';

const empty = { decos: {}, obstacles: {}, decos2: {}, obstacles2: {} };

test('Strange Stone cuenta como diseño independiente y conserva el ID de las exportaciones anteriores', () => {
  const filters = { kind: 'obstacles', village: 'home', year: '2012', theme: 'common' };
  const saved = { ...empty, obstacles: { 8000001: 3, 8000015: 2 } };
  const { items, owned, badges, extra } = inventory(saved, [
    { base: true, section: 'obstacles', ids: [8000015], es: 'Piedra', year: 2013 },
  ]);
  assert.equal(owned, 2);
  assert.deepEqual(extra, []);
  assert.deepEqual(badges, inventory(empty).badges);
  for (const query of ['Strange Stone', 'Piedra extraña', '8000015']) {
    const matches = filterCollection(items, { ...filters, query, status: 'owned' });
    assert.deepEqual(matches.map(item => [item.ids, item.count]), [[[8000015], 2]]);
  }
  assert.equal(items.find(item => item.ids.includes(8000001)).count, 3);
  const ordinary = inventory({ obstacles: { 8000001: 1 } });
  assert.equal(filterCollection(ordinary.items, { ...filters, query: 'Strange Stone', status: 'missing' }).length, 1);
});

test('las colecciones guardadas distinguen los 33 diseños de los siete grupos por aldea y año', () => {
  const groups = [
    ['home', 2012, [0, 5, 13]],
    ['home', 2012, [1, 2, 3, 11, 12, 14]],
    ['home', 2012, [6, 7, 10]],
    ['builder', 2017, [42, 44, 50, 51, 53, 60, 61, 62]],
    ['builder', 2023, [93, 94, 95, 96, 102]],
    ['builder', 2023, [91, 100]],
    ['builder', 2023, [97, 98, 99, 101]],
    ['builder', 2023, [106, 107]],
  ];
  const saved = { ...empty, obstacles: {}, obstacles2: {} };
  for (const [village, , offsets] of groups) {
    const counts = village === 'home' ? saved.obstacles : saved.obstacles2;
    for (const n of offsets) counts[8000000 + n] = 2;
  }
  const { items, owned, extra } = inventory(saved, [
    { base: true, section: 'obstacles2', ids: [8000093], year: 2017, es: 'Piedra' },
  ]);
  assert.equal(owned, 33);
  assert.deepEqual(extra, []);
  for (const [village, year, offsets] of groups) {
    const matches = filterCollection(items, { village, year, kind: 'obstacles', theme: 'common', status: 'owned' });
    const images = new Set();
    for (const n of offsets) {
      const id = 8000000 + n;
      assert.equal(matches.find(item => item.ids[0] === id)?.count, 2, String(id));
      images.add(readFileSync(new URL('../public/collection/' + id + '.webp', import.meta.url), 'base64'));
    }
    assert.equal(images.size, offsets.length);
  }
});

test('las piedras con IDs alternativos conservan sus cantidades sin duplicar el progreso', () => {
  const saved = { obstacles: { 8000011: 2, 8000024: 4, 8000025: 3, 8000016: 1 },
    obstacles2: { 8000043: 1, 8000054: 2, 8000093: 5 } };
  const { items, owned, extra } = inventory(saved);
  assert.equal(owned, 5);
  assert.deepEqual(extra, []);
  const counts = filterCollection(items, { status: 'owned' }).map(item => [item.ids[0], item.count]);
  assert.deepEqual(Object.fromEntries(counts), { 8000011: 6, 8000012: 3, 8000001: 1, 8000042: 3, 8000093: 5 });
  const missing = filterCollection(items, { status: 'missing', year: '2023', query: '8000096' });
  assert.equal(missing.length, 1);
});

test('el filtro de año cubre el catálogo completo y diferencia las dos aldeas', () => {
  const { items, years } = inventory({ ...empty, decos: { 18000208: 1 } });
  const byYear = years.flatMap(year => filterCollection(items, { year: String(year) }));
  assert.equal(byYear.length, items.length);
  for (const item of items) {
    assert.ok(Number.isInteger(item.year), item.en);
    assert.ok(item.year >= (item.section.endsWith('2') ? 2017 : 2012), item.en);
  }
  const find = (year, query) => filterCollection(items, { year, query }).map(i => i.ids[0]);
  assert.deepEqual(find('2026', 'Estatua de dragón eléctrico'), [18000208]);
  assert.deepEqual(find('2025', 'Festival Lantern'), [18000161]);
  assert.deepEqual(find('2018', 'Fireworks Stash'), [8000068]);
  assert.deepEqual(find('2019', 'Farol brillante'), [8000075]);
  assert.deepEqual(find('2020', 'Farol brillante'), [8000079]);
});

test('completa datos de variantes por ID y aldea sin reemplazar los revisados ni sumar piezas', () => {
  const design = { ids: [1, 2, 3], section: 'decos2', en: 'Torch', es: 'Torch' };
  const metadata = new Map([[1, { section: 'decos', year: 2012 }],
    [2, { section: 'decos2', year: 2023, es: 'Antorcha' }], [3, { section: 'decos2', year: 2017 }]]);
  assert.equal(completeDesign(design, metadata).year, 2017);
  assert.equal(completeDesign(design, metadata).es, 'Antorcha');
  const saved = { ...empty, decos: { 18000208: 2 } };
  const result = inventory(saved, [{ base: true, ids: [18000208], section: 'decos', year: 2021 }]);
  assert.equal(result.total, inventory(saved).total);
  assert.equal(result.owned, 1);
  assert.equal(result.badges[0].count, 1);
  const [dragon] = filterCollection(result.items, { year: '2026', status: 'owned' });
  assert.equal(dragon.count, 2);
  assert.equal(dragon.remote, undefined);
});

test('el catálogo sincronizado interpreta IDs guardados y actualiza años e insignias sin duplicados', () => {
  const saved = { ...empty, decos: { 18000252: 2 }, obstacles: { 8000141: 4 } };
  const before = inventory(saved);
  const deco = { ids: [18000252], section: 'decos', year: 2026, theme: 'event', en: 'Ice Stag', es: 'Ciervo de hielo' };
  const tree = { ids: [8000141], section: 'obstacles', year: 2027, theme: 'christmas', en: 'Tree', es: 'Árbol' };
  const after = inventory(saved, [deco, tree, deco, before.items[0]]);
  assert.equal(before.extra.length, 2);
  assert.deepEqual(after.extra, []);
  assert.equal(after.total, before.total + 2);
  assert.equal(after.owned, 2);
  assert.ok(after.years.includes(2027));
  assert.deepEqual(after.badges.map(b => b.count), [1, 1, 1]);
  assert.equal(filterCollection(after.items, { query: 'ciervo', status: 'owned' })[0].count, 2);
});

test('cada ficha tiene imagen local, dos nombres e identificadores únicos por aldea', () => {
  const ids = new Set();
  for (const item of inventory().items) {
    assert.ok(item.en && item.es);
    const file = new URL('../public/collection/' + item.ids[0] + '.webp', import.meta.url);
    assert.equal(readFileSync(file).toString('ascii', 8, 12), 'WEBP');
    for (const id of item.ids) {
      const key = item.section + '/' + id;
      assert.ok(!ids.has(key), key);
      ids.add(key);
    }
  }
});
test('una lista ausente no genera faltantes, una lista vacía sí', () => {
  const { items, total } = inventory({ obstacles: {} });
  assert.equal(inventory().total, 0);
  assert.ok(total > 0 && total < items.length);
  assert.equal(filterCollection(items, { status: 'missing' }).length, total);
  assert.equal(filterCollection(items, { status: 'missing', village: 'builder' }).length, 0);
});
test('suma variantes, separa aldeas y permite combinar texto, año, estado, tipo y evento', () => {
  const { items, owned, extra } = inventory({ ...empty, decos: { 18000001: 2, 18000232: 1, 18999999: 3 },
    obstacles: { 8000137: 4 }, decos2: { 18000038: 5 } });
  assert.equal(owned, 3);
  assert.equal(extra[0].id, '18999999');
  assert.equal(filterCollection(items, { query: 'Antorcha', village: 'home' })[0].count, 3);
  assert.equal(filterCollection(items, { query: 'torch', village: 'builder' })[0].count, 5);
  assert.deepEqual(filterCollection(items, { query: 'arbol', year: '2025', kind: 'obstacles',
    theme: 'christmas', status: 'owned' }).map(i => i.count), [4]);
});
test('reconoce las tres piezas de 2026 en colecciones guardadas y oculta restos de batalla', () => {
  const saved = { ...empty, decos: { 18000241: 1, 18000251: 1 },
    obstacles: { 8000009: 53, 8000114: 27, 8000140: 4 } };
  const { items, owned, badges, extra } = inventory(saved);
  assert.equal(owned, 3);
  assert.deepEqual(extra, []);
  assert.deepEqual(badges.map(b => b.count), [2, 2, 1]);
  const pieces = filterCollection(items, { year: '2026', status: 'owned', village: 'home' });
  assert.deepEqual(Object.fromEntries(pieces.map(item => [item.en, item.count])),
    { 'Shield Banner': 1, 'Super Dragon Skull': 1, '2026 Clashmas Tree': 4 });
  const previousTrees = items.filter(i => i.theme === 'christmas' && i.kind === 'obstacles' && i.year < 2026);
  for (const item of previousTrees.slice(0, 9)) saved.obstacles[item.ids[0]] = 1;
  const previousDecos = items.filter(i => i.section === 'decos' && !saved.decos[i.ids[0]]);
  for (const item of previousDecos.slice(0, 48)) saved.decos[item.ids[0]] = 1;
  assert.deepEqual(inventory(saved).badges.map(b => b.count >= b.target), [true, false, true]);
  for (const item of previousDecos.slice(48, 98)) saved.decos[item.ids[0]] = 1;
  assert.deepEqual(inventory(saved).badges.map(b => b.count >= b.target), [true, true, true]);
});
test('las insignias cuentan diseños distintos y solo árboles navideños para la de Navidad', () => {
  const all = inventory(empty).items;
  const decos = all.filter(i => i.section === 'decos').slice(0, 100);
  const trees = all.filter(i => i.section === 'obstacles' && i.theme === 'christmas');
  const copies = rows => Object.fromEntries(rows.map(i => [i.ids[0], 100]));
  const badges = (n, m) => inventory({ decos: copies(decos.slice(0,n)), obstacles: copies(trees.slice(0,m)) })
    .badges.map(b => b.count >= b.target);
  assert.deepEqual(badges(49,9), [false,false,false]);
  assert.deepEqual(badges(50,10), [true,false,true]);
  assert.deepEqual(badges(100,10), [true,true,true]);
});
