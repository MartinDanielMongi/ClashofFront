import catalog from './collection-catalog.json' with { type: 'json' };

const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const sections = ['decos', 'obstacles', 'decos2', 'obstacles2'];
const baseIds = new Set(catalog.flatMap(item => item.ids));
// Las colecciones importadas antes de filtrar los restos de batalla aún los contienen.
const battleRemains = new Set([8000009, 8000022, 8000023, 8000048, 8000114]);

// Cada diseño puede reunir varios IDs. Conservar su imagen, su aldea y las
// fechas revisadas, incluso si la fuente publica otro año para una variante.
export function completeDesign(item, metadata) {
  const matches = item.ids.map(id => metadata.get(id)).filter(m => m?.section === item.section);
  if (!matches.length) return item;
  const years = matches.map(m => m.year).filter(Number.isInteger);
  const fillYear = years.length && (!item.year || item.eventYear);
  return {
    ...item,
    year: fillYear ? Math.min(...years) : item.year,
    eventYear: fillYear ? false : item.eventYear,
    es: !item.es || item.es === item.en ? matches.find(m => m.es)?.es || item.es : item.es,
    theme: item.theme ?? matches.find(m => m.theme)?.theme,
    shop: item.shop ?? matches.some(m => m.shop),
  };
}

export function inventory(collection = {}, additions = []) {
  const metadata = new Map(additions.filter(item => item.base).map(item => [item.ids[0], item]));
  const designs = catalog.map(item => completeDesign(item, metadata));
  const seen = new Set(baseIds);
  for (const item of additions) {
    const id = item.ids[0];
    if (item.base || seen.has(id) || battleRemains.has(id)) continue;
    seen.add(id);
    designs.push({ ...item, remote: true });
  }
  const years = [...new Set(designs.map(item => item.year).filter(Boolean))].sort((a, b) => b - a);
  const known = new Set(designs.flatMap(item => item.ids.map(id => item.section + ':' + id)));
  const items = designs.map(item => {
    const counts = collection[item.section];
    const count = counts ? item.ids.reduce((sum, id) => sum + (counts[id] ?? 0), 0) : null;
    return {
      ...item, count,
      kind: item.section.startsWith('decos') ? 'decos' : 'obstacles',
      village: item.section.endsWith('2') ? 'builder' : 'home',
      status: count === null ? 'unknown' : count ? 'owned' : 'missing',
    };
  });
  const extra = sections.flatMap(section => Object.entries(collection[section] ?? {})
    .filter(([id]) => !battleRemains.has(Number(id)) && !known.has(section + ':' + id))
    .map(([id, count]) => ({ section, id, count })));
  const owned = items.filter(item => item.status === 'owned');
  const decorations = owned.filter(item => item.kind === 'decos').length;
  const trees = owned.filter(item => item.kind === 'obstacles' && item.theme === 'christmas').length;
  const badges = [
    { name: 'Coleccionista', id: 18000047, count: decorations, target: 50, unit: 'decoraciones distintas' },
    { name: 'Coleccionista experto', id: 18000057, count: decorations, target: 100, unit: 'decoraciones distintas' },
    { name: 'Espíritu navideño', id: 8000137, count: trees, target: 10, unit: 'árboles de Navidad distintos' },
  ];
  const total = items.filter(item => item.status !== 'unknown').length;
  return { items, extra, badges, total, owned: owned.length, years };
}

export function filterCollection(items, { village, kind, theme, year, query = '', status }) {
  const term = normalize(query);
  return items.filter(item =>
    (!village || item.village === village) &&
    (!kind || item.kind === kind) &&
    (!theme || (theme === 'store' ? item.shop : item.theme === theme)) &&
    (!year || item.year === Number(year)) &&
    (!status || item.status === status) &&
    (!term || normalize([item.es, item.en, item.year, ...item.ids].join(' ')).includes(term))
  );
}
