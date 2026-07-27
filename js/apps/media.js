/* ==========================================================================
   Медиаплеер: синтезированные треки через WebAudio + визуализация
   ========================================================================== */
import * as wm from '../core/wm.js';
import { state } from '../core/state.js';

const TRACKS = [
  { title:'Aero Dreams',      artist:'Glass Ensemble',  bpm:96,  scale:[0,3,5,7,10], base:220, dur:48 },
  { title:'Boot Sequence',    artist:'BIOS Orchestra',  bpm:120, scale:[0,2,4,7,9],  base:174, dur:42 },
  { title:'Taskbar Groove',   artist:'Shell Collective',bpm:108, scale:[0,3,7,10,12],base:196, dur:52 },
  { title:'Blue Screen Blues',artist:'The Exceptions',  bpm:76,  scale:[0,3,5,6,7],  base:146, dur:60 },
  { title:'Gadget Waltz',     artist:'Sidebar Trio',    bpm:132, scale:[0,4,7,11],   base:261, dur:38 }
];

export function launch(){
  let index = 0;
  let playing = false;
  let audioCtx = null, master = null, analyser = null;
  let schedTimer = null, nextNoteTime = 0, noteIndex = 0;
  let elapsed = 0, elapsedTimer = null;
  let rafId = null;

  const root = document.createElement('div');
  root.className = 'app mp';
  root.innerHTML = `
    <div class="app-main">
      <div class="mp-visual grow">
        <canvas></canvas>
        <div style="position:relative;z-index:2;display:flex;flex-direction:column;align-items:center">
          <div class="mp-cover">
            <svg width="66" height="66" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="rgba(255,255,255,.16)"/>
              <circle cx="24" cy="24" r="7" fill="rgba(255,255,255,.5)"/>
              <circle cx="24" cy="24" r="2.5" fill="#16202c"/>
            </svg>
          </div>
          <div class="mp-info"><b class="mp-title"></b><span class="mp-artist"></span></div>
        </div>
      </div>
      <div class="mp-list scroll"></div>
    </div>
    <div class="mp-controls">
      <input type="range" class="mp-seek" min="0" max="100" value="0">
      <div class="mp-time"><span class="mp-cur">0:00</span><span class="mp-dur">0:00</span></div>
      <div class="mp-btns">
        <button class="mp-btn mp-prev" title="Предыдущий">⏮</button>
        <button class="mp-btn play mp-play" title="Воспроизведение">▶</button>
        <button class="mp-btn mp-next" title="Следующий">⏭</button>
        <button class="mp-btn mp-stop" title="Стоп">⏹</button>
      </div>
    </div>`;

  const win = wm.open({
    appId:'media', title:'Медиаплеер', iconName:'media',
    width: 640, height: 480, content: root,
    onClose: () => { stop(); return true; }
  });

  const listEl   = root.querySelector('.mp-list');
  const canvas   = root.querySelector('.mp-visual canvas');
  const cctx     = canvas.getContext('2d');
  const seekEl   = root.querySelector('.mp-seek');
  const playBtn  = root.querySelector('.mp-play');

  /* ------------------------------------------------------------ список */
  function renderList(){
    listEl.innerHTML = TRACKS.map((t, i) => `
      <div class="mp-track${i === index ? ' active' : ''}" data-i="${i}">
        <b>${wm.escapeHtml(t.title)}</b><span>${wm.escapeHtml(t.artist)}</span>
      </div>`).join('');
    listEl.querySelectorAll('.mp-track').forEach(n =>
      n.addEventListener('click', () => { select(+n.dataset.i); play(); }));
  }

  function select(i){
    index = (i + TRACKS.length) % TRACKS.length;
    const t = TRACKS[index];
    root.querySelector('.mp-title').textContent = t.title;
    root.querySelector('.mp-artist').textContent = t.artist;
    root.querySelector('.mp-dur').textContent = fmt(t.dur);
    win.setTitle(`${t.title} — Медиаплеер`);
    elapsed = 0;
    noteIndex = 0;
    updateSeek();
    renderList();
  }

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function updateSeek(){
    const t = TRACKS[index];
    seekEl.value = Math.min(100, (elapsed / t.dur) * 100);
    root.querySelector('.mp-cur').textContent = fmt(elapsed);
  }

  /* ------------------------------------------------------------ звук */
  function ensureAudio(){
    if(audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    master = audioCtx.createGain();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    master.connect(analyser);
    analyser.connect(audioCtx.destination);
  }

  function volume(){ return state.muted ? 0 : (state.volume / 100) * 0.18; }

  function scheduler(){
    const t = TRACKS[index];
    const spb = 60 / t.bpm / 2;
    while(nextNoteTime < audioCtx.currentTime + 0.25){
      playNote(t, nextNoteTime);
      nextNoteTime += spb;
      noteIndex++;
    }
    schedTimer = setTimeout(scheduler, 60);
  }

  function playNote(track, when){
    const step = track.scale[Math.floor(Math.random() * track.scale.length)];
    const octave = noteIndex % 8 === 0 ? 0 : (Math.random() < 0.25 ? 12 : 0);
    const freq = track.base * Math.pow(2, (step + octave) / 12);

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = noteIndex % 4 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume(), when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.42);
    osc.connect(gain); gain.connect(master);
    osc.start(when); osc.stop(when + 0.45);

    // бас каждые 4 шага
    if(noteIndex % 4 === 0){
      const bass = audioCtx.createOscillator();
      const bg = audioCtx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(track.base / 2, when);
      bg.gain.setValueAtTime(0, when);
      bg.gain.linearRampToValueAtTime(volume() * 1.4, when + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
      bass.connect(bg); bg.connect(master);
      bass.start(when); bass.stop(when + 0.55);
    }
  }

  function play(){
    ensureAudio();
    if(audioCtx.state === 'suspended') audioCtx.resume();
    playing = true;
    playBtn.textContent = '⏸';
    nextNoteTime = audioCtx.currentTime + 0.05;
    scheduler();
    clearInterval(elapsedTimer);
    elapsedTimer = setInterval(() => {
      elapsed += 1;
      if(elapsed >= TRACKS[index].dur){ next(); return; }
      updateSeek();
    }, 1000);
    draw();
  }

  function pause(){
    playing = false;
    playBtn.textContent = '▶';
    clearTimeout(schedTimer);
    clearInterval(elapsedTimer);
    cancelAnimationFrame(rafId);
  }

  function stop(){
    pause();
    elapsed = 0;
    updateSeek();
    audioCtx?.suspend?.();
  }

  const next = () => { select(index + 1); if(playing) play(); };
  const prev = () => { select(index - 1); if(playing) play(); };

  playBtn.addEventListener('click', () => playing ? pause() : play());
  root.querySelector('.mp-next').addEventListener('click', next);
  root.querySelector('.mp-prev').addEventListener('click', prev);
  root.querySelector('.mp-stop').addEventListener('click', stop);
  seekEl.addEventListener('input', () => {
    elapsed = (seekEl.value / 100) * TRACKS[index].dur;
    root.querySelector('.mp-cur').textContent = fmt(elapsed);
  });

  /* ------------------------------------------------------------ визуал */
  function draw(){
    if(!playing) return;
    rafId = requestAnimationFrame(draw);
    const r = canvas.getBoundingClientRect();
    if(canvas.width !== r.width || canvas.height !== r.height){
      canvas.width = r.width; canvas.height = r.height;
    }
    cctx.clearRect(0, 0, canvas.width, canvas.height);
    if(!analyser) return;

    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    const bars = data.length;
    const bw = canvas.width / bars;

    for(let i = 0; i < bars; i++){
      const h = (data[i] / 255) * canvas.height * 0.75;
      const hue = (state.accent?.h || 205) + i * 1.5;
      const g = cctx.createLinearGradient(0, canvas.height, 0, canvas.height - h);
      g.addColorStop(0, `hsla(${hue}, 90%, 60%, .18)`);
      g.addColorStop(1, `hsla(${hue}, 95%, 72%, .75)`);
      cctx.fillStyle = g;
      cctx.fillRect(i * bw, canvas.height - h, bw - 1.5, h);
    }
  }

  select(0);
  return win;
}
