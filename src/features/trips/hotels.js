// Hotel della trasferta (funzioni pure, tests/hotels.test.js).
// t.hotels = [{ ho: 'Nome, indirizzo', n: notti }]. L'ultimo hotel prende sempre le notti restanti,
// quindi con un solo hotel copre tutta la trasferta. Le vecchie trasferte hanno solo t.ho.
// Le date sono notti: dal 14 al 15 = check-in il 14, checkout il 15 alle 11:00.

export const CHECKOUT = '11:00';
const D = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 864e5;
const addDays = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / DAY);
const clean = (s) => String(s || '').trim();

/** Hotel compilati, nell'ordine: [{ ho, n }]. */
export function hotelEntries(t) {
  if (!t) return [];
  if (Array.isArray(t.hotels)) return t.hotels.filter((x) => x && clean(x.ho)).map((x) => ({ ho: clean(x.ho), n: Number(x.n) || 0 }));
  return clean(t.ho) ? [{ ho: clean(t.ho), n: 0 }] : [];
}

/** Notti della trasferta (almeno 1 se c'è un hotel). */
export function tripNights(t) {
  if (!D.test(t?.d1 || '') || !D.test(t?.d2 || '')) return 1;
  return Math.max(1, daysBetween(t.d1, t.d2));
}

/**
 * Notti di ogni hotel: ognuno almeno 1 (se ce ne sono abbastanza), l'ultimo prende il resto.
 * @param {number[]} wanted notti scelte (quella dell'ultimo è ignorata)
 */
export function splitNights(total, wanted) {
  const k = wanted.length;
  let left = total;
  return wanted.map((w, i) => {
    if (i === k - 1) return Math.max(0, left);
    const reserve = Math.min(k - 1 - i, Math.max(0, left - 1)); // almeno 1 notte per chi viene dopo
    const n = Math.max(left > 0 ? 1 : 0, Math.min(Math.floor(Number(w)) || 1, left - reserve));
    left -= n;
    return n;
  });
}

/** Soggiorni: [{ i, ho, in, out, n }] con check-in e checkout (date). */
export function hotelStays(t) {
  const list = hotelEntries(t);
  if (!list.length || !D.test(t.d1 || '')) return list.map((x, i) => ({ i, ho: x.ho, in: '', out: '', n: 0 }));
  const nights = splitNights(tripNights(t), list.map((x) => x.n));
  let day = t.d1;
  return list.map((x, i) => {
    const s = { i, ho: x.ho, in: day, out: addDays(day, nights[i]), n: nights[i] };
    day = s.out;
    return s;
  }).filter((s) => s.n > 0);
}

/**
 * Hotel in cui si dorme adesso (data e ora del posto): dal giorno di check-in fino alle 11:00 del checkout.
 * Il giorno del cambio, prima delle 11:00 vale l'hotel che si lascia, dopo quello nuovo.
 */
export function stayAt(t, day, hhmm) {
  return hotelStays(t).find((s) => s.in <= day && (day < s.out || (day === s.out && String(hhmm) < CHECKOUT))) || null;
}

/** Hotel da cui si parte per l'aeroporto del ritorno: l'ultimo. */
export const lastStay = (t) => hotelStays(t).slice(-1)[0] || null;

/** Primo hotel (compatibilità con t.ho). */
export const firstHotel = (t) => hotelEntries(t)[0]?.ho || '';
