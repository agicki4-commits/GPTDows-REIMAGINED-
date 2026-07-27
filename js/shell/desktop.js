/* ==========================================================================
   Рабочий стол: обои, значки, выделение рамкой, контекстное меню
   ========================================================================== */
import { state, setSetting } from '../core/state.js';
import { apps, launch } from '../core/registry.js';
import { icon } from '../core/icons.js';
import { contextMenu, dialog, notify } from '../core/ui.js';
import * as fs from '../core/fs.js';
import * as wm from '../core/wm.js';
import { bus } from '../core/bus.js';

const DESKTOP_DIR = '/Рабочий стол';
let iconsEl, wallEl;

export function initDesktop(){
  wallEl  = document.getElementById('wallpaper');
  iconsEl = document.getElementById('desktop-icons');

  applyWallpaper();
  renderIcons();

  bus.on('fs:changed', (path) => { if(path === DESKTOP_DIR) renderIcons(); });
  bus.on('setting:changed', (path) => {
    if(path === 'wallpaper' || path === 'wallFit') applyWallpaper();
  });

  const desktop = document.getElementById('desktop');
  desktop.addEventListener('pointerdown', onDesktopDown);
  desktop.addEventListener('contextmenu', onDesktopMenu);
}

/* ------------------------------------------------------------------ обои */
export function applyWallpaper(){
  const w = state.wallpaper;
  wallEl.style.backgroundImage = w ? `url("${w}")` : 'none';
  wallEl.style.backgroundColor = w ? '' : '#10314f';
  wallEl.style.backgroundSize = state.wallFit === 'contain' ? 'contain'
    : state.wallFit === 'tile' ? 'auto' : 'cover';
  wallEl.style.backgroundRepeat = state.wallFit === 'tile' ? 'repeat' : 'no-repeat';
}

/* ------------------------------------------------------------------ значки */
export function renderIcons(){
  iconsEl.replaceChildren();

  // 1) Системные ярлыки приложений
  const shortcuts = apps.filter(a => a.onDesktop).map(a => ({
    key: 'app:' + a.id, label: a.name, iconName: a.iconName,
    open: () => launch(a.id),
    kind: 'app', appId: a.id
  }));

  // 2) Корзина
  shortcuts.push({ key:'sys:recycle', label:'Корзина', iconName:'recycle', kind:'system',
    open: () => notify({ title:'Корзина', body:'Пусто. Совсем.', iconName:'recycle' }) });

  // 3) Файлы из папки «Рабочий стол»
  const files = fs.list(DESKTOP_DIR).map(item => ({
    key: 'fs:' + item.path, label: item.name,
    iconName: fs.iconFor(item), kind: item.type, path: item.path,
    open: () => openItem(item)
  }));

  [...shortcuts, ...files].forEach(makeIcon);
}

function makeIcon(def){
  const el = document.createElement('div');
  el.className = 'dicon';
  el.tabIndex = 0;
  el.dataset.key = def.key;
  el.innerHTML = `${icon(def.iconName, 44, 'ico')}<span class="lbl">${wm.escapeHtml(def.label)}</span>`;

  el.addEventListener('dblclick', () => def.open());
  el.addEventListener('keydown', (e) => {
    if(e.key === 'Enter'){ def.open(); }
    if(e.key === 'F2' && def.path) renameItem(def);
    if(e.key === 'Delete' && def.path) deleteItem(def);
  });
  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if(!e.shiftKey && !e.ctrlKey) clearSelection();
    el.classList.add('selected');
    el.focus();
  });
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation();
    clearSelection(); el.classList.add('selected');
    iconMenu(e.clientX, e.clientY, def);
  });

  iconsEl.appendChild(el);
}

function openItem(item){
  if(item.type === 'dir'){ launch('explorer', { path:item.path }); return; }
  const ext = fs.extOf(item.name);
  if(['png','jpg','jpeg','gif','webp','bmp','svg'].includes(ext)){
    const src = fs.readFile(item.path);
    if(src){
      setSetting('wallpaper', src);
      notify({ title:'Обои изменены', body:item.name, iconName:'image' });
    }
    return;
  }
  launch('notepad', { path:item.path });
}

function iconMenu(x, y, def){
  const items = [
    { label:'Открыть', iconName:'arrowRight', action:() => def.open() }
  ];
  if(def.path){
    const item = { name: def.label, path: def.path, type: def.kind };
    if(fs.extOf(def.label).match(/png|jpe?g|gif|webp|bmp/)){
      items.push({ label:'Сделать фоном рабочего стола', iconName:'image', action:() => {
        setSetting('wallpaper', fs.readFile(def.path));
        notify({ title:'Обои изменены', body:def.label, iconName:'image' });
      }});
    }
    if(def.kind !== 'dir'){
      items.push({ label:'Изменить в Блокноте', iconName:'notepad', action:() => launch('notepad', { path:def.path }) });
    }
    items.push({ separator:true });
    items.push({ label:'Переименовать', hint:'F2', action:() => renameItem(def) });
    items.push({ label:'Удалить', hint:'Del', iconName:'recycle', action:() => deleteItem(def) });
  }
  items.push({ separator:true });
  items.push({ label:'Свойства', iconName:'info', action:() => showProps(def) });
  contextMenu(x, y, items);
}

async function renameItem(def){
  if(!def.path) return;
  const { isProtected, refuse } = await import('../core/guard.js');
  if(isProtected(def.path)){ refuse(def.path); return; }
  const name = await dialog.prompt('Новое имя:', { title:'Переименование', value:def.label });
  if(!name || name === def.label) return;
  try{ fs.rename(def.path, name); }
  catch(err){ dialog.alert(err.message, { title:'Ошибка', iconName:'error' }); }
}

async function deleteItem(def){
  if(!def.path) return;
  const { isProtected, refuse } = await import('../core/guard.js');
  if(isProtected(def.path)){ refuse(def.path); return; }
  const ok = await dialog.confirm(`Удалить «${def.label}»?`, { title:'Удаление' });
  if(ok) fs.remove(def.path);
}

function showProps(def){
  const node = def.path ? fs.getNode(def.path) : null;
  const size = node?.type === 'file' ? `${node.content?.length || 0} байт` : '—';
  const when = node?.modified ? new Date(node.modified).toLocaleString('ru-RU') : '—';
  dialog.custom({
    title: `Свойства: ${def.label}`,
    iconName: def.iconName,
    html: `<table style="border-spacing:0 5px">
      <tr><td class="muted" style="padding-right:14px">Имя:</td><td>${wm.escapeHtml(def.label)}</td></tr>
      <tr><td class="muted">Тип:</td><td>${def.kind === 'dir' ? 'Папка' : def.kind === 'app' ? 'Приложение' : 'Файл'}</td></tr>
      <tr><td class="muted">Путь:</td><td>${wm.escapeHtml(def.path || 'Рабочий стол')}</td></tr>
      <tr><td class="muted">Размер:</td><td>${size}</td></tr>
      <tr><td class="muted">Изменён:</td><td>${when}</td></tr>
    </table>`,
    buttons:[{ label:'ОК', primary:true, value:true }]
  });
}

/* ------------------------------------------------------- выделение рамкой */
function clearSelection(){
  iconsEl.querySelectorAll('.dicon.selected').forEach(n => n.classList.remove('selected'));
}

function onDesktopDown(e){
  if(e.button !== 0 || e.target.closest('.dicon')) return;
  clearSelection();

  const box = document.getElementById('selection-box');
  const host = document.getElementById('desktop').getBoundingClientRect();
  const sx = e.clientX - host.left, sy = e.clientY - host.top;
  let moved = false;

  const move = (ev) => {
    const cx = ev.clientX - host.left, cy = ev.clientY - host.top;
    if(!moved && Math.hypot(cx - sx, cy - sy) < 4) return;
    moved = true;
    box.classList.remove('hidden');
    const x = Math.min(sx, cx), y = Math.min(sy, cy);
    const w = Math.abs(cx - sx), h = Math.abs(cy - sy);
    Object.assign(box.style, { left:x+'px', top:y+'px', width:w+'px', height:h+'px' });

    const r = { left:x + host.left, top:y + host.top, right:x + w + host.left, bottom:y + h + host.top };
    iconsEl.querySelectorAll('.dicon').forEach(ic => {
      const b = ic.getBoundingClientRect();
      const hit = !(b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom);
      ic.classList.toggle('selected', hit);
    });
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    box.classList.add('hidden');
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
}

/* -------------------------------------------------- контекстное меню стола */
function onDesktopMenu(e){
  if(e.target.closest('.dicon')) return;
  e.preventDefault();
  contextMenu(e.clientX, e.clientY, [
    { label:'Обновить', iconName:'refresh', hint:'F5', action:() => { renderIcons(); } },
    { separator:true },
    { label:'Создать', iconName:'plus', submenu:[
      { label:'Папку', iconName:'folder', action:() => createThing('dir') },
      { label:'Текстовый документ', iconName:'notepad', action:() => createThing('file') }
    ]},
    { separator:true },
    { label:'Сменить обои', iconName:'image', submenu:() => wallpaperSubmenu() },
    { label:'Персонализация', iconName:'settings', action:() => launch('settings', { section:'personalize' }) },
    { separator:true },
    { label:'Диспетчер задач', iconName:'taskmgr', action:() => launch('taskmgr') },
    { label:'Терминал здесь', iconName:'terminal', action:() => launch('terminal', { cwd:DESKTOP_DIR }) }
  ]);
}

function wallpaperSubmenu(){
  const walls = fs.list('/Изображения/Обои').filter(i => i.type === 'file');
  const items = walls.map(w => ({
    label: w.name, iconName:'image',
    action: () => { setSetting('wallpaper', fs.readFile(w.path)); }
  }));
  items.push({ separator:true });
  items.push({ label:'Сплошной цвет', iconName:'paint', action:() => setSetting('wallpaper', '') });
  return items;
}

function createThing(kind){
  const base = kind === 'dir' ? 'Новая папка' : 'Новый документ.txt';
  const name = fs.uniqueName(DESKTOP_DIR, base);
  const path = fs.join(DESKTOP_DIR, name);
  try{
    kind === 'dir' ? fs.mkdir(path) : fs.writeFile(path, '');
    notify({ title:'Создано', body:name, iconName: kind === 'dir' ? 'folder' : 'notepad', timeout:2500 });
  }catch(err){
    dialog.alert(err.message, { title:'Ошибка', iconName:'error' });
  }
}
