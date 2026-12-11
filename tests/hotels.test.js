import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hotelStays, lastStay, splitNights, stayAt } from '../src/features/trips/hotels.js';

// Trasferta 14 → 18 dicembre = 4 notti
const base = { d1: '2026-12-14', d2: '2026-12-18' };
const two = { ...base, hotels: [{ ho: 'Ibis Lyon, Rue A 1', n: 1 }, { ho: 'Novotel Grenoble, Rue B 2', n: 0 }] };

test('un solo hotel copre tutta la trasferta', () => {
  assert.deepEqual(hotelStays({ ...base, hotels: [{ ho: 'Ibis', n: 0 }] }).map((s) => [s.in, s.out, s.n]), [['2026-12-14', '2026-12-18', 4]]);
});

test('vecchie trasferte con solo t.ho', () => {
  assert.deepEqual(hotelStays({ ...base, ho: 'Ibis' }).map((s) => [s.ho, s.in, s.out]), [['Ibis', '2026-12-14', '2026-12-18']]);
  assert.deepEqual(hotelStays({ ...base, ho: '' }), []);
});

test('due hotel: notti scelte per il primo, il resto al secondo', () => {
  assert.deepEqual(hotelStays(two).map((s) => [s.in, s.out, s.n]), [['2026-12-14', '2026-12-15', 1], ['2026-12-15', '2026-12-18', 3]]);
});

test('notti oltre il totale: ognuno ne tiene almeno una', () => {
  assert.deepEqual(splitNights(4, [9, 0]), [3, 1]);
  assert.deepEqual(splitNights(4, [1, 1, 0]), [1, 1, 2]);
  assert.deepEqual(splitNights(4, [0, 0]), [1, 3]);
});

test('hotel di adesso: checkout alle 11:00', () => {
  const at = (d, hm) => stayAt(two, d, hm)?.ho || null;
  assert.equal(at('2026-12-13', '20:00'), null); // prima della trasferta
  assert.equal(at('2026-12-14', '09:00'), 'Ibis Lyon, Rue A 1');
  assert.equal(at('2026-12-15', '10:59'), 'Ibis Lyon, Rue A 1'); // giorno del cambio, prima del checkout
  assert.equal(at('2026-12-15', '11:00'), 'Novotel Grenoble, Rue B 2');
  assert.equal(at('2026-12-18', '10:30'), 'Novotel Grenoble, Rue B 2');
  assert.equal(at('2026-12-18', '11:00'), null); // ultimo checkout: niente hotel
});

test('il ritorno parte dall\'ultimo hotel', () => {
  assert.equal(lastStay(two).ho, 'Novotel Grenoble, Rue B 2');
  assert.equal(lastStay(base), null);
});
