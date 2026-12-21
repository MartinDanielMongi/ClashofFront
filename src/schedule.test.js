import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remaining, schedule } from './schedule.js';

test('cuenta los constructores por separado y ordena la próxima liberación sin modificar las alertas', () => {
  const alerts = [
    { kind: 'Constructor', due: 900, source: 'manual' },
    { kind: 'Laboratorio', due: 200, source: 'json' },
    { kind: 'Constructor', due: 300, source: 'json' },
    { kind: 'Constructor', due: 50, source: 'manual' },
  ];
  const { builders, lab, finished, active } = schedule(alerts, 100);
  assert.deepEqual(builders, [alerts[2], alerts[0]]);
  assert.equal(lab, alerts[1]);
  assert.deepEqual(active, [alerts[1], alerts[2], alerts[0]]);
  assert.deepEqual(finished, [alerts[3]]);
});

test('separa mejoras al vencer y conserva constructores con horarios idénticos', () => {
  const timers = [
    { kind: 'Constructor', due: 50 },
    { kind: 'Constructor', due: 50 },
    { kind: 'Laboratorio', due: 25 },
  ];
  assert.equal(schedule(timers, 24).builders.length, 2);
  assert.equal(schedule(timers, 25).lab, undefined);
  assert.equal(schedule(timers, 50).builders.length, 0);
  assert.equal(schedule(timers, 50).finished.length, 3);
  assert.equal(schedule([], 50).active.length, 0);
});

test('muestra días, horas y minutos sin anunciar disponibilidad antes de tiempo', () => {
  assert.equal(remaining(0), 'Finalizada');
  assert.equal(remaining(999), 'Menos de 1 min');
  assert.equal(remaining(60000), '1 min');
  assert.equal(remaining(3600000), '1 h');
  assert.equal(remaining(90060000), '1 d 1 h 1 min');
});
