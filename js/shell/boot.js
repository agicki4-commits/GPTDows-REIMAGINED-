/* ==========================================================================
   Последовательность загрузки: BIOS -> логотип -> вход -> рабочий стол
   ========================================================================== */
import { state, setSetting } from '../core/state.js';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const BIOS_LINES = [
  'Detecting IDE drives ...............  <b>OK</b>',
  'Neural Core i9 "Transformer"........  <b>4200 MHz</b>',
  'Memory Test: 16384M ................  <b>OK</b>',
  'Initializing Aero Glass Subsystem ..  <b>OK</b>',
  'Loading GPTDows Kernel .............  <b>OK</b>',
  'Mounting virtual filesystem ........  <b>OK</b>',
  'Checking vibes .....................  <i>IMMACULATE</i>'
];

export async function runBoot(){
  const screen = document.getElementById('boot-screen');
  const bios   = document.getElementById('bios');
  const log    = document.getElementById('bios-log');
  const logo   = document.getElementById('boot-logo');

  // Быстрый пропуск по клику/клавише
  let skip = false;
  const onSkip = () => { skip = true; };
  document.addEventListener('keydown', onSkip, { once:true });
  document.addEventListener('pointerdown', onSkip, { once:true });
  const wait = async (ms) => { if(!skip) await sleep(ms); };

  for(const line of BIOS_LINES){
    log.innerHTML += line + '\n';
    await wait(160 + Math.random() * 130);
  }
  await wait(320);

  bios.style.display = 'none';
  logo.classList.add('show');
  await wait(1900);

  screen.classList.add('fade-out');
  await sleep(skip ? 0 : 450);
  screen.classList.add('hidden');
  screen.classList.remove('fade-out');
  document.removeEventListener('keydown', onSkip);
  document.removeEventListener('pointerdown', onSkip);
}

export function showLogin(){
  return new Promise(resolve => {
    const screen = document.getElementById('login-screen');
    const nameEl = document.getElementById('login-name');
    const pass   = document.getElementById('login-pass');
    const go     = document.getElementById('login-go');

    nameEl.textContent = state.user.name;
    screen.classList.remove('hidden');
    setTimeout(() => pass.focus(), 120);

    const enter = async () => {
      screen.classList.add('fade-out');
      await sleep(450);
      screen.classList.add('hidden');
      screen.classList.remove('fade-out');
      pass.value = '';
      resolve();
    };

    go.addEventListener('click', enter);
    pass.addEventListener('keydown', (e) => { if(e.key === 'Enter') enter(); });

    document.getElementById('login-power').addEventListener('click', async () => {
      const { shutdown } = await import('./power.js');
      screen.classList.add('hidden');
      shutdown();
    });

    // Смена имени двойным кликом по аватару
    document.getElementById('login-avatar').addEventListener('dblclick', async () => {
      const { dialog } = await import('../core/ui.js');
      const name = await dialog.prompt('Как вас зовут?', { title:'Учётная запись', value:state.user.name });
      if(name){ setSetting('user.name', name); nameEl.textContent = name; }
    });
  });
}
