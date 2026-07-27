/* ==========================================================================
   Диспетчер задач: процессы (реальные окна), графики нагрузки, службы
   ========================================================================== */
import * as wm from '../core/wm.js';
import { icon } from '../core/icons.js';
import { bus } from '../core/bus.js';
import { dialog } from '../core/ui.js';
import { apps } from '../core/registry.js';

export function launch(){
  let tab = 'apps';
  let selected = null;
  const cpuHist = Array(60).fill(0);
  const ramHist = Array(60).fill(0);

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="tm-tabs">
      <button class="tm-tab active" data-t="apps">Приложения</button>
      <button class="tm-tab" data-t="proc">Процессы</button>
      <button class="tm-tab" data-t="perf">Быстродействие</button>
      <button class="tm-tab" data-t="svc">Службы</button>
    </div>
    <div class="app-main"><div class="grow scroll tm-body"></div></div>
    <div class="app-status">
      <span>Процессов: <b class="tm-nproc">0</b></span>
      <span>Загрузка ЦП: <b class="tm-ncpu">0%</b></span>
      <span>Память: <b class="tm-nram">0%</b></span>
    </div>`;

  const win = wm.open({
    appId:'taskmgr', title:'Диспетчер задач', iconName:'taskmgr',
    width: 660, height: 500, content: root
  });

  const bodyEl = root.querySelector('.tm-body');

  root.querySelectorAll('.tm-tab').forEach(t => t.addEventListener('click', () => {
    root.querySelectorAll('.tm-tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    tab = t.dataset.t;
    selected = null;
    render();
  }));

  /* --------------------------------------------------------- «нагрузка» */
  let cpu = 14, ram = 42;
  function sample(){
    const winCount = wm.list().length;
    const target = 8 + winCount * 7 + Math.random() * 18;
    cpu += (target - cpu) * 0.35 + (Math.random() - 0.5) * 6;
    cpu = Math.max(2, Math.min(98, cpu));
    ram = Math.max(28, Math.min(92, 34 + winCount * 4.5 + Math.random() * 5));
    cpuHist.push(cpu); cpuHist.shift();
    ramHist.push(ram); ramHist.shift();

    root.querySelector('.tm-nproc').textContent = winCount + 24;
    root.querySelector('.tm-ncpu').textContent = Math.round(cpu) + '%';
    root.querySelector('.tm-nram').textContent = Math.round(ram) + '%';
    if(tab === 'perf') drawGraphs();
    if(tab === 'proc') updateProcNumbers();
  }
  const sampler = setInterval(sample, 1200);

  /* ------------------------------------------------------------ вкладки */
  function render(){
    ({ apps: renderApps, proc: renderProc, perf: renderPerf, svc: renderSvc })[tab]();
  }

  function renderApps(){
    const list = wm.list();
    bodyEl.innerHTML = `
      <table class="tm-table">
        <thead><tr><th style="width:30px"></th><th>Задача</th><th style="width:110px">Состояние</th></tr></thead>
        <tbody>
          ${list.map(w => `
            <tr data-id="${w.id}">
              <td>${icon(w.iconName, 18)}</td>
              <td>${wm.escapeHtml(w.title)}</td>
              <td>${w.minimized ? 'Свёрнуто' : 'Работает'}</td>
            </tr>`).join('') ||
            `<tr><td colspan="3" style="padding:26px;text-align:center;color:#7b90a3">Нет запущенных приложений</td></tr>`}
        </tbody>
      </table>
      <div style="padding:10px;display:flex;gap:8px;justify-content:flex-end;border-top:1px solid #e2eaf3">
        <button class="btn tm-switch" disabled>Переключиться</button>
        <button class="btn tm-end" disabled>Снять задачу</button>
      </div>`;

    bodyEl.querySelectorAll('tr[data-id]').forEach(tr => {
      tr.addEventListener('click', () => {
        bodyEl.querySelectorAll('tr').forEach(x => x.classList.remove('selected'));
        tr.classList.add('selected');
        selected = tr.dataset.id;
        bodyEl.querySelector('.tm-end').disabled = false;
        bodyEl.querySelector('.tm-switch').disabled = false;
      });
      tr.addEventListener('dblclick', () => wm.focus(tr.dataset.id));
    });
    bodyEl.querySelector('.tm-end').addEventListener('click', async () => {
      if(!selected) return;
      const w = wm.windows.get(selected);
      const ok = await dialog.confirm(`Снять задачу «${w?.title}»? Несохранённые данные будут потеряны.`,
        { title:'Диспетчер задач', iconName:'warn', host:root });
      if(ok){ w?.el.remove(); wm.windows.delete(selected); bus.emit('win:close', w); render(); }
    });
    bodyEl.querySelector('.tm-switch').addEventListener('click', () => {
      if(selected) wm.restore(selected);
    });
  }

  function renderProc(){
    const sys = [
      ['aeroshell.exe', 'Оболочка Aero', 42.1],
      ['dwm.exe', 'Диспетчер окон', 28.6],
      ['glass.sys', 'Служба стекла', 18.3],
      ['fs.host', 'Виртуальная ФС', 9.7],
      ['gadgets.host', 'Гаджеты', 12.4],
      ['idle', 'Бездействие системы', 4.2]
    ];
    const rows = [
      ...wm.list().map(w => [ (w.appId || 'app') + '.exe', w.title, 0 ]),
      ...sys
    ];
    bodyEl.innerHTML = `
      <table class="tm-table">
        <thead><tr><th>Имя образа</th><th>Описание</th><th style="width:70px">ЦП</th><th style="width:90px">Память</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `
            <tr data-p="${i}">
              <td><b>${wm.escapeHtml(r[0])}</b></td>
              <td>${wm.escapeHtml(r[1])}</td>
              <td class="pc-cpu">0%</td>
              <td class="pc-ram">${(r[2] || (8 + Math.random() * 30)).toFixed(1)} МБ</td>
            </tr>`).join('')}
        </tbody>
      </table>`;
    updateProcNumbers();
  }

  function updateProcNumbers(){
    const cells = bodyEl.querySelectorAll('.pc-cpu');
    if(!cells.length) return;
    let left = cpu;
    cells.forEach((c, i) => {
      const v = i === cells.length - 1 ? Math.max(0, left) : Math.min(left, Math.random() * (cpu / 2.2));
      left -= v;
      c.textContent = v.toFixed(0) + '%';
    });
  }

  function renderPerf(){
    bodyEl.innerHTML = `
      <div class="tm-graphs">
        <div class="tm-graph">
          <h4>Загрузка ЦП</h4>
          <div class="tm-big" id="g-cpu">0%</div>
          <canvas id="cv-cpu"></canvas>
        </div>
        <div class="tm-graph">
          <h4>Память</h4>
          <div class="tm-big" id="g-ram">0%</div>
          <canvas id="cv-ram"></canvas>
        </div>
      </div>
      <div style="padding:0 14px 14px">
        <table class="tm-table">
          <tbody>
            <tr><td style="color:#6b8296">Процессор</td><td>Neural Core i9 «Transformer» @ 4.20 ГГц</td></tr>
            <tr><td style="color:#6b8296">Логических ядер</td><td>${navigator.hardwareConcurrency || 8}</td></tr>
            <tr><td style="color:#6b8296">Всего памяти</td><td>${navigator.deviceMemory || 16} ГБ</td></tr>
            <tr><td style="color:#6b8296">Время работы</td><td id="tm-up">—</td></tr>
          </tbody>
        </table>
      </div>`;
    drawGraphs();
  }

  function drawGraphs(){
    const up = bodyEl.querySelector('#tm-up');
    if(up){
      const s = Math.floor(performance.now() / 1000);
      up.textContent = `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    }
    paint('#cv-cpu', cpuHist, '#7fd0ff', '#g-cpu');
    paint('#cv-ram', ramHist, '#8de08d', '#g-ram');
  }

  function paint(sel, data, color, labelSel){
    const cv = bodyEl.querySelector(sel);
    if(!cv) return;
    const r = cv.getBoundingClientRect();
    cv.width = r.width * devicePixelRatio;
    cv.height = 96 * devicePixelRatio;
    const c = cv.getContext('2d');
    c.scale(devicePixelRatio, devicePixelRatio);
    const W = r.width, H = 96;

    c.clearRect(0, 0, W, H);
    c.strokeStyle = 'rgba(120,180,230,.14)';
    for(let i = 1; i < 5; i++){
      c.beginPath(); c.moveTo(0, H * i / 5); c.lineTo(W, H * i / 5); c.stroke();
    }

    const step = W / (data.length - 1);
    c.beginPath();
    data.forEach((v, i) => {
      const x = i * step, y = H - (v / 100) * H;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    const grad = c.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, color + '66');
    grad.addColorStop(1, color + '00');
    c.lineTo(W, H); c.lineTo(0, H); c.closePath();
    c.fillStyle = grad; c.fill();

    c.beginPath();
    data.forEach((v, i) => {
      const x = i * step, y = H - (v / 100) * H;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.strokeStyle = color; c.lineWidth = 1.8; c.stroke();

    const label = bodyEl.querySelector(labelSel);
    if(label) label.textContent = Math.round(data.at(-1)) + '%';
  }

  function renderSvc(){
    const svc = [
      ['AeroGlass', 'Композитор стекла', 'Работает'],
      ['WindowMgr', 'Диспетчер окон', 'Работает'],
      ['VirtualFS', 'Виртуальная файловая система', 'Работает'],
      ['GadgetHost', 'Узел гаджетов', 'Работает'],
      ['SoundEngine', 'Звуковой движок', 'Работает'],
      ['UpdateSvc', 'Служба обновлений', 'Остановлена'],
      ['DefenderX', 'Защита от плохого кода', 'Работает'],
      ['ClippyAgent', 'Помощник (устаревший)', 'Отключена']
    ];
    bodyEl.innerHTML = `
      <table class="tm-table">
        <thead><tr><th style="width:140px">Имя</th><th>Описание</th><th style="width:110px">Состояние</th></tr></thead>
        <tbody>
          ${svc.map(([n, d, s]) => `
            <tr><td><b>${n}</b></td><td>${d}</td>
              <td style="color:${s === 'Работает' ? '#2e8b45' : '#a03a2c'}">${s}</td></tr>`).join('')}
        </tbody>
      </table>`;
  }

  const offs = ['win:open','win:close','win:minimize','win:restore','win:title']
    .map(e => bus.on(e, () => { if(tab === 'apps' || tab === 'proc') render(); }));

  win.cfg.onClose = () => { clearInterval(sampler); offs.forEach(o => o()); return true; };

  render();
  sample();
  return win;
}
