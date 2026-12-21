import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starSheet, cell, asCsv } from './starSheet.js';
const members = ['Ana', 'Beto', 'Cami', '=nota'].map((name, i) => ({ name, tag: '#' + i }));
const wars = [
  { end: '2026-12-20', kind: 'normal', opponent: 'Uno', coverage: 'final', scores: { '#0': 0, '#1': 6 } },
  { end: '2026-12-18', kind: 'cwl', opponent: 'Dos', coverage: 'final', scores: { '#1': 3, '#2': 2 } },
  { end: '2026-12-16', kind: 'normal', opponent: 'Tres', coverage: 'summary', scores: {} },
];
test('la planilla conserva a todos los miembros y distingue cero, ausencia y falta de datos', () => {
  const sheet = starSheet(members, wars);
  assert.equal(sheet.ready, false);
  assert.equal(sheet.complete, 2);
  assert.equal(sheet.entries.length, 4);
  assert.equal(sheet.entries[0].points, 9);
  assert.equal(sheet.entries.find((p) => p.name === 'Ana').played, 1);
  assert.equal(sheet.entries.find((p) => p.name === '=nota').played, 0);
  assert.equal(cell(wars[0], '#0'), 0);
  assert.equal(cell(wars[1], '#0'), '—');
  assert.equal(cell(wars[2], '#0'), '?');
  assert.equal(starSheet(members, wars.slice(0, 2)).ready, true);
  assert.equal(starSheet(members, []).ready, false);
});
test('el CSV incluye nombres seguros y todas las filas aunque no clasifiquen', () => {
  const { entries } = starSheet(members, wars);
  const csv = asCsv(entries, wars, [entries[0]]);
  assert.equal(csv.split('\r\n').length, 5);
  assert.ok(csv.includes("'=nota"));
  assert.ok(csv.includes('"Sí"'));
  assert.ok(csv.includes('"0";"—";"?"'));
});

test('la planilla distingue cantera y salida y une nombres distintos por tag al regresar', () => {
  const first = {
    coverage: 'final',
    scores: { '#5': 0, '#6': 3, '#1': 1 },
    names: { '#5': 'Dani', '#6': 'Paz', '#1': 'Beto anterior' },
  };
  const second = { coverage: 'final', scores: { '#6': 4, '#7': 2 }, names: { '#6': 'Otro nombre', '#7': 'Juan' } };
  const { entries } = starSheet(members, [first, second], [{ players: ['#6', '#1'], name: 'Cantera Norte' }]);
  assert.equal(entries.length, 7);
  assert.equal(entries.find((m) => m.tag === '#5').status, 'outside');
  assert.equal(entries.find((m) => m.tag === '#5').played, 1);
  assert.equal(entries.find((m) => m.tag === '#6').location, 'Cantera · Cantera Norte');
  assert.equal(entries.find((m) => m.tag === '#6').points, 7);
  assert.equal(entries.find((m) => m.tag === '#6').name, 'Paz');
  assert.equal(entries.find((m) => m.tag === '#1').name, 'Beto');
  assert.equal(entries.find((m) => m.tag === '#1').status, 'member');
  assert.equal(
    starSheet(members, [first]).entries.some((m) => m.tag === '#7'),
    false,
  );
  const returned = starSheet([...members, { tag: '#6', name: 'Paz actual' }], [first, second]).entries;
  assert.equal(returned.filter((m) => m.tag === '#6').length, 1);
  assert.equal(returned.find((m) => m.tag === '#6').points, 7);
  assert.equal(returned.find((m) => m.tag === '#6').name, 'Paz actual');
});
