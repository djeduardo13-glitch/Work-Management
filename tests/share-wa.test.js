import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hotelPhrase, tripRange, tripShareText } from '../src/features/trips/share-wa.js';

const base = {
  d1: '2026-06-18', d2: '2026-06-19', ci: 'lione', pa: 'francia', ho: 'Ibis Lyon Part-Dieu',
  va1: 'blq', va2: 'lys', va3: '07:10', va4: '08:35', van: 'AF1229',
  vr1: 'lys', vr2: 'blq', vr3: '19:40', vr4: '21:15', vrn: 'AF1330',
};

test('messaggio breve completo', () => {
  assert.equal(tripShareText(base), [
    '✈️ *Lione* gio 18 – ven 19 giu',
    '🛫 Parto gio 18 alle 07:10 da BLQ',
    "🏨 Dormo all'Ibis Lyon Part-Dieu",
    '🏠 Rientro ven 19 alle 21:15 a BLQ',
  ].join('\n'));
});

test('con scalo al ritorno vale l\'ultima tratta', () => {
  const t = { ...base, vr2: 'cdg', vr3: '17:30', vr4: '18:40', scaleR: [{ a1: 'cdg', a2: 'blq', a3: '19:40', a4: '21:15', an: 'AF1330' }] };
  assert.match(tripShareText(t), /🏠 Rientro ven 19 alle 21:15 a BLQ$/);
});

test('senza voli né hotel: niente righe vuote', () => {
  const t = { d1: '2026-06-18', d2: '2026-06-19', ci: 'brescia', pa: 'italia' };
  assert.equal(tripShareText(t), '✈️ *Brescia* gio 18 – ven 19 giu\n➡️ Parto gio 18\n🏠 Rientro ven 19');
});

test('atterraggio dopo mezzanotte passa al giorno dopo', () => {
  assert.match(tripShareText({ ...base, vr3: '22:30', vr4: '00:45' }), /Rientro sab 20 alle 00:45/);
});

test('date su due mesi e giorno singolo', () => {
  assert.equal(tripRange('2026-09-30', '2026-10-02'), 'mer 30 set – ven 2 ott');
  assert.equal(tripRange('2026-06-18', '2026-06-18'), 'gio 18 giu');
});

test('articolo dell\'hotel e indirizzo tolto', () => {
  assert.equal(hotelPhrase('Novotel Lyon, 12 Rue X'), 'al Novotel Lyon');
  assert.equal(hotelPhrase('Hotel Roma'), "all'Hotel Roma");
  assert.equal(hotelPhrase(''), '');
});
