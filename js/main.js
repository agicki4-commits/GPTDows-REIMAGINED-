/* ==========================================================================
   GPTDows [REIMAGINED] — точка входа
   ========================================================================== */
import { state, setSetting } from './core/state.js';
import { runBoot, showLogin } from './shell/boot.js';
import { initTheme } from './shell/theme.js';
import { initDesktop } from './shell/desktop.js';
import { initTaskbar } from './shell/taskbar.js';
import { initStart } from './shell/start.js';
import { initGadgets } from './shell/gadgets.js';
import { initHotkeys } from './shell/hotkeys.js';
import { notify } from './core/ui.js';
import { launch } from './core/registry.js';

async function main(){
  initTheme();

  await runBoot();
  await showLogin();

  document.getElementById('shell').classList.remove('hidden');

  initStart();
  initDesktop();
  initTaskbar();
  initGadgets();
  initHotkeys();

  // Приветствие при первом запуске
  if(state.firstRun){
    setSetting('firstRun', false);
    setTimeout(() => notify({
      title:'Добро пожаловать в GPTDows!',
      body:'Нажмите «Пуск» или просто начните печатать. Двойной клик по «Читай меня.txt» — краткая инструкция.',
      iconName:'info', timeout:9000,
      onClick: () => launch('notepad', { path:'/Рабочий стол/Читай меня.txt' })
    }), 900);
  }

  window.addEventListener('contextmenu', (e) => {
    // Разрешаем системное меню только в полях ввода
    if(!e.target.closest('input, textarea')) e.preventDefault();
  });

  // Отладочный доступ из консоли
  window.GPTDows = { state, launch };
}

main().catch(err => {
  console.error('Критический сбой загрузки:', err);
  document.body.innerHTML = `
    <div style="display:grid;place-items:center;height:100%;background:#0a3a6b;color:#fff;
                font:16px 'Segoe UI',sans-serif;text-align:center;padding:2rem">
      <div>
        <div style="font-size:64px;margin-bottom:12px">:(</div>
        <p style="max-width:520px;line-height:1.6">GPTDows столкнулся с проблемой и не может продолжить загрузку.</p>
        <pre style="opacity:.65;font-size:12px;white-space:pre-wrap">${String(err?.message || err)}</pre>
        <button onclick="location.reload()" style="margin-top:18px;padding:8px 18px;border-radius:4px;
                border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.15);color:#fff;cursor:pointer">
          Перезагрузить
        </button>
      </div>
    </div>`;
});
