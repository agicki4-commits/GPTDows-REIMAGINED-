/* ==========================================================================
   Гаджеты рабочего стола: часы, погода, монитор ресурсов, заметка
   ========================================================================== */
import { state, setSetting, save } from '../core/state.js';
import { icon } from '../core/icons.js';
import { contextMenu } from '../core/ui.js';

let host;
const live = new Map();   // name -> { el, stop }

export function initGadgets(){
  host = document.getElementById('gadgets');
  (state.gadgets || []).forEach((name, i) => addGadget(name, i));
}

export function toggleGadget(name){
  if(live.has(name)) removeGadget(name);
  else {
    addGadget(name, live.size);
    if(!state.gadgets.includes(name)){ state.gadgets.push(name); save(); }
  }
}

export function hasGadget(name){ return live.has(name); }

function removeGadget(name){
  const g = live.get(name);
  if(!g) return;
  g.stop?.();
  g.el.remove();
  live.delete(name);
  state.gadgets = state.gadgets.filter(n => n !== name);
  save();
}

function addGadget(name, index){
  if(live.has(name)) return;
  const builders = { clock: buildClock, weather: buildWeather, meter: buildMeter, note: buildNote };
  const build = builders[name];
  if(!build) return;

  const el = document.createElement('div');
  el.className = `gadget ${name}`;
  el.innerHTML = `<button class="g-close" title="Закрыть гаджет">✕</button>`;

  const saved = state.gadgetPos?.[name];
  const top = saved?.top ?? (16 + index * 168);
  const right = saved?.right ?? 16;
  el.style.top = top + 'px';
  el.style.right = right + 'px';

  host.appendChild(el);
  const stop = build(el);
  live.set(name, { el, stop });

  el.querySelector('.g-close').addEventListener('click', () => removeGadget(name));
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation();
    contextMenu(e.clientX, e.clientY, [
      { label:'Закрыть гаджет', iconName:'error', action:() => removeGadget(name) }
    ]);
  });
  makeDraggable(el, name);
}

function makeDraggable(el, name){
  el.addEventListener('pointerdown', (e) => {
    if(e.target.closest('.g-close') || e.target.closest('textarea')) return;
    const hostRect = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const offX = e.clientX - r.left, offY = e.clientY - r.top;
    let moved = false;

    const move = (ev) => {
      moved = true;
      const left = Math.min(Math.max(0, ev.clientX - hostRect.left - offX), hostRect.width - r.width);
      const top  = Math.min(Math.max(0, ev.clientY - hostRect.top - offY), hostRect.height - r.height);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.right = 'auto';
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      if(moved){
        state.gadgetPos = state.gadgetPos || {};
        const r2 = el.getBoundingClientRect();
        state.gadgetPos[name] = { top: r2.top - hostRect.top, right: hostRect.width - (r2.right - hostRect.left) };
        el.style.left = 'auto';
        el.style.right = state.gadgetPos[name].right + 'px';
        save();
      }
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  });
}

/* ------------------------------------------------------------------ часы */
function buildClock(el){
  const ticks = Array.from({ length: 12 }, (_, i) =>
    `<span class="tick major" style="transform:rotate(${i * 30}deg)"></span>`).join('');
  el.insertAdjacentHTML('beforeend', `
    <div class="clock-face">
      ${ticks}
      <span class="hand h"></span><span class="hand m"></span><span class="hand s"></span>
      <span class="clock-pin"></span>
    </div>`);

  const h = el.querySelector('.hand.h'), m = el.querySelector('.hand.m'), s = el.querySelector('.hand.s');
  const tick = () => {
    const d = new Date();
    const sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
    h.style.transform = `rotate(${hr * 30}deg)`;
    m.style.transform = `rotate(${min * 6}deg)`;
    s.style.transform = `rotate(${sec * 6}deg)`;
  };
  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

/* ------------------------------------------------------------------ погода */
const WX = [
  { desc:'Ясно',            ico:'weather', t:[18, 27] },
  { desc:'Переменная облачность', ico:'weather', t:[12, 21] },
  { desc:'Небольшой дождь', ico:'weather', t:[8, 15] },
  { desc:'Пасмурно',        ico:'weather', t:[5, 12] }
];

function buildWeather(el){
  const pick = WX[Math.floor(Math.random() * WX.length)];
  const t = Math.round(pick.t[0] + Math.random() * (pick.t[1] - pick.t[0]));
  const days = ['Пн','Вт','Ср','Чт','Пт'].map(d =>
    `<div class="wx-day">${d}<b>${Math.round(t - 4 + Math.random() * 8)}°</b></div>`).join('');

  el.insertAdjacentHTML('beforeend', `
    <div class="g-title">Погода</div>
    <div class="wx-row">
      ${icon(pick.ico, 44, 'wx-ico')}
      <div>
        <div class="wx-temp">${t}°</div>
        <div class="wx-city">Сан-Хосе</div>
      </div>
    </div>
    <div class="wx-desc">${pick.desc}</div>
    <div class="wx-days">${days}</div>`);
  return null;
}

/* ------------------------------------------------------- монитор ресурсов */
function buildMeter(el){
  el.insertAdjacentHTML('beforeend', `
    <div class="g-title">Система</div>
    <svg width="0" height="0" style="position:absolute">
      <defs><linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#8fe0ff"/><stop offset="1" stop-color="#2f8fe0"/>
      </linearGradient></defs>
    </svg>
    ${gaugeRow('cpu', 'ЦП', 'Neural Core i9')}
    ${gaugeRow('ram', 'ОЗУ', '16 ГБ')}`);

  let cpu = 22, ram = 46;
  const paint = (key, val) => {
    const wrap = el.querySelector(`[data-g="${key}"]`);
    const circ = wrap.querySelector('.g-fg');
    const len = 2 * Math.PI * 20;
    circ.style.strokeDasharray = len;
    circ.style.strokeDashoffset = len * (1 - val / 100);
    wrap.querySelector('.g-val').textContent = Math.round(val) + '%';
  };
  const tick = () => {
    cpu = Math.max(4, Math.min(96, cpu + (Math.random() - 0.5) * 26));
    ram = Math.max(28, Math.min(88, ram + (Math.random() - 0.5) * 7));
    paint('cpu', cpu); paint('ram', ram);
  };
  tick();
  const id = setInterval(tick, 1600);
  return () => clearInterval(id);
}

function gaugeRow(key, label, sub){
  return `<div class="meter-row">
    <div class="gauge" data-g="${key}">
      <svg width="52" height="52" viewBox="0 0 48 48">
        <circle class="g-bg" cx="24" cy="24" r="20" fill="none" stroke-width="5"/>
        <circle class="g-fg" cx="24" cy="24" r="20" fill="none" stroke-width="5" stroke-linecap="round"/>
      </svg>
      <div class="g-val">0%</div>
    </div>
    <div class="meter-label"><b>${label}</b><span>${sub}</span></div>
  </div>`;
}

/* ------------------------------------------------------------------ заметка */
function buildNote(el){
  el.insertAdjacentHTML('beforeend', `
    <div class="g-title">Заметка</div>
    <textarea placeholder="Записать мысль…">${state.stickyNote || ''}</textarea>`);
  const ta = el.querySelector('textarea');
  ta.addEventListener('input', () => setSetting('stickyNote', ta.value));
  return null;
}
