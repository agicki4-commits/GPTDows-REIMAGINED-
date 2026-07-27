/* ==========================================================================
   Обозреватель: вкладки и набор внутренних страниц gptdows://
   ========================================================================== */
import * as wm from '../core/wm.js';
import { icon } from '../core/icons.js';
import { state } from '../core/state.js';
import { launch as launchApp } from '../core/registry.js';

const PAGES = {
  'home': {
    title:'Домашняя',
    html: () => `
      <div class="br-hero">
        <h1 style="margin:0 0 6px;font-weight:300">Обозреватель GPTDows</h1>
        <p style="margin:0;opacity:.9">Интернет, каким он был бы, если бы его написали за один вечер.</p>
      </div>
      <h2>Быстрый доступ</h2>
      <div class="br-tiles">
        ${tile('gptdows://about',   'О системе',   'Что это вообще такое')}
        ${tile('gptdows://news',    'Новости',     'Свежие заголовки')}
        ${tile('gptdows://search',  'Поиск',       'Найти что угодно')}
        ${tile('gptdows://games',   'Игры',        'Сапёр и Змейка')}
        ${tile('gptdows://specs',   'Железо',      'Характеристики ПК')}
        ${tile('gptdows://credits', 'Благодарности','Кто это сделал')}
      </div>`
  },
  'about': {
    title:'О системе',
    html: () => `
      <h1>GPTDows [REIMAGINED]</h1>
      <p>Полноценная имитация настольной операционной системы, работающая целиком в одной вкладке браузера.
      Никаких фреймворков — только HTML, CSS и модульный JavaScript.</p>
      <h2>Что внутри</h2>
      <ul>
        <li>Оконный менеджер с перетаскиванием, ресайзом и Aero Snap</li>
        <li>Виртуальная файловая система с сохранением в localStorage</li>
        <li>Меню «Пуск» с живым поиском по программам и файлам</li>
        <li>Гаджеты, панель задач с превью окон, Flip 3D</li>
        <li>Двенадцать встроенных приложений</li>
      </ul>
      <h2>Философия</h2>
      <p>Windows 7 была вершиной десктопного дизайна: стекло, глубина, мягкие блики.
      Этот проект — попытка вернуть то ощущение, но собранное из веб-технологий.</p>`
  },
  'news': {
    title:'Новости',
    html: () => `
      <h1>Новости GPTDows</h1>
      ${news('Aero возвращается', 'Исследователи подтвердили: полупрозрачные окна снова в моде. Плоский дизайн подал в отставку.')}
      ${news('Пользователь нашёл все команды терминала', 'Ему потребовалось 4 минуты и команда help.')}
      ${news('Сапёр признан лучшей игрой года', 'Жюри отметило смелый минимализм и отсутствие микротранзакций.')}
      ${news('Гаджеты вернулись на рабочий стол', 'Часы и погода снова там, где им место — в правом верхнем углу.')}
      ${news('Учёные: стекло делает окна на 40% приятнее', 'Контрольная группа с плоскими окнами осталась недовольна.')}`
  },
  'specs': {
    title:'Характеристики',
    html: () => `
      <h1>Этот компьютер</h1>
      <table style="width:100%;border-collapse:collapse;margin-top:14px">
        ${row('Операционная система', 'GPTDows [REIMAGINED] 1.0')}
        ${row('Процессор', 'Neural Core i9 «Transformer» @ 4.20 ГГц')}
        ${row('Ядер', navigator.hardwareConcurrency || '8')}
        ${row('Память', (navigator.deviceMemory || 16) + ' ГБ')}
        ${row('Экран', `${screen.width} × ${screen.height}`)}
        ${row('Язык', navigator.language)}
        ${row('Пользователь', state.user.name)}
        ${row('Движок', navigator.userAgent.includes('Firefox') ? 'Gecko' : 'Blink/WebKit')}
      </table>`
  },
  'credits': {
    title:'Благодарности',
    html: () => `
      <h1>Благодарности</h1>
      <p>Собрано с любовью к эпохе, когда окна были стеклянными, а гаджеты — обязательными.</p>
      <h2>Технологии</h2>
      <p>Чистый HTML, CSS (backdrop-filter, градиенты, анимации) и ES-модули. Ни одной внешней библиотеки.</p>
      <h2>Вдохновение</h2>
      <p>Windows 7 Aero, боковая панель Vista, старые добрые заставки загрузки BIOS.</p>
      <p style="margin-top:26px;color:#6b8296;font-size:12px">GPTDows [REIMAGINED] — учебный проект, не связанный с Microsoft.</p>`
  },
  'games': {
    title:'Игры',
    html: () => `
      <h1>Игровой портал</h1>
      <p>Классика, которая работает прямо в системе.</p>
      <div class="br-tiles">
        <div class="br-tile" data-app="games"><b>💣 Сапёр</b><span>Найди все мины, не подорвись</span></div>
        <div class="br-tile" data-app="games"><b>🐍 Змейка</b><span>Ешь, расти, не кусай себя</span></div>
        <div class="br-tile" data-app="paint"><b>🎨 Paint</b><span>Рисуй что угодно</span></div>
      </div>`
  },
  'search': {
    title:'Поиск',
    html: () => `
      <h1 style="text-align:center;margin-top:50px">GPTDows Поиск</h1>
      <div style="text-align:center;margin-top:18px">
        <input class="br-searchbox field" placeholder="Введите запрос…" style="width:70%;padding:9px 14px;border-radius:18px">
      </div>
      <div class="br-results" style="margin-top:26px"></div>`
  }
};

const tile = (url, title, sub) =>
  `<div class="br-tile" data-url="${url}"><b>${title}</b><span>${sub}</span></div>`;
const news = (t, b) =>
  `<div style="padding:14px 0;border-bottom:1px solid #e6edf4">
     <b style="display:block;font-size:15px;color:#1a3448;margin-bottom:4px">${t}</b>
     <span style="color:#5b7a94;font-size:12.5px">${b}</span></div>`;
const row = (k, v) =>
  `<tr><td style="padding:7px 0;color:#6b8296;width:200px;border-bottom:1px solid #eef3f8">${k}</td>
       <td style="padding:7px 0;border-bottom:1px solid #eef3f8">${wm.escapeHtml(String(v))}</td></tr>`;

export function launch(args = {}){
  const tabs = [];
  let active = 0;

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="br-tabs"></div>
    <div class="app-toolbar br-bar">
      <button class="btn icon br-back" title="Назад">${icon('back', 13)}</button>
      <button class="btn icon br-fwd" title="Вперёд">${icon('fwd', 13)}</button>
      <button class="btn icon br-reload" title="Обновить">${icon('refresh', 13)}</button>
      <input class="br-url" spellcheck="false" value="gptdows://home">
      <button class="btn br-go">Перейти</button>
    </div>
    <div class="br-view scroll"></div>`;

  const win = wm.open({
    appId:'browser', title:'Обозреватель', iconName:'browser',
    width: 840, height: 580, content: root,
    onArgs: (a) => { if(a.url) navigate(a.url); }
  });

  const tabsEl = root.querySelector('.br-tabs');
  const viewEl = root.querySelector('.br-view');
  const urlEl  = root.querySelector('.br-url');

  function newTab(url = 'gptdows://home'){
    tabs.push({ url, history:[url], hIndex:0, title:'Новая вкладка' });
    active = tabs.length - 1;
    render();
  }

  function closeTab(i){
    tabs.splice(i, 1);
    if(!tabs.length){ win.close(); return; }
    active = Math.min(active, tabs.length - 1);
    render();
  }

  function navigate(url, push = true){
    const t = tabs[active];
    url = url.trim();
    if(!url) return;
    if(!url.includes('://')) url = 'gptdows://' + url.replace(/^\/+/, '');
    t.url = url;
    if(push){
      t.history.splice(t.hIndex + 1);
      t.history.push(url);
      t.hIndex = t.history.length - 1;
    }
    render();
  }

  function render(){
    const t = tabs[active];
    urlEl.value = t.url;

    // вкладки
    tabsEl.innerHTML = tabs.map((tb, i) => `
      <div class="br-tab${i === active ? ' active' : ''}" data-i="${i}">
        ${icon('browser', 13)}
        <span class="ellipsis" style="max-width:110px">${wm.escapeHtml(tb.title)}</span>
        <span class="x" data-close="${i}">✕</span>
      </div>`).join('') +
      `<div class="br-tab" data-new="1" style="padding:5px 10px">+</div>`;

    tabsEl.querySelectorAll('.br-tab').forEach(el => {
      el.addEventListener('click', (e) => {
        if(e.target.dataset.close !== undefined){ e.stopPropagation(); closeTab(+e.target.dataset.close); return; }
        if(el.dataset.new){ newTab(); return; }
        active = +el.dataset.i; render();
      });
    });

    // страница
    const key = t.url.replace(/^gptdows:\/\//, '').replace(/\/$/, '') || 'home';
    const page = PAGES[key];

    if(page){
      t.title = page.title;
      viewEl.innerHTML = `<div class="br-page">${page.html()}</div>`;
    } else {
      t.title = 'Не найдено';
      viewEl.innerHTML = `
        <div class="br-page" style="text-align:center;padding-top:70px">
          <div style="font-size:60px">🌐</div>
          <h1>Страница не найдена</h1>
          <p style="color:#5b7a94">Адрес <b>${wm.escapeHtml(t.url)}</b> не существует в этой вселенной.</p>
          <p style="margin-top:20px"><a href="#" class="br-home" style="color:#1a6fbd">Вернуться на домашнюю</a></p>
        </div>`;
    }

    win.setTitle(`${t.title} — Обозреватель`);
    bindPage();
    root.querySelector('.br-back').disabled = t.hIndex === 0;
    root.querySelector('.br-fwd').disabled = t.hIndex === t.history.length - 1;
    viewEl.scrollTop = 0;
  }

  function bindPage(){
    viewEl.querySelectorAll('[data-url]').forEach(n =>
      n.addEventListener('click', () => navigate(n.dataset.url)));
    viewEl.querySelectorAll('[data-app]').forEach(n =>
      n.addEventListener('click', () => launchApp(n.dataset.app)));
    viewEl.querySelector('.br-home')?.addEventListener('click', (e) => { e.preventDefault(); navigate('gptdows://home'); });

    const box = viewEl.querySelector('.br-searchbox');
    if(box){
      box.focus();
      box.addEventListener('keydown', (e) => {
        if(e.key !== 'Enter') return;
        const q = box.value.trim();
        if(!q) return;
        viewEl.querySelector('.br-results').innerHTML = `
          <p style="color:#6b8296;font-size:12px">Результатов: ${(q.length * 7331).toLocaleString('ru-RU')} (0,${q.length}2 сек)</p>
          ${[
            [`${q} — Википедия`, `${q} — это понятие, которое обозначает нечто, связанное с ${q}. Подробнее в статье…`],
            [`Всё про ${q} за 5 минут`, `Полное руководство по теме «${q}» для начинающих и не только.`],
            [`${q}: официальный сайт`, `Добро пожаловать на главную страницу, посвящённую теме «${q}».`],
            [`Форум: обсуждаем ${q}`, `147 сообщений в теме. Последнее: «а у меня не работает, помогите».`]
          ].map(([t, d]) => `
            <div style="margin-bottom:18px">
              <a href="#" style="color:#1a6fbd;font-size:15px">${wm.escapeHtml(t)}</a>
              <div style="color:#3d7a3d;font-size:11.5px">gptdows://search/${encodeURIComponent(q)}</div>
              <div style="color:#4a5c6b;font-size:12.5px;margin-top:2px">${wm.escapeHtml(d)}</div>
            </div>`).join('')}`;
      });
    }
  }

  root.querySelector('.br-go').addEventListener('click', () => navigate(urlEl.value));
  urlEl.addEventListener('keydown', (e) => { if(e.key === 'Enter') navigate(urlEl.value); });
  root.querySelector('.br-reload').addEventListener('click', () => render());
  root.querySelector('.br-back').addEventListener('click', () => {
    const t = tabs[active];
    if(t.hIndex > 0){ t.hIndex--; t.url = t.history[t.hIndex]; render(); }
  });
  root.querySelector('.br-fwd').addEventListener('click', () => {
    const t = tabs[active];
    if(t.hIndex < t.history.length - 1){ t.hIndex++; t.url = t.history[t.hIndex]; render(); }
  });

  newTab(args.url || 'gptdows://home');
  return win;
}
