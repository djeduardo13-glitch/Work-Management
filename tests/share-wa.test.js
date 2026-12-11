import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitHotel, tripRange, tripShareText } from '../src/features/trips/share-wa.js';

const base = {
  d1: '2026-12-14', d2: '2026-12-18', ci: 'lione', pa: 'francia',
  hotels: [{ ho: 'Ibis Lyon, 12 Rue Garibaldi, Lione', n: 2 }, { ho: 'Novotel Grenoble, 5 Place Robert Schuman', n: 0 }],
  va1: 'blq', va2: 'lys', va3: '07:10', va4: '08:35', van: 'af1229',
  vr1: 'lys', vr2: 'blq', vr3: '19:40', vr4: '21:15', vrn: 'AF1330', vcon: 'Mario Rossi',
};

test('messaggio completo: giorni, orari, hotel con date e indirizzo', () => {
  assert.equal(tripShareText(base, [{ name: 'Ospedale di Lione' }, { name: '' }]), [
    '✈️ *Lione* · lun 14 – ven 18 dic',
    '',
    '🛫 *Andata · lun 14*',
    'BLQ 07:10 → LYS 08:35 (AF1229)',
    '',
    '🏨 *Dove dormo*',
    'lun 14 → mer 16: *Ibis Lyon*',
    '12 Rue Garibaldi, Lione',
    'mer 16 → ven 18: *Novotel Grenoble*',
    '5 Place Robert Schuman',
    '',
    '🏢 Cliente: Ospedale di Lione',
    '👥 Con: Mario Rossi',
    '',
    '🛬 *Ritorno · ven 18*',
    'LYS 19:40 → BLQ 21:15 (AF1330)',
  ].join('\n'));
});

test('un solo hotel (vecchio campo t.ho): senza date', () => {
  const t = { ...base, hotels: undefined, ho: 'Ibis Lyon, 12 Rue Garibaldi' };
  assert.match(tripShareText(t), /🏨 \*Dove dormo\*\n\*Ibis Lyon\*\n12 Rue Garibaldi\n/);
});

test('scali: una riga per tratta', () => {
  const t = { ...base, vr2: 'cdg', vr3: '17:30', vr4: '18:40', vrn: 'af7701', scaleR: [{ a1: 'cdg', a2: 'blq', a3: '19:40', a4: '21:15', an: 'AF1330' }] };
  assert.match(tripShareText(t), /🛬 \*Ritorno · ven 18\*\nLYS 17:30 → CDG 18:40 \(AF7701\)\nCDG 19:40 → BLQ 21:15 \(AF1330\)$/);
});

test('senza voli né hotel: niente righe vuote', () => {
  const t = { d1: '2026-06-18', d2: '2026-06-19', ci: 'brescia', pa: 'italia' };
  assert.equal(tripShareText(t), '✈️ *Brescia* · gio 18 – ven 19 giu\n\n➡️ *Partenza · gio 18*\n\n🏠 *Rientro · ven 19*');
});

test('date su due mesi e giorno singolo', () => {
  assert.equal(tripRange('2026-09-30', '2026-10-02'), 'mer 30 set – ven 2 ott');
  assert.equal(tripRange('2026-06-18', '2026-06-18'), 'gio 18 giu');
});

test('nome e indirizzo dell\'hotel', () => {
  assert.deepEqual(splitHotel('Novotel Lyon, 12 Rue X'), { name: 'Novotel Lyon', addr: '12 Rue X' });
  assert.deepEqual(splitHotel('Hotel Roma'), { name: 'Hotel Roma', addr: '' });
});
