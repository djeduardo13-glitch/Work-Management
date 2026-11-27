import { DAYS, MS } from '../../config/constants.js';
import { cap } from '../../lib/format.js';

// Messaggio WhatsApp breve "dove sono" (funzione pura, tests/share-wa.test.js):
//   ✈️ *Lione* gio 18 – ven 19 giu
//   🛫 Parto gio 18 alle 07:10 da BLQ
//   🏨 Dormo all'Ibis Lyon Part-Dieu
//   🏠 Rientro ven 19 alle 21:15 a BLQ
// Le righe senza dati vengono saltate o accorciate.

const T = /^\d{2}:\d{2}$/;
const D = /^\d{4}-\d{2}-\d{2}$/;
const up = (s) => String(s || '').trim().toUpperCase();
const time = (s) => (T.test(String(s || '').trim()) ? String(s).trim() : '');
const date = (k) => new Date(k + 'T12:00:00');
const addDay = (k) => { const d = date(k); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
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

/** Nome dell'hotel con l'articolo: "all'Ibis", "all'Hotel Roma", "al Novotel". Toglie l'indirizzo dopo la virgola. */
export function hotelPhrase(ho) {
  const name = String(ho || '').split(/[,\n]/)[0].trim();
  if (!name) return '';
  return /^[aeiouhàèéìòù]/i.test(name) ? `all'${name}` : `al ${name}`;
}

/** Ultima tratta del ritorno: dall'ultimo scalo compilato, altrimenti dal volo principale. */
export function finalReturn(t) {
  const legs = (Array.isArray(t.scaleR) ? t.scaleR : []).filter((s) => s && (s.a2 || s.a4));
  const last = legs[legs.length - 1];
  return last ? { to: up(last.a2) || up(t.vr2), at: time(last.a4) || time(t.vr4) } : { to: up(t.vr2), at: time(t.vr4) };
}

export function tripShareText(t) {
  const place = cap(t.ci) || cap(t.pa);
  const lines = [`✈️ ${place ? `*${place}* ` : ''}${tripRange(t.d1, t.d2)}`.trim()];

  if (D.test(t.d1 || '')) {
    const at = time(t.va3), from = up(t.va1);
    lines.push(`${at || from ? '🛫' : '➡️'} Parto ${day(t.d1)}${at ? ` alle ${at}` : ''}${from ? ` da ${from}` : ''}`);
  }

  const hotel = hotelPhrase(t.ho);
  if (hotel) lines.push(`🏨 Dormo ${hotel}`);

  const back = D.test(t.d2 || '') ? t.d2 : D.test(t.d1 || '') ? t.d1 : '';
  if (back) {
    const { to, at } = finalReturn(t);
    const dep = time(t.vr3);
    const arrDay = at && dep && at < dep ? addDay(back) : back; // volo che atterra dopo mezzanotte
    lines.push(`🏠 Rientro ${day(arrDay)}${at ? ` alle ${at}` : ''}${to ? ` a ${to}` : ''}`);
  }
  return lines.join('\n');
}
