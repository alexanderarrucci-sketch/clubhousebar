import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/inter/index.css';
import './style.css';

const TZ = 'America/New_York';
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
const wrapDay = (min) => ((min % 1440) + 1440) % 1440;
// long form for the status sign: "2 AM", "4:30 PM", "Midnight"
const fmt = (min) => {
  min = wrapDay(min);
  if (min === 0) return 'Midnight';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};
// short form for the scoreboard plates: "2a", "4:30p"
const plate = (min) => {
  min = wrapDay(min);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'a' : 'p'}`;
};

// ---------- read hours from the board's day headers ----------
const dayCells = [...document.querySelectorAll('.linescore thead th[data-day]')];
const openRow = document.querySelectorAll('.linescore [data-row="open"] td');
const closeRow = document.querySelectorAll('.linescore [data-row="close"] td');
const schedule = {}; // day -> {open, close} minutes from that day's midnight (close may pass 1440) or null

dayCells.forEach((th, i) => {
  const raw = (th.dataset.hours || '').trim().toLowerCase();
  let o = '–';
  let c = '–';
  if (raw === 'closed') {
    schedule[th.dataset.day] = null;
    o = c = '✕';
    openRow[i].classList.add('is-off');
    closeRow[i].classList.add('is-off');
  } else if (/^\d{1,2}:\d{2}-\d{1,2}:\d{2}$/.test(raw)) {
    const [a, b] = raw.split('-');
    const open = toMin(a);
    let close = toMin(b);
    if (close <= open) close += 1440;
    schedule[th.dataset.day] = { open, close };
    o = plate(open);
    c = plate(close);
    openRow[i].setAttribute('aria-label', fmt(open));
    closeRow[i].setAttribute('aria-label', fmt(close));
  }
  openRow[i].innerHTML = `<span class="plate plate--sm">${o}</span>`;
  closeRow[i].innerHTML = `<span class="plate plate--sm">${c}</span>`;
});
const hasHours = Object.keys(schedule).length > 0;

// ---------- "open now" sign, in New York time wherever the visitor is ----------
function nowInNY() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { day: DAY_NAMES.indexOf(parts.weekday), min: Number(parts.hour) * 60 + Number(parts.minute) };
}

const openFor = (left, close) =>
  left <= 60 ? { state: 'soon', text: `Closing soon · ${fmt(close)}` } : { state: 'open', text: `Open now · until ${fmt(close)}` };

function status() {
  const { day, min } = nowInNY();
  const yesterday = schedule[(day + 6) % 7];
  const today = schedule[day];
  if (yesterday && min + 1440 < yesterday.close) return openFor(yesterday.close - 1440 - min, yesterday.close);
  if (today && min >= today.open && min < today.close) return openFor(today.close - min, today.close);
  if (today && min < today.open) return { state: 'closed', text: `Closed · opens ${fmt(today.open)}` };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (schedule[d]) return { state: 'closed', text: `Closed · opens ${i === 1 ? 'tomorrow' : DAY_NAMES[d]} ${fmt(schedule[d].open)}` };
  }
  return null;
}

const statusEl = document.querySelector('[data-status]');
function render() {
  const { day } = nowInNY();
  const col = dayCells.findIndex((th) => Number(th.dataset.day) === day);
  dayCells.forEach((th, i) => th.classList.toggle('is-today', i === col));
  [openRow, closeRow].forEach((row) => row.forEach((td, i) => td.classList.toggle('is-today', i === col)));
  if (!hasHours) return;
  const s = status();
  if (!s) return;
  statusEl.dataset.state = s.state;
  statusEl.querySelector('[data-status-text]').textContent = s.text;
  statusEl.hidden = false;
}
render();
setInterval(render, 60_000);

// ---------- phone dock ----------
const dock = document.querySelector('[data-dock]');
const actions = document.querySelector('[data-actions]');
if (dock && actions && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => dock.classList.toggle('is-shown', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(actions);
}
