/* ==========================================================================
   Магазин: витрина встроенных приложений
   ========================================================================== */
import * as wm from '../core/wm.js';
import { apps, launch as launchApp } from '../core/registry.js';
import { icon } from '../core/icons.js';
import { notify } from '../core/ui.js';

export function launch(){
  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="scroll grow">
      <div class="st-hero">
        <h1>Магазин GPTDows</h1>
        <p>Все приложения уже установлены. Совершенно бесплатно, никаких подписок.</p>
      </div>
      <div class="st-grid"></div>
    </div>`;

  const win = wm.open({
    appId:'store', title:'Магазин', iconName:'store',
    width: 720, height: 540, content: root
  });

  const grid = root.querySelector('.st-grid');
  grid.innerHTML = apps.map(a => `
    <div class="st-card">
      ${icon(a.iconName, 46)}
      <b>${wm.escapeHtml(a.name)}</b>
      <p>${wm.escapeHtml(a.desc)}</p>
      <div class="st-rating">${'★'.repeat(4 + (a.id.length % 2))}${'☆'.repeat(1 - (a.id.length % 2))}</div>
      <button class="btn primary" data-a="${a.id}">Открыть</button>
    </div>`).join('');

  grid.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => {
    launchApp(b.dataset.a);
    notify({ title:'Запуск', body: apps.find(a => a.id === b.dataset.a)?.name, iconName:'store', timeout:2200 });
  }));

  return win;
}
