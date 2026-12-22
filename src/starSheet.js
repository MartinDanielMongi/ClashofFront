import { t } from './i18n.js';
export function starSheet(ranking, wars, feeders = []) {
  const complete = wars.filter((w) => w.coverage === 'final');
  const people = new Map(
    ranking.map(({ name, tag }) => [tag, { name, tag, status: 'member', location: t('En el clan') }]),
  );
  const affiliates = new Map(feeders.flatMap((f) => (f.players ?? []).map((tag) => [tag, f.name || f.tag])));
  for (const w of wars) {
    for (const tag of Object.keys(w.names ?? w.scores)) {
      if (people.has(tag)) continue;
      const cantera = affiliates.get(tag);
      people.set(tag, {
        tag,
        name: w.names?.[tag] ?? tag,
        status: cantera ? 'feeder' : 'outside',
        location: cantera ? t('Cantera · ') + cantera : t('Fuera del clan'),
      });
    }
  }
  const entries = Array.from(people.values(), (person) => {
    const played = complete.filter((w) => w.scores[person.tag] != null);
    const points = played.reduce((total, w) => total + w.scores[person.tag], 0);
    return { ...person, points, played: played.length };
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'es') || a.tag.localeCompare(b.tag));
  return { entries, ready: wars.length > 0 && wars.length === complete.length, complete: complete.length };
}

export function cell(war, tag) {
  if (war.coverage !== 'final') return '?';
  return war.scores[tag] ?? '—';
}

export function asCsv(entries, wars, pool) {
  const quote = (value) => {
    let s = String(value);
    if (/^[\s\uFEFF]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const rows = [
    [
      t('Jugador'),
      'Tag',
      t('Estrellas'),
      t('Guerras jugadas'),
      t('Estado actual'),
      t('En el sorteo'),
      ...wars.map((w) => w.end.slice(0, 10) + ' ' + w.kind + ' ' + w.opponent),
    ],
  ];
  for (const m of entries)
    rows.push([
      m.name,
      m.tag,
      m.points,
      m.played,
      m.location,
      pool.includes(m) ? t('Sí') : '',
      ...wars.map((w) => cell(w, m.tag)),
    ]);
  return '\uFEFF' + rows.map((row) => row.map(quote).join(';')).join('\r\n');
}
