/* ==========================================================================
   Paint: кисть, ластик, фигуры, заливка, сохранение в ФС
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';

import { dialog, notify } from '../core/ui.js';

const PALETTE = [
  '#000000','#7f7f7f','#880015','#ed1c24','#ff7f27','#fff200','#22b14c','#00a2e8','#3f48cc','#a349a4',
  '#ffffff','#c3c3c3','#b97a57','#ffaec9','#ffc90e','#efe4b0','#b5e61d','#99d9ea','#7092be','#c8bfe7'
];

const TOOLS = [
  { id:'pencil', label:'Карандаш', svg:'✏️' },
  { id:'brush',  label:'Кисть',    svg:'🖌️' },
  { id:'eraser', label:'Ластик',   svg:'🧽' },
  { id:'line',   label:'Линия',    svg:'╱' },
  { id:'rect',   label:'Прямоугольник', svg:'▭' },
  { id:'ellipse',label:'Эллипс',   svg:'◯' },
  { id:'fill',   label:'Заливка',  svg:'🪣' },
  { id:'picker', label:'Пипетка',  svg:'💧' }
];

export function launch(){
  let tool = 'pencil';
  let color = '#000000';
  let size = 3;
  let drawing = false;
  let start = null;
  let snapshot = null;
  const undoStack = [];

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="app-toolbar pt-tools">
      ${TOOLS.map(t => `<button class="pt-tool${t.id === 'pencil' ? ' active' : ''}" data-t="${t.id}" title="${t.label}">${t.svg}</button>`).join('')}
      <div class="sep-v"></div>
      <span style="font-size:11.5px;color:#4b6377">Толщина</span>
      <input type="range" min="1" max="30" value="3" class="pt-size" style="width:88px">
      <b class="pt-size-val" style="min-width:26px;font-size:11.5px">3</b>
      <div class="sep-v"></div>
      <span class="pt-cur" style="background:#000000"></span>
      <input type="color" class="pt-picker" value="#000000" title="Выбрать цвет" style="width:30px;height:24px;padding:0;border:1px solid #a9bdd0;border-radius:3px">
      <div class="pt-colors"></div>
      <div class="sep-v"></div>
      <button class="btn pt-undo" title="Отменить">↶</button>
      <button class="btn pt-clear">Очистить</button>
      <button class="btn pt-save">Сохранить</button>
    </div>
    <div class="pt-canvas-wrap">
      <canvas class="pt-canvas" width="800" height="520"></canvas>
    </div>
    <div class="app-status"><span class="pt-pos">0, 0</span><span class="pt-info" style="margin-left:auto">800 × 520</span></div>`;

  const win = wm.open({
    appId:'paint', title:'Безымянный — Paint', iconName:'paint',
    width: 900, height: 640, content: root
  });

  const canvas = root.querySelector('.pt-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently:true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  /* ------------------------------------------------------------ палитра */
  const colorsEl = root.querySelector('.pt-colors');
  colorsEl.innerHTML = PALETTE.map(c =>
    `<div class="pt-sw${c === color ? ' active' : ''}" data-c="${c}" style="background:${c}"></div>`).join('');
  colorsEl.addEventListener('click', (e) => {
    const sw = e.target.closest('.pt-sw');
    if(!sw) return;
    setColor(sw.dataset.c);
  });

  function setColor(c){
    color = c;
    root.querySelector('.pt-cur').style.background = c;
    root.querySelector('.pt-picker').value = c;
    colorsEl.querySelectorAll('.pt-sw').forEach(s => s.classList.toggle('active', s.dataset.c === c));
  }

  root.querySelector('.pt-picker').addEventListener('input', (e) => setColor(e.target.value));

  root.querySelectorAll('.pt-tool').forEach(b => b.addEventListener('click', () => {
    tool = b.dataset.t;
    root.querySelectorAll('.pt-tool').forEach(x => x.classList.toggle('active', x === b));
    canvas.style.cursor = tool === 'picker' ? 'crosshair' : tool === 'fill' ? 'cell' : 'crosshair';
  }));

  const sizeEl = root.querySelector('.pt-size');
  sizeEl.addEventListener('input', () => {
    size = +sizeEl.value;
    root.querySelector('.pt-size-val').textContent = size;
  });

  /* ------------------------------------------------------------ рисование */
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - r.left) * (canvas.width / r.width)),
      y: Math.round((e.clientY - r.top) * (canvas.height / r.height))
    };
  };

  function pushUndo(){
    undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if(undoStack.length > 25) undoStack.shift();
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = pos(e);
    if(tool === 'picker'){
      const d = ctx.getImageData(p.x, p.y, 1, 1).data;
      setColor('#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''));
      return;
    }
    pushUndo();
    if(tool === 'fill'){ floodFill(p.x, p.y, color); return; }

    drawing = true;
    start = p;
    canvas.setPointerCapture(e.pointerId);

    if(tool === 'pencil' || tool === 'brush' || tool === 'eraser'){
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      strokeStyle();
      ctx.lineTo(p.x + 0.01, p.y);
      ctx.stroke();
    } else {
      snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    root.querySelector('.pt-pos').textContent = `${p.x}, ${p.y}`;
    if(!drawing) return;

    if(tool === 'pencil' || tool === 'brush' || tool === 'eraser'){
      strokeStyle();
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      ctx.putImageData(snapshot, 0, 0);
      strokeStyle();
      ctx.beginPath();
      if(tool === 'line'){ ctx.moveTo(start.x, start.y); ctx.lineTo(p.x, p.y); }
      if(tool === 'rect'){ ctx.rect(start.x, start.y, p.x - start.x, p.y - start.y); }
      if(tool === 'ellipse'){
        ctx.ellipse((start.x + p.x) / 2, (start.y + p.y) / 2,
          Math.abs(p.x - start.x) / 2, Math.abs(p.y - start.y) / 2, 0, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  });

  const endDraw = () => { drawing = false; snapshot = null; ctx.globalCompositeOperation = 'source-over'; };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointerleave', () => { if(drawing) endDraw(); });

  function strokeStyle(){
    ctx.lineWidth = tool === 'brush' ? size * 2 : tool === 'eraser' ? size * 3 : size;
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.globalAlpha = tool === 'brush' ? 0.75 : 1;
  }

  /* ------------------------------------------------------------ заливка */
  function floodFill(sx, sy, hex){
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    const W = canvas.width;
    const idx = (x, y) => (y * W + x) * 4;
    const target = d.slice(idx(sx, sy), idx(sx, sy) + 4);
    const rgb = [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16), 255];
    if(target[0] === rgb[0] && target[1] === rgb[1] && target[2] === rgb[2]) return;

    const match = (i) => Math.abs(d[i] - target[0]) < 18 && Math.abs(d[i+1] - target[1]) < 18 &&
                         Math.abs(d[i+2] - target[2]) < 18 && Math.abs(d[i+3] - target[3]) < 18;
    const stack = [[sx, sy]];
    while(stack.length){
      const [x, y] = stack.pop();
      if(x < 0 || y < 0 || x >= W || y >= canvas.height) continue;
      const i = idx(x, y);
      if(!match(i)) continue;
      d[i] = rgb[0]; d[i+1] = rgb[1]; d[i+2] = rgb[2]; d[i+3] = 255;
      stack.push([x+1, y], [x-1, y], [x, y+1], [x, y-1]);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ------------------------------------------------------------ кнопки */
  root.querySelector('.pt-undo').addEventListener('click', () => {
    const last = undoStack.pop();
    if(last) ctx.putImageData(last, 0, 0);
  });

  root.querySelector('.pt-clear').addEventListener('click', async () => {
    const ok = await dialog.confirm('Очистить холст?', { title:'Paint', host:root });
    if(!ok) return;
    pushUndo();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  });

  root.querySelector('.pt-save').addEventListener('click', async () => {
    const name = await dialog.prompt('Имя файла:', { title:'Сохранить рисунок', value:'Рисунок.png', host:root });
    if(!name) return;
    const path = fs.join('/Изображения', name.endsWith('.png') ? name : name + '.png');
    try{
      fs.writeFile(path, canvas.toDataURL('image/png'), 'image');
      win.setTitle(`${fs.baseName(path)} — Paint`);
      notify({ title:'Сохранено', body:path, iconName:'image', timeout:3000 });
    }catch(err){
      dialog.alert(err.message, { title:'Ошибка', iconName:'error', host:root });
    }
  });

  root.addEventListener('keydown', (e) => {
    if(e.ctrlKey && e.key.toLowerCase() === 'z'){
      e.preventDefault();
      const last = undoStack.pop();
      if(last) ctx.putImageData(last, 0, 0);
    }
  });
  root.tabIndex = 0;

  return win;
}
