/* ==========================================================================
   Оконный менеджер: создание, перетаскивание, ресайз, Aero Snap, z-порядок
   ========================================================================== */
import { bus } from './bus.js';
import { icon } from './icons.js';
import { state } from './state.js';

const layer = () => document.getElementById('windows');

export const windows = new Map();   // id -> объект окна
let seq = 0;
let topZ = 100;
let activeId = null;
let snapPreview = null;

const SNAP_EDGE = 12;   // зона у края экрана

function bounds(){
  const l = layer().getBoundingClientRect();
  return { w: l.width, h: l.height };
}

/* ------------------------------------------------------------------ создание */
/**
 * open({ id, title, iconName, width, height, x, y, resizable, content, onMount, onClose, singleton })
 */
export function open(opts){
  const cfg = {
    title: 'Окно', iconName: 'file',
    width: 620, height: 430,
    resizable: true, minWidth: 280, minHeight: 170,
    singleton: true,
    ...opts
  };

  // Одно окно на приложение — просто активируем существующее
  if(cfg.singleton && cfg.appId){
    for(const w of windows.values()){
      if(w.appId === cfg.appId){ focus(w.id); if(w.minimized) restore(w.id); return w; }
    }
  }

  const id = cfg.id || `win${++seq}`;
  const b = bounds();
  const width = Math.min(cfg.width, b.w - 20);
  const height = Math.min(cfg.height, b.h - 20);
  const cascade = (windows.size % 7) * 26;
  const x = cfg.x ?? Math.max(8, Math.round((b.w - width) / 2) + cascade - 60);
  const y = cfg.y ?? Math.max(8, Math.round((b.h - height) / 2) + cascade - 70);

  const el = document.createElement('div');
  el.className = 'window';
  el.dataset.id = id;
  el.style.cssText = `left:${x}px; top:${y}px; width:${width}px; height:${height}px; z-index:${++topZ}`;
  el.innerHTML = `
    <div class="w-title">
      ${icon(cfg.iconName, 17, 'w-ico')}
      <span class="w-text">${escapeHtml(cfg.title)}</span>
      <div class="w-btns">
        <button class="w-btn min" title="Свернуть" aria-label="Свернуть">
          <svg viewBox="0 0 12 12"><path d="M2 9h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
        <button class="w-btn max" title="Развернуть" aria-label="Развернуть">
          <svg viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
        </button>
        <button class="w-btn close" title="Закрыть" aria-label="Закрыть">
          <svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3L3 9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>
        </button>
      </div>
    </div>
    <div class="w-body${cfg.bare ? ' no-chrome' : ''}"></div>
    ${cfg.resizable ? ['n','s','w','e','nw','ne','sw','se']
        .map(d => `<div class="w-resize rz-${d}" data-dir="${d}"></div>`).join('') : ''}
  `;

  const body = el.querySelector('.w-body');
  if(typeof cfg.content === 'string') body.innerHTML = cfg.content;
  else if(cfg.content instanceof Node) body.appendChild(cfg.content);

  layer().appendChild(el);

  const win = {
    id, el, body, appId: cfg.appId || id,
    title: cfg.title, iconName: cfg.iconName,
    minimized: false, maximized: false,
    prev: null, cfg,
    setTitle(t){
      this.title = t;
      el.querySelector('.w-text').textContent = t;
      bus.emit('win:title', this);
    },
    close(){ close(id); }
  };
  windows.set(id, win);

  bindTitle(win);
  if(cfg.resizable) bindResize(win);
  el.addEventListener('mousedown', () => focus(id), true);

  bus.emit('win:open', win);
  focus(id);

  cfg.onMount?.(win);
  if(cfg.maximized) maximize(id);
  return win;
}

/* ------------------------------------------------------------------ фокус */
export function focus(id){
  const win = windows.get(id);
  if(!win) return;
  if(activeId === id && win.el.style.zIndex == topZ) return;
  activeId = id;
  win.el.style.zIndex = ++topZ;
  windows.forEach(w => w.el.classList.toggle('inactive', w.id !== id || w.minimized));
  bus.emit('win:focus', win);
}

export function getActive(){ return windows.get(activeId) || null; }

/* ------------------------------------------------------------------ закрытие */
export function close(id){
  const win = windows.get(id);
  if(!win) return;
  if(win.cfg.onClose?.(win) === false) return;   // приложение может отменить

  const done = () => {
    win.el.remove();
    windows.delete(id);
    bus.emit('win:close', win);
    if(activeId === id){
      activeId = null;
      const next = [...windows.values()].filter(w => !w.minimized).pop();
      if(next) focus(next.id);
    }
  };
  if(state.animations){
    win.el.classList.add('closing');
    win.el.addEventListener('animationend', done, { once:true });
    setTimeout(done, 260);   // страховка
  } else done();
}

/* ------------------------------------------------------------------ свернуть */
export function minimize(id){
  const win = windows.get(id);
  if(!win || win.minimized) return;
  win.minimized = true;
  const finish = () => { win.el.style.display = 'none'; win.el.classList.remove('minimizing'); };
  if(state.animations){
    win.el.classList.add('minimizing');
    win.el.addEventListener('animationend', finish, { once:true });
    setTimeout(finish, 280);
  } else finish();
  win.el.classList.add('inactive');
  bus.emit('win:minimize', win);
  if(activeId === id){
    activeId = null;
    const next = [...windows.values()].filter(w => !w.minimized).pop();
    if(next) focus(next.id);
  }
}

export function restore(id){
  const win = windows.get(id);
  if(!win) return;
  win.minimized = false;
  win.el.style.display = '';
  if(state.animations){
    win.el.style.animation = 'winOpen .2s var(--ease-aero)';
    setTimeout(() => { win.el.style.animation = ''; }, 220);
  }
  focus(id);
  bus.emit('win:restore', win);
}

export function toggleMinimize(id){
  const win = windows.get(id);
  if(!win) return;
  if(win.minimized) restore(id);
  else if(activeId === id) minimize(id);
  else focus(id);
}

/* ------------------------------------------------------------------ развернуть */
export function maximize(id){
  const win = windows.get(id);
  if(!win || win.maximized) return;
  const r = win.el.getBoundingClientRect();
  const p = layer().getBoundingClientRect();
  win.prev = { left: r.left - p.left, top: r.top - p.top, width: r.width, height: r.height };
  win.maximized = true;
  win.el.classList.add('maximized', 'snapping');
  Object.assign(win.el.style, { left:'0px', top:'0px', width:'100%', height:'100%' });
  setTimeout(() => win.el.classList.remove('snapping'), 200);
  updateMaxButton(win);
  bus.emit('win:maximize', win);
}

export function unmaximize(id){
  const win = windows.get(id);
  if(!win || !win.maximized) return;
  win.maximized = false;
  win.el.classList.add('snapping');
  const p = win.prev || { left:60, top:40, width:620, height:430 };
  Object.assign(win.el.style, { left:p.left+'px', top:p.top+'px', width:p.width+'px', height:p.height+'px' });
  win.el.classList.remove('maximized');
  setTimeout(() => win.el.classList.remove('snapping'), 200);
  updateMaxButton(win);
  bus.emit('win:unmaximize', win);
}

export function toggleMaximize(id){
  const win = windows.get(id);
  if(!win || win.cfg.resizable === false) return;
  win.maximized ? unmaximize(id) : maximize(id);
}

function updateMaxButton(win){
  const btn = win.el.querySelector('.w-btn.max');
  if(!btn) return;
  btn.title = win.maximized ? 'Восстановить' : 'Развернуть';
  btn.innerHTML = win.maximized
    ? `<svg viewBox="0 0 12 12"><rect x="1.5" y="3.5" width="6" height="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 3V1.5h6.5V8H9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`
    : `<svg viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
}

/* ------------------------------------------------------------------ Snap */
function showSnap(rect){
  if(!snapPreview){
    snapPreview = document.createElement('div');
    snapPreview.id = 'snap-preview';
    layer().appendChild(snapPreview);
  }
  Object.assign(snapPreview.style, {
    left: rect.x+'px', top: rect.y+'px', width: rect.w+'px', height: rect.h+'px'
  });
}
function hideSnap(){ snapPreview?.remove(); snapPreview = null; }

function snapRect(zone){
  const b = bounds();
  switch(zone){
    case 'left':  return { x:0, y:0, w:b.w/2, h:b.h };
    case 'right': return { x:b.w/2, y:0, w:b.w/2, h:b.h };
    case 'max':   return { x:0, y:0, w:b.w, h:b.h };
    case 'tl':    return { x:0, y:0, w:b.w/2, h:b.h/2 };
    case 'tr':    return { x:b.w/2, y:0, w:b.w/2, h:b.h/2 };
    case 'bl':    return { x:0, y:b.h/2, w:b.w/2, h:b.h/2 };
    case 'br':    return { x:b.w/2, y:b.h/2, w:b.w/2, h:b.h/2 };
    default: return null;
  }
}

function zoneAt(mx, my){
  const b = bounds();
  const nearL = mx <= SNAP_EDGE, nearR = mx >= b.w - SNAP_EDGE;
  const nearT = my <= SNAP_EDGE, nearB = my >= b.h - SNAP_EDGE;
  if(nearT && nearL) return 'tl';
  if(nearT && nearR) return 'tr';
  if(nearB && nearL) return 'bl';
  if(nearB && nearR) return 'br';
  if(nearT) return 'max';
  if(nearL) return 'left';
  if(nearR) return 'right';
  return null;
}

function applySnap(win, zone){
  const r = snapRect(zone);
  if(!r) return;
  if(zone === 'max'){ maximize(win.id); return; }
  if(!win.maximized){
    const cur = win.el.getBoundingClientRect();
    const p = layer().getBoundingClientRect();
    win.prev = { left: cur.left - p.left, top: cur.top - p.top, width: cur.width, height: cur.height };
  }
  win.maximized = false;
  win.el.classList.remove('maximized');
  win.el.classList.add('snapping');
  Object.assign(win.el.style, { left:r.x+'px', top:r.y+'px', width:r.w+'px', height:r.h+'px' });
  setTimeout(() => win.el.classList.remove('snapping'), 200);
  updateMaxButton(win);
}

/* ------------------------------------------------------------------ перетаскивание */
function bindTitle(win){
  const bar = win.el.querySelector('.w-title');

  bar.querySelector('.min').addEventListener('click', e => { e.stopPropagation(); minimize(win.id); });
  bar.querySelector('.max').addEventListener('click', e => { e.stopPropagation(); toggleMaximize(win.id); });
  bar.querySelector('.close').addEventListener('click', e => { e.stopPropagation(); close(win.id); });
  bar.addEventListener('dblclick', e => { if(!e.target.closest('.w-btn')) toggleMaximize(win.id); });

  bar.addEventListener('pointerdown', (e) => {
    if(e.button !== 0 || e.target.closest('.w-btn')) return;
    focus(win.id);

    const p = layer().getBoundingClientRect();
    const r = win.el.getBoundingClientRect();
    let offX = e.clientX - r.left;
    let offY = e.clientY - r.top;
    let zone = null;
    let dragging = false;
    const startX = e.clientX, startY = e.clientY;
    const wasMax = win.maximized;

    const move = (ev) => {
      if(!dragging){
        if(Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        dragging = true;
        // Тянем развёрнутое окно -> восстанавливаем под курсором
        if(wasMax){
          const pw = win.prev?.width || 620;
          unmaximize(win.id);
          win.el.classList.remove('snapping');
          offX = pw * (offX / r.width);
          offY = Math.min(offY, 24);
        }
      }
      const nx = ev.clientX - p.left - offX;
      const ny = ev.clientY - p.top - offY;
      win.el.style.left = nx + 'px';
      win.el.style.top  = Math.max(-2, ny) + 'px';

      const z = zoneAt(ev.clientX - p.left, ev.clientY - p.top);
      if(z !== zone){
        zone = z;
        const rect = snapRect(z);
        rect ? showSnap(rect) : hideSnap();
      }
    };

    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      hideSnap();
      if(zone) applySnap(win, zone);
      else clampIntoView(win);
      document.body.style.cursor = '';
    };

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  });
}

function clampIntoView(win){
  const b = bounds();
  const r = win.el.getBoundingClientRect();
  const p = layer().getBoundingClientRect();
  let left = r.left - p.left, top = r.top - p.top;
  left = Math.min(Math.max(left, -r.width + 90), b.w - 90);
  top  = Math.min(Math.max(top, 0), b.h - 34);
  win.el.style.left = left + 'px';
  win.el.style.top = top + 'px';
}

/* ------------------------------------------------------------------ ресайз */
function bindResize(win){
  win.el.querySelectorAll('.w-resize').forEach(handle => {
    handle.addEventListener('pointerdown', (e) => {
      if(e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      focus(win.id);
      if(win.maximized) return;

      const dir = handle.dataset.dir;
      const p = layer().getBoundingClientRect();
      const r = win.el.getBoundingClientRect();
      const start = { x:e.clientX, y:e.clientY, left:r.left - p.left, top:r.top - p.top, w:r.width, h:r.height };
      const minW = win.cfg.minWidth, minH = win.cfg.minHeight;
      const b = bounds();

      const move = (ev) => {
        const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
        let { left, top, w, h } = start;

        if(dir.includes('e')) w = Math.max(minW, Math.min(start.w + dx, b.w - left));
        if(dir.includes('s')) h = Math.max(minH, Math.min(start.h + dy, b.h - top));
        if(dir.includes('w')){
          const nw = Math.max(minW, start.w - dx);
          left = start.left + (start.w - nw); w = nw;
          if(left < 0){ w += left; left = 0; }
        }
        if(dir.includes('n')){
          const nh = Math.max(minH, start.h - dy);
          top = start.top + (start.h - nh); h = nh;
          if(top < 0){ h += top; top = 0; }
        }
        Object.assign(win.el.style, { left:left+'px', top:top+'px', width:w+'px', height:h+'px' });
        bus.emit('win:resize', win);
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        bus.emit('win:resized', win);
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
  });
}

/* ------------------------------------------------------------------ прочее */
export function minimizeAll(){
  windows.forEach(w => { if(!w.minimized) minimize(w.id); });
}
export function restoreAll(){
  windows.forEach(w => { if(w.minimized) restore(w.id); });
}
export function anyVisible(){
  return [...windows.values()].some(w => !w.minimized);
}
export function list(){ return [...windows.values()]; }

export function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => (
    { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]
  ));
}

/* Снап с клавиатуры: Win+стрелки */
export function snapActive(zone){
  const win = getActive();
  if(!win) return;
  if(zone === 'down'){
    if(win.maximized) unmaximize(win.id); else minimize(win.id);
    return;
  }
  if(zone === 'up'){ maximize(win.id); return; }
  applySnap(win, zone);
}
