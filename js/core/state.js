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
  firstRun: true,
  pc:        { name: 'GPTDOWS-PC', workgroup: 'РАБОЧАЯ ГРУППА', desc: '' },
  audio:     { output: 'Динамики (Aero HD Audio)', bass: 40, treble: 55,
               balance: 0, enhance: true, startupSound: true },
  display:   { brightness: 100, contrast: 100, saturation: 100,
               hdr: false, nightLight: false, scale: 100 },
  avast:     { enabled: true, realtime: true, lastScan: null, threats: [], quarantine: [] },
  sysGuardTries: 0
};

function clone(o){ return JSON.parse(JSON.stringify(o)); }

/** Глубокое слияние: значения из saved переписывают defaults, но вложенные объекты дополняются. */
function deepMerge(saved, base){
  const out = { ...base };
  for(const k of Object.keys(saved)){
    if(saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) &&
       base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])){
      out[k] = deepMerge(saved[k], base[k]);
    } else {
      out[k] = saved[k];
    }
  }
  return out;
}

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return clone(defaults);
    return deepMerge(JSON.parse(raw), clone(defaults));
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
