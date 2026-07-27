/* ==========================================================================
   О системе: сведения, горячие клавиши, пасхалка
   ========================================================================== */
import * as wm from '../core/wm.js';
import { state } from '../core/state.js';
import { notify } from '../core/ui.js';

const KEYS = [
  ['Win', 'меню «Пуск»'],
  ['Win + D', 'свернуть/показать все окна'],
  ['Win + E', 'Проводник'],
  ['Win + R', 'Терминал'],
  ['Win + I', 'Параметры'],
  ['Win + ← / →', 'привязать окно к краю'],
  ['Win + ↑ / ↓', 'развернуть / свернуть'],
  ['Win + Tab', 'Flip 3D'],
  ['Alt + Tab', 'переключение окон'],
  ['Alt + F4', 'закрыть окно'],
  ['Ctrl + Shift + Esc', 'диспетчер задач'],
  ['F5', 'обновить (в Проводнике)'],
  ['F2 / Del', 'переименовать / удалить']
];

export function launch(){
  let clicks = 0;

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="scroll grow">
      <div class="ab-hero">
        <div class="orb-flag">
          <span class="pane p1"></span><span class="pane p2"></span>
          <span class="pane p3"></span><span class="pane p4"></span>
        </div>
        <h1>GPTDows <span style="opacity:.6;font-size:15px;letter-spacing:.2em">[REIMAGINED]</span></h1>
        <p>Версия 1.0 · сборка 7601.aero.glass</p>
      </div>
      <div class="ab-body">
        <p>Настольная операционная система, живущая в одной вкладке браузера.
           Написана на чистом HTML, CSS и ES-модулях — без единой внешней библиотеки.</p>

        <h3 style="margin:22px 0 8px;font-size:14px">Сведения о системе</h3>
        <table>
          <tr><td>Пользователь</td><td>${wm.escapeHtml(state.user.name)}</td></tr>
          <tr><td>Имя компьютера</td><td>${wm.escapeHtml(state.pc?.name || 'GPTDOWS-PC')}</td></tr>
          <tr><td>Рабочая группа</td><td>${wm.escapeHtml(state.pc?.workgroup || 'РАБОЧАЯ ГРУППА')}</td></tr>
          <tr><td>Процессор</td><td>Neural Core i9 «Transformer» @ 4.20 ГГц</td></tr>
          <tr><td>Логических ядер</td><td>${navigator.hardwareConcurrency || 8}</td></tr>
          <tr><td>Память</td><td>${navigator.deviceMemory || 16} ГБ</td></tr>
          <tr><td>Экран</td><td>${screen.width} × ${screen.height}</td></tr>
          <tr><td>Язык системы</td><td>${navigator.language}</td></tr>
          <tr><td>Акцент темы</td><td>H = ${state.accent.h}° · S = ${state.accent.s}% · L = ${state.accent.l}%</td></tr>
        </table>

        <h3 style="margin:22px 0 8px;font-size:14px">Горячие клавиши</h3>
        <div class="ab-keys">
          ${KEYS.map(([k, d]) => `<kbd>${k}</kbd><span>${d}</span>`).join('')}
        </div>

        <p style="margin-top:26px;color:#6b8296;font-size:11.5px">
          GPTDows [REIMAGINED] — учебный проект. Не связан с Microsoft Corporation.
          Все совпадения с реальными операционными системами намеренны и сделаны с любовью.
        </p>
      </div>
    </div>`;

  const win = wm.open({
    appId:'about', title:'О системе', iconName:'info',
    width: 560, height: 560, content: root
  });

  root.querySelector('.orb-flag').addEventListener('click', () => {
    clicks++;
    if(clicks === 5){
      clicks = 0;
      notify({
        title:'🎉 Пасхалка найдена!',
        body:'Вы кликнули по флагу пять раз. Держите: система вами гордится.',
        iconName:'info', timeout:6000
      });
      root.querySelector('.ab-hero').style.animation = 'orbSpin 1.2s ease-in-out 2 alternate';
      setTimeout(() => { root.querySelector('.ab-hero').style.animation = ''; }, 2600);
    }
  });

  return win;
}
