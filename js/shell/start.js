/* ==========================================================================
   Меню «Пуск»: закреплённые, все приложения, поиск, питание
   ========================================================================== */
import { apps, launch } from '../core/registry.js';
import { icon } from '../core/icons.js';
import { state } from '../core/state.js';
import { escapeHtml } from '../core/wm.js';
import { contextMenu, dialog } from '../core/ui.js';
import * as fs from '../core/fs.js';
import { shutdown, restart, logoff } from './power.js';

let menuEl, orbEl, isOpen = false, showAll = false;

export function initStart(){
  menuEl = document.getElementById('start-menu');
  orbEl  = document.getElementById('start-orb');

  document.addEventListener('pointerdown', (e) => {
    if(!isOpen) return;
    if(menuEl.contains(e.target) || orbEl.contains(e.target)) return;
    closeStart();
  }, true);
}

export function toggleStart(){ isOpen ? closeStart() : openStart(); }

export function openStart(){
  if(isOpen) return;
  isOpen = true; showAll = false;
  orbEl.classList.add('open');
  menuEl.classList.remove('hidden', 'closing');
  render();
  setTimeout(() => menuEl.querySelector('.sm-search input')?.focus(), 40);
}

export function closeStart(){
  if(!isOpen) return;
  isOpen = false;
  orbEl.classList.remove('open');
  menuEl.classList.add('closing');
  setTimeout(() => { menuEl.classList.add('hidden'); menuEl.classList.remove('closing'); }, 130);
}

export const startIsOpen = () => isOpen;

/* ------------------------------------------------------------------ отрисовка */
function render(query = ''){
  const q = query.trim().toLowerCase();
  const pinned = apps.filter(a => a.pinned);
  const shown = q
    ? apps.filter(a => a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q))
    : (showAll ? apps : pinned);

  const files = q ? fs.search(q).slice(0, 6) : [];

  menuEl.innerHTML = `
    <div class="sm-top">
      <div class="sm-left${showAll ? ' all' : ''}">
        <div class="sm-apps scroll">
          ${q ? `<div class="sm-group-title">Приложения</div>` : ''}
          ${shown.map(a => appRow(a, q)).join('') || (q ? '' : '')}
          ${q && files.length ? `<div class="sm-sep"></div><div class="sm-group-title">Файлы</div>` : ''}
          ${files.map(f => fileRow(f, q)).join('')}
          ${q && !shown.length && !files.length ? `<div class="sm-noresult">Ничего не найдено по запросу «${escapeHtml(query)}»</div>` : ''}
        </div>
        <button class="sm-allapps">
          <span class="arr">▸</span>
          <span>${showAll ? 'Назад' : 'Все программы'}</span>
        </button>
        <div class="sm-search">
          <input type="text" placeholder="Найти программы и файлы" value="${escapeHtml(query)}" spellcheck="false">
        </div>
      </div>

      <div class="sm-right">
        <div class="sm-user">
          <div class="su-av"></div>
          <div class="su-name">${escapeHtml(state.user.name)}</div>
        </div>
        ${link('folder',   'Документы',  () => launch('explorer', { path:'/Документы' }))}
        ${link('image',    'Изображения',() => launch('explorer', { path:'/Изображения' }))}
        ${link('media',    'Музыка',     () => launch('explorer', { path:'/Музыка' }))}
        <div class="sm-rsep"></div>
        ${link('computer', 'Компьютер',  () => launch('explorer', { path:'/' }))}
        ${link('settings', 'Параметры',  () => launch('settings'))}
        ${link('store',    'Магазин',    () => launch('store'))}
        <div class="sm-rsep"></div>
        ${link('taskmgr',  'Диспетчер задач', () => launch('taskmgr'))}
        ${link('info',     'Справка',    () => launch('about'))}
      </div>
    </div>

    <div class="sm-bottom">
      <button class="sm-power">${icon('power', 15)}<span>Завершение работы</span></button>
      <button class="sm-power-more" title="Другие варианты">▴</button>
    </div>`;

  bind(query);
}

function appRow(a, q){
  return `<div class="sm-app" data-app="${a.id}">
    ${icon(a.iconName, 26, 'sa-ico')}
    <div class="grow">
      <div class="sa-name">${highlight(a.name, q)}</div>
      <div class="sa-sub">${escapeHtml(a.desc)}</div>
    </div>
  </div>`;
}

function fileRow(f, q){
  return `<div class="sm-app" data-file="${escapeHtml(f.path)}" data-type="${f.type}">
    ${icon(fs.iconFor(f), 26, 'sa-ico')}
    <div class="grow">
      <div class="sa-name">${highlight(f.name, q)}</div>
      <div class="sa-sub">${escapeHtml(fs.parentOf(f.path))}</div>
    </div>
  </div>`;
}

function link(iconName, label, handler){
  const id = 'lnk' + Math.random().toString(36).slice(2, 8);
  queueMicrotask(() => menuEl.querySelector(`[data-lnk="${id}"]`)
    ?.addEventListener('click', () => { closeStart(); handler(); }));
  return `<div class="sm-link" data-lnk="${id}">${icon(iconName, 16, 'sl-ico')}<span>${label}</span></div>`;
}

function highlight(text, q){
  if(!q) return escapeHtml(text);
  const i = text.toLowerCase().indexOf(q);
  if(i < 0) return escapeHtml(text);
  return escapeHtml(text.slice(0, i)) +
    `<span class="sm-hl">${escapeHtml(text.slice(i, i + q.length))}</span>` +
    escapeHtml(text.slice(i + q.length));
}

function bind(query){
  menuEl.querySelectorAll('.sm-app[data-app]').forEach(row => {
    row.addEventListener('click', () => { closeStart(); launch(row.dataset.app); });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      contextMenu(e.clientX, e.clientY, [
        { label:'Открыть', action:() => { closeStart(); launch(row.dataset.app); } },
        { label:'Открыть новое окно', action:() => { closeStart(); launch(row.dataset.app, { forceNew:true }); } }
      ]);
    });
  });

  menuEl.querySelectorAll('.sm-app[data-file]').forEach(row => {
    row.addEventListener('click', () => {
      closeStart();
      const path = row.dataset.file;
      if(row.dataset.type === 'dir') launch('explorer', { path });
      else launch('notepad', { path });
    });
  });

  menuEl.querySelector('.sm-allapps').addEventListener('click', () => {
    showAll = !showAll;
    render();
  });

  const input = menuEl.querySelector('.sm-search input');
  input.addEventListener('input', () => {
    const val = input.value;
    const pos = input.selectionStart;
    render(val);
    const next = menuEl.querySelector('.sm-search input');
    next.focus();
    next.setSelectionRange(pos, pos);
  });
  input.addEventListener('keydown', (e) => {
    if(e.key === 'Enter'){
      const first = menuEl.querySelector('.sm-app');
      first?.click();
    }
    if(e.key === 'Escape'){ closeStart(); }
  });

  menuEl.querySelector('.sm-power').addEventListener('click', () => { closeStart(); shutdown(); });
  menuEl.querySelector('.sm-power-more').addEventListener('click', (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    contextMenu(r.left, r.top - 8, [
      { label:'Перезагрузка', iconName:'refresh', action:() => { closeStart(); restart(); } },
      { label:'Выход из системы', iconName:'user', action:() => { closeStart(); logoff(); } },
      { separator:true },
      { label:'Сброс системы…', iconName:'warn', action:async () => {
        closeStart();
        const ok = await dialog.confirm('Удалить все файлы и настройки GPTDows? Действие необратимо.',
          { title:'Сброс системы', iconName:'warn' });
        if(ok){
          localStorage.removeItem('gptdows.reimagined.v1');
          localStorage.removeItem('gptdows.fs.v1');
          location.reload();
        }
      }}
    ]);
  });
}
