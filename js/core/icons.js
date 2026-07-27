/* Библиотека SVG-иконок в стиле Aero (глянцевые, с градиентами).
   icon(name, size) -> строка SVG. */

const G = (id, from, to) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
     <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
   </linearGradient>`;

const gloss = `<path d="M3 3h42v18c-8 5-34 5-42 0z" fill="#fff" opacity=".28"/>`;

const defs = {

folder: (u) => `
  <defs>${G('f'+u,'#ffd77a','#f0a92c')}${G('fb'+u,'#ffc85e','#e79415')}</defs>
  <path d="M4 12a3 3 0 0 1 3-3h12l4 5h18a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="url(#fb${u})"/>
  <path d="M4 19a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="url(#f${u})"/>
  <path d="M4 20h40v7c-10 4-30 4-40 0z" fill="#fff" opacity=".35"/>`,

computer: (u) => `
  <defs>${G('c'+u,'#dfeaf5','#9fb4c9')}${G('s'+u,'#7fd0ff','#1f6fb2')}</defs>
  <rect x="5" y="7" width="38" height="27" rx="3" fill="url(#c${u})" stroke="#6b8299"/>
  <rect x="8" y="10" width="32" height="20" rx="1.5" fill="url(#s${u})"/>
  <path d="M8 11h32v8c-8 3-24 3-32 0z" fill="#fff" opacity=".3"/>
  <path d="M18 34h12l2 6H16z" fill="#b9c8d6"/><rect x="12" y="39" width="24" height="3" rx="1.5" fill="#8fa3b7"/>`,

notepad: (u) => `
  <defs>${G('n'+u,'#ffffff','#dbe7f2')}</defs>
  <rect x="9" y="5" width="30" height="38" rx="2.5" fill="url(#n${u})" stroke="#8fa6bb"/>
  <rect x="9" y="5" width="30" height="8" rx="2.5" fill="#5fa8de"/>
  <g stroke="#9fb3c6" stroke-width="1.6" stroke-linecap="round">
    <path d="M14 19h20M14 24h20M14 29h20M14 34h13"/></g>`,

calc: (u) => `
  <defs>${G('k'+u,'#e8eef5','#b2c2d2')}${G('kd'+u,'#a9e8b0','#4fae63')}</defs>
  <rect x="9" y="4" width="30" height="40" rx="3.5" fill="url(#k${u})" stroke="#7d92a6"/>
  <rect x="13" y="8" width="22" height="9" rx="1.5" fill="url(#kd${u})" stroke="#4d8a5d"/>
  <g fill="#66809a">
    <rect x="13" y="21" width="6" height="5" rx="1"/><rect x="21" y="21" width="6" height="5" rx="1"/><rect x="29" y="21" width="6" height="5" rx="1"/>
    <rect x="13" y="29" width="6" height="5" rx="1"/><rect x="21" y="29" width="6" height="5" rx="1"/><rect x="29" y="29" width="6" height="5" rx="1"/>
    <rect x="13" y="37" width="14" height="4" rx="1"/><rect x="29" y="37" width="6" height="4" rx="1"/>
  </g>`,

terminal: (u) => `
  <defs>${G('t'+u,'#3c4a58','#141c26')}</defs>
  <rect x="4" y="8" width="40" height="32" rx="3" fill="url(#t${u})" stroke="#0c141c"/>
  <rect x="4" y="8" width="40" height="7" rx="3" fill="#4d5d6e"/>
  <path d="M11 22l6 5-6 5" stroke="#7fe07f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M21 32h13" stroke="#cfe0ee" stroke-width="2.6" stroke-linecap="round"/>`,

settings: (u) => `
  <defs>${G('g'+u,'#e6edf5','#9db0c4')}</defs>
  <path fill="url(#g${u})" stroke="#6f8497" stroke-width="1.2" d="M24 15a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm18.5 12.6l-4-.6a15 15 0 0 1-1.4 3.4l2.4 3.2-3.9 3.9-3.2-2.4a15 15 0 0 1-3.4 1.4l-.6 4h-5.6l-.6-4a15 15 0 0 1-3.4-1.4l-3.2 2.4-3.9-3.9 2.4-3.2a15 15 0 0 1-1.4-3.4l-4-.6v-5.6l4-.6a15 15 0 0 1 1.4-3.4L9.6 13.6l3.9-3.9 3.2 2.4a15 15 0 0 1 3.4-1.4l.6-4h5.6l.6 4a15 15 0 0 1 3.4 1.4l3.2-2.4 3.9 3.9-2.4 3.2a15 15 0 0 1 1.4 3.4l4 .6z"/>
  <circle cx="24" cy="24" r="5.5" fill="#5aa8e0"/>`,

browser: (u) => `
  <defs>${G('b'+u,'#8fd4ff','#1f74c0')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#b${u})" stroke="#15558f"/>
  <ellipse cx="24" cy="24" rx="8" ry="19" fill="none" stroke="#e8f6ff" stroke-width="1.6" opacity=".85"/>
  <path d="M6 18h36M6 30h36" stroke="#e8f6ff" stroke-width="1.6" opacity=".85"/>
  <path d="M7 15a19 19 0 0 1 34 0c-6 6-28 6-34 0z" fill="#fff" opacity=".3"/>`,

paint: (u) => `
  <defs>${G('p'+u,'#fdfdfd','#cfdae6')}</defs>
  <path d="M24 6c-10 0-18 7-18 16 0 6 5 8 8 9 2 .7 2 3 .6 4.4-1.6 1.7-.6 4.6 2 5 8 1.2 25-5 25-18C41.6 13 34 6 24 6z" fill="url(#p${u})" stroke="#8ea3b6"/>
  <circle cx="16" cy="17" r="3.2" fill="#e5533d"/><circle cx="24" cy="13" r="3.2" fill="#f0b429"/>
  <circle cx="32" cy="17" r="3.2" fill="#4a9de0"/><circle cx="34" cy="26" r="3.2" fill="#5cb85c"/>`,

media: (u) => `
  <defs>${G('m'+u,'#c9d8e8','#66809a')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#m${u})" stroke="#4d6379"/>
  <circle cx="24" cy="24" r="13" fill="#26333f" opacity=".9"/>
  <path d="M20 17l12 7-12 7z" fill="#7fd0ff"/>
  <path d="M7 16a19 19 0 0 1 34 0c-7 6-27 6-34 0z" fill="#fff" opacity=".22"/>`,

games: (u) => `
  <defs>${G('gm'+u,'#b9ccdd','#5f7a92')}${G('gm2'+u,'#c7d7e6','#6b8296')}</defs>
  <rect x="5" y="14" width="38" height="22" rx="8" fill="url(#gm2${u})" stroke="#4f677c"/>
  <rect x="12" y="22" width="9" height="3" rx="1.5" fill="#33475a"/><rect x="15" y="19" width="3" height="9" rx="1.5" fill="#33475a"/>
  <circle cx="31" cy="22" r="2.6" fill="#e5533d"/><circle cx="36" cy="27" r="2.6" fill="#5cb85c"/>
  <path d="M8 17c8-4 24-4 32 0-8 4-24 4-32 0z" fill="#fff" opacity=".25"/>`,

store: (u) => `
  <defs>${G('st'+u,'#8fd4ff','#2274bd')}</defs>
  <path d="M9 16h30l3 24a4 4 0 0 1-4 4.4H10A4 4 0 0 1 6 40z" fill="url(#st${u})" stroke="#175d99"/>
  <path d="M17 18V13a7 7 0 0 1 14 0v5" fill="none" stroke="#e9f6ff" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M8 19h32l.7 6c-9 3.5-24.4 3.5-33.4 0z" fill="#fff" opacity=".28"/>`,

taskmgr: (u) => `
  <defs>${G('tm'+u,'#eef4fa','#b8c8d8')}</defs>
  <rect x="5" y="7" width="38" height="34" rx="3" fill="url(#tm${u})" stroke="#75899d"/>
  <rect x="5" y="7" width="38" height="7" rx="3" fill="#5fa8de"/>
  <path d="M10 34l6-9 5 5 6-12 5 8 6-6" fill="none" stroke="#3d9b4f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,

recycle: (u) => `
  <defs>${G('r'+u,'#cfe6f7','#7fa9c9')}</defs>
  <path d="M13 15h22l-2.5 26a4 4 0 0 1-4 3.6h-9a4 4 0 0 1-4-3.6z" fill="url(#r${u})" stroke="#5c7f9c" opacity=".92"/>
  <rect x="10" y="10" width="28" height="5" rx="2.5" fill="#8fb4d0" stroke="#5c7f9c"/>
  <path d="M14 17h20l-.6 6c-6 2-12.8 2-18.8 0z" fill="#fff" opacity=".38"/>
  <g stroke="#4a7591" stroke-width="1.6" opacity=".55"><path d="M20 22v16M24 22v16M28 22v16"/></g>`,

file: (u) => `
  <defs>${G('fl'+u,'#ffffff','#d7e3ee')}</defs>
  <path d="M12 5h17l8 8v30a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="url(#fl${u})" stroke="#8fa6bb"/>
  <path d="M29 5l8 8h-8z" fill="#b9cadb"/>
  <g stroke="#a5b8c9" stroke-width="1.5" stroke-linecap="round"><path d="M16 22h16M16 27h16M16 32h11"/></g>`,

image: (u) => `
  <defs>${G('im'+u,'#ffffff','#dbe7f2')}${G('sky'+u,'#9fd8f7','#4a9de0')}</defs>
  <rect x="7" y="9" width="34" height="30" rx="2.5" fill="url(#im${u})" stroke="#8fa6bb"/>
  <rect x="10" y="12" width="28" height="24" rx="1.5" fill="url(#sky${u})"/>
  <circle cx="18" cy="19" r="3.2" fill="#ffe08a"/>
  <path d="M10 33l8-9 6 6 5-5 9 11z" fill="#4f9e57"/>`,

info: (u) => `
  <defs>${G('i'+u,'#8fd4ff','#1f74c0')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#i${u})" stroke="#15558f"/>
  <path d="M7 16a19 19 0 0 1 34 0c-7 6-27 6-34 0z" fill="#fff" opacity=".3"/>
  <circle cx="24" cy="14.5" r="2.8" fill="#fff"/><rect x="21.4" y="20" width="5.2" height="16" rx="2.6" fill="#fff"/>`,

warn: (u) => `
  <defs>${G('w'+u,'#ffd76a','#e79a15')}</defs>
  <path d="M24 5l20 36H4z" fill="url(#w${u})" stroke="#b87610" stroke-linejoin="round"/>
  <rect x="21.4" y="17" width="5.2" height="14" rx="2.6" fill="#6b4708"/><circle cx="24" cy="35.5" r="2.9" fill="#6b4708"/>`,

error: (u) => `
  <defs>${G('e'+u,'#ff8a7a','#cc2f22')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#e${u})" stroke="#9c2318"/>
  <path d="M7 16a19 19 0 0 1 34 0c-7 6-27 6-34 0z" fill="#fff" opacity=".26"/>
  <path d="M17 17l14 14M31 17L17 31" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>`,

clock: (u) => `
  <defs>${G('cl'+u,'#f2f8fd','#b6c9da')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#cl${u})" stroke="#6f8497"/>
  <circle cx="24" cy="24" r="15" fill="none" stroke="#cdd9e5"/>
  <path d="M24 13v11l7 5" stroke="#33475a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,

weather: (u) => `
  <defs>${G('sn'+u,'#ffe58a','#f5a623')}${G('cd'+u,'#ffffff','#c9d9e8')}</defs>
  <circle cx="18" cy="18" r="8" fill="url(#sn${u})"/>
  <path d="M34 36H16a7.5 7.5 0 0 1-.6-15 10.5 10.5 0 0 1 20 1.6A6.8 6.8 0 0 1 34 36z" fill="url(#cd${u})" stroke="#a8bccd"/>`,

note: (u) => `
  <defs>${G('nt'+u,'#fff6c2','#ffdf6b')}</defs>
  <path d="M8 8h32v24l-8 8H8z" fill="url(#nt${u})" stroke="#d4ab33"/>
  <path d="M40 32l-8 8v-8z" fill="#e8c65c"/>
  <g stroke="#b8912a" stroke-width="1.5" stroke-linecap="round" opacity=".7"><path d="M14 17h20M14 23h20M14 29h13"/></g>`,

user: (u) => `
  <defs>${G('us'+u,'#e6f2fb','#9cc4e4')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#us${u})" stroke="#6f8497"/>
  <circle cx="24" cy="19" r="7" fill="#5c8bb0"/>
  <path d="M11 40a13 13 0 0 1 26 0z" fill="#5c8bb0"/>`,

power: () => `
  <path d="M24 6v18" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M13 13a15 15 0 1 0 22 0" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/>`,

search: () => `
  <circle cx="21" cy="21" r="12" fill="none" stroke="currentColor" stroke-width="4"/>
  <path d="M30 30l11 11" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>`,

volume: () => `
  <path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/>
  <path d="M31 18a9 9 0 0 1 0 12M36 13a16 16 0 0 1 0 22" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,

volumeMute: () => `
  <path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/>
  <path d="M32 19l11 11M43 19L32 30" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>`,

wifi: () => `
  <path d="M6 18a26 26 0 0 1 36 0M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <circle cx="24" cy="38" r="3.2" fill="currentColor"/>`,

wifiOff: () => `
  <path d="M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".45"/>
  <circle cx="24" cy="38" r="3.2" fill="currentColor" opacity=".45"/>
  <path d="M8 8l32 32" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>`,

bell: () => `
  <path d="M24 6a11 11 0 0 0-11 11v9l-4 6h30l-4-6v-9A11 11 0 0 0 24 6z" fill="currentColor"/>
  <path d="M19 36a5 5 0 0 0 10 0" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>`,

back: () => `<path d="M30 10L16 24l14 14" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
fwd:  () => `<path d="M18 10l14 14-14 14" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
up:   () => `<path d="M24 38V12M12 24L24 11l12 13" stroke="currentColor" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
refresh: () => `<path d="M39 24a15 15 0 1 1-4.6-10.8M39 6v9h-9" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
plus: () => `<path d="M24 10v28M10 24h28" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>`,
check: () => `<path d="M10 25l10 10 19-22" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
arrowRight: () => `<path d="M18 10l14 14-14 14" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,

display: (u) => `
  <defs>${G('dsp'+u,'#e6f0fa','#a0b8cf')}${G('scr'+u,'#6bc0f5','#1f6fb2')}</defs>
  <rect x="4" y="8" width="40" height="27" rx="2.5" fill="url(#dsp${u})" stroke="#6f8497"/>
  <rect x="7" y="11" width="34" height="21" rx="1.5" fill="url(#scr${u})"/>
  <path d="M7 12h34v7c-9 3-25 3-34 0z" fill="#fff" opacity=".3"/>
  <path d="M18 35h12l2 5H16z" fill="#b9c8d6"/><rect x="12" y="39" width="24" height="3" rx="1.5" fill="#8fa3b7"/>`,

speaker: (u) => `
  <defs>${G('spk'+u,'#f0f6fb','#a6bbd0')}${G('spk2'+u,'#5fa8de','#2270b5')}</defs>
  <path d="M12 18l8-6v24l-8-6z" fill="url(#spk2${u})" stroke="#15558f"/>
  <rect x="6" y="18" width="7" height="12" rx="2" fill="url(#spk${u})" stroke="#6f8497"/>
  <path d="M25 15a10 10 0 0 1 0 18" stroke="url(#spk2${u})" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M30 10a17 17 0 0 1 0 28" stroke="url(#spk2${u})" stroke-width="3" fill="none" stroke-linecap="round" opacity=".65"/>
  <path d="M35 6a23 23 0 0 1 0 36" stroke="url(#spk2${u})" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/>`,

disk: (u) => `
  <defs>${G('dk'+u,'#eef4fa','#a9bdd0')}</defs>
  <circle cx="24" cy="24" r="19" fill="url(#dk${u})" stroke="#6f8497"/>
  <circle cx="24" cy="24" r="14" fill="none" stroke="#c4d4e4" stroke-width="1.5"/>
  <circle cx="24" cy="24" r="5" fill="#6f8497"/>
  <circle cx="24" cy="24" r="2" fill="#c4d4e4"/>
  <path d="M6 16a19 19 0 0 1 36 0c-6 5-30 5-36 0z" fill="#fff" opacity=".28"/>`,

shield: (u) => `
  <defs>${G('sh'+u,'#f5a623','#d4840c')}${G('sh2'+u,'#fff6e0','#ffd48a')}</defs>
  <path d="M24 4L7 11v14c0 11 8 17 17 20 9-3 17-9 17-20V11z" fill="url(#sh${u})" stroke="#8f5800"/>
  <path d="M24 8L11 13v12c0 9 6 14 13 16 7-2 13-7 13-16V13z" fill="url(#sh2${u})" opacity=".55"/>
  <path d="M17 24l5 5 9-11" stroke="#2c7a2c" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M7 11l17-7 17 7c-11 2-23 2-34 0z" fill="#fff" opacity=".32"/>`,

bug: (u) => `
  <defs>${G('bg'+u,'#5c7183','#2a3b4b')}</defs>
  <ellipse cx="24" cy="27" rx="12" ry="14" fill="url(#bg${u})" stroke="#1a2735"/>
  <circle cx="24" cy="15" r="5" fill="#3a4c5e" stroke="#1a2735"/>
  <g stroke="#1a2735" stroke-width="2.2" stroke-linecap="round">
    <path d="M12 21l-6-3M36 21l6-3M10 28l-7 0M38 28l7 0M12 35l-6 3M36 35l6 3"/>
  </g>
  <circle cx="21" cy="14" r="1.2" fill="#ff6b5a"/><circle cx="27" cy="14" r="1.2" fill="#ff6b5a"/>
  <path d="M13 18a12 12 0 0 1 22 0c-7 2-15 2-22 0z" fill="#fff" opacity=".28"/>`
};

let uid = 0;

/** Вернуть SVG-разметку иконки. */
export function icon(name, size = 24, cls = ''){
  const draw = defs[name] || defs.file;
  const u = 'i' + (uid++);
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 48 48"
    xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${draw(u)}</svg>`;
}

/** Иконки окон (в заголовке) — те же, но мельче. */
export const hasIcon = (name) => Object.prototype.hasOwnProperty.call(defs, name);
