/* ==========================================================================
   Тема: акцентный цвет, прозрачность стекла, размер панели задач
   + Display: яркость / контраст / насыщенность / HDR / ночной свет
   ========================================================================== */
import { state } from '../core/state.js';
import { bus } from '../core/bus.js';

export function initTheme(){
  applyTheme();
  applyDisplay();
  bus.on('setting:changed', (path) => {
    if(path.startsWith('accent') || path.startsWith('glass') || path === 'taskbarSmall' || path === 'animations'){
      applyTheme();
    }
    if(path.startsWith('display')){
      applyDisplay();
    }
  });
}

export function applyTheme(){
  const r = document.documentElement.style;
  const a = state.accent || { h:205, s:85, l:55 };
  r.setProperty('--accent-h', a.h);
  r.setProperty('--accent-s', a.s + '%');
  r.setProperty('--accent-l', a.l + '%');

  const g = state.glass || { blur:22, opacity:100 };
  r.setProperty('--glass-blur', g.blur + 'px');

  // Прозрачность: 0 -> почти матовое, 100 -> сильно прозрачное
  const op = Math.max(0, Math.min(100, g.opacity)) / 100;
  const base = 0.16 + (1 - op) * 0.55;
  r.setProperty('--glass-bg', `linear-gradient(180deg,
     hsl(var(--accent-h) 45% 88% / ${(0.30 + (1-op)*0.35).toFixed(2)}) 0%,
     hsl(var(--accent-h) 45% 70% / ${base.toFixed(2)}) 42%,
     hsl(var(--accent-h) 50% 40% / ${(base + 0.05).toFixed(2)}) 43%,
     hsl(var(--accent-h) 50% 50% / ${(base + 0.10).toFixed(2)}) 100%)`);

  r.setProperty('--tb-h', state.taskbarSmall ? '34px' : '44px');
  r.setProperty('--title-h', state.taskbarSmall ? '28px' : '32px');

  document.body.classList.toggle('no-anim', !state.animations);
}

/* --------------------------------------------------------------- Display */
/** Применяет CSS-фильтр на #shell с учётом настроек экрана и HDR. */
export function applyDisplay(){
  const d = state.display || { brightness:100, contrast:100, saturation:100, hdr:false, nightLight:false };
  const hdr = !!d.hdr;

  let brightness = (d.brightness || 100) / 100;
  let contrast   = (d.contrast   || 100) / 100;
  let saturation = (d.saturation || 100) / 100;

  // HDR усиливает картинку
  if(hdr){
    contrast   = contrast * 2;             // базовый контраст x2
    saturation = Math.min(saturation * 1.45, 2.4); // до 240%
    brightness = brightness * 1.06;
  }

  let filter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`;
  if(d.nightLight){
    filter += ' sepia(.35) hue-rotate(-14deg)';
  }

  const shell = document.getElementById('shell');
  if(shell) shell.style.filter = filter;

  document.body.classList.toggle('hdr-on', hdr);
}
