/* ==========================================================================
   Игры: меню, Сапёр, Змейка
   ========================================================================== */
import * as wm from '../core/wm.js';

import { dialog } from '../core/ui.js';

export function launch(args = {}){
  const root = document.createElement('div');
  root.className = 'app';

  const win = wm.open({
    appId:'games', title:'Игры', iconName:'games',
    width: 560, height: 560, content: root
  });

  let cleanup = null;

  function showMenu(){
    cleanup?.(); cleanup = null;
    delete root.dataset.captureKeys;
    win.setTitle('Игры');
    root.innerHTML = `
      <div class="gm-menu">
        <div style="display:flex;gap:18px">
          <div class="gm-card" data-g="mines">
            <div style="font-size:42px">💣</div>
            <b>Сапёр</b><span>Найди мины, не подорвись</span>
          </div>
          <div class="gm-card" data-g="snake">
            <div style="font-size:42px">🐍</div>
            <b>Змейка</b><span>Ешь и расти</span>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('.gm-card').forEach(c =>
      c.addEventListener('click', () => c.dataset.g === 'mines' ? mines() : snake()));
  }

  /* ==================================================================== Сапёр */
  function mines(){
    cleanup?.();
    delete root.dataset.captureKeys;
    win.setTitle('Сапёр');
    const COLS = 12, ROWS = 12, MINES = 22;
    let grid = [], opened = 0, flags = 0, over = false, started = false, time = 0, timer = null;

    root.innerHTML = `
      <div class="app-toolbar">
        <button class="btn back">← Игры</button>
        <button class="btn again">Новая игра</button>
        <div class="grow"></div>
      </div>
      <div class="gm-bar">
        <span class="gm-counter mines-left">022</span>
        <button class="btn face" style="font-size:17px;padding:2px 10px">🙂</button>
        <span class="gm-counter mines-time">000</span>
      </div>
      <div style="flex:1;display:grid;place-items:center;background:linear-gradient(160deg,#dceaf6,#b9d3e8)">
        <div class="ms-board"></div>
      </div>`;

    const boardEl = root.querySelector('.ms-board');
    boardEl.style.gridTemplateColumns = `repeat(${COLS}, 24px)`;
    root.querySelector('.back').addEventListener('click', () => { clearInterval(timer); showMenu(); });
    root.querySelector('.again').addEventListener('click', reset);
    root.querySelector('.face').addEventListener('click', reset);

    function reset(){
      clearInterval(timer);
      grid = []; opened = 0; flags = 0; over = false; started = false; time = 0;
      root.querySelector('.mines-time').textContent = '000';
      root.querySelector('.face').textContent = '🙂';
      for(let y = 0; y < ROWS; y++){
        grid.push(Array.from({ length: COLS }, () => ({ mine:false, open:false, flag:false, n:0 })));
      }
      let placed = 0;
      while(placed < MINES){
        const x = Math.floor(Math.random() * COLS), y = Math.floor(Math.random() * ROWS);
        if(!grid[y][x].mine){ grid[y][x].mine = true; placed++; }
      }
      for(let y = 0; y < ROWS; y++) for(let x = 0; x < COLS; x++){
        grid[y][x].n = neighbors(x, y).filter(([nx, ny]) => grid[ny][nx].mine).length;
      }
      paint();
      updateLeft();
    }

    const neighbors = (x, y) => {
      const out = [];
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
        if(!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if(nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) out.push([nx, ny]);
      }
      return out;
    };

    function updateLeft(){
      root.querySelector('.mines-left').textContent = String(Math.max(0, MINES - flags)).padStart(3, '0');
    }

    function paint(){
      boardEl.innerHTML = '';
      for(let y = 0; y < ROWS; y++) for(let x = 0; x < COLS; x++){
        const c = grid[y][x];
        const el = document.createElement('div');
        el.className = 'ms-cell' + (c.open ? ' open' : '') + (c.flag ? ' flag' : '') +
                       (c.open && c.mine ? ' mine' : '') + (c.open && c.n ? ' ms-c' + c.n : '');
        el.textContent = c.open ? (c.mine ? '💥' : (c.n || '')) : (c.flag ? '🚩' : '');
        el.addEventListener('click', () => reveal(x, y));
        el.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleFlag(x, y); });
        boardEl.appendChild(el);
      }
    }

    function startTimer(){
      if(started) return;
      started = true;
      timer = setInterval(() => {
        time++;
        root.querySelector('.mines-time').textContent = String(Math.min(999, time)).padStart(3, '0');
      }, 1000);
    }

    function toggleFlag(x, y){
      if(over || grid[y][x].open) return;
      grid[y][x].flag = !grid[y][x].flag;
      flags += grid[y][x].flag ? 1 : -1;
      updateLeft(); paint();
    }

    function reveal(x, y){
      if(over) return;
      const c = grid[y][x];
      if(c.flag || c.open) return;
      startTimer();
      c.open = true; opened++;

      if(c.mine){
        over = true;
        clearInterval(timer);
        grid.forEach(r => r.forEach(cc => { if(cc.mine) cc.open = true; }));
        root.querySelector('.face').textContent = '😵';
        paint();
        setTimeout(() => dialog.alert(`Взрыв! Вы продержались ${time} сек.`, { title:'Сапёр', iconName:'error', host:root }), 60);
        return;
      }
      if(c.n === 0) neighbors(x, y).forEach(([nx, ny]) => { if(!grid[ny][nx].open) reveal(nx, ny); });

      if(opened === COLS * ROWS - MINES){
        over = true;
        clearInterval(timer);
        root.querySelector('.face').textContent = '😎';
        paint();
        setTimeout(() => dialog.alert(`Победа! Время: ${time} сек.`, { title:'Сапёр', iconName:'info', host:root }), 60);
        return;
      }
      paint();
    }

    cleanup = () => clearInterval(timer);
    reset();
  }

  /* =================================================================== Змейка */
  function snake(){
    cleanup?.();
    root.dataset.captureKeys = '1';
    win.setTitle('Змейка');
    const SIZE = 20, CELL = 20;
    let snakeArr, dir, nextDir, food, score, best = +(localStorage.getItem('gptdows.snake.best') || 0);
    let loop = null, speed = 130, dead = false, paused = false;

    root.innerHTML = `
      <div class="app-toolbar">
        <button class="btn back">← Игры</button>
        <button class="btn again">Заново</button>
        <div class="grow"></div>
        <span style="font-size:12px;color:#4b6377">Стрелки / WASD · Пробел — пауза</span>
      </div>
      <div class="gm-bar">
        <span>Счёт: <b class="sn-score">0</b></span>
        <span>Рекорд: <b class="sn-best">${best}</b></span>
      </div>
      <div class="snake-wrap">
        <canvas class="snake-canvas" width="${SIZE * CELL}" height="${SIZE * CELL}"></canvas>
      </div>`;

    const cv = root.querySelector('.snake-canvas');
    const c = cv.getContext('2d');
    root.querySelector('.back').addEventListener('click', () => { clearInterval(loop); showMenu(); });
    root.querySelector('.again').addEventListener('click', reset);

    function reset(){
      clearInterval(loop);
      snakeArr = [{ x:10, y:10 }, { x:9, y:10 }, { x:8, y:10 }];
      dir = { x:1, y:0 }; nextDir = dir;
      score = 0; dead = false; paused = false; speed = 130;
      root.querySelector('.sn-score').textContent = '0';
      placeFood();
      loop = setInterval(tick, speed);
      draw();
    }

    function placeFood(){
      do {
        food = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) };
      } while(snakeArr.some(s => s.x === food.x && s.y === food.y));
    }

    function tick(){
      if(dead || paused) return;
      dir = nextDir;
      const head = { x: snakeArr[0].x + dir.x, y: snakeArr[0].y + dir.y };

      if(head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE ||
         snakeArr.some(s => s.x === head.x && s.y === head.y)){
        dead = true;
        clearInterval(loop);
        if(score > best){
          best = score;
          localStorage.setItem('gptdows.snake.best', best);
          root.querySelector('.sn-best').textContent = best;
        }
        draw();
        setTimeout(() => dialog.alert(`Игра окончена! Счёт: ${score}`, { title:'Змейка', iconName:'info', host:root }), 60);
        return;
      }

      snakeArr.unshift(head);
      if(head.x === food.x && head.y === food.y){
        score += 10;
        root.querySelector('.sn-score').textContent = score;
        placeFood();
        if(speed > 60 && score % 50 === 0){
          speed -= 8;
          clearInterval(loop);
          loop = setInterval(tick, speed);
        }
      } else snakeArr.pop();
      draw();
    }

    function draw(){
      c.fillStyle = '#0b1725';
      c.fillRect(0, 0, cv.width, cv.height);

      c.strokeStyle = 'rgba(80,140,200,.10)';
      for(let i = 0; i <= SIZE; i++){
        c.beginPath(); c.moveTo(i * CELL, 0); c.lineTo(i * CELL, cv.height); c.stroke();
        c.beginPath(); c.moveTo(0, i * CELL); c.lineTo(cv.width, i * CELL); c.stroke();
      }

      // еда
      c.fillStyle = '#ff6b5a';
      c.shadowColor = '#ff6b5a'; c.shadowBlur = 12;
      c.beginPath();
      c.arc(food.x * CELL + CELL/2, food.y * CELL + CELL/2, CELL/2 - 3, 0, Math.PI*2);
      c.fill();
      c.shadowBlur = 0;

      // змейка
      snakeArr.forEach((s, i) => {
        const t = 1 - i / (snakeArr.length + 4);
        c.fillStyle = i === 0 ? '#8fe0ff' : `hsla(200, 85%, ${45 + t * 22}%, ${0.55 + t * 0.45})`;
        const pad = i === 0 ? 1.5 : 2.5;
        roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad*2, CELL - pad*2, 4);
      });

      if(dead){
        c.fillStyle = 'rgba(6,16,28,.72)';
        c.fillRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#e8f2fb';
        c.font = '600 22px "Segoe UI", sans-serif';
        c.textAlign = 'center';
        c.fillText('Игра окончена', cv.width/2, cv.height/2 - 6);
        c.font = '13px "Segoe UI", sans-serif';
        c.fillStyle = '#9fc4e0';
        c.fillText('Нажмите «Заново»', cv.width/2, cv.height/2 + 18);
      }
      if(paused){
        c.fillStyle = 'rgba(6,16,28,.6)';
        c.fillRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#e8f2fb';
        c.font = '600 20px "Segoe UI", sans-serif';
        c.textAlign = 'center';
        c.fillText('Пауза', cv.width/2, cv.height/2);
      }
    }

    function roundRect(x, y, w, h, r){
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
      c.fill();
    }

    const onKey = (e) => {
      if(!win.el.isConnected) return;
      const k = e.key.toLowerCase();
      const set = (x, y) => { if(dir.x !== -x || dir.y !== -y) nextDir = { x, y }; };
      if(k === 'arrowup' || k === 'w'){ e.preventDefault(); set(0, -1); }
      if(k === 'arrowdown' || k === 's'){ e.preventDefault(); set(0, 1); }
      if(k === 'arrowleft' || k === 'a'){ e.preventDefault(); set(-1, 0); }
      if(k === 'arrowright' || k === 'd'){ e.preventDefault(); set(1, 0); }
      if(k === ' '){ e.preventDefault(); paused = !paused; draw(); }
    };
    root.tabIndex = 0;
    root.addEventListener('keydown', onKey);
    root.addEventListener('pointerdown', () => root.focus());
    setTimeout(() => root.focus(), 50);
    cv.addEventListener('click', () => root.focus());

    cleanup = () => { clearInterval(loop); root.removeEventListener('keydown', onKey); };
    reset();
  }

  win.cfg.onClose = () => { cleanup?.(); return true; };

  if(args.game === 'mines') mines();
  else if(args.game === 'snake') snake();
  else showMenu();

  return win;
}
