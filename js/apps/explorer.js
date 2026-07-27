/* ==========================================================================
   Проводник: навигация, просмотр, создание/удаление/переименование
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';
import { icon } from '../core/icons.js';
import { contextMenu, dialog, notify } from '../core/ui.js';
import { bus } from '../core/bus.js';
import { setSetting } from '../core/state.js';

export function launch(args = {}){
  let cwd = args.path || '/';
  const history = [cwd];
  let hIndex = 0;
  let view = 'grid';
  let selected = null;

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="app-toolbar">
      <div class="ex-nav">
        <button class="btn icon nav-back" title="Назад">${icon('back', 13)}</button>
        <button class="btn icon nav-fwd" title="Вперёд">${icon('fwd', 13)}</button>
        <button class="btn icon nav-up" title="Вверх">${icon('up', 13)}</button>
      </div>
      <div class="ex-path"></div>
      <input class="field ex-search" placeholder="Поиск" spellcheck="false">
      <button class="btn icon view-toggle" title="Вид">▤</button>
    </div>
    <div class="app-main">
      <div class="ex-side"></div>
      <div class="ex-list grid scroll"></div>
    </div>
    <div class="app-status"><span class="st-count"></span><span class="st-sel"></span></div>`;

  const win = wm.open({
    appId: 'explorer', title: 'Проводник', iconName: 'folder',
    width: 780, height: 520, content: root,
    onArgs: (a) => { if(a.path) go(a.path); }
  });

  const pathEl   = root.querySelector('.ex-path');
  const sideEl   = root.querySelector('.ex-side');
  const listEl   = root.querySelector('.ex-list');
  const searchEl = root.querySelector('.ex-search');

  /* ------------------------------------------------------------ навигация */
  function go(path, push = true){
    cwd = fs.normalize(path);
    if(push){
      history.splice(hIndex + 1);
      history.push(cwd);
      hIndex = history.length - 1;
    }
    searchEl.value = '';
    render();
  }
  function back(){ if(hIndex > 0){ hIndex--; cwd = history[hIndex]; render(); } }
  function fwd(){ if(hIndex < history.length - 1){ hIndex++; cwd = history[hIndex]; render(); } }
  function up(){ if(cwd !== '/') go(fs.parentOf(cwd)); }

  root.querySelector('.nav-back').addEventListener('click', back);
  root.querySelector('.nav-fwd').addEventListener('click', fwd);
  root.querySelector('.nav-up').addEventListener('click', up);
  root.querySelector('.view-toggle').addEventListener('click', () => {
    view = view === 'grid' ? 'details' : 'grid';
    render();
  });
  searchEl.addEventListener('input', () => render());

  /* ------------------------------------------------------------ отрисовка */
  function render(){
    win.setTitle(cwd === '/' ? 'Компьютер' : fs.baseName(cwd));
    renderSide();
    renderPath();
    renderList();
    root.querySelector('.nav-back').disabled = hIndex === 0;
    root.querySelector('.nav-fwd').disabled  = hIndex === history.length - 1;
    root.querySelector('.nav-up').disabled   = cwd === '/';
  }

  function renderSide(){
    sideEl.innerHTML = `<div class="ex-side-title">Избранное</div>` +
      fs.QUICK.map(q => `
        <div class="ex-side-item${cwd === q.path ? ' active' : ''}" data-path="${q.path}">
          ${icon(q.iconName, 16)}<span>${q.label}</span>
        </div>`).join('') +
      `<div class="ex-side-title">Компьютер</div>
       <div class="ex-side-item${cwd === '/' ? ' active' : ''}" data-path="/">
         ${icon('computer', 16)}<span>Локальный диск (C:)</span>
       </div>`;
    sideEl.querySelectorAll('.ex-side-item').forEach(n =>
      n.addEventListener('click', () => go(n.dataset.path)));
  }

  function renderPath(){
    const parts = cwd.split('/').filter(Boolean);
    let acc = '';
    const crumbs = [`<span class="ex-crumb" data-p="/">Компьютер</span>`];
    parts.forEach(p => {
      acc += '/' + p;
      crumbs.push(`<span class="ex-crumb-sep">▸</span><span class="ex-crumb" data-p="${acc}">${wm.escapeHtml(p)}</span>`);
    });
    pathEl.innerHTML = crumbs.join('');
    pathEl.querySelectorAll('.ex-crumb').forEach(c =>
      c.addEventListener('click', () => go(c.dataset.p)));
  }

  function currentItems(){
    const q = searchEl.value.trim();
    return q ? fs.search(q, cwd) : fs.list(cwd);
  }

  function renderList(){
    const items = currentItems();
    listEl.className = `ex-list ${view} scroll`;
    selected = null;
    updateStatus(items);

    if(!items.length){
      listEl.innerHTML = `<div class="ex-empty">${searchEl.value ? 'Ничего не найдено' : 'Папка пуста'}</div>`;
      return;
    }

    if(view === 'grid'){
      listEl.innerHTML = items.map(it => `
        <div class="ex-item" data-path="${wm.escapeHtml(it.path)}" data-type="${it.type}" tabindex="0">
          ${icon(fs.iconFor(it), 38)}
          <span class="nm">${wm.escapeHtml(it.name)}</span>
        </div>`).join('');
    } else {
      listEl.innerHTML = `
        <table class="ex-table">
          <thead><tr><th class="c-ico"></th><th>Имя</th><th style="width:96px">Размер</th>
            <th style="width:84px">Тип</th><th style="width:130px">Изменён</th></tr></thead>
          <tbody>${items.map(it => `
            <tr data-path="${wm.escapeHtml(it.path)}" data-type="${it.type}">
              <td>${icon(fs.iconFor(it), 18)}</td>
              <td>${wm.escapeHtml(it.name)}</td>
              <td>${it.type === 'dir' ? '' : fmtSize(it.size)}</td>
              <td>${it.type === 'dir' ? 'Папка' : (fs.extOf(it.name).toUpperCase() || 'Файл')}</td>
              <td>${it.modified ? new Date(it.modified).toLocaleString('ru-RU', { dateStyle:'short', timeStyle:'short' }) : ''}</td>
            </tr>`).join('')}
          </tbody>
        </table>`;
    }
    bindItems();
  }

  function bindItems(){
    const nodes = listEl.querySelectorAll('[data-path]');
    nodes.forEach(n => {
      const path = n.dataset.path, type = n.dataset.type;
      n.addEventListener('click', () => {
        nodes.forEach(x => x.classList.remove('selected'));
        n.classList.add('selected');
        selected = { path, type };
        updateStatus(currentItems());
      });
      n.addEventListener('dblclick', () => openPath(path, type));
      n.addEventListener('keydown', (e) => { if(e.key === 'Enter') openPath(path, type); });
      n.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        nodes.forEach(x => x.classList.remove('selected'));
        n.classList.add('selected');
        selected = { path, type };
        itemMenu(e.clientX, e.clientY, path, type);
      });
    });
  }

  function updateStatus(items){
    root.querySelector('.st-count').textContent = `Элементов: ${items.length}`;
    root.querySelector('.st-sel').textContent = selected ? `Выбрано: ${fs.baseName(selected.path)}` : '';
  }

  function openPath(path, type){
    if(type === 'dir'){ go(path); return; }
    const ext = fs.extOf(path);
    if(['png','jpg','jpeg','gif','webp','bmp','svg'].includes(ext)){
      previewImage(path);
      return;
    }
    launch_app('notepad', { path });
  }

  function previewImage(path){
    const src = fs.readFile(path);
    dialog.custom({
      host: root,
      title: fs.baseName(path),
      html: `<div style="text-align:center">
               <img src="${wm.escapeHtml(src)}" style="max-width:420px;max-height:280px;border-radius:5px;box-shadow:0 4px 16px rgba(0,0,0,.3)">
             </div>`,
      buttons:[
        { label:'Сделать обоями', value:'wall', primary:true },
        { label:'Закрыть', value:false }
      ]
    }).then(r => {
      if(r === 'wall'){
        setSetting('wallpaper', src);
        notify({ title:'Обои изменены', body:fs.baseName(path), iconName:'image' });
      }
    });
  }

  /* -------------------------------------------------------- меню элемента */
  function itemMenu(x, y, path, type){
    const isImg = /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(path);
    contextMenu(x, y, [
      { label:'Открыть', iconName:'arrowRight', action:() => openPath(path, type) },
      ...(type === 'dir' ? [{ label:'Открыть в новом окне', action:() => launch_app('explorer', { path, forceNew:true }) }] : []),
      ...(isImg ? [{ label:'Сделать фоном стола', iconName:'image', action:() => {
        setSetting('wallpaper', fs.readFile(path));
        notify({ title:'Обои изменены', body:fs.baseName(path), iconName:'image' });
      }}] : []),
      ...(type === 'file' ? [{ label:'Изменить в Блокноте', iconName:'notepad', action:() => launch_app('notepad', { path }) }] : []),
      { separator:true },
      { label:'Копировать сюда', iconName:'file', action:() => { fs.copy(path, cwd); render(); } },
      { label:'Переименовать', hint:'F2', action:() => doRename(path) },
      { label:'Удалить', hint:'Del', iconName:'recycle', action:() => doDelete(path) },
      { separator:true },
      { label:'Свойства', iconName:'info', action:() => showProps(path, type) }
    ]);
  }

  listEl.addEventListener('contextmenu', (e) => {
    if(e.target.closest('[data-path]')) return;
    e.preventDefault();
    contextMenu(e.clientX, e.clientY, [
      { label:'Обновить', iconName:'refresh', hint:'F5', action:() => render() },
      { separator:true },
      { label:'Создать', iconName:'plus', submenu:[
        { label:'Папку', iconName:'folder', action:() => createThing('dir') },
        { label:'Текстовый документ', iconName:'notepad', action:() => createThing('file') }
      ]},
      { separator:true },
      { label:'Вид: ' + (view === 'grid' ? 'таблица' : 'плитка'), action:() => { view = view === 'grid' ? 'details' : 'grid'; render(); } },
      { label:'Открыть терминал здесь', iconName:'terminal', action:() => launch_app('terminal', { cwd }) }
    ]);
  });

  async function doRename(path){
    const { isProtected, refuse } = await import('../core/guard.js');
    if(isProtected(path)){ refuse(path, root); return; }
    const cur = fs.baseName(path);
    const name = await dialog.prompt('Новое имя:', { title:'Переименование', value:cur, host:root });
    if(!name || name === cur) return;
    try{ fs.rename(path, name); render(); }
    catch(err){ dialog.alert(err.message, { title:'Ошибка', iconName:'error', host:root }); }
  }

  async function doDelete(path){
    const { isProtected, refuse } = await import('../core/guard.js');
    if(isProtected(path)){ refuse(path, root); return; }
    const ok = await dialog.confirm(`Удалить «${fs.baseName(path)}»?`, { title:'Удаление', host:root });
    if(ok){ fs.remove(path); render(); }
  }

  function createThing(kind){
    const base = kind === 'dir' ? 'Новая папка' : 'Новый документ.txt';
    const name = fs.uniqueName(cwd, base);
    try{
      kind === 'dir' ? fs.mkdir(fs.join(cwd, name)) : fs.writeFile(fs.join(cwd, name), '');
      render();
    }catch(err){ dialog.alert(err.message, { title:'Ошибка', iconName:'error', host:root }); }
  }

  function showProps(path, type){
    const node = fs.getNode(path);
    dialog.custom({
      host: root, title:`Свойства: ${fs.baseName(path)}`, iconName: type === 'dir' ? 'folder' : 'file',
      html:`<table style="border-spacing:0 5px">
        <tr><td class="muted" style="padding-right:14px">Имя:</td><td>${wm.escapeHtml(fs.baseName(path))}</td></tr>
        <tr><td class="muted">Тип:</td><td>${type === 'dir' ? 'Папка' : 'Файл'}</td></tr>
        <tr><td class="muted">Путь:</td><td>${wm.escapeHtml(path)}</td></tr>
        <tr><td class="muted">Размер:</td><td>${type === 'dir'
          ? `${fs.list(path).length} элементов` : fmtSize(node?.content?.length || 0)}</td></tr>
        <tr><td class="muted">Изменён:</td><td>${node?.modified ? new Date(node.modified).toLocaleString('ru-RU') : '—'}</td></tr>
      </table>`,
      buttons:[{ label:'ОК', primary:true, value:true }]
    });
  }

  /* ------------------------------------------------------------ клавиши */
  root.addEventListener('keydown', (e) => {
    if(e.key === 'F5'){ e.preventDefault(); render(); }
    if(e.key === 'Backspace' && e.target === root) up();
    if(!selected) return;
    if(e.key === 'F2'){ e.preventDefault(); doRename(selected.path); }
    if(e.key === 'Delete'){ e.preventDefault(); doDelete(selected.path); }
  });
  root.tabIndex = 0;

  const off = bus.on('fs:changed', (p) => { if(p === cwd || fs.normalize(p) === cwd) render(); });
  win.cfg.onClose = () => { off(); return true; };

  render();
  return win;
}

function fmtSize(bytes){
  if(bytes == null) return '';
  if(bytes < 1024) return bytes + ' Б';
  if(bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / 1048576).toFixed(1) + ' МБ';
}

/* Обёртка, чтобы не конфликтовать с локальным именем launch */
function launch_app(id, args){
  import('../core/registry.js').then(m => m.launch(id, args));
}
