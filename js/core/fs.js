/* ==========================================================================
   Виртуальная файловая система (в localStorage)
   Узел: { type:'dir'|'file', name, children?:{}, content?:string, kind?, created, modified }
   ========================================================================== */
import { bus } from './bus.js';

const KEY = 'gptdows.fs.v1';

const now = () => Date.now();
const dir  = (children = {}) => ({ type:'dir', children, created:now(), modified:now() });
const file = (content = '', kind = 'text') => ({ type:'file', content, kind, created:now(), modified:now() });

function seed(){
  return dir({
    'Рабочий стол': dir({
      'Читай меня.txt': file(
`Добро пожаловать в GPTDows [REIMAGINED]!

Что здесь есть:
  • Настоящий оконный менеджер — тащите за заголовок, тяните края,
    бросьте окно к краю экрана для Aero Snap.
  • Меню «Пуск» с поиском (просто начните печатать).
  • Проводник, Блокнот, Терминал, Калькулятор, Paint и другое.
  • Гаджеты на рабочем столе — как в старые добрые времена.

Горячие клавиши:
  Win / Esc        — меню «Пуск»
  Win + D          — свернуть все окна
  Win + ← / →      — привязать окно к краю
  Win + ↑ / ↓      — развернуть / свернуть
  Alt + Tab        — переключение окон
  Win + Tab        — Flip 3D
  F5               — обновить содержимое папки

Приятной работы!`),
      'Заметки.txt': file('Список дел:\n1. Освоить GPTDows\n2. Поставить обои покрасивее\n3. Выиграть в сапёра\n')
    }),
    'Документы': dir({
      'Проекты': dir({
        'идея.txt': file('Переделать Windows на HTML.\nСтатус: сделано ✅\n')
      }),
      'Резюме.txt': file('Опыт: строил операционные системы в браузере.\n')
    }),
    'Изображения': dir({
      'Обои': dir({
        'aurora.jpg':  file('assets/wallpapers/aurora.jpg', 'image'),
        'harmony.jpg': file('assets/wallpapers/harmony.jpg', 'image'),
        'ember.jpg':   file('assets/wallpapers/ember.jpg', 'image')
      })
    }),
    'Музыка': dir({}),
    'Загрузки': dir({}),
    'Windows': dir({
      'System32': dir({
        'kernel.sys': file('// ядро GPTDows\n', 'system'),
        'aero.dll':   file('// стекло и блики\n', 'system')
      })
    })
  });
}

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(raw) return JSON.parse(raw);
  }catch{ /* повреждено — пересоздаём */ }
  return seed();
}

let root = load();
let timer = null;

export function persist(){
  clearTimeout(timer);
  timer = setTimeout(() => {
    try{ localStorage.setItem(KEY, JSON.stringify(root)); }
    catch(e){ console.warn('ФС: не удалось сохранить', e); }
  }, 150);
}

/* ------------------------------------------------------------------ пути */
export function normalize(path){
  const parts = String(path).split('/').filter(p => p && p !== '.');
  const out = [];
  for(const p of parts){
    if(p === '..') out.pop();
    else out.push(p);
  }
  return '/' + out.join('/');
}
export const join = (...p) => normalize(p.join('/'));
export const parentOf = (path) => normalize(path.split('/').slice(0, -1).join('/') || '/');
export const baseName = (path) => normalize(path).split('/').filter(Boolean).pop() || '';
export const extOf = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');

/* ------------------------------------------------------------------ доступ */
export function getNode(path){
  const parts = normalize(path).split('/').filter(Boolean);
  let node = root;
  for(const p of parts){
    if(node?.type !== 'dir' || !node.children[p]) return null;
    node = node.children[p];
  }
  return node;
}

export function exists(path){ return !!getNode(path); }

export function list(path){
  const node = getNode(path);
  if(node?.type !== 'dir') return [];
  return Object.entries(node.children)
    .map(([name, n]) => ({
      name, path: join(path, name), type: n.type,
      kind: n.kind, size: n.type === 'file' ? (n.content?.length || 0) : null,
      modified: n.modified
    }))
    .sort((a, b) => (a.type === b.type)
      ? a.name.localeCompare(b.name, 'ru')
      : (a.type === 'dir' ? -1 : 1));
}

export function readFile(path){
  const n = getNode(path);
  return n?.type === 'file' ? n.content : null;
}

export function writeFile(path, content, kind = 'text'){
  const parent = getNode(parentOf(path));
  if(parent?.type !== 'dir') throw new Error('Папка не найдена: ' + parentOf(path));
  const name = baseName(path);
  const existing = parent.children[name];
  if(existing?.type === 'dir') throw new Error('Это папка: ' + name);
  parent.children[name] = existing
    ? { ...existing, content, kind, modified: now() }
    : file(content, kind);
  parent.modified = now();
  persist();
  bus.emit('fs:changed', parentOf(path));
  return true;
}

export function mkdir(path){
  const parent = getNode(parentOf(path));
  if(parent?.type !== 'dir') throw new Error('Папка не найдена');
  const name = baseName(path);
  if(parent.children[name]) throw new Error('Уже существует: ' + name);
  parent.children[name] = dir();
  parent.modified = now();
  persist();
  bus.emit('fs:changed', parentOf(path));
  return true;
}

export function remove(path){
  const p = parentOf(path), name = baseName(path);
  const parent = getNode(p);
  if(parent?.type !== 'dir' || !parent.children[name]) return false;
  delete parent.children[name];
  parent.modified = now();
  persist();
  bus.emit('fs:changed', p);
  return true;
}

export function rename(path, newName){
  const p = parentOf(path), old = baseName(path);
  const parent = getNode(p);
  if(parent?.type !== 'dir' || !parent.children[old]) return false;
  if(parent.children[newName]) throw new Error('Имя занято: ' + newName);
  // Сохраняем порядок ключей
  const rebuilt = {};
  for(const [k, v] of Object.entries(parent.children)){
    rebuilt[k === old ? newName : k] = v;
  }
  parent.children = rebuilt;
  parent.modified = now();
  persist();
  bus.emit('fs:changed', p);
  return true;
}

export function copy(src, destDir){
  const node = getNode(src);
  if(!node) return false;
  const target = getNode(destDir);
  if(target?.type !== 'dir') return false;
  let name = baseName(src);
  while(target.children[name]){
    const dot = name.lastIndexOf('.');
    name = dot > 0 ? `${name.slice(0,dot)} — копия${name.slice(dot)}` : `${name} — копия`;
  }
  target.children[name] = JSON.parse(JSON.stringify(node));
  persist();
  bus.emit('fs:changed', destDir);
  return true;
}

export function move(src, destDir){
  if(normalize(destDir).startsWith(normalize(src) + '/')) return false;   // в себя нельзя
  const node = getNode(src);
  const target = getNode(destDir);
  if(!node || target?.type !== 'dir') return false;
  const name = baseName(src);
  if(target.children[name]) return false;
  target.children[name] = node;
  remove(src);
  persist();
  bus.emit('fs:changed', destDir);
  return true;
}

/** Уникальное имя вида «Новая папка (2)». */
export function uniqueName(dirPath, base){
  const node = getNode(dirPath);
  if(node?.type !== 'dir' || !node.children[base]) return base;
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext  = dot > 0 ? base.slice(dot) : '';
  let i = 2;
  while(node.children[`${stem} (${i})${ext}`]) i++;
  return `${stem} (${i})${ext}`;
}

/** Поиск по имени, начиная с path. */
export function search(query, from = '/'){
  const q = query.toLowerCase();
  const out = [];
  (function walk(path){
    for(const item of list(path)){
      if(item.name.toLowerCase().includes(q)) out.push(item);
      if(item.type === 'dir' && out.length < 200) walk(item.path);
    }
  })(from);
  return out;
}

export function resetFs(){
  root = seed();
  persist();
  bus.emit('fs:changed', '/');
}

/** Иконка по типу файла. */
export function iconFor(item){
  if(item.type === 'dir') return 'folder';
  const e = extOf(item.name);
  if(['png','jpg','jpeg','gif','bmp','webp','svg'].includes(e)) return 'image';
  if(['txt','md','log','ini','json'].includes(e)) return 'notepad';
  if(['sys','dll','exe'].includes(e)) return 'settings';
  return 'file';
}

export const QUICK = [
  { label:'Рабочий стол', path:'/Рабочий стол', iconName:'computer' },
  { label:'Документы',    path:'/Документы',    iconName:'folder' },
  { label:'Изображения',  path:'/Изображения',  iconName:'image' },
  { label:'Музыка',       path:'/Музыка',       iconName:'media' },
  { label:'Загрузки',     path:'/Загрузки',     iconName:'folder' }
];
