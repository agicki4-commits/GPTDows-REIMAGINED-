/* ==========================================================================
   Параметры: 10 разделов — персонализация, экран, аудио, диск, система и др.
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
  { id:'display',     label:'Экран',          iconName:'display' },
  { id:'audio',       label:'Аудио',          iconName:'speaker' },
  { id:'taskbar',     label:'Панель задач',   iconName:'computer' },
  { id:'gadgets',     label:'Гаджеты',        iconName:'clock' },
  { id:'pc',          label:'Имя компьютера', iconName:'computer' },
  { id:'disk',        label:'Дисковод',       iconName:'disk' },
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
      display: renderDisplay,
      audio: renderAudio,
      taskbar: renderTaskbar,
      gadgets: renderGadgets,
      pc: renderPc,
      disk: renderDisk,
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

  /* -------------------------------------------------------------- Экран */
  function renderDisplay(){
    const d = state.display || {};
    const hdr = !!d.hdr;
    const night = !!d.nightLight;

    bodyEl.innerHTML = `
      <h2>Экран</h2>
      <p class="sub">Настройки яркости, контрастности и расширенного динамического диапазона</p>

      ${hdr ? `
      <div class="set-group" style="background:linear-gradient(90deg,#1a3e70,#3e7ab8,#f0a92c);border-radius:6px;padding:14px 18px;color:#fff;margin-bottom:20px">
        <div style="font-size:16px;font-weight:600">◆ HDR ВКЛЮЧЁН</div>
        <div style="font-size:11.5px;opacity:.9;margin-top:3px">Контраст +100% · Расширенная палитра · Пиковая яркость 1000 нит</div>
      </div>` : ''}

      <div class="set-group">
        <h3>Цветопередача</h3>
        <div class="set-row">
          <span class="lbl">Яркость</span>
          <input type="range" min="40" max="140" value="${d.brightness ?? 100}" id="disp-b" class="grow">
          <b style="min-width:48px;text-align:right">${d.brightness ?? 100}%</b>
        </div>
        <div class="set-row">
          <span class="lbl">Контрастность</span>
          <input type="range" min="50" max="200" value="${d.contrast ?? 100}" id="disp-c" class="grow" ${hdr ? 'disabled' : ''}>
          <b style="min-width:48px;text-align:right">${d.contrast ?? 100}%</b>
        </div>
        <div class="set-row">
          <span class="lbl">Насыщенность</span>
          <input type="range" min="0" max="200" value="${d.saturation ?? 100}" id="disp-s" class="grow" ${hdr ? 'disabled' : ''}>
          <b style="min-width:48px;text-align:right">${d.saturation ?? 100}%</b>
        </div>
      </div>

      <div class="set-group">
        <h3>Режимы</h3>
        ${switchRow('disp-hdr', 'HDR (расширенный динамический диапазон)',
          'Глубокие тени, яркие блики, 10-бит палитра', hdr)}
        ${switchRow('disp-night', 'Ночной свет',
          'Тёплый оттенок для снижения нагрузки на глаза', night)}
      </div>

      <div class="set-group">
        <h3>Сведения</h3>
        <div class="set-row"><span class="lbl">Разрешение</span><b>${screen.width} × ${screen.height}</b></div>
        <div class="set-row"><span class="lbl">Глубина цвета</span><b>${hdr ? '10 бит (HDR10)' : '8 бит (SDR)'}</b></div>
        <div class="set-row">
          <span class="lbl">Сбросить настройки экрана</span>
          <button class="btn" id="disp-reset">Сбросить</button>
        </div>
      </div>`;

    const bindR = (id, key, suf='%') => {
      const el = bodyEl.querySelector('#' + id);
      if(!el) return;
      el.addEventListener('input', () => {
        setSetting('display', { ...state.display, [key]: +el.value });
        el.nextElementSibling.textContent = el.value + suf;
      });
    };
    bindR('disp-b', 'brightness');
    bindR('disp-c', 'contrast');
    bindR('disp-s', 'saturation');
    bind('#disp-hdr', (v) => {
      setSetting('display', { ...state.display, hdr: v });
      notify({ title: v ? 'HDR включён' : 'HDR выключен',
               body: v ? 'Контраст +100%, расширенная палитра' : 'Стандартный режим SDR',
               iconName:'display', timeout:3500 });
      render();
    });
    bind('#disp-night', (v) => setSetting('display', { ...state.display, nightLight: v }));
    bodyEl.querySelector('#disp-reset').addEventListener('click', () => {
      setSetting('display', { brightness:100, contrast:100, saturation:100, hdr:false, nightLight:false, scale:100 });
      render();
      notify({ title:'Настройки экрана сброшены', iconName:'display' });
    });
  }

  /* -------------------------------------------------------------- Аудио */
  function renderAudio(){
    const a = state.audio || {};
    const devices = [
      'Динамики (Aero HD Audio)',
      'Наушники (USB-C)',
      'Монитор (HDMI)',
      'Bluetooth-колонка'
    ];
    const bal = a.balance ?? 0;
    const balText = bal === 0 ? 'центр' : (bal < 0 ? `Л+${Math.abs(bal)}` : `П+${bal}`);

    bodyEl.innerHTML = `
      <h2>Аудио</h2>
      <p class="sub">Устройства вывода и эквалайзер</p>

      <div class="set-group">
        <h3>Устройство вывода</h3>
        <div class="set-row">
          <span class="lbl">Вывод звука</span>
          <select class="field" id="audio-out" style="width:230px">
            ${devices.map(d => `<option value="${d}"${(a.output || devices[0]) === d ? ' selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="set-row">
          <span class="lbl">Громкость</span>
          <input type="range" min="0" max="100" value="${state.volume}" id="audio-vol" class="grow">
          <b style="min-width:48px;text-align:right">${state.volume}%</b>
        </div>
        ${switchRow('audio-mute', 'Без звука', '', state.muted)}
      </div>

      <div class="set-group">
        <h3>Эквалайзер</h3>
        <div class="set-row">
          <span class="lbl">Низкие частоты</span>
          <input type="range" min="0" max="100" value="${a.bass ?? 40}" id="audio-bass" class="grow">
          <b style="min-width:40px;text-align:right">${a.bass ?? 40}</b>
        </div>
        <div class="set-row">
          <span class="lbl">Высокие частоты</span>
          <input type="range" min="0" max="100" value="${a.treble ?? 55}" id="audio-treb" class="grow">
          <b style="min-width:40px;text-align:right">${a.treble ?? 55}</b>
        </div>
        <div class="set-row">
          <span class="lbl">Баланс Л/П</span>
          <input type="range" min="-50" max="50" value="${bal}" id="audio-bal" class="grow">
          <b style="min-width:64px;text-align:right">${balText}</b>
        </div>
      </div>

      <div class="set-group">
        <h3>Дополнительно</h3>
        ${switchRow('audio-enh', 'Улучшение звука', 'Пространственное звучание', a.enhance ?? true)}
        ${switchRow('audio-start', 'Звук запуска системы', 'Мелодия при загрузке', a.startupSound ?? true)}
        <div class="set-row">
          <span class="lbl">Проверка звука<small>Воспроизвести тестовый сигнал</small></span>
          <button class="btn" id="audio-test">▶ Проверить звук</button>
        </div>
      </div>`;

    bodyEl.querySelector('#audio-out').addEventListener('change', (e) =>
      setSetting('audio', { ...state.audio, output: e.target.value }));
    const vol = bodyEl.querySelector('#audio-vol');
    vol.addEventListener('input', () => {
      setSetting('volume', +vol.value);
      vol.nextElementSibling.textContent = vol.value + '%';
    });
    bind('#audio-mute', (v) => setSetting('muted', v));

    const bindAudio = (id, key, suf = '') => {
      const el = bodyEl.querySelector('#' + id);
      el.addEventListener('input', () => {
        setSetting('audio', { ...state.audio, [key]: +el.value });
        const balNow = state.audio.balance;
        el.nextElementSibling.textContent = key === 'balance'
          ? (balNow === 0 ? 'центр' : (balNow < 0 ? `Л+${Math.abs(balNow)}` : `П+${balNow}`))
          : el.value + suf;
      });
    };
    bindAudio('audio-bass', 'bass');
    bindAudio('audio-treb', 'treble');
    bindAudio('audio-bal', 'balance');
    bind('#audio-enh',  v => setSetting('audio', { ...state.audio, enhance: v }));
    bind('#audio-start',v => setSetting('audio', { ...state.audio, startupSound: v }));

    bodyEl.querySelector('#audio-test').addEventListener('click', playTestTone);
  }

  /** Тестовый трезвучие до-ми-соль через WebAudio. */
  function playTestTone(){
    if(state.muted){
      notify({ title:'Звук выключен', body:'Включите звук, чтобы услышать проверку', iconName:'speaker', timeout:2500 });
      return;
    }
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const vol = (state.volume ?? 50) / 100 * 0.4;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.3);
        gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + i * 0.3 + 0.05);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + i * 0.3 + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.3);
        osc.stop(ctx.currentTime + i * 0.3 + 0.3);
      });
      setTimeout(() => ctx.close?.(), 1500);
    }catch(err){
      console.warn('WebAudio недоступен', err);
    }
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

  /* ----------------------------------------------------- имя компьютера */
  function renderPc(){
    const pc = state.pc || {};
    const name = pc.name || 'GPTDOWS-PC';
    const fqdn = name.toLowerCase() + '.local';
    const networkOk = !!state.wifi;

    bodyEl.innerHTML = `
      <h2>Имя компьютера</h2>
      <p class="sub">Идентификация этого ПК в сети</p>

      <div class="set-group">
        <h3>Основные сведения</h3>
        <div class="set-row">
          <span class="lbl">Имя компьютера<small>До 24 символов, латиница и цифры</small></span>
          <input class="field" id="pc-name" maxlength="24" value="${wm.escapeHtml(name)}" style="width:230px">
        </div>
        <div class="set-row">
          <span class="lbl">Рабочая группа</span>
          <input class="field" id="pc-wg" maxlength="32" value="${wm.escapeHtml(pc.workgroup || 'РАБОЧАЯ ГРУППА')}" style="width:230px">
        </div>
        <div class="set-row">
          <span class="lbl">Описание</span>
          <input class="field" id="pc-desc" maxlength="64" value="${wm.escapeHtml(pc.desc || '')}" placeholder="Необязательно" style="width:230px">
        </div>
        <div class="set-row">
          <span class="lbl"></span>
          <button class="btn primary" id="pc-apply">Применить</button>
        </div>
      </div>

      <div class="set-group">
        <h3>Сведения о домене</h3>
        <div class="set-row"><span class="lbl">Полное имя</span><b>${wm.escapeHtml(fqdn)}</b></div>
        <div class="set-row"><span class="lbl">Состояние сети</span>
          <b style="color:${networkOk ? '#2c7a2c' : '#b03a2c'}">${networkOk ? '● Подключено' : '○ Нет подключения'}</b></div>
        <div class="set-row"><span class="lbl">IP-адрес (IPv4)</span><b>192.168.1.42</b></div>
        <div class="set-row"><span class="lbl">Маска подсети</span><b>255.255.255.0</b></div>
      </div>`;

    bodyEl.querySelector('#pc-apply').addEventListener('click', () => {
      const raw = bodyEl.querySelector('#pc-name').value.trim();
      if(!raw){
        dialog.alert('Имя компьютера не может быть пустым.', { title:'Ошибка', iconName:'error', host:root });
        return;
      }
      const clean = raw.toUpperCase().replace(/[^A-Z0-9\-]/g, '-').slice(0, 24) || 'GPTDOWS-PC';
      const wg = bodyEl.querySelector('#pc-wg').value.trim() || 'РАБОЧАЯ ГРУППА';
      const desc = bodyEl.querySelector('#pc-desc').value.trim();
      setSetting('pc', { name: clean, workgroup: wg, desc });
      notify({ title:'Имя компьютера изменено', body: clean, iconName:'computer', timeout:3000 });
      render();
    });
  }

  /* ---------------------------------------------------------- Дисковод */
  function renderDisk(){
    const TOTAL = 512 * 1024; // 512 КБ условно
    const raw = localStorage.getItem('gptdows.fs.v1') || '';
    const used = new Blob([raw]).size;
    const free = Math.max(0, TOTAL - used);
    const pct = Math.min(100, (used / TOTAL) * 100);
    const warn = pct > 85;

    bodyEl.innerHTML = `
      <h2>Дисковод</h2>
      <p class="sub">Локальный диск (C:) — обслуживание и сведения</p>

      <div class="set-group">
        <h3>Локальный диск (C:)</h3>
        <div style="background:#eef3f8;border:1px solid #cbd8e5;border-radius:5px;padding:10px 12px;margin-bottom:10px">
          <div style="height:20px;background:#dfe9f4;border-radius:3px;overflow:hidden;border:1px solid #b9c8d6">
            <div style="height:100%;width:${pct.toFixed(1)}%;background:${warn
              ? 'linear-gradient(90deg,#ff8a7a,#cc2f22)'
              : 'linear-gradient(90deg,#7fd0ff,#1f74c0)'}"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:11.5px;color:#25384a">
            <span>Занято: <b>${fmtKB(used)}</b> из ${fmtKB(TOTAL)}</span>
            <span>Свободно: <b>${fmtKB(free)}</b> (${pct.toFixed(1)}% занято)</span>
          </div>
        </div>
      </div>

      <div class="set-group">
        <h3>Обслуживание</h3>
        <div class="set-row">
          <span class="lbl">Проверка диска<small>Имитация chkdsk — поиск ошибок файловой системы</small></span>
          <button class="btn" id="disk-check">Проверить</button>
        </div>
        <div class="set-row">
          <span class="lbl">Очистка диска<small>Удалить пустые (0-байт) файлы</small></span>
          <button class="btn" id="disk-clean">Очистить</button>
        </div>
      </div>

      <div class="set-group">
        <h3>Крупнейшие файлы</h3>
        <div id="disk-files"></div>
      </div>`;

    renderBigFiles();

    bodyEl.querySelector('#disk-check').addEventListener('click', () => runChkdsk(bodyEl, root));
    bodyEl.querySelector('#disk-clean').addEventListener('click', () => cleanEmpty(bodyEl, root));
  }

  function renderBigFiles(){
    const host = bodyEl.querySelector('#disk-files');
    if(!host) return;
    const files = [];
    (function walk(path){
      for(const it of fs.list(path)){
        if(it.type === 'file') files.push({ name:it.name, path:it.path, size:it.size || 0 });
        else walk(it.path);
      }
    })('/');
    files.sort((a, b) => b.size - a.size);
    const top = files.slice(0, 12);

    if(!top.length){
      host.innerHTML = '<div class="muted" style="font-size:12px">Файлов нет.</div>';
      return;
    }

    host.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr style="color:#6b8296;border-bottom:1px solid #dfe9f4">
        <th style="text-align:left;padding:4px 0">Имя</th>
        <th style="text-align:right;padding:4px 0;width:90px">Размер</th>
        <th style="width:86px"></th>
      </tr></thead>
      <tbody>${top.map(f => `
        <tr style="border-bottom:1px solid #eef3f8">
          <td style="padding:5px 0">${icon('file', 14)} <span style="margin-left:5px">${wm.escapeHtml(f.name)}</span>
            <div style="font-size:10.5px;color:#7b90a3;margin-left:20px">${wm.escapeHtml(f.path)}</div></td>
          <td style="text-align:right">${fmtKB(f.size)}</td>
          <td style="text-align:right"><button class="btn" data-rm="${wm.escapeHtml(f.path)}" style="font-size:11px;padding:2px 8px">Удалить</button></td>
        </tr>`).join('')}
      </tbody></table>`;

    host.querySelectorAll('[data-rm]').forEach(b =>
      b.addEventListener('click', async () => {
        const p = b.dataset.rm;
        const ok = await dialog.confirm(`Удалить «${fs.baseName(p)}»?`, { title:'Удаление', host:root });
        if(ok){ fs.remove(p); renderBigFiles(); notify({ title:'Файл удалён', body:fs.baseName(p), iconName:'recycle' }); }
      }));
  }

  async function runChkdsk(hostEl, host){
    const log = document.createElement('div');
    log.style.cssText = 'background:#0b1220;color:#a9c4dc;font-family:var(--mono);font-size:12px;padding:12px;border-radius:4px;min-height:180px;max-height:280px;overflow:auto;white-space:pre-wrap;margin-top:10px';
    const grp = hostEl.querySelector('.set-group:nth-of-type(2)');
    grp.appendChild(log);

    const lines = [
      'Тип файловой системы: GPTFS (виртуальная).',
      'Серийный номер тома: 0AD4-GLASS.',
      '',
      'Этап 1: проверка базовой структуры файлов…',
      'Этап 2: проверка связей между именами файлов…',
      'Этап 3: проверка дескрипторов безопасности…',
      'Этап 4: анализ индексов каталогов…',
      'Этап 5: проверка свободных секторов…',
      '',
      'Проверка завершена. Ошибок не обнаружено.'
    ];
    for(let i = 0; i < lines.length; i++){
      await new Promise(r => setTimeout(r, 260));
      const div = document.createElement('div');
      div.textContent = lines[i];
      if(i === lines.length - 1) div.style.color = '#7fe07f';
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }
    notify({ title:'Проверка диска завершена', body:'Ошибок не обнаружено', iconName:'disk', timeout:4000 });
  }

  async function cleanEmpty(hostEl, host){
    const empty = [];
    (function walk(path){
      for(const it of fs.list(path)){
        if(it.type === 'file' && (it.size || 0) === 0) empty.push(it);
        else if(it.type === 'dir') walk(it.path);
      }
    })('/');
    if(!empty.length){
      notify({ title:'Очистка диска', body:'Пустых файлов не найдено', iconName:'disk' });
      return;
    }
    const ok = await dialog.confirm(
      `Найдено ${empty.length} пустых файлов. Удалить их?`,
      { title:'Очистка диска', iconName:'warn', host:root });
    if(!ok) return;
    let n = 0;
    empty.forEach(f => { if(fs.remove(f.path)) n++; });
    notify({ title:'Очистка завершена', body:`Удалено файлов: ${n}`, iconName:'disk', timeout:4000 });
  }

  function fmtKB(b){
    if(b < 1024) return b + ' Б';
    return (b / 1024).toFixed(1) + ' КБ';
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
