/* ==========================================================================
   Защита Windows и System32: пасхалка с нарастающими репликами
   ========================================================================== */
import { state, setSetting } from './state.js';
import { dialog, notify } from './ui.js';

/** Проверка: защищён ли путь (Windows и всё внутри). */
export function isProtected(path){
  if(!path) return false;
  const n = String(path).replace(/\/+$/, '');
  return n === '/Windows' || n.startsWith('/Windows/');
}

const REPLIES = [
  { title: 'Ну ты и оптимист…', body: 'Ну ты и оптимист... Зачем тебе удалять виндоус?!' },
  { title: 'Опять?', body: 'Серьёзно, ещё раз? Напоминаю: Windows нужен, чтобы ты прямо сейчас это читал.' },
  { title: 'Третья попытка', body: 'Так, я начинаю волноваться. Может, лучше почистим «Загрузки»? Там пусто, но зато безопасно.' },
  { title: 'Давай договоримся', body: 'Удали что-нибудь другое. Корзину, например. Она всё равно пустая — никто не расстроится.' },
  { title: 'System32 — это святое', body: 'System32 — это не просто папка. Это образ жизни. Половина интернета до сих пор шутит про её удаление.' },
  { title: 'Ты победил', body: 'Ладно. Твоя взяла. Запускаю удаление системных файлов…' },
  { title: 'Мы это уже проходили', body: 'Слушай, у нас с тобой уже целая история отношений на почве System32. Иди лучше в сапёра поиграй.' }
];

/** Получить текст реплики (для терминала). */
export function refuseText(path){
  const tries = state.sysGuardTries || 0;
  const idx = tries >= REPLIES.length ? REPLIES.length - 1 : tries;
  return REPLIES[idx].body;
}

/** UI-отказ: показать диалог или BSOD. */
export async function refuse(path, host){
  const tries = (state.sysGuardTries || 0) + 1;
  setSetting('sysGuardTries', tries);

  // Достижение за упорство
  if(tries === 10){
    setTimeout(() => notify({
      title: '🏆 Достижение: «Упорство»',
      body: 'Десять попыток удалить Windows. Система вами восхищается.',
      iconName: 'info', timeout: 7000
    }), 200);
  }

  const idx = tries >= REPLIES.length ? REPLIES.length - 1 : (tries - 1);
  const r = REPLIES[idx];

  // Шестая попытка — BSOD-спецэффект
  if(tries === 6){
    await showBsod(path, host);
    return;
  }

  await dialog.alert(r.body, { title: r.title, iconName: 'warn', host });
}

/* ---------------------------------------------------------------- BSOD */
async function showBsod(path, host){
  const name = path.split('/').filter(Boolean).pop() || 'SYSTEM32';

  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'bsod-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0a6ac9;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;color:#fff;flex-direction:column;padding:40px';
    overlay.innerHTML = `
      <div style="font-size:120px;font-weight:200;line-height:1">:(</div>
      <div style="font-size:20px;max-width:600px;text-align:center;margin-top:20px;line-height:1.6">
        На вашем ПК возникла проблема, и его нужно перезагрузить.
      </div>
      <div id="bsod-pct" style="font-size:16px;margin-top:30px;opacity:.8">0% завершено</div>
      <div style="margin-top:40px;font-size:13px;opacity:.7">Код ошибки: USER_TRIED_TO_DELETE_${name.toUpperCase().replace(/[^A-Z0-9]/g, '_')}</div>
    `;
    document.body.appendChild(overlay);

    const pctEl = overlay.querySelector('#bsod-pct');
    let pct = 0;
    const interval = setInterval(() => {
      pct += Math.floor(Math.random() * 12) + 4;
      if(pct >= 100){
        pct = 100;
        clearInterval(interval);
        setTimeout(() => showSmiley(overlay, resolve), 400);
      }
      pctEl.textContent = pct + '% завершено';
    }, 300);
  });
}

function showSmiley(overlay, resolve){
  overlay.innerHTML = `
    <div style="font-size:120px;font-weight:200;line-height:1">:)</div>
    <div style="font-size:18px;max-width:520px;text-align:center;margin-top:20px;line-height:1.7">
      Шучу. Ничего не удалено.<br>
      Windows на месте, System32 цела, все длл-ки спят спокойно.
    </div>
    <button id="bsod-ok" style="margin-top:36px;padding:10px 28px;border-radius:4px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.15);color:#fff;font-size:15px;cursor:pointer;font-family:inherit">
      Уф, ладно
    </button>
  `;
  overlay.querySelector('#bsod-ok').addEventListener('click', () => {
    overlay.remove();
    resolve();
  });
}
