/* ==========================================================================
   Терминал GPTDows: команды над виртуальной ФС + системные утилиты
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';
import { state, setSetting } from '../core/state.js';
import { launch as launchApp, apps } from '../core/registry.js';

export function launch(args = {}){
  let cwd = args.cwd || '/Рабочий стол';
  const hist = [];
  let hIdx = -1;

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `<div class="term scroll"></div>`;
  const term = root.querySelector('.term');

  const win = wm.open({
    appId:'terminal', title:'Терминал', iconName:'terminal',
    width: 700, height: 420, content: root, bare: true,
    onArgs: (a) => { if(a.cwd){ cwd = a.cwd; print(`Каталог изменён: ${cwd}`, 'dim'); newLine(); } }
  });
  win.body.style.background = '#0b1220';

  /* ------------------------------------------------------------ вывод */
  function print(text = '', cls = ''){
    const div = document.createElement('div');
    div.className = 'ln ' + cls;
    div.textContent = text;
    term.appendChild(div);
    term.scrollTop = term.scrollHeight;
    return div;
  }
  function printHtml(html){
    const div = document.createElement('div');
    div.className = 'ln';
    div.innerHTML = html;
    term.appendChild(div);
    term.scrollTop = term.scrollHeight;
  }

  function newLine(){
    const row = document.createElement('div');
    row.className = 'term-row';
    row.innerHTML = `<span class="term-prompt">${wm.escapeHtml(shortCwd())}&gt;</span>`;
    const input = document.createElement('input');
    input.className = 'term-input';
    input.spellcheck = false;
    input.autocapitalize = 'off';
    input.autocomplete = 'off';
    row.appendChild(input);
    term.appendChild(row);
    input.focus();
    term.scrollTop = term.scrollHeight;

    input.addEventListener('keydown', (e) => {
      if(e.key === 'Enter'){
        const cmd = input.value;
        input.disabled = true;
        input.classList.add('done');
        if(cmd.trim()){ hist.unshift(cmd); hIdx = -1; }
        run(cmd);
        newLine();
      }
      if(e.key === 'ArrowUp'){
        e.preventDefault();
        if(hIdx < hist.length - 1){ hIdx++; input.value = hist[hIdx]; }
      }
      if(e.key === 'ArrowDown'){
        e.preventDefault();
        if(hIdx > 0){ hIdx--; input.value = hist[hIdx]; }
        else { hIdx = -1; input.value = ''; }
      }
      if(e.key === 'Tab'){
        e.preventDefault();
        const parts = input.value.split(' ');
        const frag = parts.at(-1);
        const cands = fs.list(cwd).map(i => i.name).filter(n => n.toLowerCase().startsWith(frag.toLowerCase()));
        if(cands.length === 1){
          parts[parts.length - 1] = cands[0].includes(' ') ? `"${cands[0]}"` : cands[0];
          input.value = parts.join(' ');
        } else if(cands.length > 1){
          print(cands.join('   '), 'dim');
        }
      }
      if(e.ctrlKey && e.key.toLowerCase() === 'l'){ e.preventDefault(); clear(); }
    });
  }

  function clear(){
    term.replaceChildren();
    newLine();
  }

  const shortCwd = () => cwd === '/' ? 'C:\\' : 'C:' + cwd.replace(/\//g, '\\');

  /* ------------------------------------------------------------ парсер */
  function tokenize(line){
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
    return out;
  }

  function resolve(p){
    if(!p) return cwd;
    if(p.startsWith('/')) return fs.normalize(p);
    return fs.join(cwd, p);
  }

  /* ------------------------------------------------------------ команды */
  const CMDS = {
    help(){
      printHtml(`<span class="accent">Доступные команды:</span>`);
      const rows = [
        ['help', 'этот список'],
        ['ls / dir [путь]', 'содержимое папки'],
        ['cd &lt;путь&gt;', 'сменить папку (.. — вверх)'],
        ['pwd', 'текущий путь'],
        ['cat / type &lt;файл&gt;', 'показать файл'],
        ['echo &lt;текст&gt; [&gt; файл]', 'вывести или записать текст'],
        ['mkdir &lt;имя&gt;', 'создать папку'],
        ['touch &lt;имя&gt;', 'создать пустой файл'],
        ['rm / del &lt;имя&gt;', 'удалить'],
        ['mv &lt;из&gt; &lt;куда&gt;', 'переместить'],
        ['cp &lt;из&gt; &lt;куда&gt;', 'копировать'],
        ['find &lt;текст&gt;', 'поиск по именам'],
        ['open &lt;прил.&gt;', 'запустить приложение'],
        ['apps', 'список приложений'],
        ['wallpaper &lt;путь&gt;', 'сменить обои'],
        ['accent &lt;0-360&gt;', 'цвет акцента'],
        ['sysinfo', 'сведения о системе'],
        ['neofetch', 'красивая сводка'],
        ['date', 'дата и время'],
        ['clear / cls', 'очистить экран'],
        ['exit', 'закрыть терминал']
      ];
      rows.forEach(([c, d]) => printHtml(`  <span class="ok">${c.padEnd(0)}</span> — <span class="dim">${d}</span>`));
    },

    ls(a){
      const target = resolve(a[0]);
      const node = fs.getNode(target);
      if(!node){ print('Путь не найден: ' + target, 'err'); return; }
      if(node.type === 'file'){ print(fs.baseName(target)); return; }
      const items = fs.list(target);
      if(!items.length){ print('(пусто)', 'dim'); return; }
      items.forEach(i => printHtml(
        i.type === 'dir'
          ? `  <span class="accent">[${wm.escapeHtml(i.name)}]</span>`
          : `  ${wm.escapeHtml(i.name)}  <span class="dim">${i.size} Б</span>`
      ));
      print(`Всего: ${items.length}`, 'dim');
    },

    cd(a){
      if(!a[0]){ print(cwd); return; }
      const target = resolve(a[0]);
      const node = fs.getNode(target);
      if(node?.type !== 'dir'){ print('Нет такой папки: ' + target, 'err'); return; }
      cwd = target;
    },

    pwd(){ print(cwd); },

    cat(a){
      if(!a[0]){ print('Укажите файл', 'err'); return; }
      const c = fs.readFile(resolve(a[0]));
      if(c === null){ print('Файл не найден', 'err'); return; }
      c.split('\n').forEach(l => print(l));
    },

    echo(a){
      const gt = a.indexOf('>');
      if(gt >= 0){
        const text = a.slice(0, gt).join(' ');
        const file = resolve(a[gt + 1]);
        try{ fs.writeFile(file, text + '\n'); print('Записано в ' + file, 'ok'); }
        catch(e){ print(e.message, 'err'); }
        return;
      }
      print(a.join(' '));
    },

    mkdir(a){
      if(!a[0]){ print('Укажите имя', 'err'); return; }
      try{ fs.mkdir(resolve(a[0])); print('Создано: ' + a[0], 'ok'); }
      catch(e){ print(e.message, 'err'); }
    },

    touch(a){
      if(!a[0]){ print('Укажите имя', 'err'); return; }
      try{ fs.writeFile(resolve(a[0]), ''); print('Создан файл: ' + a[0], 'ok'); }
      catch(e){ print(e.message, 'err'); }
    },

    rm(a){
      if(!a[0]){ print('Укажите путь', 'err'); return; }
      const target = resolve(a[0]);
      // Guard: защита системных путей
      import('../core/guard.js').then(g => {
        if(g.isProtected(target)){
          print('Отказано в доступе: ' + target, 'err');
          print(g.refuseText(target), 'warn');
          return;
        }
        const ok = fs.remove(target);
        print(ok ? 'Удалено: ' + a[0] : 'Не найдено: ' + a[0],
              fs.exists(target) ? 'err' : 'ok');
      });
    },

    mv(a){
      if(a.length < 2){ print('mv <из> <куда>', 'err'); return; }
      const src = resolve(a[0]);
      const dest = resolve(a[1]);
      import('../core/guard.js').then(g => {
        if(g.isProtected(src)){
          print('Отказано в доступе: ' + src, 'err');
          print(g.refuseText(src), 'warn');
          return;
        }
        print(fs.move(src, dest) ? 'Перемещено' : 'Не удалось переместить', 'ok');
      });
    },

    cp(a){
      if(a.length < 2){ print('cp <из> <куда>', 'err'); return; }
      print(fs.copy(resolve(a[0]), resolve(a[1])) ? 'Скопировано' : 'Не удалось скопировать', 'ok');
    },

    find(a){
      if(!a[0]){ print('Укажите текст', 'err'); return; }
      const res = fs.search(a[0], '/');
      if(!res.length){ print('Ничего не найдено', 'dim'); return; }
      res.slice(0, 40).forEach(r => printHtml(
        `  ${r.type === 'dir' ? '<span class="accent">[дир]</span>' : '<span class="dim">[файл]</span>'} ${wm.escapeHtml(r.path)}`));
      print(`Найдено: ${res.length}`, 'dim');
    },

    open(a){
      if(!a[0]){ print('Укажите приложение. См. apps', 'err'); return; }
      const app = apps.find(x => x.id === a[0] || x.name.toLowerCase() === a.join(' ').toLowerCase());
      if(!app){ print('Нет такого приложения: ' + a[0], 'err'); return; }
      launchApp(app.id);
      print('Запущено: ' + app.name, 'ok');
    },

    apps(){
      apps.forEach(a => printHtml(`  <span class="ok">${a.id.padEnd(10)}</span> <span class="dim">${wm.escapeHtml(a.name)}</span>`));
    },

    wallpaper(a){
      if(!a[0]){ print('Текущие обои: ' + (state.wallpaper || 'нет'), 'dim'); return; }
      const p = resolve(a[0]);
      const src = fs.readFile(p) || a[0];
      setSetting('wallpaper', src);
      print('Обои изменены', 'ok');
    },

    accent(a){
      const h = parseInt(a[0], 10);
      if(isNaN(h) || h < 0 || h > 360){ print('accent <0-360>', 'err'); return; }
      setSetting('accent', { ...state.accent, h });
      print('Акцент: ' + h + '°', 'ok');
    },

    sysinfo(){
      const rows = [
        ['ОС', 'GPTDows [REIMAGINED] 1.0'],
        ['Сборка', '7601.aero.glass'],
        ['Пользователь', state.user.name],
        ['Имя ПК', state.pc?.name || 'GPTDOWS-PC'],
        ['Рабочая группа', state.pc?.workgroup || 'РАБОЧАЯ ГРУППА'],
        ['Тема', `Aero (H=${state.accent.h}°)`],
        ['HDR', state.display?.hdr ? 'Включён' : 'Выключен'],
        ['Разрешение', `${screen.width}×${screen.height}`],
        ['Браузер', navigator.userAgent.split(') ').at(-1) || navigator.userAgent],
        ['Ядер ЦП', navigator.hardwareConcurrency || '?'],
        ['Память', (navigator.deviceMemory ? navigator.deviceMemory + ' ГБ' : '16 ГБ')]
      ];
      rows.forEach(([k, v]) => printHtml(`  <span class="accent">${k.padEnd(14)}</span> ${wm.escapeHtml(String(v))}`));
    },

    neofetch(){
      const art = [
        '        ▄▄▄▄▄▄▄        ',
        '     ▄█████████████▄   ',
        '   ████▀▀     ▀▀████   ',
        '  ███▀   ▄▄▄▄▄   ▀███  ',
        ' ███   ▄███████▄   ███ ',
        ' ██   ███  █  ███   ██ ',
        ' ███   ▀███████▀   ███ ',
        '  ███▄   ▀▀▀▀▀   ▄███  ',
        '   ████▄▄     ▄▄████   ',
        '     ▀█████████████▀   '
      ];
      const info = [
        `${state.user.name}@${(state.pc?.name || 'GPTDOWS-PC').toLowerCase()}`,
        '─────────────────────',
        `ОС:       GPTDows [REIMAGINED]`,
        `Оболочка: Aero Shell 1.0`,
        `Тема:     Aero Glass`,
        `Окон:     ${wm.list().length}`,
        `Аптайм:   ${Math.floor(performance.now() / 1000)} с`,
        `Акцент:   H=${state.accent.h}°`,
        '',
        '████████ цвета ████████'
      ];
      const n = Math.max(art.length, info.length);
      for(let i = 0; i < n; i++){
        printHtml(`<span class="accent">${(art[i] || '').padEnd(24)}</span><span>${wm.escapeHtml(info[i] || '')}</span>`);
      }
    },

    date(){ print(new Date().toLocaleString('ru-RU', { dateStyle:'full', timeStyle:'medium' })); },
    clear(){ clear(); },
    exit(){ win.close(); },

    ver(){ print('GPTDows [REIMAGINED], версия 1.0 (сборка 7601.aero.glass)'); },

    color(a){
      const c = a[0];
      const palette = { green:'#7fe07f', blue:'#7fd0ff', amber:'#ffd479', white:'#e8f2fb', red:'#ff8b7a' };
      if(!palette[c]){ print('color <green|blue|amber|white|red>', 'err'); return; }
      term.style.color = palette[c];
      print('Цвет изменён', 'ok');
    }
  };

  // Синонимы
  CMDS.dir = CMDS.ls;
  CMDS.type = CMDS.cat;
  CMDS.del = CMDS.rm;
  CMDS.cls = CMDS.clear;
  CMDS.md = CMDS.mkdir;

  function run(line){
    const parts = tokenize(line.trim());
    if(!parts.length) return;
    const cmd = parts[0].toLowerCase();
    const rest = parts.slice(1);
    const fn = CMDS[cmd];
    if(!fn){
      print(`"${parts[0]}" не является внутренней или внешней командой.`, 'err');
      print('Введите help для списка команд.', 'dim');
      return;
    }
    try{ fn(rest); }
    catch(err){ print('Ошибка: ' + err.message, 'err'); }
  }

  term.addEventListener('click', () => {
    const inputs = term.querySelectorAll('.term-input:not([disabled])');
    inputs[inputs.length - 1]?.focus();
  });

  /* ------------------------------------------------------------ старт */
  printHtml(`<span class="accent">GPTDows [REIMAGINED]</span> — терминал, версия 1.0`);
  print('(c) AGICKI4 Corporation. Все права воображаемые.', 'dim');
  print('');
  printHtml(`Введите <span class="ok">help</span> для списка команд.`);
  print('');
  newLine();

  return win;
}
