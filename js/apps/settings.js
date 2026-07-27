/* ==========================================================================
   Параметры: персонализация, система, гаджеты, учётная запись, сброс
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';
import { state, setSetting } from '../core/state.js';
import { icon } from '../core/icons.js';
import { dialog, notify } from '../core/ui.js';
import { toggleGadget, hasGadget } from '../shell/gadgets.js';

const SECTIONS = [
  { id:'personalize', label:'Персонализация', iconName:'image' },
  { id:'colors',      label:'Цвета и стекло', iconName:'paint' },
  { id:'taskbar',     label:'Панель задач',   iconName:'computer' },
  { id:'gadgets',     label:'Гаджеты',        iconName:'clock' },
  { id:'account',     label:'Учётная запись', iconName:'user' },
  { id:'system',      label:'Система',        iconName:'settings' }
];

export function launch(args = {}){
  let section = args.section || 'personalize';

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="app-main">
      <div class="set-side"></div>
      <div class="set-body scroll"></div>
    </div>`;

  const win = wm.open({
    appId:'settings', title:'Параметры', iconName:'settings',
    width: 720, height: 540, content: root,
    onArgs: (a) => { if(a.section){ section = a.section; render(); } }
  });

  const sideEl = root.querySelector('.set-side');
  const bodyEl = root.querySelector('.set-body');

  function render(){
    sideEl.innerHTML = SECTIONS.map(s => `
      <div class="set-item${s.id === section ? ' active' : ''}" data-s="${s.id}">
        ${icon(s.iconName, 17)}<span>${s.label}</span>
      </div>`).join('');
    sideEl.querySelectorAll('.set-item').forEach(n =>
      n.addEventListener('click', () => { section = n.dataset.s; render(); }));

    ({
      personalize: renderPersonalize,
      colors: renderColors,
      taskbar: renderTaskbar,
      gadgets: renderGadgets,
      account: renderAccount,
      system: renderSystem
    })[section]();
  }

  /* ------------------------------------------------------- персонализация */
  function renderPersonalize(){
    const walls = fs.list('/Изображения/Обои')
      .filter(i => i.type === 'file')
      .map(i => ({ name:i.name, src: fs.readFile(i.path) }));

    bodyEl.innerHTML = `
      <h2>Персонализация</h2>
      <p class="sub">Фоновый рисунок рабочего стола</p>
      <div class="set-group">
        <div class="wall-grid">
          ${walls.map(w => `
            <div class="wall-item${state.wallpaper === w.src ? ' active' : ''}"
                 data-src="${wm.escapeHtml(w.src)}" style="background-image:url('${wm.escapeHtml(w.src)}')"
                 title="${wm.escapeHtml(w.name)}"></div>`).join('')}
          <div class="wall-item${!state.wallpaper ? ' active' : ''}" data-src=""
               style="background:linear-gradient(135deg,#10314f,#1c5480);display:grid;place-items:center;color:#cfe6f7;font-size:11px">
            Сплошной цвет
          </div>
        </div>
      </div>
      <div class="set-group">
        <h3>Положение</h3>
        <div class="set-row">
          <span class="lbl">Заполнение экрана</span>
          <select class="field" id="wall-fit">
            <option value="cover"${state.wallFit === 'cover' ? ' selected' : ''}>Заполнить</option>
            <option value="contain"${state.wallFit === 'contain' ? ' selected' : ''}>Вместить</option>
            <option value="tile"${state.wallFit === 'tile' ? ' selected' : ''}>Замостить</option>
          </select>
        </div>
        <div class="set-row">
          <span class="lbl">Свой URL изображения<small>Вставьте прямую ссылку на картинку</small></span>
          <input class="field" id="wall-url" placeholder="https://…" style="width:230px">
          <button class="btn" id="wall-apply">Применить</button>
        </div>
      </div>`;

    bodyEl.querySelectorAll('.wall-item').forEach(n =>
      n.addEventListener('click', () => { setSetting('wallpaper', n.dataset.src); render(); }));
    bodyEl.querySelector('#wall-fit').addEventListener('change', (e) => setSetting('wallFit', e.target.value));
    bodyEl.querySelector('#wall-apply').addEventListener('click', () => {
      const url = bodyEl.querySelector('#wall-url').value.trim();
      if(url){ setSetting('wallpaper', url); notify({ title:'Обои изменены', iconName:'image', timeout:2500 }); render(); }
    });
  }

  /* --------------------------------------------------------- цвета/стекло */
  function renderColors(){
    const presets = [205, 190, 160, 120, 90, 45, 25, 0, 330, 285, 260, 230];
    bodyEl.innerHTML = `
      <h2>Цвета и стекло</h2>
      <p class="sub">Настройте акцент оболочки и прозрачность окон</p>

      <div class="set-group">
        <h3>Акцентный цвет</h3>
        <div class="accent-dots">
          ${presets.map(h => `
            <div class="accent-dot${state.accent.h === h ? ' active' : ''}" data-h="${h}"
                 style="background:hsl(${h} ${state.accent.s}% ${state.accent.l}%)"></div>`).join('')}
        </div>
        <div class="set-row" style="margin-top:12px">
          <span class="lbl">Оттенок</span>
          <div class="hue-strip grow" id="hue"></div>
          <b style="min-width:44px;text-align:right">${state.accent.h}°</b>
        </div>
        <div class="set-row">
          <span class="lbl">Насыщенность</span>
          <input type="range" min="20" max="100" value="${state.accent.s}" id="sat" class="grow">
          <b style="min-width:44px;text-align:right">${state.accent.s}%</b>
        </div>
        <div class="set-row">
          <span class="lbl">Яркость</span>
          <input type="range" min="30" max="75" value="${state.accent.l}" id="lig" class="grow">
          <b style="min-width:44px;text-align:right">${state.accent.l}%</b>
        </div>
      </div>

      <div class="set-group">
        <h3>Прозрачность стекла</h3>
        <div class="set-row">
          <span class="lbl">Размытие<small>Сила эффекта Aero Glass</small></span>
          <input type="range" min="0" max="40" value="${state.glass.blur}" id="blur" class="grow">
          <b style="min-width:44px;text-align:right">${state.glass.blur}px</b>
        </div>
        <div class="set-row">
          <span class="lbl">Прозрачность</span>
          <input type="range" min="0" max="100" value="${state.glass.opacity}" id="op" class="grow">
          <b style="min-width:44px;text-align:right">${state.glass.opacity}%</b>
        </div>
      </div>`;

    bodyEl.querySelectorAll('.accent-dot').forEach(d =>
      d.addEventListener('click', () => { setSetting('accent', { ...state.accent, h:+d.dataset.h }); render(); }));

    const hue = bodyEl.querySelector('#hue');
    const pick = (e) => {
      const r = hue.getBoundingClientRect();
      const h = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 360);
      setSetting('accent', { ...state.accent, h });
      bodyEl.querySelector('#hue').nextElementSibling.textContent = h + '°';
    };
    hue.addEventListener('pointerdown', (e) => {
      pick(e);
      const mv = (ev) => pick(ev);
      const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); render(); };
      document.addEventListener('pointermove', mv);
      document.addEventListener('pointerup', up);
    });

    const bindRange = (id, apply) => {
      const el = bodyEl.querySelector('#' + id);
      el.addEventListener('input', () => {
        apply(+el.value);
        el.nextElementSibling.textContent = el.value + (id === 'blur' ? 'px' : '%');
      });
    };
    bindRange('sat',  v => setSetting('accent', { ...state.accent, s:v }));
    bindRange('lig',  v => setSetting('accent', { ...state.accent, l:v }));
    bindRange('blur', v => setSetting('glass', { ...state.glass, blur:v }));
    bindRange('op',   v => setSetting('glass', { ...state.glass, opacity:v }));
  }

  /* ------------------------------------------------------------ панель задач */
  function renderTaskbar(){
    bodyEl.innerHTML = `
      <h2>Панель задач</h2>
      <p class="sub">Внешний вид и поведение нижней панели</p>
      <div class="set-group">
        ${switchRow('tb-small', 'Маленькие значки', 'Уменьшает высоту панели', state.taskbarSmall)}
        ${switchRow('anim', 'Анимации окон', 'Плавное открытие и сворачивание', state.animations)}
      </div>
      <div class="set-group">
        <h3>Звук</h3>
        <div class="set-row">
          <span class="lbl">Громкость</span>
          <input type="range" min="0" max="100" value="${state.volume}" id="vol" class="grow">
          <b style="min-width:44px;text-align:right">${state.volume}%</b>
        </div>
        ${switchRow('mute', 'Без звука', '', state.muted)}
      </div>`;

    bind('#tb-small', v => setSetting('taskbarSmall', v));
    bind('#anim', v => setSetting('animations', v));
    bind('#mute', v => setSetting('muted', v));
    const vol = bodyEl.querySelector('#vol');
    vol.addEventListener('input', () => {
      setSetting('volume', +vol.value);
      vol.nextElementSibling.textContent = vol.value + '%';
    });
  }

  /* ------------------------------------------------------------ гаджеты */
  function renderGadgets(){
    const all = [
      { id:'clock',   label:'Часы',            desc:'Аналоговый циферблат', iconName:'clock' },
      { id:'weather', label:'Погода',          desc:'Прогноз на неделю',    iconName:'weather' },
      { id:'meter',   label:'Монитор ресурсов',desc:'Загрузка ЦП и памяти', iconName:'taskmgr' },
      { id:'note',    label:'Заметка',         desc:'Быстрые записи',       iconName:'note' }
    ];
    bodyEl.innerHTML = `
      <h2>Гаджеты</h2>
      <p class="sub">Мини-приложения на рабочем столе. Перетаскиваются мышью.</p>
      <div class="set-group">
        ${all.map(g => `
          <div class="set-row">
            ${icon(g.iconName, 26)}
            <span class="lbl">${g.label}<small>${g.desc}</small></span>
            <label class="switch"><input type="checkbox" data-g="${g.id}"${hasGadget(g.id) ? ' checked' : ''}><span class="track"></span></label>
          </div>`).join('')}
      </div>`;
    bodyEl.querySelectorAll('[data-g]').forEach(chk =>
      chk.addEventListener('change', () => toggleGadget(chk.dataset.g)));
  }

  /* ------------------------------------------------------------ аккаунт */
  function renderAccount(){
    bodyEl.innerHTML = `
      <h2>Учётная запись</h2>
      <p class="sub">Сведения о пользователе</p>
      <div class="set-group">
        <div class="set-row">
          ${icon('user', 46)}
          <span class="lbl"><b style="font-size:15px">${wm.escapeHtml(state.user.name)}</b>
            <small>Локальная учётная запись · Администратор</small></span>
          <button class="btn" id="rename">Изменить имя</button>
        </div>
      </div>
      <div class="set-group">
        <h3>Статистика сеанса</h3>
        <div class="set-row"><span class="lbl">Время работы</span><b id="uptime">—</b></div>
        <div class="set-row"><span class="lbl">Открыто окон</span><b>${wm.list().length}</b></div>
        <div class="set-row"><span class="lbl">Файлов на рабочем столе</span><b>${fs.list('/Рабочий стол').length}</b></div>
      </div>`;

    bodyEl.querySelector('#rename').addEventListener('click', async () => {
      const name = await dialog.prompt('Ваше имя:', { title:'Учётная запись', value:state.user.name, host:root });
      if(name){ setSetting('user.name', name); render(); }
    });

    const up = bodyEl.querySelector('#uptime');
    const tick = () => {
      if(!up.isConnected) return clearInterval(id);
      const s = Math.floor(performance.now() / 1000);
      up.textContent = `${Math.floor(s / 60)} мин ${s % 60} с`;
    };
    const id = setInterval(tick, 1000);
    tick();
  }

  /* ------------------------------------------------------------ система */
  function renderSystem(){
    const fsSize = new Blob([localStorage.getItem('gptdows.fs.v1') || '']).size;
    bodyEl.innerHTML = `
      <h2>Система</h2>
      <p class="sub">Сведения и обслуживание</p>
      <div class="set-group">
        <h3>Об устройстве</h3>
        <div class="set-row"><span class="lbl">Издание</span><b>GPTDows [REIMAGINED]</b></div>
        <div class="set-row"><span class="lbl">Версия</span><b>1.0 (сборка 7601.aero.glass)</b></div>
        <div class="set-row"><span class="lbl">Процессор</span><b>Neural Core i9 «Transformer»</b></div>
        <div class="set-row"><span class="lbl">Ядер</span><b>${navigator.hardwareConcurrency || 8}</b></div>
        <div class="set-row"><span class="lbl">Память</span><b>${navigator.deviceMemory || 16} ГБ</b></div>
        <div class="set-row"><span class="lbl">Экран</span><b>${screen.width} × ${screen.height}</b></div>
      </div>
      <div class="set-group">
        <h3>Хранилище</h3>
        <div class="set-row"><span class="lbl">Файловая система<small>Занято в localStorage</small></span>
          <b>${(fsSize / 1024).toFixed(1)} КБ</b></div>
        <div class="set-row">
          <span class="lbl">Сброс файловой системы<small>Вернуть стандартные папки и файлы</small></span>
          <button class="btn" id="reset-fs">Сбросить ФС</button>
        </div>
        <div class="set-row">
          <span class="lbl">Полный сброс<small>Удалить все настройки и файлы</small></span>
          <button class="btn" id="reset-all" style="color:#b03a2c">Сбросить всё</button>
        </div>
      </div>`;

    bodyEl.querySelector('#reset-fs').addEventListener('click', async () => {
      const ok = await dialog.confirm('Восстановить стандартные файлы? Ваши файлы будут удалены.',
        { title:'Сброс ФС', iconName:'warn', host:root });
      if(ok){ fs.resetFs(); notify({ title:'Файловая система сброшена', iconName:'info' }); render(); }
    });
    bodyEl.querySelector('#reset-all').addEventListener('click', async () => {
      const ok = await dialog.confirm('Удалить ВСЕ данные GPTDows и перезагрузить?',
        { title:'Полный сброс', iconName:'warn', host:root });
      if(ok){
        localStorage.removeItem('gptdows.reimagined.v1');
        localStorage.removeItem('gptdows.fs.v1');
        location.reload();
      }
    });
  }

  /* ------------------------------------------------------------ хелперы */
  function switchRow(id, label, desc, checked){
    return `<div class="set-row">
      <span class="lbl">${label}${desc ? `<small>${desc}</small>` : ''}</span>
      <label class="switch"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}><span class="track"></span></label>
    </div>`;
  }
  function bind(sel, fn){
    bodyEl.querySelector(sel)?.addEventListener('change', (e) => fn(e.target.checked));
  }

  render();
  return win;
}
