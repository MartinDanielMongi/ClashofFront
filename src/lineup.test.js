import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, swap } from './lineup.js';

function team(tag, score) {
  const ranked = Array.from({ length: 10 }, (_, i) => ({
    tag: tag + i,
    score: i < 5 ? score : score - 20,
    townHall: i < 5 ? 18 : 13,
    warStars: i < 5 ? 1500 : 500,
    heroes: 100,
    units: 90,
    spells: 80,
  }));
  return { tag, players: ranked.slice(0, 5), reserves: ranked.slice(5) };
}
const data = { sizes: [5, 10], model: { closeMargin: 1 }, home: team('H', 90), away: team('A', 88) };

test('el tamaño determina la cantidad de titulares y de suplentes', () => {
  const large = simulate(data, 10);
  assert.equal(large.home.players.length, 10);
  assert.equal(large.away.reserves.length, 0);
  assert.equal(large.home.average.score, 80);
  assert.throws(() => simulate(data, 15));
  assert.throws(() => simulate(data, 5, { home: ['H1', 'H2', 'H3', 'H4', 'H4'] }));
});

test('acumula cambios de ambos clanes, recalcula la ventaja y permite restaurar', () => {
  const start = simulate(data, 5);
  assert.equal(start.favorite, 'H');
  const home = swap(start.home, 'H0', 'H5');
  const changed = simulate(data, 5, { home });
  assert.equal(changed.favorite, 'A');
  assert.equal(changed.home.average.townHall, 17);
  assert.equal(changed.home.average.warStars, 1300);
  assert.equal(changed.home.delta, -4);
  assert.equal(changed.home.players.at(-1).tag, 'H5');
  const away = swap(changed.away, 'A0', 'A5');
  const both = simulate(data, 5, { home, away });
  assert.equal(both.favorite, 'H');
  assert.equal(both.margin, 2);
  const next = simulate(data, 5, { home: swap(both.home, 'H1', 'H6'), away });
  assert.equal(next.home.changes, 2);
  assert.equal(next.home.delta, -8);
  assert.deepEqual(simulate(data, 5), start);
});

test('impide reemplazar por un titular o un rival y aplica el margen de empate', () => {
  const { home } = simulate(data, 5);
  assert.throws(() => swap(home, 'H0', 'H2'));
  assert.throws(() => swap(home, 'H0', 'A8'));
  assert.throws(() => swap(home, 'H8', 'H9'));
  assert.equal(simulate({ ...data, away: team('A', 89.5) }, 5).favorite, null);
});
