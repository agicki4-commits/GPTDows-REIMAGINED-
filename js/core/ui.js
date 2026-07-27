/* ==========================================================================
   Общие элементы интерфейса: диалоги, контекстные меню, уведомления
   ========================================================================== */
import { icon } from './icons.js';
import { escapeHtml } from './wm.js';

/* ------------------------------------------------------------------ диалоги */
/** Модальный диалог внутри окна (или на весь экран, если host не задан). */
function dialogBase({ host, title, iconName, message, html, buttons, onOpen }){
  const parent = host || document.getElementById('shell');
  const back = document.createElement('div');
  back.className = 'dialog-backdrop';
  back.innerHTML = `
    <div class="dialog" role="dialog" aria-modal="true">
      <div class="d-title">${icon(iconName || 'info', 15)}<span>${escapeHtml(title || 'GPTDows')}</span></div>
      <div class="d-body">
        ${iconName ? icon(iconName, 32, 'd-ico') : ''}
        <div class="grow">${html ?? `<div>${escapeHtml(message || '')}</div>`}</div>
      </div>
      <div class="d-foot"></div>
    </div>`;
  const foot = back.querySelector('.d-foot');

  return new Promise(resolve => {
    const done = (val) => { back.remove(); document.removeEventListener('keydown', onKey, true); resolve(val); };
    (buttons || [{ label:'ОК', value:true, primary:true }]).forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn' + (b.primary ? ' primary' : '');
      btn.textContent = b.label;
      btn.addEventListener('click', () => done(typeof b.value === 'function' ? b.value(back) : b.value));
      foot.appendChild(btn);
    });
    const onKey = (e) => {
      if(e.key === 'Escape'){ e.stopPropagation(); done(false); }
      if(e.key === 'Enter'){
        const prim = foot.querySelector('.btn.primary') || foot.lastElementChild;
        e.stopPropagation(); prim?.click();
      }
    };
    document.addEventListener('keydown', onKey, true);
    parent.appendChild(back);
    onOpen?.(back);
    setTimeout(() => (back.querySelector('input,textarea') || foot.querySelector('.btn.primary') || foot.firstElementChild)?.focus(), 30);
  });
}

export const dialog = {
  alert(message, { title = 'GPTDows', iconName = 'info', host } = {}){
    return dialogBase({ host, title, iconName, message, buttons:[{ label:'ОК', value:true, primary:true }] });
  },
  confirm(message, { title = 'Подтверждение', iconName = 'warn', host, okLabel = 'Да', cancelLabel = 'Нет' } = {}){
    return dialogBase({ host, title, iconName, message, buttons:[
      { label: okLabel, value:true, primary:true },
      { label: cancelLabel, value:false }
    ]});
  },
  prompt(message, { title = 'Ввод', value = '', host, placeholder = '' } = {}){
    return dialogBase({
      host, title, iconName:'info',
      html: `<div>${escapeHtml(message)}</div>
             <input class="field dlg-input" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}">`,
      buttons:[
        { label:'ОК', primary:true, value:(root) => root.querySelector('.dlg-input').value },
        { label:'Отмена', value:null }
      ]
    });
  },
  custom: dialogBase
};

/* --------------------------------------------------------- контекстное меню */
let openMenu = null;

/**
 * items: [{ label, iconName, hint, disabled, separator, checked, action, submenu:[...] }]
 */
export function contextMenu(x, y, items){
  closeMenu();
  const menu = buildMenu(items);
  document.getElementById('menus').appendChild(menu);
  positionMenu(menu, x, y);
  openMenu = menu;

  setTimeout(() => {
    document.addEventListener('pointerdown', onDocDown, true);
    document.addEventListener('keydown', onEsc, true);
  }, 0);
  return menu;
}

function buildMenu(items){
  const menu = document.createElement('div');
  menu.className = 'ctx-menu glass-soft';
  items.forEach(it => {
    if(it.separator){ menu.insertAdjacentHTML('beforeend', '<div class="ctx-sep"></div>'); return; }
    if(it.title){ menu.insertAdjacentHTML('beforeend', `<div class="ctx-title">${escapeHtml(it.title)}</div>`); return; }
    const el = document.createElement('div');
    el.className = 'ctx-item' + (it.disabled ? ' disabled' : '');
    el.innerHTML = `
      ${it.iconName ? icon(it.iconName, 16, 'ci') : (it.checked ? icon('check',14,'ci') : '<span class="ci"></span>')}
      <span>${escapeHtml(it.label)}</span>
      ${it.submenu ? '<span class="sub-arrow">▸</span>' : (it.hint ? `<span class="hint">${escapeHtml(it.hint)}</span>` : '')}`;

    if(!it.disabled){
      if(it.submenu){
        let sub = null;
        el.addEventListener('pointerenter', () => {
          menu.querySelectorAll('.ctx-menu').forEach(m => m.remove());
          sub = buildMenu(typeof it.submenu === 'function' ? it.submenu() : it.submenu);
          sub.style.position = 'fixed';
          document.getElementById('menus').appendChild(sub);
          const r = el.getBoundingClientRect();
          positionMenu(sub, r.right - 3, r.top - 4);
          sub.dataset.child = '1';
        });
        menu.addEventListener('pointerleave', () => sub?.remove(), { once:false });
      } else {
        el.addEventListener('click', () => { closeMenu(); it.action?.(); });
      }
    }
    menu.appendChild(el);
  });
  return menu;
}

function positionMenu(menu, x, y){
  menu.style.left = '-9999px'; menu.style.top = '0px';
  const r = menu.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  let nx = x, ny = y;
  if(nx + r.width > vw - 4) nx = Math.max(4, x - r.width);
  if(ny + r.height > vh - 4) ny = Math.max(4, vh - r.height - 4);
  menu.style.left = nx + 'px';
  menu.style.top = ny + 'px';
}

export function closeMenu(){
  document.getElementById('menus')?.replaceChildren();
  openMenu = null;
  document.removeEventListener('pointerdown', onDocDown, true);
  document.removeEventListener('keydown', onEsc, true);
}
function onDocDown(e){ if(!e.target.closest('.ctx-menu')) closeMenu(); }
function onEsc(e){ if(e.key === 'Escape') closeMenu(); }

/* ------------------------------------------------------------------ тосты */
export function notify({ title, body, iconName = 'info', timeout = 5000, onClick }){
  const host = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast glass-soft';
  el.innerHTML = `
    ${icon(iconName, 26, 't-ico')}
    <div class="grow">
      <div class="t-title">${escapeHtml(title || 'GPTDows')}</div>
      ${body ? `<div class="t-body">${escapeHtml(body)}</div>` : ''}
    </div>
    <button class="t-close" title="Закрыть">✕</button>`;

  const dismiss = () => {
    el.classList.add('out');
    el.addEventListener('animationend', () => el.remove(), { once:true });
    setTimeout(() => el.remove(), 400);
  };
  el.querySelector('.t-close').addEventListener('click', (e) => { e.stopPropagation(); dismiss(); });
  if(onClick) el.addEventListener('click', () => { onClick(); dismiss(); });
  host.appendChild(el);
  if(timeout) setTimeout(dismiss, timeout);
  return { dismiss };
}

/* ------------------------------------------------------------ мини-хелперы */
export function el(tag, attrs = {}, ...children){
  const node = document.createElement(tag);
  for(const [k, v] of Object.entries(attrs)){
    if(k === 'class') node.className = v;
    else if(k === 'html') node.innerHTML = v;
    else if(k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if(v !== null && v !== undefined) node.setAttribute(k, v);
  }
  children.flat().forEach(c => node.append(c?.nodeType ? c : document.createTextNode(c ?? '')));
  return node;
}
