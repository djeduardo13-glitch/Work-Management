import { attr } from '../../lib/html.js';
import { hotelEntries, hotelStays, tripNights } from './hotels.js';

// Hotel nel modulo trasferta: uno o più blocchi. Con più hotel si scelgono le notti
// di ognuno tranne l'ultimo, che prende le notti restanti.

const $ = (id) => document.getElementById(id);
const MSH = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const DSH = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const dl = (k) => { const d = new Date(k + 'T12:00:00'); return `${DSH[d.getDay()]} ${d.getDate()} ${MSH[d.getMonth()]}`; };

let blocks = [];

const dates = () => ({ d1: $('nt-d1')?.value || '', d2: $('nt-d2')?.value || '' });

function blockHtml(b, i, total) {
  const last = i === total - 1;
  return `<div class="cblock hblock" data-i="${i}">
    <div class="cblock-h"><span class="fl" style="margin:0">Hotel ${total > 1 ? i + 1 : ''}</span>${total > 1 ? `<button type="button" class="xbtn2" style="height:36px;width:36px" data-action="rmHotelBlock" data-args="${i}" aria-label="Rimuovi hotel">✕</button>` : ''}</div>
    <div class="fg"${total > 1 ? '' : ' style="margin-bottom:0"'}><label class="fl">Nome e indirizzo</label><input type="text" class="fi" data-f="ho" placeholder="es. Ibis Lyon, 12 Rue Garibaldi" value="${attr(b.ho || '')}"></div>
    ${total > 1 ? `<div class="hb-row">${last ? '<span class="hb-n">Notti restanti</span>' : `<label class="fl" style="margin:0">Notti</label><input type="number" inputmode="numeric" min="1" step="1" class="fi hb-in" data-f="n" value="${attr(b.n || 1)}">`}<span class="hb-d" data-hd="${i}"></span></div>` : '<div class="hb-d" data-hd="0" style="margin-top:6px"></div>'}
  </div>`;
}

function read() {
  document.querySelectorAll('#ntHotels .hblock').forEach((el) => {
    const i = Number(el.dataset.i);
    const n = el.querySelector('[data-f="n"]');
    blocks[i] = { ho: el.querySelector('[data-f="ho"]').value, n: n ? Number(n.value) || 1 : blocks[i]?.n || 0 };
  });
}

/** Date di ogni hotel sotto al blocco, ricalcolate dalle date della trasferta. */
function paintDates() {
  const { d1, d2 } = dates();
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(d1) && /^\d{4}-\d{2}-\d{2}$/.test(d2) && d2 >= d1;
  // tutti i blocchi, anche senza nome, per vedere le date mentre si compila
  const stays = ok ? hotelStays({ d1, d2, hotels: blocks.map((b) => ({ ...b, ho: 'x' })) }) : [];
  document.querySelectorAll('#ntHotels [data-hd]').forEach((el) => {
    const s = stays[Number(el.dataset.hd)];
    el.textContent = s ? `${dl(s.in)} → ${dl(s.out)} · ${s.n} ${s.n === 1 ? 'notte' : 'notti'}` : ok && blocks.length > 1 ? 'Nessuna notte libera' : '';
  });
}

function paint() {
  $('ntHotels').innerHTML = blocks.map((b, i) => blockHtml(b, i, blocks.length)).join('');
  paintDates();
}

/** Apre il modulo con gli hotel della trasferta (o un blocco vuoto). */
export function setHotelBlocks(t) {
  const list = t ? hotelEntries(t) : [];
  blocks = list.length ? list.map((x) => ({ ...x })) : [{ ho: '', n: 0 }];
  paint();
}

export function addHotelBlock() {
  read();
  const { d1, d2 } = dates();
  const total = d1 && d2 ? tripNights({ d1, d2 }) : 1;
  // l'hotel che era ultimo lascia una notte al nuovo
  const used = blocks.slice(0, -1).reduce((a, b) => a + (b.n || 1), 0);
  blocks[blocks.length - 1].n = Math.max(1, total - used - 1);
  blocks.push({ ho: '', n: 0 });
  paint();
  $('ntHotels').querySelector(`.hblock[data-i="${blocks.length - 1}"] [data-f="ho"]`)?.focus();
}

export function rmHotelBlock(i) {
  read();
  blocks.splice(i, 1);
  if (!blocks.length) blocks.push({ ho: '', n: 0 });
  paint();
}

/** Hotel da salvare nella trasferta: [{ho, n}]; t.ho resta il primo per compatibilità. */
export function applyHotelsToTrip(t) {
  read();
  t.hotels = blocks.map((b) => ({ ho: String(b.ho || '').trim(), n: b.n || 0 })).filter((b) => b.ho);
  if (t.hotels.length) t.hotels[t.hotels.length - 1].n = 0; // l'ultimo prende le notti restanti
  t.ho = t.hotels[0]?.ho || '';
}

export function initHotelForm() {
  const box = $('ntHotels');
  if (!box) return;
  box.addEventListener('input', () => { read(); paintDates(); });
  ['nt-d1', 'nt-d2'].forEach((id) => $(id)?.addEventListener('change', () => { read(); paintDates(); }));
}
