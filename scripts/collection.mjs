// Ejecutar manualmente con node scripts/collection.mjs. La app no consulta GitHub.
import { mkdir, writeFile } from 'node:fs/promises';

const revision = '996a639ec887560bead815f76bc3942d1c931930';
const root = 'https://raw.githubusercontent.com/ClashKingInc/ClashKingAssets/' + revision + '/assets/';
const output = new URL('../public/collection/', import.meta.url);
async function read(path) {
  const response = await fetch(new URL(path, root), { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw Error(path + ' ' + response.status);
  return response;
}
const [decos, obstacles, es] = await Promise.all(
  ['static_data/decorations.json', 'static_data/obstacles.json', 'translations/ES.json']
    .map(async path => (await read(path)).json()),
);

// El año del identificador interno a veces es el del desarrollo, no el del
// lanzamiento. Cruzar por ID y aldea, nunca por el nombre traducido.
const tracker = await (await read('https://clashtools.link/decotracker/api/items')).json();
const releases = new Map();
for (const row of tracker) {
  const match = /^sprites\/((?:18|8)\d{6})\.webp(?:\?|$)/.exec(row.image);
  if (!match || !['home', 'builder'].includes(row.village) ||
      !['decoration', 'obstacle'].includes(row.kind) || !Number.isInteger(row.year)) continue;
  const section = (row.kind === 'decoration' ? 'decos' : 'obstacles') + (row.village === 'builder' ? '2' : '');
  if (row.year < (row.village === 'builder' ? 2017 : 2012) || row.year > new Date().getUTCFullYear()) continue;
  releases.set(section + ':' + match[1], row.year);
}

// Los obstáculos naturales no aparecen en static_data. Agrupar variantes visuales
// según VillageType y TID de obstacles/game/obstacles.csv (ver ASSETS.md).
const groups = [
  ['tree', 'Árbol', [0,5,13], [41,46,52]],
  ['stone', 'Piedra', [1,2,3,11,12,14,15,16,17,18,19,20,24,25], [42,43,44,50,51,53,54,60,61,62,93,94,95,96,102]],
  ['bush', 'Arbusto', [4], [45]],
  ['trunk', 'Tronco', [6,7,10], [49]],
  ['mushroom', 'Seta', [8], [47]],
  ['gem_box', 'Caja de gemas', [30]],
  ['old_barbarian_statue', 'Antigua estatua de bárbaro', [], [55]],
  ['tree_stump', 'Tocón', [], [56]],
  ['grove', 'Arboleda', [], [57]],
  ['small_tree', 'Árbol pequeño', [], [58]],
  ['big_tree', 'Árbol grande', [], [59]],
  ['tall_grass', 'Hierba alta', [], [63,64]],
  ['root', 'Raíz', [], [91,100]],
  ['large_root', 'Raíz grande', [], [92]],
  ['small_root', 'Raíz pequeña', [], [97,98,99,101]],
  ['pond', 'Estanque', [], [103,104]],
  ['overgrown_pond', 'Estanque cubierto', [], [105]],
  ['large_pond', 'Estanque grande', [], [106,107]],
];
const items = new Map();
function add(section, slug, ids, en, spanish, theme, year, shop) {
  const path = (section.startsWith('decos') ? 'decorations/' : 'obstacles/') +
    (section.endsWith('2') ? 'builder-base/' : 'home-village/') + slug + '.webp';
  const existing = items.get(path);
  if (existing) {
    existing.ids.push(...ids);
    existing.shop ||= shop;
    return;
  }
  items.set(path, { section, ids, en, es: spanish, theme, year, shop });
}
const clean = name => name.replaceAll('\\q', '"').replaceAll('\u00a0', ' ');
const halloween = [31,36,39,67,73,77,81,85,88,110,117,135,139];
const anniversaries = [65,71,76,80,84,87,108,116,131,138];
for (const [type, list] of [['decos', decos.items], ['obstacles', obstacles.items]]) {
  for (const item of list) {
    const en = clean(item.name);
    const slug = en.toLowerCase().replace(/[^a-z0-9 '-]/g, '').replaceAll(' ', '_');
    const section = type + (item.village === 'home' ? '' : '2');
    const n = item._id % 1000000;
    const shop = type === 'decos' && (!item.not_in_shop || item.build_resource === 'League Medals' ||
      item.build_resource === 'Sparky Stones' || item.pass_reward);
    let theme = 'event';
    let year = Number(en.match(/\b20\d\d\b/)?.[0]) || undefined;
    if (type === 'obstacles') {
      if (en.includes('Clashmas Tree')) theme = 'christmas';
      if (halloween.includes(n)) {
        theme = 'halloween';
        year = 2014 + halloween.indexOf(n);
      }
      if (anniversaries.includes(n)) {
        theme = 'birthday';
        year = 2017 + anniversaries.indexOf(n);
      }
    } else {
      if (shop && !item.pass_reward) theme = 'store';
      if ([54,55,65,72,115,116,117,118,162,163,164,165].includes(n)) theme = 'christmas';
      if ([96,97,98,99,100,157,158,159,160].includes(n)) theme = 'halloween';
      if ([61,63,68,70].includes(n)) theme = 'birthday';
      year ??= ({63:2020,68:2021,70:2022,72:2022})[n];
    }
    add(section, slug, [item._id], en, clean(es[item.TID.name] || en), theme, year, shop || undefined);
  }
}
for (const [slug, name, home, builder = []] of groups) {
  for (const [section, ids] of [['obstacles', home], ['obstacles2', builder]]) {
    if (ids.length) add(section, slug, ids.map(n => 8000000 + n),
      slug.replaceAll('_', ' ').replace(/^\w/, c => c.toUpperCase()), name, 'common');
  }
}
// Fichas de 2026 que aún faltan en la revisión de ClashKing. Cuando se
// actualice la revisión, dejar que la ficha principal tenga prioridad.
const catalogIds = new Set([...items.values()].flatMap(item => item.ids));
for (const [id, section, en, es, theme, version] of [
  [18000241, 'decos', 'Shield Banner', 'Estandarte de escudo', 'event', 'ed0a2bfa'],
  [18000251, 'decos', 'Super Dragon Skull', 'Cráneo de superdragón', 'event', '6eb6c3e5'],
  [8000140, 'obstacles', '2026 Clashmas Tree', 'Árbol de Clashvidad de 2026', 'christmas', '65313369'],
]) {
  if (catalogIds.has(id)) continue;
  const url = 'https://clashtools.link/decotracker/sprites/' + id + '.webp?v=' + version;
  items.set(url, { section, ids: [id], en, es, theme, year: 2026 });
}
for (const entry of items.values()) {
  const years = entry.ids.map(id => releases.get(entry.section + ':' + id)).filter(Boolean);
  // Una ficha puede agrupar varias copias del mismo diseño. Mostrar su primer año.
  if (years.length) entry.year = Math.min(...years);
  const id = entry.ids[0];
  if (entry.theme === 'common') {
    if (entry.section === 'obstacles2') entry.year = id >= 8000091 ? 2023 : 2017;
    else entry.year = id === 8000030 ? 2014 : 2012;
  }
  if (id === 18000222 && !entry.year) {
    entry.year = 2026;
    entry.eventYear = true;
  }
  if (!entry.year) throw Error('Falta verificar el año de ' + entry.en);
}
await mkdir(output, { recursive: true });
const queue = [...items];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const [path, entry] = queue.pop();
    const bytes = Buffer.from(await (await read(path)).arrayBuffer());
    if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error(path);
    await writeFile(new URL(entry.ids[0] + '.webp', output), bytes);
  }
}));
const json = [...items.values()].map(item => '  ' + JSON.stringify(item)).join(',\n');
await writeFile(new URL('../src/collection-catalog.json', import.meta.url), '[\n' + json + '\n]\n');
console.log(items.size + ' imágenes y fichas de colección.');
