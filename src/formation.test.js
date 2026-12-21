import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectFormation } from './formation.js';

const players = Array.from({ length: 16 }, (_, i) => ({
  tag: '#' + i, warPreference: i ? 'in' : 'out', score: 100 - i,
  attacks: 1, opportunities: 2, stars: 3,
}));
const data = { players, sizes: [5, 10, 15] };

test('elige 15 disponibles, excluye al que se anotó en rojo y permite habilitarlo', () => {
  const team = selectFormation(data, null, {});
  assert.equal(team.target, 15);
  assert.equal(team.starters[0].tag, '#1');
  assert.equal(team.excluded[0].tag, '#0');
  assert.equal(team.usage, 50);
  assert.equal(team.stars, 3);
  assert.equal(selectFormation(data, 5, { '#0': true }).starters[0].tag, '#0');
});

test('promueve al mejor suplente, recalcula la fuerza y mantiene las vacantes si faltan jugadores', () => {
  const team = selectFormation(data, 5, { '#1': false });
  assert.deepEqual(team.starters.map(m => m.tag), ['#2', '#3', '#4', '#5', '#6']);
  assert.equal(team.reserves[0].tag, '#7');
  assert.equal(team.score, 96);
  const reduced = { players: players.slice(0, 5), sizes: [5] };
  assert.equal(selectFormation(reduced, null, {}).starters.length, 4);
  const empty = selectFormation(reduced, 5, { '#1': false, '#2': false, '#3': false, '#4': false });
  assert.equal(empty.score, null);
  assert.equal(empty.usage, null);
  assert.equal(empty.stars, null);
});
