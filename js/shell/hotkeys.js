/* ==========================================================================
   Горячие клавиши и переключатели окон (Alt+Tab, Win+Tab / Flip 3D)
   ========================================================================== */
import * as wm from '../core/wm.js';
import { toggleStart, closeStart, startIsOpen } from './start.js';
import { launch } from '../core/registry.js';
import { icon } from '../core/icons.js';
import { closeMenu } from '../core/ui.js';

export function initHotkeys(){
  document.addEventListener('keydown', onKey);
  document.addEventListener('keyup', onKeyUp);
}

function typing(e){
  const t = e.target;
  // Если приложение перехватило клавиатуру — глобальный поиск не срабатывает
  if(t && t.closest && t.closest('[data-capture-keys]')) return true;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

function onKey(e){
  const meta = e.metaKey || e.getModifierState?.('OS');

  // --- Меню «Пуск»
  if(e.key === 'Escape'){
    if(startIsOpen()){ closeStart(); return; }
    closeMenu();
  }
  if(meta && !e.shiftKey && e.key !== 'Tab' && e.key.length === 0) return;

  // Win + буква/стрелка
  if(meta){
    switch(e.key.toLowerCase()){
      case 'd': e.preventDefault(); wm.anyVisible() ? wm.minimizeAll() : wm.restoreAll(); return;
      case 'e': e.preventDefault(); launch('explorer'); return;
      case 'r': e.preventDefault(); launch('terminal'); return;
      case 'i': e.preventDefault(); launch('settings'); return;
      case 'arrowleft':  e.preventDefault(); wm.snapActive('left'); return;
      case 'arrowright': e.preventDefault(); wm.snapActive('right'); return;
      case 'arrowup':    e.preventDefault(); wm.snapActive('up'); return;
      case 'arrowdown':  e.preventDefault(); wm.snapActive('down'); return;
      case 'tab':        e.preventDefault(); startFlip(); return;
    }
  }

  // Alt+Tab
  if(e.altKey && e.key === 'Tab'){
    e.preventDefault();
    cycleWindows(e.shiftKey ? -1 : 1);
    return;
  }

  // Alt+F4
  if(e.altKey && e.key === 'F4'){
    e.preventDefault();
    const w = wm.getActive();
    if(w) wm.close(w.id);
    return;
  }

  // Ctrl+Shift+Esc -> диспетчер задач
  if(e.ctrlKey && e.shiftKey && e.key === 'Escape'){
    e.preventDefault(); launch('taskmgr'); return;
  }

  // Клавиша Windows отдельно
  if(e.key === 'Meta' || e.key === 'OS'){ e.preventDefault(); toggleStart(); return; }

  // Печать при закрытом «Пуске» — открыть поиск
  if(!typing(e) && !e.ctrlKey && !e.altKey && !meta && e.key.length === 1 && /[\wа-яА-ЯёЁ]/.test(e.key)){
    if(!startIsOpen()){
      toggleStart();
      setTimeout(() => {
        const inp = document.querySelector('#start-menu .sm-search input');
        if(inp){ inp.value = e.key; inp.dispatchEvent(new Event('input')); }
      }, 60);
    }
  }
}

/* ------------------------------------------------------------- Alt+Tab */
let switcher = null;

function cycleWindows(dir){
  const list = wm.list();
  if(list.length < 2){ if(list[0]) wm.restore(list[0].id); return; }

  if(!switcher){
    switcher = { order: list.slice().reverse(), index: 0 };
    showSwitcher();
  }
  switcher.index = (switcher.index + dir + switcher.order.length) % switcher.order.length;
  paintSwitcher();
}

function showSwitcher(){
  const host = document.getElementById('thumbs');
  const box = document.createElement('div');
  box.id = 'alt-tab';
  box.className = 'thumb-peek glass-soft';
  box.style.cssText = 'left:50%;top:50%;bottom:auto;transform:translate(-50%,-50%);flex-wrap:wrap;max-width:70vw;justify-content:center';
  host.appendChild(box);
}

function paintSwitcher(){
  const box = document.getElementById('alt-tab');
  if(!box || !switcher) return;
  box.innerHTML = switcher.order.map((w, i) => `
    <div class="peek-card" style="width:150px;${i === switcher.index ? 'outline:2px solid var(--accent);border-radius:5px' : ''}">
      <div class="peek-head">${icon(w.iconName, 15, 'ph-ico')}<span class="ph-text">${wm.escapeHtml(w.title)}</span></div>
      <div class="peek-body" style="height:84px;display:grid;place-items:center">${icon(w.iconName, 40)}</div>
    </div>`).join('');
}

function onKeyUp(e){
  if((e.key === 'Alt' || e.key === 'Meta') && switcher){
    const target = switcher.order[switcher.index];
    switcher = null;
    document.getElementById('thumbs').replaceChildren();
    if(target){ target.minimized ? wm.restore(target.id) : wm.focus(target.id); }
  }
  if(e.key === 'Meta' && flipOpen) endFlip();
}

/* ------------------------------------------------------------- Flip 3D */
let flipOpen = false, flipIndex = 0, flipList = [];

function startFlip(){
  const list = wm.list();
  if(!list.length) return;
  const layer = document.getElementById('flip3d');

  if(!flipOpen){
    flipOpen = true;
    flipList = list.slice().reverse();
    flipIndex = 0;
    layer.classList.remove('hidden');
    document.addEventListener('keydown', flipKeys, true);
  } else {
    flipIndex = (flipIndex + 1) % flipList.length;
  }
  paintFlip();
}

function paintFlip(){
  const stage = document.getElementById('flip-stage');
  const label = document.getElementById('flip-label');
  stage.replaceChildren();

  flipList.forEach((w, i) => {
    const rel = i - flipIndex;
    const card = document.createElement('div');
    card.className = 'flip-card';
    card.style.transform = `translateX(${rel * 92 - 40}px) translateZ(${-Math.abs(rel) * 190}px) rotateY(28deg) scale(${1 - Math.abs(rel) * 0.05})`;
    card.style.opacity = Math.abs(rel) > 4 ? 0 : 1 - Math.abs(rel) * 0.14;
    card.style.zIndex = 100 - Math.abs(rel);
    card.innerHTML = `
      <div class="fc-title">${icon(w.iconName, 16)}<span>${wm.escapeHtml(w.title)}</span></div>
      <div class="fc-body" style="display:grid;place-items:center">${icon(w.iconName, 72)}</div>`;
    card.addEventListener('click', () => { flipIndex = i; endFlip(); });
    stage.appendChild(card);
  });
  label.textContent = flipList[flipIndex]?.title || '';
}

function flipKeys(e){
  if(!flipOpen) return;
  if(e.key === 'Tab'){ e.preventDefault(); flipIndex = (flipIndex + (e.shiftKey ? -1 : 1) + flipList.length) % flipList.length; paintFlip(); }
  if(e.key === 'ArrowRight'){ e.preventDefault(); flipIndex = (flipIndex + 1) % flipList.length; paintFlip(); }
  if(e.key === 'ArrowLeft'){ e.preventDefault(); flipIndex = (flipIndex - 1 + flipList.length) % flipList.length; paintFlip(); }
  if(e.key === 'Enter'){ e.preventDefault(); endFlip(); }
  if(e.key === 'Escape'){ e.preventDefault(); flipIndex = -1; endFlip(); }
}

function endFlip(){
  flipOpen = false;
  document.getElementById('flip3d').classList.add('hidden');
  document.removeEventListener('keydown', flipKeys, true);
  const target = flipList[flipIndex];
  if(target){ target.minimized ? wm.restore(target.id) : wm.focus(target.id); }
}
