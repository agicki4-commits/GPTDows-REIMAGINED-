/* ==========================================================================
   Блокнот: открытие/сохранение, перенос строк, статус
   ========================================================================== */
import * as wm from '../core/wm.js';
import * as fs from '../core/fs.js';
import { dialog, contextMenu } from '../core/ui.js';

export function launch(args = {}){
  let path = args.path || null;
  let dirty = false;
  let wrap = true;

  const root = document.createElement('div');
  root.className = 'app';
  root.innerHTML = `
    <div class="app-menubar">
      <button class="mb" data-m="file">Файл</button>
      <button class="mb" data-m="edit">Правка</button>
      <button class="mb" data-m="view">Вид</button>
      <button class="mb" data-m="help">Справка</button>
    </div>
    <textarea class="np-area wrap" spellcheck="false"></textarea>
    <div class="app-status">
      <span class="np-pos">Стр 1, Стлб 1</span>
      <span class="np-len">0 символов</span>
      <span class="np-file" style="margin-left:auto"></span>
    </div>`;

  const area = root.querySelector('.np-area');
  if(path){
    const content = fs.readFile(path);
    area.value = content ?? '';
    if(content === null) path = null;
  } else if(args.text){
    area.value = args.text;
  }

  const win = wm.open({
    appId: 'notepad', title: titleFor(), iconName: 'notepad',
    width: 620, height: 460, content: root,
    onArgs: (a) => {
      if(a.path && a.path !== path){
        if(dirty) return promptSaveThen(() => loadFile(a.path));
        loadFile(a.path);
      }
    },
    onClose: () => {
      if(!dirty) return true;
      promptSaveThen(() => { dirty = false; win.close(); });
      return false;
    }
  });

  function titleFor(){
    return `${dirty ? '*' : ''}${path ? fs.baseName(path) : 'Безымянный'} — Блокнот`;
  }
  function refreshTitle(){ win.setTitle(titleFor()); }

  function loadFile(p){
    const c = fs.readFile(p);
    if(c === null){ dialog.alert('Файл не найден: ' + p, { title:'Блокнот', iconName:'error', host:root }); return; }
    path = p; area.value = c; dirty = false;
    refreshTitle(); updateStatus();
  }

  /* ------------------------------------------------------------ статус */
  function updateStatus(){
    const upto = area.value.slice(0, area.selectionStart);
    const line = upto.split('\n').length;
    const col = upto.length - upto.lastIndexOf('\n');
    root.querySelector('.np-pos').textContent = `Стр ${line}, Стлб ${col}`;
    root.querySelector('.np-len').textContent = `${area.value.length} символов`;
    root.querySelector('.np-file').textContent = path || 'не сохранён';
  }

  area.addEventListener('input', () => {
    if(!dirty){ dirty = true; refreshTitle(); }
    updateStatus();
  });
  ['click','keyup','select'].forEach(e => area.addEventListener(e, updateStatus));
  area.addEventListener('keydown', (e) => {
    if(e.ctrlKey && e.key.toLowerCase() === 's'){ e.preventDefault(); save(); }
    if(e.ctrlKey && e.key.toLowerCase() === 'o'){ e.preventDefault(); openDialog(); }
    if(e.ctrlKey && e.key.toLowerCase() === 'n'){ e.preventDefault(); newFile(); }
    if(e.key === 'Tab'){
      e.preventDefault();
      const s = area.selectionStart, en = area.selectionEnd;
      area.setRangeText('\t', s, en, 'end');
      area.dispatchEvent(new Event('input'));
    }
  });

  /* ------------------------------------------------------------ операции */
  async function save(){
    if(!path) return saveAs();
    try{
      fs.writeFile(path, area.value);
      dirty = false; refreshTitle(); updateStatus();
      return true;
    }catch(err){
      dialog.alert(err.message, { title:'Ошибка сохранения', iconName:'error', host:root });
      return false;
    }
  }

  async function saveAs(){
    const suggestion = path ? fs.baseName(path) : 'Новый документ.txt';
    const name = await dialog.prompt('Имя файла (можно с путём):', {
      title:'Сохранить как', value: path || fs.join('/Рабочий стол', suggestion), host:root
    });
    if(!name) return false;
    const full = name.startsWith('/') ? name : fs.join('/Рабочий стол', name);
    try{
      fs.writeFile(full, area.value);
      path = full; dirty = false;
      refreshTitle(); updateStatus();
      return true;
    }catch(err){
      dialog.alert(err.message, { title:'Ошибка сохранения', iconName:'error', host:root });
      return false;
    }
  }

  async function promptSaveThen(next){
    const r = await dialog.custom({
      host: root, title:'Блокнот', iconName:'warn',
      html:`<div>Сохранить изменения в «${wm.escapeHtml(path ? fs.baseName(path) : 'Безымянный')}»?</div>`,
      buttons:[
        { label:'Сохранить', value:'save', primary:true },
        { label:'Не сохранять', value:'no' },
        { label:'Отмена', value:'cancel' }
      ]
    });
    if(r === 'cancel') return;
    if(r === 'save'){ const ok = await save(); if(!ok) return; }
    dirty = false;
    next();
  }

  function newFile(){
    const act = () => { path = null; area.value = ''; dirty = false; refreshTitle(); updateStatus(); };
    dirty ? promptSaveThen(act) : act();
  }

  async function openDialog(){
    const files = fs.search('.txt', '/').slice(0, 40);
    const list = files.map(f => `<option value="${wm.escapeHtml(f.path)}">${wm.escapeHtml(f.path)}</option>`).join('');
    const r = await dialog.custom({
      host: root, title:'Открыть', iconName:'folder',
      html:`<div>Выберите файл:</div>
            <select class="field dlg-input" size="8" style="width:100%;margin-top:8px">${list}</select>`,
      buttons:[
        { label:'Открыть', primary:true, value:(rt) => rt.querySelector('.dlg-input').value },
        { label:'Отмена', value:null }
      ]
    });
    if(r) dirty ? promptSaveThen(() => loadFile(r)) : loadFile(r);
  }

  /* ------------------------------------------------------------ меню */
  root.querySelectorAll('.mb').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = btn.getBoundingClientRect();
      const menus = {
        file: [
          { label:'Создать', hint:'Ctrl+N', action:newFile },
          { label:'Открыть…', hint:'Ctrl+O', action:openDialog },
          { label:'Сохранить', hint:'Ctrl+S', action:save },
          { label:'Сохранить как…', action:saveAs },
          { separator:true },
          { label:'Выход', action:() => win.close() }
        ],
        edit: [
          { label:'Отменить', hint:'Ctrl+Z', action:() => document.execCommand('undo') },
          { separator:true },
          { label:'Вырезать', hint:'Ctrl+X', action:() => document.execCommand('cut') },
          { label:'Копировать', hint:'Ctrl+C', action:() => document.execCommand('copy') },
          { label:'Вставить', hint:'Ctrl+V', action:async () => {
              try{ const t = await navigator.clipboard.readText(); area.setRangeText(t, area.selectionStart, area.selectionEnd, 'end'); }
              catch{ dialog.alert('Браузер не дал доступ к буферу обмена. Используйте Ctrl+V.', { title:'Блокнот', host:root }); }
          }},
          { separator:true },
          { label:'Выделить всё', hint:'Ctrl+A', action:() => area.select() },
          { label:'Время и дата', hint:'F5', action:() => {
              area.setRangeText(new Date().toLocaleString('ru-RU'), area.selectionStart, area.selectionEnd, 'end');
              area.dispatchEvent(new Event('input'));
          }}
        ],
        view: [
          { label:'Перенос по словам', checked:wrap, action:() => {
              wrap = !wrap;
              area.classList.toggle('wrap', wrap);
              area.classList.toggle('nowrap', !wrap);
          }},
          { label:'Увеличить шрифт', action:() => bumpFont(1) },
          { label:'Уменьшить шрифт', action:() => bumpFont(-1) }
        ],
        help: [
          { label:'О программе', iconName:'info', action:() => dialog.alert(
              'Блокнот GPTDows [REIMAGINED]\nПростой текстовый редактор с поддержкой виртуальной ФС.',
              { title:'О программе', host:root }) }
        ]
      };
      contextMenu(r.left, r.bottom + 2, menus[btn.dataset.m]);
    });
  });

  function bumpFont(d){
    const cur = parseFloat(getComputedStyle(area).fontSize);
    area.style.fontSize = Math.max(9, Math.min(28, cur + d)) + 'px';
  }

  setTimeout(() => area.focus(), 60);
  updateStatus();
  return win;
}
