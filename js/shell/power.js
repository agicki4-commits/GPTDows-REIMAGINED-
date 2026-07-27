/* ==========================================================================
   Питание: выключение, перезагрузка, выход из системы
   ========================================================================== */
import * as wm from '../core/wm.js';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function sequence(text, after){
  const screen = document.getElementById('power-screen');
  document.getElementById('power-text').textContent = text;
  screen.classList.remove('hidden');
  document.getElementById('shell').classList.add('hidden');

  // Закрываем окна «по-настоящему»
  wm.list().forEach(w => w.el.remove());
  await sleep(1700);
  await after(screen);
}

export function shutdown(){
  return sequence('Завершение работы…', async (screen) => {
    screen.innerHTML = `
      <div class="power-inner">
        <div class="power-text" style="font-size:15px;opacity:.7">Теперь питание компьютера можно отключить.</div>
        <button class="btn" id="power-again">Включить снова</button>
      </div>`;
    screen.querySelector('#power-again').addEventListener('click', () => location.reload());
  });
}

export function restart(){
  return sequence('Перезагрузка…', async () => location.reload());
}

export function logoff(){
  return sequence('Выход из системы…', async (screen) => {
    screen.classList.add('hidden');
    screen.innerHTML = `
      <div class="power-inner"><div class="spinner"></div>
      <div class="power-text" id="power-text">Завершение работы…</div></div>`;
    const { showLogin } = await import('./boot.js');
    await showLogin();
    document.getElementById('shell').classList.remove('hidden');
  });
}
