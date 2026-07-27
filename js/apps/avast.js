/* ==========================================================================
   Avast Antivirus: сканирование, карантин, имитация защиты
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';
import { state, setSetting } from '../core/state.js';
import { icon } from '../core/icons.js';
import { dialog, notify } from '../core/ui.js';

const SIGNATURES = [
  { re: /вирус|virus/i,          name: 'Win32:Trojan-GPT [Trj]', level: 'Высокая' },
  { re: /троян|trojan/i,         name: 'Win32:Malware-gen',      level: 'Высокая' },
  { re: /малвар|malware|червь/i, name: 'JS:Worm-Script [Wrm]',   level: 'Средняя' },
  { re: /хак|hack|взлом/i,       name: 'Win32:HackTool [PUP]',   level: 'Низкая'  }
];
const SCANNABLE = ['txt','md','log','ini','json','js','bat','cmd'];

let scanning = false;
let scanAbort = false;

export function launch(){
  const root = document.createElement('div');
  root.className = 'app avast-app';
  root.innerHTML = `
    <div class="avast-header">
      <div class="avast-head-inner">
        <div class="avast-logo">${icon('shield', 38)}</div>
        <div class="avast-title">
          <b>Avast Antivirus</b>
          <span>Защита в реальном времени</span>
        </div>
        <div class="grow"></div>
        <label class="switch">
          <input type="checkbox" id="av-rt"${state.avast?.realtime !== false ? ' checked' : ''}>
          <span class="track"></span>
        </label>
      </div>
      <div class="avast-stripe"></div>
    </div>
    <div class="avast-body scroll" id="av-body"></div>`;

  const win = wm.open({
    appId:'avast', title:'Avast Antivirus', iconName:'shield',
    width: 640, height: 540, content: root
  });

  root.querySelector('#av-rt').addEventListener('change', (e) => {
    setSetting('avast', { ...state.avast, realtime: e.target.checked });
    notify({
      title: e.target.checked ? 'Защита включена' : 'Защита отключена',
      body: e.target.checked ? 'Мониторинг файлов в реальном времени активен' : 'Внимание: система не защищена',
      iconName:'shield', timeout:3000
    });
  });

  const bodyEl = root.querySelector('#av-body');

  function renderHome(){
    const av = state.avast || {};
    const threats = av.threats?.length || 0;
    const quarantined = av.quarantine?.length || 0;
    const lastScan = av.lastScan ? new Date(av.lastScan).toLocaleString('ru-RU') : 'Никогда';

    bodyEl.innerHTML = `
      <div class="av-status ${threats ? 'warn' : 'ok'}">
        <div class="av-status-ico">${threats ? icon('warn', 36) : icon('shield', 36)}</div>
        <div class="av-status-txt">
          <b>${threats ? 'Обнаружено угроз: ' + threats : 'Вы защищены'}</b>
          <span>Последнее сканирование: ${lastScan}</span>
        </div>
      </div>

      <button class="av-scan-btn" id="av-scan">
        <span>▶</span> Запустить интеллектуальное сканирование
      </button>

      <div class="av-stats">
        <div class="av-stat-card">
          <div class="av-stat-n" id="av-stat-files">0</div>
          <div>Проверено файлов</div>
        </div>
        <div class="av-stat-card">
          <div class="av-stat-n" id="av-stat-threats">${threats}</div>
          <div>Угроз найдено</div>
        </div>
        <div class="av-stat-card">
          <div class="av-stat-n" id="av-stat-q">${quarantined}</div>
          <div>В карантине</div>
        </div>
      </div>

      <div class="av-tabs">
        <button class="av-tab active" data-tab="main">Главная</button>
        <button class="av-tab" data-tab="quar">Карантин (${quarantined})</button>
        <button class="av-tab" data-tab="how">Как это работает</button>
      </div>

      <div id="av-content"></div>`;

    bodyEl.querySelector('#av-scan').addEventListener('click', () => runScan(bodyEl, root, renderHome));
    bodyEl.querySelectorAll('.av-tab').forEach(t =>
      t.addEventListener('click', () => {
        bodyEl.querySelectorAll('.av-tab').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        if(t.dataset.tab === 'main') renderMainContent(bodyEl);
        else if(t.dataset.tab === 'quar') renderQuarantine(bodyEl, root);
        else renderHow(bodyEl);
      }));
    renderMainContent(bodyEl);
  }

  renderHome();
  return win;
}

function renderMainContent(bodyEl){
  const host = bodyEl.querySelector('#av-content');
  host.innerHTML = `
    <div class="av-how-block">
      <h3>Что проверяется</h3>
      <p style="font-size:12.5px;line-height:1.6;color:#3a4e62">
        Сканируются все файлы в виртуальной файловой системе.
        Проверяются текстовые документы, скрипты и конфигурации на наличие известных сигнатур угроз.
      </p>
    </div>`;
}

function renderQuarantine(bodyEl, root){
  const host = bodyEl.querySelector('#av-content');
  const q = state.avast?.quarantine || [];

  if(!q.length){
    host.innerHTML = `<div style="padding:20px;text-align:center;color:#6b8296">
      ${icon('shield', 48)}<p style="margin-top:10px">Карантин пуст</p></div>`;
    return;
  }

  host.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px">
    <thead><tr style="color:#6b8296;border-bottom:1px solid #dfe9f4">
      <th style="text-align:left;padding:5px 0">Файл</th>
      <th style="text-align:left">Сигнатура</th>
      <th style="text-align:left">Дата</th>
      <th style="width:90px"></th>
    </tr></thead>
    <tbody>${q.map((item, i) => `
      <tr style="border-bottom:1px solid #eef3f8">
        <td style="padding:6px 0"><b>${wm.escapeHtml(fs.baseName(item.path))}</b>
          <div style="font-size:10.5px;color:#7b90a3">${wm.escapeHtml(item.path)}</div></td>
        <td style="color:#b03a2c;font-size:11px">${wm.escapeHtml(item.signature)}</td>
        <td style="font-size:11px">${item.date ? new Date(item.date).toLocaleDateString('ru-RU') : '—'}</td>
        <td><button class="btn" data-rest="${i}" style="font-size:11px;padding:3px 10px">Вернуть</button></td>
      </tr>`).join('')}
    </tbody></table>`;

  host.querySelectorAll('[data-rest]').forEach(b =>
    b.addEventListener('click', async () => {
      const idx = +b.dataset.rest;
      const item = q[idx];
      if(!item) return;
      try{
        fs.writeFile(item.path, item.content || '');
        const newQ = [...q];
        newQ.splice(idx, 1);
        setSetting('avast', { ...state.avast, quarantine: newQ });
        notify({ title:'Файл восстановлен', body:fs.baseName(item.path), iconName:'file' });
        renderQuarantine(bodyEl, root);
      }catch(err){
        dialog.alert('Не удалось восстановить: ' + err.message, { title:'Ошибка', iconName:'error', host:root });
      }
    }));
}

function renderHow(bodyEl){
  const host = bodyEl.querySelector('#av-content');
  host.innerHTML = `
    <div class="av-how-block">
      <h3>Как это работает</h3>
      <p style="font-size:12.5px;line-height:1.7;color:#3a4e62">
        Avast проверяет содержимое файлов на совпадение с базой сигнатур:
        регулярные выражения ищут ключевые слова, характерные для вредоносного ПО.
      </p>
      <p style="font-size:12.5px;line-height:1.7;color:#3a4e62">
        <b>Попробуйте:</b> откройте Блокнот, создайте файл и напишите в нём слово
        <i>«вирус»</i>, затем запустите сканирование — Avast найдёт угрозу.
      </p>
      <p style="font-size:11px;color:#7b90a3;margin-top:14px">
        Это демонстрация. Никакого настоящего вредоносного ПО здесь нет и быть не может —
        GPTDows работает в изолированной вкладке браузера.
      </p>
    </div>`;
}

/* =================================================================== Scan */
async function runScan(bodyEl, root, onBack){
  if(scanning) return;
  scanning = true;
  scanAbort = false;

  const host = bodyEl.querySelector('#av-content');
  host.innerHTML = `
    <div class="av-scan-view">
      <div class="av-scan-shield">${icon('shield', 80)}</div>
      <div class="av-scan-bar"><div class="av-scan-fill" id="av-fill"></div></div>
      <div class="av-scan-info">
        <b id="av-pct">0%</b> · <span id="av-cnt">0 / 0</span>
      </div>
      <div class="av-scan-path" id="av-path">Инициализация…</div>
      <div class="av-scan-found" id="av-found">Угроз: 0</div>
      <button class="btn" id="av-stop" style="margin-top:14px;color:#b03a2c">Остановить</button>
    </div>`;

  const fillEl = host.querySelector('#av-fill');
  const pctEl  = host.querySelector('#av-pct');
  const cntEl  = host.querySelector('#av-cnt');
  const pathEl = host.querySelector('#av-path');
  const foundEl = host.querySelector('#av-found');
  host.querySelector('#av-stop').addEventListener('click', () => { scanAbort = true; });

  // Сбор всех файлов
  const all = [];
  (function walk(p){
    for(const it of fs.list(p)){
      if(it.type === 'file'){
        const ext = fs.extOf(it.name);
        if(SCANNABLE.includes(ext)) all.push(it);
      } else walk(it.path);
    }
  })('/');

  const total = all.length;
  let checked = 0;
  const found = [];

  for(const f of all){
    if(scanAbort) break;
    checked++;
    pathEl.textContent = f.path;
    cntEl.textContent = `${checked} / ${total}`;
    const pct = Math.round(checked / total * 100);
    fillEl.style.width = pct + '%';
    pctEl.textContent = pct + '%';

    const content = fs.readFile(f.path) || '';
    for(const sig of SIGNATURES){
      const m = content.match(sig.re);
      if(m){
        const lineNo = content.slice(0, m.index).split('\n').length;
        found.push({ path: f.path, name: f.name, sig, line: lineNo });
        foundEl.textContent = 'Угроз: ' + found.length;
        foundEl.classList.add('hot');
        setTimeout(() => foundEl.classList.remove('hot'), 800);
        break; // одна сигнатура на файл
      }
    }
    await new Promise(r => setTimeout(r, 40 + Math.random() * 60));
  }

  scanning = false;
  setSetting('avast', {
    ...state.avast,
    lastScan: Date.now(),
    threats: found.map(f => ({ path:f.path, name:f.name, sigName:f.sig.name, level:f.sig.level, line:f.line, date:Date.now() }))
  });

  // Показ результатов
  if(found.length === 0){
    host.innerHTML = `
      <div style="text-align:center;padding:30px 0">
        <div style="margin-bottom:14px">${icon('shield', 64)}</div>
        <h3 style="color:#2c7a2c">Угроз не обнаружено</h3>
        <p style="color:#6b8296;font-size:12.5px">Проверено файлов: ${checked}${scanAbort ? ' (прервано)' : ''}</p>
        <button class="btn primary" id="av-back" style="margin-top:14px">Назад</button>
      </div>`;
  } else {
    host.innerHTML = `
      <h3 style="margin:0 0 14px;color:#b03a2c">Обнаружено угроз: ${found.length}</h3>
      <div id="av-thr-list">${found.map((f, i) => threatCard(f, i)).join('')}</div>
      <button class="btn" id="av-back" style="margin-top:14px">Назад</button>`;
    bindThreatActions(host, found, root);
  }

  host.querySelector('#av-back').addEventListener('click', () => {
    // Возвращаемся на главный экран Avast
    onBack?.();
  });

  notify({
    title: scanAbort ? 'Сканирование прервано' : 'Сканирование завершено',
    body: `Проверено: ${checked}, угроз: ${found.length}`,
    iconName: found.length ? 'warn' : 'shield',
    timeout: 4000
  });
}

function threatCard(f, idx){
  const levelColors = { 'Высокая':'#b03a2c', 'Средняя':'#d4920c', 'Низкая':'#6b8296' };
  const col = levelColors[f.sig.level] || '#6b8296';
  return `
    <div class="av-threat" data-idx="${idx}">
      <div class="av-threat-head">
        ${icon('bug', 22)}
        <div style="flex:1">
          <b>${wm.escapeHtml(f.name)}</b>
          <div style="font-size:11px;color:#7b90a3">${wm.escapeHtml(f.path)}</div>
        </div>
        <span class="av-badge" style="background:${col}">${wm.escapeHtml(f.sig.level)}</span>
      </div>
      <div class="av-threat-body">
        Этот файл может быть опасным. Обнаружена сигнатура
        <b>${wm.escapeHtml(f.sig.name)}</b> в строке ${f.line}.
      </div>
      <div class="av-threat-btns">
        <button class="btn av-thr-quar">Карантин</button>
        <button class="btn av-thr-del">Удалить</button>
        <button class="btn av-thr-ign" style="opacity:.55">Игнорировать</button>
      </div>
    </div>`;
}

function bindThreatActions(host, found, root){
  host.querySelectorAll('.av-threat').forEach(card => {
    const idx = +card.dataset.idx;
    const f = found[idx];

    card.querySelector('.av-thr-quar').addEventListener('click', async () => {
      const content = fs.readFile(f.path) || '';
      const q = [...(state.avast?.quarantine || [])];
      q.push({ path:f.path, signature:f.sig.name, content, date:Date.now() });
      setSetting('avast', { ...state.avast, quarantine: q });
      fs.remove(f.path);
      notify({ title:'В карантин', body:fs.baseName(f.path), iconName:'shield' });
      card.remove();
    });

    card.querySelector('.av-thr-del').addEventListener('click', async () => {
      const ok = await dialog.confirm(`Безвозвратно удалить «${fs.baseName(f.path)}»?`,
        { title:'Удаление угрозы', iconName:'error', host:root });
      if(!ok) return;
      fs.remove(f.path);
      notify({ title:'Файл удалён', body:fs.baseName(f.path), iconName:'recycle' });
      card.remove();
    });

    card.querySelector('.av-thr-ign').addEventListener('click', () => {
      card.remove();
    });
  });
}
