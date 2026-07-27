/* ==========================================================================
   Панель задач: кнопки окон, превью, трей, часы, флайауты
   ========================================================================== */
import { bus } from '../core/bus.js';
import { state, setSetting } from '../core/state.js';
import { icon } from '../core/icons.js';
import * as wm from '../core/wm.js';
import { contextMenu, notify } from '../core/ui.js';
import { launch } from '../core/registry.js';
import { toggleStart } from './start.js';

let btnHost, trayHost, clockEl, peekTimer = null, currentFlyout = null;

export function initTaskbar(){
  btnHost  = document.getElementById('task-buttons');
  trayHost = document.getElementById('tray-icons');
  clockEl  = document.getElementById('tray-clock');

  document.getElementById('start-orb').addEventListener('click', (e) => {
    e.stopPropagation(); toggleStart();
  });

  document.getElementById('show-desktop').addEventListener('click', () => {
    wm.anyVisible() ? wm.minimizeAll() : wm.restoreAll();
  });
  document.getElementById('show-desktop').addEventListener('contextmenu', (e) => {
    e.preventDefault();
    contextMenu(e.clientX, e.clientY, [
      { label:'Свернуть все окна', action:() => wm.minimizeAll() },
      { label:'Восстановить окна', action:() => wm.restoreAll() }
    ]);
  });

  document.getElementById('taskbar').addEventListener('contextmenu', (e) => {
    if(e.target.closest('.task-btn') || e.target.closest('#tray')) return;
    e.preventDefault();
    contextMenu(e.clientX, e.clientY, [
      { label:'Диспетчер задач', iconName:'taskmgr', action:() => launch('taskmgr') },
      { separator:true },
      { label:'Показать рабочий стол', action:() => wm.minimizeAll() },
      { label:'Расположить окна каскадом', action:() => cascade() },
      { label:'Расположить окна рядом', action:() => tile() },
      { separator:true },
      { label:'Параметры панели задач', iconName:'settings', action:() => launch('settings', { section:'taskbar' }) }
    ]);
  });

  buildTray();
  startClock();

  ['win:open','win:close','win:focus','win:minimize','win:restore','win:title']
    .forEach(evt => bus.on(evt, renderButtons));
  renderButtons();
}

/* ---------------------------------------------------------- кнопки окон */
function renderButtons(){
  const active = wm.getActive();
  btnHost.replaceChildren();

  wm.list().forEach(win => {
    const b = document.createElement('button');
    b.className = 'task-btn' + (active && active.id === win.id && !win.minimized ? ' active' : '');
    b.dataset.id = win.id;
    b.innerHTML = `${icon(win.iconName, 19, 'tb-ico')}<span class="tb-text">${wm.escapeHtml(win.title)}</span>`;
    b.title = win.title;

    b.addEventListener('click', () => { hidePeek(); wm.toggleMinimize(win.id); });
    b.addEventListener('contextmenu', (e) => {
      e.preventDefault(); hidePeek();
      contextMenu(e.clientX, e.clientY, [
        { label:'Восстановить', disabled:!win.minimized, action:() => wm.restore(win.id) },
        { label:'Свернуть', disabled:win.minimized, action:() => wm.minimize(win.id) },
        { label: win.maximized ? 'Восстановить размер' : 'Развернуть', action:() => wm.toggleMaximize(win.id) },
        { separator:true },
        { label:'Закрыть', iconName:'error', action:() => wm.close(win.id) }
      ]);
    });
    b.addEventListener('pointerenter', () => schedulePeek(b, win));
    b.addEventListener('pointerleave', () => scheduleHidePeek());
    btnHost.appendChild(b);
  });
}

/* ------------------------------------------------------------ превью окон */
function schedulePeek(btn, win){
  clearTimeout(peekTimer);
  peekTimer = setTimeout(() => showPeek(btn, win), 420);
}
function scheduleHidePeek(){
  clearTimeout(peekTimer);
  peekTimer = setTimeout(() => {
    const host = document.getElementById('thumbs');
    if(!host.querySelector(':hover')) hidePeek();
  }, 260);
}
function hidePeek(){
  clearTimeout(peekTimer);
  document.getElementById('thumbs').replaceChildren();
}

function showPeek(btn, win){
  const host = document.getElementById('thumbs');
  host.replaceChildren();

  const card = document.createElement('div');
  card.className = 'thumb-peek glass-soft';
  card.innerHTML = `
    <div class="peek-card">
      <div class="peek-head">
        ${icon(win.iconName, 15, 'ph-ico')}
        <span class="ph-text">${wm.escapeHtml(win.title)}</span>
        <button class="ph-close" title="Закрыть">✕</button>
      </div>
      <div class="peek-body"></div>
    </div>`;

  card.querySelector('.ph-close').addEventListener('click', (e) => { e.stopPropagation(); hidePeek(); wm.close(win.id); });
  card.querySelector('.peek-card').addEventListener('click', () => {
    hidePeek();
    win.minimized ? wm.restore(win.id) : wm.focus(win.id);
  });
  card.addEventListener('pointerenter', () => clearTimeout(peekTimer));
  card.addEventListener('pointerleave', () => scheduleHidePeek());

  host.appendChild(card);

  // Мини-копия содержимого окна
  try{
    const body = card.querySelector('.peek-body');
    const clone = win.el.cloneNode(true);
    clone.style.cssText = 'position:static;animation:none;transform:none;box-shadow:none;border:none;background:transparent';
    const r = win.el.getBoundingClientRect();
    const scale = Math.min(170 / r.width, 102 / r.height);
    const holder = document.createElement('div');
    holder.className = 'pb-mini';
    holder.style.cssText = `width:${r.width}px;height:${r.height}px;transform:scale(${scale});`;
    holder.appendChild(clone);
    body.replaceChildren(holder);
  }catch{ /* превью не критично */ }

  const br = btn.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  card.style.left = Math.max(4, Math.min(br.left + br.width/2 - cr.width/2, window.innerWidth - cr.width - 4)) + 'px';
}

/* ------------------------------------------------------------------ трей */
function buildTray(){
  trayHost.replaceChildren();

  const mk = (name, title, onClick) => {
    const b = document.createElement('button');
    b.className = 'tray-btn';
    b.dataset.name = name;
    b.title = title;
    b.innerHTML = icon(name, 16);
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(b); });
    trayHost.appendChild(b);
    return b;
  };

  mk('bell', 'Центр уведомлений', () => flyout('bell', `
      <h4>Центр уведомлений</h4>
      <div class="fl-row"><span class="fl-label">Система обновлена</span></div>
      <div class="fl-row"><span class="fl-label">Резервных копий нет</span></div>
      <div class="fl-row"><span class="fl-label muted">Больше уведомлений нет</span></div>`));

  const net = mk(state.wifi ? 'wifi' : 'wifiOff', 'Сеть', () => networkFlyout());
  const vol = mk(state.muted ? 'volumeMute' : 'volume', 'Громкость', () => volumeFlyout());

  bus.on('setting:changed', (path) => {
    if(path === 'wifi') net.innerHTML = icon(state.wifi ? 'wifi' : 'wifiOff', 16);
    if(path === 'muted' || path === 'volume'){
      vol.innerHTML = icon(state.muted || state.volume === 0 ? 'volumeMute' : 'volume', 16);
    }
  });

  clockEl.addEventListener('click', (e) => { e.stopPropagation(); clockFlyout(); });
}

function flyout(key, html, onMount){
  const host = document.getElementById('flyouts');
  if(currentFlyout === key){ host.replaceChildren(); currentFlyout = null; return; }
  host.replaceChildren();
  currentFlyout = key;

  const fl = document.createElement('div');
  fl.className = 'flyout glass-soft';
  fl.innerHTML = html;
  host.appendChild(fl);
  onMount?.(fl);

  const off = (e) => {
    if(fl.contains(e.target) || e.target.closest('.tray-btn') || e.target.closest('.tray-clock')) return;
    host.replaceChildren(); currentFlyout = null;
    document.removeEventListener('pointerdown', off, true);
  };
  setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
}

function volumeFlyout(){
  flyout('vol', `
    <h4>Громкость</h4>
    <div class="fl-row">
      <button class="btn icon" id="fl-mute">${icon(state.muted ? 'volumeMute' : 'volume', 16)}</button>
      <input type="range" min="0" max="100" value="${state.volume}" id="fl-vol">
      <b id="fl-volval" style="min-width:32px;text-align:right">${state.volume}</b>
    </div>`, (fl) => {
    const range = fl.querySelector('#fl-vol'), out = fl.querySelector('#fl-volval');
    range.addEventListener('input', () => {
      out.textContent = range.value;
      setSetting('volume', +range.value);
      if(state.muted && +range.value > 0) setSetting('muted', false);
    });
    fl.querySelector('#fl-mute').addEventListener('click', () => {
      setSetting('muted', !state.muted);
      fl.querySelector('#fl-mute').innerHTML = icon(state.muted ? 'volumeMute' : 'volume', 16);
    });
  });
}

function networkFlyout(){
  const nets = ['GPTDows-Home', 'Aero_5G', 'Сосед сверху', 'FBI Surveillance Van'];
  flyout('net', `
    <h4>Сети Wi-Fi</h4>
    ${nets.map((n, i) => `
      <div class="fl-net${i === 0 && state.wifi ? ' on' : ''}" data-net="${n}">
        ${icon('wifi', 16)}
        <span class="fl-label">${n}</span>
        <span class="muted">${i === 0 && state.wifi ? 'подключено' : ''}</span>
      </div>`).join('')}
    <div class="fl-row" style="margin-top:8px">
      <span class="fl-label">Wi-Fi</span>
      <button class="btn" id="fl-wifi">${state.wifi ? 'Выключить' : 'Включить'}</button>
    </div>`, (fl) => {
    fl.querySelector('#fl-wifi').addEventListener('click', () => {
      setSetting('wifi', !state.wifi);
      notify({ title:'Сеть', body: state.wifi ? 'Wi-Fi включён' : 'Wi-Fi отключён', iconName: state.wifi ? 'wifi' : 'wifiOff', timeout:2500 });
      document.getElementById('flyouts').replaceChildren(); currentFlyout = null;
    });
    fl.querySelectorAll('.fl-net').forEach(n => n.addEventListener('click', () => {
      if(!state.wifi) return;
      fl.querySelectorAll('.fl-net').forEach(x => x.classList.remove('on'));
      n.classList.add('on');
      notify({ title:'Подключено', body:n.dataset.net, iconName:'wifi', timeout:2500 });
    }));
  });
}

let calMonth = null;
function clockFlyout(){
  const now = new Date();
  calMonth = calMonth || new Date(now.getFullYear(), now.getMonth(), 1);
  const render = () => `
    <div class="clock-big">${now.toLocaleTimeString('ru-RU', { hour:'2-digit', minute:'2-digit' })}</div>
    <div class="clock-sub">${now.toLocaleDateString('ru-RU', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</div>
    ${calendarHtml(calMonth, now)}`;

  flyout('clock', render(), (fl) => {
    const bind = () => {
      fl.querySelector('.cal-prev')?.addEventListener('click', () => {
        calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1);
        fl.innerHTML = render(); bind();
      });
      fl.querySelector('.cal-next')?.addEventListener('click', () => {
        calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1);
        fl.innerHTML = render(); bind();
      });
    };
    bind();
  });
}

function calendarHtml(month, today){
  const y = month.getFullYear(), m = month.getMonth();
  const first = new Date(y, m, 1);
  const startDow = (first.getDay() + 6) % 7;          // понедельник = 0
  const days = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();
  const names = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

  let cells = '';
  for(let i = 0; i < startDow; i++) cells += `<div class="cg-d cg-mut">${prevDays - startDow + i + 1}</div>`;
  for(let d = 1; d <= days; d++){
    const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
    cells += `<div class="cg-d${isToday ? ' cg-today' : ''}">${d}</div>`;
  }
  const tail = (7 - ((startDow + days) % 7)) % 7;
  for(let i = 1; i <= tail; i++) cells += `<div class="cg-d cg-mut">${i}</div>`;

  return `
    <div class="cal-head">
      <button class="cal-nav cal-prev">‹</button>
      <b>${month.toLocaleDateString('ru-RU', { month:'long', year:'numeric' })}</b>
      <button class="cal-nav cal-next">›</button>
    </div>
    <div class="cal-grid">
      ${names.map(n => `<div class="cg-h">${n}</div>`).join('')}
      ${cells}
    </div>`;
}

/* ------------------------------------------------------------------ часы */
function startClock(){
  const time = document.getElementById('clock-time');
  const date = document.getElementById('clock-date');
  const tick = () => {
    const d = new Date();
    time.textContent = d.toLocaleTimeString('ru-RU', { hour:'2-digit', minute:'2-digit' });
    date.textContent = d.toLocaleDateString('ru-RU');
    clockEl.title = d.toLocaleDateString('ru-RU', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  };
  tick();
  setInterval(tick, 1000);
}

/* --------------------------------------------------------- раскладка окон */
function cascade(){
  const host = document.getElementById('windows').getBoundingClientRect();
  wm.list().filter(w => !w.minimized).forEach((w, i) => {
    if(w.maximized) wm.unmaximize(w.id);
    const off = i * 28;
    Object.assign(w.el.style, {
      left: (20 + off) + 'px', top: (16 + off) + 'px',
      width: Math.min(680, host.width - 60 - off) + 'px',
      height: Math.min(460, host.height - 50 - off) + 'px'
    });
    wm.focus(w.id);
  });
}

function tile(){
  const list = wm.list().filter(w => !w.minimized);
  if(!list.length) return;
  const host = document.getElementById('windows').getBoundingClientRect();
  const cols = Math.ceil(Math.sqrt(list.length));
  const rows = Math.ceil(list.length / cols);
  const cw = host.width / cols, ch = host.height / rows;
  list.forEach((w, i) => {
    if(w.maximized) wm.unmaximize(w.id);
    const cx = i % cols, cy = Math.floor(i / cols);
    Object.assign(w.el.style, {
      left: Math.round(cx * cw) + 'px', top: Math.round(cy * ch) + 'px',
      width: Math.round(cw) + 'px', height: Math.round(ch) + 'px'
    });
  });
}

export { hidePeek };
