import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoliviaClock, getBoliviaDate, getTimeTogether } from './dates.js';
import { getSeason } from './season.js';

test('cuenta los años, meses y días al 21 de septiembre de 2026', () => {
  assert.deepEqual(getTimeTogether({ year: 2026, month: 9, day: 21 }), {
    years: 2,
    months: 4,
    days: 24,
    totalDays: 876,
  });
});

test('usa el calendario de Bolivia al cambiar de día', () => {
  assert.deepEqual(getBoliviaDate(new Date('2026-09-21T03:00:00Z')), { year: 2026, month: 9, day: 20 });
  assert.deepEqual(getBoliviaDate(new Date('2026-09-21T05:00:00Z')), { year: 2026, month: 9, day: 21 });
});

test('el contador usa horas, minutos y segundos de Bolivia', () => {
  assert.deepEqual(getBoliviaClock(new Date('2026-09-21T05:23:45Z')), { hours: 1, minutes: 23, seconds: 45 });
});

test('usa el tema de amor y cambia automáticamente a Halloween en octubre', () => {
  assert.equal(getSeason({ year: 2026, month: 9, day: 29 }).id, 'love');
  assert.equal(getSeason({ year: 2026, month: 9, day: 29 }).label, '2 años y 5 meses juntos');
  assert.equal(getSeason({ month: 10, day: 1 }).id, 'halloween');
  assert.equal(getSeason({ month: 10, day: 1 }).greeting, 'Feliz Halloween');
  assert.equal(getSeason({ year: 2026, month: 11, day: 1 }).id, 'love');
});

test('el estilo de la película dura solo dos días y se puede previsualizar', () => {
  assert.equal(getSeason({ year: 2026, month: 11, day: 17 }).id, 'love');
  assert.equal(getSeason({ year: 2026, month: 11, day: 18 }).id, 'cosecha');
  assert.equal(getSeason({ year: 2026, month: 11, day: 19 }).id, 'cosecha');
  assert.equal(getSeason({ year: 2026, month: 11, day: 20 }).id, 'love');
  assert.equal(getSeason({ year: 2026, month: 12, day: 2 }, { preview: 'cosecha' }).id, 'cosecha');
});

test('diciembre entero es Navidad y se puede previsualizar en otra fecha', () => {
  assert.equal(getSeason({ year: 2026, month: 11, day: 30 }).id, 'love');
  assert.equal(getSeason({ year: 2026, month: 12, day: 1 }).id, 'navidad');
  assert.equal(getSeason({ year: 2026, month: 12, day: 31 }).id, 'navidad');
  assert.equal(getSeason({ year: 2027, month: 1, day: 1 }).id, 'love');
  assert.equal(getSeason({ year: 2026, month: 9, day: 1 }, { preview: 'navidad' }).id, 'navidad');
});
