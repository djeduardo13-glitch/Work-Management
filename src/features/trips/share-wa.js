import { DAYS, MS } from '../../config/constants.js';
import { cap } from '../../lib/format.js';
import { hotelStays } from './hotels.js';

// Messaggio WhatsApp con le informazioni della trasferta (funzione pura, tests/share-wa.test.js):
//   ✈️ *Lione* · lun 14 – ven 18 dic
//
//   🛫 *Andata · lun 14*
//   BLQ 07:10 → LYS 08:35 (AF1229)
//
//   🏨 *Dove dormo*
//   lun 14 → mer 16: *Ibis Lyon*
//   12 Rue Garibaldi, Lione
//   mer 16 → ven 18: *Novotel Grenoble*
//   …
//
//   🏢 Cliente: Ospedale di Lille
//   👥 Con: Mario Rossi
//
//   🛬 *Ritorno · ven 18*
//   LYS 19:40 → BLQ 21:15 (AF1330)
// Le parti senza dati vengono saltate.

const T = /^\d{2}:\d{2}$/;
const D = /^\d{4}-\d{2}-\d{2}$/;
const up = (s) => String(s || '').trim().toUpperCase();
const str = (s) => String(s || '').trim();
const time = (s) => (T.test(str(s)) ? str(s) : '');
const date = (k) => new Date(k + 'T12:00:00');
const dow = (k) => DAYS[date(k).getDay()].slice(0, 3).toLowerCase();
/** "gio 18" */
const day = (k) => `${dow(k)} ${date(k).getDate()}`;

/** "gio 18 – ven 19 giu", "mer 30 set – ven 2 ott", "gio 18 giu" */
export function tripRange(d1, d2) {
  if (!D.test(d1 || '')) return '';
  const m1 = MS[date(d1).getMonth()];
  if (!D.test(d2 || '') || d2 <= d1) return `${day(d1)} ${m1}`;
  const m2 = MS[date(d2).getMonth()];
  return m1 === m2 ? `${day(d1)} – ${day(d2)} ${m2}` : `${day(d1)} ${m1} – ${day(d2)} ${m2}`;
}

/** "Ibis Lyon, 12 Rue Garibaldi, Lione" → { name: 'Ibis Lyon', addr: '12 Rue Garibaldi, Lione' } */
export function splitHotel(ho) {
  const s = str(ho).replace(/\s*\n\s*/g, ', ');
  const i = s.indexOf(',');
  return i < 0 ? { name: s, addr: '' } : { name: s.slice(0, i).trim(), addr: s.slice(i + 1).trim() };
}

/** Righe dei voli: tratta principale + scali. "BLQ 07:10 → LYS 08:35 (AF1229)" */
function legLines(main, scales) {
  return [main, ...(Array.isArray(scales) ? scales : [])]
    .filter((l) => l && (str(l.a1) || str(l.a2) || time(l.a3)))
    .map((l) => {
      const a = [up(l.a1), time(l.a3)].filter(Boolean).join(' ');
      const b = [up(l.a2), time(l.a4)].filter(Boolean).join(' ');
      return `${[a, b].filter(Boolean).join(' → ')}${str(l.an) ? ` (${up(l.an)})` : ''}`;
    });
}

/** @param {object[]} clients clienti della trasferta (tripClients) */
export function tripShareText(t, clients = []) {
  const place = cap(t.ci) || cap(t.pa);
  const blocks = [[`✈️ ${place ? `*${place}* · ` : ''}${tripRange(t.d1, t.d2)}`.trim()]];

  const out = legLines({ a1: t.va1, a2: t.va2, a3: t.va3, a4: t.va4, an: t.van }, t.scaleA);
  if (D.test(t.d1 || '')) blocks.push([out.length ? `🛫 *Andata · ${day(t.d1)}*` : `➡️ *Partenza · ${day(t.d1)}*`, ...out]);

  const stays = hotelStays(t);
  if (stays.length) {
    const rows = ['🏨 *Dove dormo*'];
    stays.forEach((s) => {
      const { name, addr } = splitHotel(s.ho);
      rows.push(stays.length > 1 && s.in ? `${day(s.in)} → ${day(s.out)}: *${name}*` : `*${name}*`);
      if (addr) rows.push(addr);
    });
    blocks.push(rows);
  }

  const names = clients.map((c) => str(c.name)).filter(Boolean);
  const extra = [
    names.length && `🏢 ${names.length > 1 ? 'Clienti' : 'Cliente'}: ${names.join(', ')}`,
    str(t.vcon) && `👥 Con: ${str(t.vcon)}`,
  ].filter(Boolean);
  if (extra.length) blocks.push(extra);

  const back = legLines({ a1: t.vr1, a2: t.vr2, a3: t.vr3, a4: t.vr4, an: t.vrn }, t.scaleR);
  const ret = D.test(t.d2 || '') ? t.d2 : '';
  if (ret) blocks.push([back.length ? `🛬 *Ritorno · ${day(ret)}*` : `🏠 *Rientro · ${day(ret)}*`, ...back]);

  return blocks.map((b) => b.join('\n')).join('\n\n');
}
