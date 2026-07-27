/* ==========================================================================
   Калькулятор: обычный и инженерный
   ========================================================================== */
import * as wm from '../core/wm.js';

export function launch(){
  let expr = '';
  let out = '0';
  let mode = 'std';
  const history = [];

  const root = document.createElement('div');
  root.className = 'app calc-app';
  root.innerHTML = `
    <div class="calc-tabs">
      <button class="calc-tab active" data-mode="std">Обычный</button>
      <button class="calc-tab" data-mode="sci">Инженерный</button>
    </div>
    <div class="calc-display">
      <div class="calc-expr"></div>
      <div class="calc-out">0</div>
    </div>
    <div class="calc-grid"></div>
    <div class="calc-hist scroll" style="display:none"></div>`;

  const win = wm.open({
    appId:'calc', title:'Калькулятор', iconName:'calc',
    width: 320, height: 470, minWidth:280, minHeight:400, content: root
  });

  const exprEl = root.querySelector('.calc-expr');
  const outEl  = root.querySelector('.calc-out');
  const grid   = root.querySelector('.calc-grid');
  const histEl = root.querySelector('.calc-hist');

  const STD = [
    ['C','fn'], ['⌫','fn'], ['%','op'], ['÷','op'],
    ['7',''], ['8',''], ['9',''], ['×','op'],
    ['4',''], ['5',''], ['6',''], ['−','op'],
    ['1',''], ['2',''], ['3',''], ['+','op'],
    ['±',''], ['0',''], [',',''], ['=','eq']
  ];
  const SCI = [
    ['sin','op'], ['cos','op'], ['tan','op'], ['C','fn'], ['⌫','fn'],
    ['√','op'],   ['x²','op'],  ['xʸ','op'],  ['%','op'], ['÷','op'],
    ['ln','op'],  ['7',''],     ['8',''],     ['9',''],   ['×','op'],
    ['log','op'], ['4',''],     ['5',''],     ['6',''],   ['−','op'],
    ['π','op'],   ['1',''],     ['2',''],     ['3',''],   ['+','op'],
    ['e','op'],   ['±',''],     ['0',''],     [',',''],   ['=','eq']
  ];

  function renderKeys(){
    const keys = mode === 'std' ? STD : SCI;
    grid.style.gridTemplateColumns = mode === 'std' ? 'repeat(4,1fr)' : 'repeat(5,1fr)';
    grid.innerHTML = keys.map(([k, cls]) =>
      `<button class="calc-key ${cls}" data-k="${k}">${k}</button>`).join('');
    grid.querySelectorAll('.calc-key').forEach(b =>
      b.addEventListener('click', () => press(b.dataset.k)));
    histEl.style.display = mode === 'sci' ? '' : 'none';
  }

  root.querySelectorAll('.calc-tab').forEach(t => t.addEventListener('click', () => {
    root.querySelectorAll('.calc-tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    mode = t.dataset.mode;
    win.el.style.width = mode === 'sci' ? '390px' : '320px';
    renderKeys();
  }));

  function show(){
    exprEl.textContent = expr;
    outEl.textContent = out;
    outEl.style.fontSize = out.length > 14 ? '20px' : out.length > 10 ? '25px' : '31px';
  }

  function press(k){
    switch(k){
      case 'C': expr = ''; out = '0'; break;
      case '⌫': out = out.length > 1 ? out.slice(0, -1) : '0'; break;
      case '±': out = out.startsWith('-') ? out.slice(1) : (out !== '0' ? '-' + out : out); break;
      case ',': if(!out.includes(',')) out += ','; break;
      case '=': compute(); break;
      case '+': case '−': case '×': case '÷': case '%': case 'xʸ':
        expr = `${expr}${out} ${k === 'xʸ' ? '^' : k} `;
        out = '0';
        break;
      case '√':  unary(v => Math.sqrt(v), '√'); break;
      case 'x²': unary(v => v * v, 'sqr'); break;
      case 'sin': unary(v => Math.sin(v * Math.PI / 180), 'sin'); break;
      case 'cos': unary(v => Math.cos(v * Math.PI / 180), 'cos'); break;
      case 'tan': unary(v => Math.tan(v * Math.PI / 180), 'tan'); break;
      case 'ln':  unary(v => Math.log(v), 'ln'); break;
      case 'log': unary(v => Math.log10(v), 'log'); break;
      case 'π': out = fmt(Math.PI); break;
      case 'e': out = fmt(Math.E); break;
      default:
        if(/[0-9]/.test(k)) out = (out === '0' ? '' : out) + k;
    }
    show();
  }

  function unary(fn, label){
    const v = parse(out);
    const r = fn(v);
    if(!isFinite(r)){ out = 'Ошибка'; return; }
    addHistory(`${label}(${out}) = ${fmt(r)}`);
    out = fmt(r);
  }

  const parse = (s) => parseFloat(String(s).replace(',', '.')) || 0;
  function fmt(n){
    if(!isFinite(n)) return 'Ошибка';
    const r = Math.abs(n) < 1e-10 ? 0 : n;
    let s = Number(r.toPrecision(12)).toString();
    if(s.includes('e')) return s;
    return s.replace('.', ',');
  }

  function compute(){
    if(!expr){ return; }
    const full = expr + out;
    try{
      const js = full
        .replace(/,/g, '.')
        .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
        .replace(/\^/g, '**')
        .replace(/(\d+(?:\.\d+)?)\s*%\s*(\d+(?:\.\d+)?)/g, '($1/100*$2)');
      if(!/^[-+*/(). \d%*]+$/.test(js.replace(/\*\*/g, '*'))) throw new Error('bad');
      const val = Function(`"use strict"; return (${js})`)();
      const res = fmt(val);
      addHistory(`${full} = ${res}`);
      out = res;
      expr = '';
    }catch{
      out = 'Ошибка';
      expr = '';
    }
  }

  function addHistory(line){
    history.unshift(line);
    if(history.length > 30) history.pop();
    histEl.innerHTML = history.map(h => `<div>${wm.escapeHtml(h)}</div>`).join('');
  }

  /* ------------------------------------------------------------ клавиатура */
  root.tabIndex = 0;
  root.dataset.captureKeys = '1';
  root.addEventListener('pointerdown', () => root.focus());
  root.addEventListener('keydown', (e) => {
    const map = { '/':'÷', '*':'×', '-':'−', '+':'+', 'Enter':'=', '=':'=', 'Escape':'C',
                  'Backspace':'⌫', '.':',', ',':',', '%':'%' };
    if(/^[0-9]$/.test(e.key)){ press(e.key); e.preventDefault(); return; }
    if(map[e.key]){ press(map[e.key]); e.preventDefault(); }
  });
  setTimeout(() => root.focus(), 50);

  renderKeys();
  show();
  return win;
}
