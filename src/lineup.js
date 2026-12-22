import { t } from './i18n.js';
const round = (value) => Math.round(value * 10) / 10;

function averages(players) {
  return Object.fromEntries(
    ['score', 'townHall', 'heroes', 'units', 'spells', 'warStars'].map((key) => [
      key,
      round(players.reduce((sum, p) => sum + p[key], 0) / players.length),
    ]),
  );
}

// El servidor entrega titulares y suplentes en el mismo orden de fuerza.
function selectTeam(team, size, tags) {
  const ranked = [...team.players, ...team.reserves];
  const automatic = ranked.slice(0, size);
  const selected = new Set(tags ?? automatic.map((p) => p.tag));
  const players = ranked.filter((p) => selected.has(p.tag));
  if (players.length !== size || selected.size !== size || (tags && tags.length !== size))
    throw new Error(t('Alineación inválida.'));
  const reserves = ranked.filter((p) => !selected.has(p.tag));
  const average = averages(players);
  const changes = automatic.filter((p) => !selected.has(p.tag)).length;
  return { ...team, players, reserves, average, changes, delta: round(average.score - averages(automatic).score) };
}

export function swap(team, outgoing, incoming) {
  if (!team.players.some((p) => p.tag === outgoing) || !team.reserves.some((p) => p.tag === incoming))
    throw new Error(t('Elegí un titular y un suplente del mismo clan.'));
  return team.players.map((p) => (p.tag === outgoing ? incoming : p.tag));
}

export function simulate(data, size, selections = {}) {
  if (!data.sizes.includes(size)) throw new Error(t('Tamaño de guerra no disponible.'));
  const home = selectTeam(data.home, size, selections.home);
  const away = selectTeam(data.away, size, selections.away);
  const margin = round(Math.abs(home.average.score - away.average.score));
  const favorite =
    margin < data.model.closeMargin ? null : home.average.score > away.average.score ? home.tag : away.tag;
  return { home, away, margin, favorite };
}
