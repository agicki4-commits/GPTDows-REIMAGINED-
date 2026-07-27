/* Постоянное состояние системы: настройки, файлы, позиции значков.
   Хранится в localStorage под одним ключом. */
import { bus } from './bus.js';

const KEY = 'gptdows.reimagined.v1';

const defaults = {
  user:      { name: 'Пользователь' },
  wallpaper: 'assets/wallpapers/aurora.jpg',
  wallFit:   'cover',
  accent:    { h: 205, s: 85, l: 55 },
  glass:     { blur: 22, opacity: 100 },
  animations: true,
  taskbarSmall: false,
  volume: 65,
  muted: false,
  wifi: true,
  gadgets: ['clock', 'weather', 'meter'],
  iconPositions: {},
  notepadDrafts: {},
  firstRun: true
};

function clone(o){ return JSON.parse(JSON.stringify(o)); }

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return clone(defaults);
    return { ...clone(defaults), ...JSON.parse(raw) };
  }catch{
    return clone(defaults);
  }
}

export const state = load();

let saveTimer = null;
export function save(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try{ localStorage.setItem(KEY, JSON.stringify(state)); }
    catch(err){ console.warn('Не удалось сохранить состояние', err); }
  }, 180);
}

/** Изменить настройку и разослать событие. */
export function setSetting(path, value){
  const parts = path.split('.');
  let obj = state;
  for(let i = 0; i < parts.length - 1; i++){
    if(typeof obj[parts[i]] !== 'object' || obj[parts[i]] === null) obj[parts[i]] = {};
    obj = obj[parts[i]];
  }
  obj[parts.at(-1)] = value;
  save();
  bus.emit('setting:changed', path, value);
}

export function resetAll(){
  localStorage.removeItem(KEY);
  location.reload();
}
