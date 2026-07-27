/* ==========================================================================
   Реестр приложений: описание + ленивая загрузка модулей
   ========================================================================== */
import * as wm from './wm.js';

export const apps = [
  { id:'explorer', name:'Проводник',        iconName:'folder',   desc:'Файлы и папки',       load:() => import('../apps/explorer.js'),  onDesktop:true, pinned:true },
  { id:'notepad',  name:'Блокнот',          iconName:'notepad',  desc:'Текстовый редактор',  load:() => import('../apps/notepad.js'),   onDesktop:true, pinned:true },
  { id:'calc',     name:'Калькулятор',      iconName:'calc',     desc:'Считает всё',         load:() => import('../apps/calculator.js'),pinned:true },
  { id:'terminal', name:'Терминал',         iconName:'terminal', desc:'Командная строка',    load:() => import('../apps/terminal.js'),  pinned:true },
  { id:'browser',  name:'Обозреватель',     iconName:'browser',  desc:'Интернет по-своему',  load:() => import('../apps/browser.js'),   onDesktop:true, pinned:true },
  { id:'paint',    name:'Paint',            iconName:'paint',    desc:'Рисование',           load:() => import('../apps/paint.js'),     pinned:true },
  { id:'media',    name:'Медиаплеер',       iconName:'media',    desc:'Музыка и визуализация',load:() => import('../apps/media.js') },
  { id:'games',    name:'Игры',             iconName:'games',    desc:'Сапёр и Змейка',      load:() => import('../apps/games.js'),     onDesktop:true },
  { id:'store',    name:'Магазин',          iconName:'store',    desc:'Каталог приложений',  load:() => import('../apps/store.js') },
  { id:'taskmgr',  name:'Диспетчер задач',  iconName:'taskmgr',  desc:'Процессы и нагрузка', load:() => import('../apps/taskmgr.js') },
  { id:'settings', name:'Параметры',        iconName:'settings', desc:'Настройка системы',   load:() => import('../apps/settings.js'),  onDesktop:true, pinned:true },
  { id:'about',    name:'О системе',        iconName:'info',     desc:'Сведения о GPTDows',  load:() => import('../apps/about.js') },
  { id:'avast',    name:'Avast Antivirus',  iconName:'shield',   desc:'Защита от угроз',     load:() => import('../apps/avast.js'),     onDesktop:true, pinned:true }
];

export const byId = (id) => apps.find(a => a.id === id);

const loading = new Set();

/** Запустить приложение. args передаются в launch() модуля. */
export async function launch(id, args){
  const app = byId(id);
  if(!app){ console.warn('Нет такого приложения:', id); return null; }

  // Уже открыто? — просто показать
  const existing = wm.list().find(w => w.appId === id);
  if(existing && !args?.forceNew){
    if(existing.minimized) wm.restore(existing.id);
    else wm.focus(existing.id);
    if(args && typeof existing.cfg.onArgs === 'function') existing.cfg.onArgs(args);
    return existing;
  }

  if(loading.has(id)) return null;
  loading.add(id);
  try{
    const mod = await app.load();
    return mod.launch?.(args) ?? null;
  }catch(err){
    console.error(`Ошибка запуска «${app.name}»:`, err);
    const { dialog } = await import('./ui.js');
    dialog.alert(`Не удалось запустить «${app.name}».\n${err.message}`, { title:'Ошибка', iconName:'error' });
    return null;
  }finally{
    loading.delete(id);
  }
}
