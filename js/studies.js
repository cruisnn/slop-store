// Interactive sketches are local and keep their edits while browsing the deck.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function flowchart(portal) {
  portal.innerHTML = `
    <div class="diagram-tools">
      <button data-shape="box" aria-label="Add a step" title="Add a step">▭</button>
      <button data-shape="gate" aria-label="Add a decision" title="Add a decision">◇</button>
      <button data-shape="end" aria-label="Add an end" title="Add an end">◯</button>
      <button data-paint aria-label="Change shape color" title="Change shape color">◉</button>
      <button data-delete aria-label="Delete shape" title="Delete shape">×</button>
      <button data-undo aria-label="Undo" title="Undo">↶</button>
      <button data-reset>Reset</button>
    </div>
    <div class="diagram">
      <svg viewBox="0 0 420 200" preserveAspectRatio="none" aria-hidden="true"></svg>
    </div>
    <label class="diagram-edit">Label <input maxlength="12" aria-label="Selected shape label"> <span>Drag a shape</span></label>`;
  const board = portal.querySelector('.diagram');
  const wires = board.querySelector('svg');
  const input = portal.querySelector('input');
  const undo = portal.querySelector('[data-undo]');
  const remove = portal.querySelector('[data-delete]');
  const paints = ['#ffb3ce','#b1e6ff','#fbd37c','#bcf4d4','#e1d9ff'];
  const shapes = [...portal.querySelectorAll('[data-shape]')];
  const slots = [[66,51],[210,51],[354,51],[354,151],[210,151],[66,151]];
  const initial = [
    {kind:'end', text:'Idea', x:66, y:51},
    {kind:'box', text:'Build', x:210, y:51, from:0},
    {kind:'gate', text:'Ready?', x:354, y:51, from:1},
    {kind:'box', text:'Test', x:354, y:151, from:2}
  ];
  let nodes = structuredClone(initial), selected = 3, drag;
  const history = [];
  function remember() {
    history.push({nodes: structuredClone(nodes), selected});
    if (history.length > 30) history.shift();
    undo.disabled = false;
  }
  function connect() {
    const lines = [];
    nodes.forEach(n => {
      const parent = nodes[n.from];
      if (!parent) return;
      const dx = n.x-parent.x, dy = n.y-parent.y;
      const length = Math.hypot(dx,dy);
      if (length < 1) return;
      const ux = dx/length, uy = dy/length;
      function radius(m) {
        const a = Math.abs(ux)/54, b = Math.abs(uy)/29;
        if (m.kind === 'gate') return 1/(a+b);
        return 1/Math.max(a,b);
      }
      const start = radius(parent)+3, end = radius(n)+5;
      if (length <= start+end) return;
      const x = n.x-ux*end, y = n.y-uy*end;
      lines.push(`<path d="M${parent.x+ux*start} ${parent.y+uy*start} Q${(parent.x+n.x)/2+2} ${(parent.y+n.y)/2-2} ${x} ${y} m${-9*ux+5*uy} ${-9*uy-5*ux} L${x} ${y} l${-9*ux-5*uy} ${-9*uy+5*ux}"/>`);
    });
    wires.innerHTML = lines.join('');
  }
  function choose(i) {
    selected = i;
    board.querySelectorAll('button').forEach((el,j) => el.classList.toggle('chosen',j===i));
    input.value = nodes[i].text;
  }
  function place(btn,n) {
    btn.style.left = n.x/4.2 + '%';
    btn.style.top = n.y/2 + '%';
  }
  function draw() {
    board.querySelectorAll('button').forEach(el => el.remove());
    nodes.forEach((n,i) => {
      const btn = document.createElement('button');
      btn.className = 'shape ' + n.kind;
      btn.textContent = n.text;
      if (n.color) btn.style.setProperty('--paint',n.color);
      place(btn,n);
      board.append(btn);
      btn.onclick = () => choose(i);
      btn.ondblclick = () => { input.focus(); input.select(); };
      btn.onpointerdown = e => {
        if (!e.isPrimary || e.button) return;
        choose(i);
        btn.setPointerCapture(e.pointerId);
        drag = {id:e.pointerId, x:e.clientX, y:e.clientY, ox:n.x, oy:n.y, moved:false};
      };
      btn.onpointermove = e => {
        if (drag?.id !== e.pointerId || !btn.hasPointerCapture(e.pointerId)) return;
        if (!drag.moved) {
          if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3) return;
          remember();
          drag.moved = true;
        }
        const r = board.getBoundingClientRect();
        n.x = clamp(drag.ox+(e.clientX-drag.x)*420/r.width,57,363);
        n.y = clamp(drag.oy+(e.clientY-drag.y)*200/r.height,34,166);
        place(btn,n);
        connect();
      };
      btn.onlostpointercapture = () => { drag = null; };
    });
    choose(selected);
    connect();
    undo.disabled = !history.length;
    remove.disabled = nodes.length === 1;
    shapes.forEach(b => b.disabled = nodes.length >= slots.length);
  }
  function add(kind) {
    if (nodes.length >= slots.length) return;
    remember();
    const space = ([x,y]) => Math.min(...nodes.map(n=>Math.hypot((n.x-x)/108,(n.y-y)/58)));
    const [x,y] = slots.find(slot=>space(slot)>.98) || [...slots].sort((a,b)=>space(b)-space(a))[0];
    nodes.push({kind, text:{box:'Step',gate:'Done?',end:'Ship'}[kind], x,y,from:selected});
    selected = nodes.length-1;
    draw();
    input.focus({preventScroll:true});
    input.select();
  }
  shapes.forEach(b=>b.onclick=()=>add(b.dataset.shape));
  portal.querySelector('[data-paint]').onclick = () => {
    remember();
    const n = nodes[selected];
    n.color = paints[(paints.indexOf(n.color)+1)%paints.length];
    draw();
  };
  remove.onclick = () => {
    if (nodes.length < 2) return;
    remember();
    const [removed] = nodes.splice(selected,1);
    for (const node of nodes) {
      if (node.from === selected) node.from = removed.from;
      if (node.from > selected) node.from--;
    }
    selected = removed.from ?? 0;
    draw();
  };
  input.onfocus = () => { input.dataset.initial=input.value; };
  input.oninput = () => {
    if ('initial' in input.dataset) {
      remember();
      delete input.dataset.initial;
    }
    nodes[selected].text = input.value;
    board.querySelectorAll('button')[selected].textContent = input.value;
  };
  portal.onkeydown = e => {
    if (e.key === 'Escape') return;
    e.stopPropagation();
    if (e.ctrlKey && e.key.startsWith('Arrow') && e.target !== input) {
      e.preventDefault();
      add('box');
    }
  };
  undo.onclick = () => {
    if (!history.length) return;
    ({nodes,selected} = history.pop());
    draw();
  };
  portal.querySelector('[data-reset]').onclick = () => {
    remember();
    nodes = structuredClone(initial);
    selected = 3;
    draw();
  };
  draw();
  return () => { drag = null; };
}

function synth(portal) {
  const notes = ['C4','D4','F4','G4','A4','C5','D5','G5'];
  const frequencies = [261.63,293.66,349.23,392,440,523.25,587.33,783.99];
  portal.innerHTML = `
    <div class="synth-controls">
      <strong>SYNTH DRIFT</strong>
      <button data-wave="sine">Sine</button>
      <button data-wave="triangle">Tri</button>
      <button data-wave="sawtooth">Saw</button>
    </div>
    <canvas class="scope" width="700" height="230" aria-hidden="true"></canvas>
    <div class="mini-keys">${notes.map((note,i)=>`<button style="--tone:${250+i*13}" aria-label="Play ${note}">${note}</button>`).join('')}</div>
    <div class="synth-options">
      <button data-octave aria-pressed="false">+1 oct</button>
      <span class="synth-help">Tap keys to play</span>
      <button data-echo aria-pressed="false">Echo</button>
    </div>`;
  const scope = portal.querySelector('canvas');
  const ctx = scope.getContext('2d');
  const keys = [...portal.querySelectorAll('.mini-keys button')];
  const waves = [...portal.querySelectorAll('[data-wave]')];
  const octave = portal.querySelector('[data-octave]');
  const echo = portal.querySelector('[data-echo]');
  const pitch = i => frequencies[i] * (octave.ariaPressed === 'true' ? 2 : 1);
  let audio, master, wave = 'sine', phase = 0, index = 3, lift = .48;
  let frame, last = 0, until = 0, hover = false;
  const bursts = new Set();
  function draw() {
    ctx.clearRect(0,0,700,230);
    for (let layer=0;layer<18;layer++) {
      ctx.beginPath();
      for (let x=0;x<=700;x+=2) {
        const t = x/700;
        const angle = t*Math.PI*2*pitch(index)/180 + phase + layer*.075;
        const value = wave === 'sine' ? Math.sin(angle) : wave === 'triangle'
          ? Math.asin(Math.sin(angle))*2/Math.PI : (angle/Math.PI)%2-1;
        const env = Math.sin(t*Math.PI);
        ctx.lineTo(x,115 + env*(value*(40+lift*53) + (layer-9)*1.8));
      }
      ctx.strokeStyle = `hsla(${238 + index*13 + layer*2},100%,${76+layer}%,.8)`;
      ctx.lineWidth = 1.75;
      ctx.stroke();
    }
  }
  function tick(now) {
    frame = 0;
    if (reduced.matches) return;
    if (now-last > 30) {
      phase = (phase+.11)%(Math.PI*2);
      draw();
      last = now;
    }
    if (hover || now < until) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (reduced.matches) draw();
    else if (!frame) frame = requestAnimationFrame(tick);
  }
  function highlight(i) {
    index = i;
    keys.forEach((key,j)=>key.classList.toggle('sounding',i===j));
  }
  function note(i) {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (!master) {
      master = audio.createGain();
      master.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume();
    master.gain.value = 1;
    const start = audio.currentTime;
    const repeats = echo.ariaPressed === 'true' ? 3 : 1;
    for (let j=0; j<repeats; j++) {
      const osc = audio.createOscillator(), gain = audio.createGain(), t = start+j*.24;
      osc.type = wave;
      osc.frequency.value = pitch(i);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.linearRampToValueAtTime(.075 * (.42**j),t+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.52);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t+.54);
    }
    highlight(i);
    until = performance.now()+750;
    wake();
    if (reduced.matches) return;
    const r = keys[i].getBoundingClientRect();
    const ring = document.createElement('span');
    ring.className = 'note-ring';
    ring.style.cssText = `left:${r.left+r.width/2}px;top:${r.top}px;--tone:${250+i*13}`;
    document.body.append(ring);
    bursts.add(ring);
    ring.onanimationend = () => { bursts.delete(ring); ring.remove(); };
  }
  function selectWave(type) {
    wave = type;
    waves.forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.wave===wave)));
    draw();
  }
  waves.forEach(b=>b.onclick=()=>selectWave(b.dataset.wave));
  keys.forEach((b,i)=>b.onclick=()=>note(i));
  echo.onclick = () => { echo.ariaPressed = String(echo.ariaPressed !== 'true'); };
  octave.onclick = () => {
    const higher = octave.ariaPressed !== 'true';
    octave.ariaPressed = String(higher);
    keys.forEach((key,i)=>{
      key.textContent = notes[i][0] + (Number(notes[i][1]) + Number(higher));
      key.ariaLabel = 'Play ' + key.textContent;
    });
    draw();
  };
  portal.onpointerenter = portal.onpointermove = e => {
    if (portal.closest('.dragging')) return;
    const r = portal.getBoundingClientRect();
    lift = clamp(1-(e.clientY-r.top)/r.height,0,1);
    const key = e.target.closest('.mini-keys button');
    highlight(key ? keys.indexOf(key) : clamp(Math.floor((e.clientX-r.left)/r.width*8),0,7));
    hover = true;
    wake();
  };
  portal.onpointerleave = portal.onpointercancel = () => {
    hover = false;
    until = Math.max(until,performance.now()+620);
    keys.forEach(b=>b.classList.remove('sounding'));
  };
  selectWave(wave);
  return () => {
    hover = false;
    until = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    if (master) { master.disconnect(); master = null; }
    bursts.forEach(r=>r.remove());
    bursts.clear();
    keys.forEach(b=>b.classList.remove('sounding'));
  };
}

// Each row shares one synthesized hit padded with silence for a full cycle.
// The audio clock keeps the spacing steady even if a visual frame is late.
function drumLoop(audio, count, stepSeconds, instrument) {
  const rate = audio.sampleRate;
  const frames = Math.round(stepSeconds * rate);
  const buffer = audio.createBuffer(1, frames * count, rate);
  const samples = buffer.getChannelData(0);
  let phase = 0, previous = 0;
  for (let i = 0; i < frames; i++) {
    const t = i / rate;
    if (instrument !== 'bd') {
      const noise = Math.random()*2-1;
      const attack = Math.min(1,t*2000);
      if (instrument === 'hh') {
        // A short high-passed tick leaves room for the snare.
        samples[i] = .085*(noise-previous)*attack*Math.exp(-t*63);
      } else {
        const body = .14*Math.sin(2*Math.PI*182*t)*Math.exp(-t*34);
        samples[i] = attack*(body + .20*noise*Math.exp(-t*22));
      }
      previous = noise;
      continue;
    }
    phase += 2 * Math.PI * (56 + 130 * Math.exp(-t * 65)) / rate;
    const envelope = Math.min(1, t * 500) * Math.exp(-t * 29);
    samples[i] = envelope * (.36 * Math.sin(phase) + .09 * Math.sin(2 * phase));
  }
  return buffer;
}

function pattern(portal) {
  const tracks = [
    {name:'Kick', sound:'bd', color:'#ff9859', hits:[1,4,7]},
    {name:'Snare', sound:'sd', color:'#ff87bc', hits:[3,7]},
    {name:'Hi-hat', sound:'hh', color:'#72e4df', hits:[2,4,6,8]}
  ];
  const count = 8;
  const wheel = portal.querySelector('svg > g');
  portal.querySelector('svg').setAttribute('preserveAspectRatio','xMidYMid meet');
  portal.querySelector('svg > g:last-child').remove();
  portal.insertAdjacentHTML('beforeend', `
    <div class="pattern-strip">
      <code></code>
      ${tracks.map(track=>`
        <div class="drum-row" style="--drum:${track.color}">
          <strong>${track.name}</strong>
          ${Array.from({length:count},(_,i)=>`<button aria-label="${track.name} step ${i+1}" aria-pressed="${track.hits.includes(i+1)}">${i+1}</button>`).join('')}
        </div>`).join('')}
      <footer>
        <button class="play-beat" type="button">▶ Play beat</button>
        <span role="status">Tap steps to edit</span>
        <button class="clear-beat">Clear</button>
      </footer>
    </div>`);
  const steps = [...portal.querySelectorAll('.drum-row button')];
  const play = portal.querySelector('.play-beat');
  const status = portal.querySelector('[role=status]');
  const stepSeconds = .22;
  const enabled = i => steps[i].ariaPressed === 'true';
  let session, frame, lastBeat = -1;

  const clear = portal.querySelector('.clear-beat');
  const hasHit = col => tracks.some((_,row)=>enabled(row*count+col));
  function update(row=0) {
    const sequence = Array.from({length:count},(_,i)=>enabled(row*count+i) ? tracks[row].sound : '~');
    const code = portal.querySelector('code');
    code.textContent = 's("' + sequence.join(' ') + '")';
    code.style.color = tracks[row].color;
    Array.from(wheel.children).forEach((c,i)=>{
      c.style.opacity = enabled(i%steps.length) ? 1 : .18;
      c.style.stroke = tracks[Math.floor((i%steps.length)/count)].color;
    });
    clear.disabled = !steps.some((_,i)=>enabled(i));
    status.textContent = clear.disabled ? 'Add a hit' : 'Tap steps to edit';
  }
  function stop() {
    cancelAnimationFrame(frame);
    lastBeat = -1;
    if (session) {
      session.audio.close();
      session = null;
    }
    play.textContent = '▶ Play beat';
    steps.forEach(b=>b.classList.remove('beat'));
  }
  function tick() {
    const {audio, start, interval} = session;
    const beat = Math.floor((audio.currentTime - start) / interval);
    if (beat !== lastBeat && beat >= 0) {
      lastBeat = beat;
      const index = beat % count;
      steps.forEach((b,i)=>b.classList.toggle('beat',i%count===index));
      if (!reduced.matches) {
        const pulse = hasHit(index) ? 1.1 : 1;
        wheel.style.transform = `translate(300px,235px) rotate(${(beat+1)*9}deg) scale(${pulse})`;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  play.onclick = async () => {
    if (session) return stop();
    let audio;
    try {
      audio = new AudioContext();
      session = {audio, gains: []};
      play.textContent = '■ Stop';
      if (audio.state !== 'running') await audio.resume();
      if (session?.audio !== audio) return;
      const buffers = tracks.map(track=>drumLoop(audio,count,stepSeconds,track.sound));
      const interval = buffers[0].duration / count;
      const start = audio.currentTime + .04;
      Object.assign(session, {start, interval});
      steps.forEach((_,i)=>{
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        gain.gain.value = Number(enabled(i));
        session.gains.push(gain.gain);
        source.buffer = buffers[Math.floor(i/count)];
        source.loop = true;
        source.connect(gain).connect(audio.destination);
        source.start(start + (i%count) * interval);
      });
      tick();
    } catch {
      if (audio && session?.audio !== audio) return;
      stop();
      status.textContent = 'Audio unavailable';
    }
  };
  function setHit(i, value) {
    steps[i].ariaPressed = String(value);
    if (!session?.gains[i]) return;
    // A change applies at this step's next onset, never halfway through a kick.
    const {audio, start, interval, gains} = session;
    const cycle = interval * count;
    const first = start + (i%count) * interval;
    const loops = Math.max(0, Math.ceil((audio.currentTime - first) / cycle));
    gains[i].setValueAtTime(Number(value), first + loops * cycle);
  }
  steps.forEach((b,i)=>b.onclick=()=>{
    setHit(i, !enabled(i));
    update(Math.floor(i/count));
  });
  clear.onclick = () => {
    steps.forEach((_,i)=>setHit(i,false));
    update();
  };
  portal.onpointermove = e => {
    if (session || reduced.matches || portal.closest('.dragging')) return;
    const r = portal.getBoundingClientRect();
    wheel.style.transform = `translate(300px,235px) rotate(${(e.clientX-r.left)/r.width*90}deg)`;
  };
  update();
  return stop;
}

function layers(portal) {
  portal.innerHTML = `
    <svg class="landscape" viewBox="0 0 420 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stop-color="#654f9a"/><stop offset=".58" stop-color="#ffa582"/><stop offset="1" stop-color="#ffdd98"/>
        </linearGradient>
        <path id="fir" d="M0 0l-13 29h6l-13 23h11l-17 27h52L9 52h11L7 29h6Z"/>
      </defs>
      <path fill="url(#dusk)" d="M0 0H420V320H0Z"/>
      <g fill="#fff2b6"><circle cx="263" cy="116" r="50"/></g>
      <g>
        <path fill="#966187" d="M0 175L126 77L181 144L209 122L302 201L374 132L420 149V320H0Z"/>
        <path fill="#ffd0ac" d="M77 115L126 77L165 125L127 99L105 113L121 92Z"/>
        <path fill="#543c70" d="M0 136L119 205L194 169L264 207L420 116V320H0Z"/>
      </g>
      <g fill="#172543">
        <path d="M0 170Q219 290 420 174V320H0Z"/>
        ${Array.from({length:30},(_,i)=>`<use href="#fir" transform="translate(${i*15} ${147+63*Math.sin(i/29*Math.PI)}) scale(${.44+(i*17%9)*.065})"/>`).join('')}
        <use href="#fir" transform="translate(46 69) scale(1.8)"/><use href="#fir" transform="translate(377 108) scale(1.3)"/>
      </g>
    </svg>
    <label class="grade">Hue <input type="range" min="-180" max="180" value="0" aria-label="Landscape hue"><output>0°</output></label>
    <div class="layer-tools">${['Sun','Peaks','Trees'].map(name=>`<button aria-pressed="true">${name}</button>`).join('')}</div>`;
  const hue = portal.querySelector('input');
  hue.oninput = () => {
    portal.querySelector('.landscape').style.filter = `hue-rotate(${hue.value}deg)`;
    portal.querySelector('output').textContent = hue.value + '°';
  };
  const groups = portal.querySelectorAll('.landscape > g');
  portal.querySelectorAll('button').forEach((button,i)=>{
    button.onclick = () => {
      const visible = button.ariaPressed !== 'true';
      button.ariaPressed = String(visible);
      groups[i].style.opacity = visible ? 1 : 0;
    };
  });
  function reset() {
    groups.forEach(g=>g.style.transform = '');
  }
  portal.onpointermove = e=>{
    if (reduced.matches || portal.closest('.dragging')) return;
    const r = portal.getBoundingClientRect();
    const dx = (e.clientX-r.left)/r.width-.5;
    groups.forEach((g,i)=>g.style.transform = `translateX(${(i-1)*dx*24}px)`);
  };
  portal.onpointerleave = reset;
  return reset;
}

// An original lane challenge for the racing card. The real game stays behind Try Live.
function gateRun(portal) {
  portal.insertAdjacentHTML('beforeend', `
    <canvas class="track" width="640" height="400" hidden aria-hidden="true"></canvas>
    <output class="race-score">Steer through 8 gates</output>
    <div class="race-controls">
      <button aria-label="Steer left">◀</button>
      <button class="race-start">Start run</button>
      <button aria-label="Steer right">▶</button>
    </div>`);
  const poster = portal.firstElementChild;
  const canvas = portal.querySelector('canvas'), ctx = canvas.getContext('2d');
  const score = portal.querySelector('output');
  const [left,start,right] = portal.querySelectorAll('button');
  const gates = [-1,0,1,0,-1,1,0,1];
  let frame, lane, position, passed, hits, startTime;
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    canvas.hidden = true;
    poster.style.transform = '';
    left.disabled = right.disabled = true;
    start.textContent = 'Start run';
    score.textContent = 'Steer through 8 gates';
  }
  function line(points, color, width=2) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  function draw(time) {
    const elapsed = (time-startTime)/1000;
    const progress = Math.max(0,elapsed)/(reduced.matches ? 2 : 1.25);
    position = reduced.matches ? lane : position+(lane-position)*.34;
    if (progress>=passed+1) {
      if (lane===gates[passed]) hits++;
      passed++;
      if (passed===gates.length) {
        stop();
        score.textContent = `${hits} / 8 gates`;
        start.textContent = 'Race again';
        return;
      }
    }
    const goal = gates[passed];
    const label = `${hits} / 8 · ${['Left','Center','Right'][goal+1]}`;
    if (score.textContent!==label) score.textContent=label;
    ctx.fillStyle='#0b1029';
    ctx.fillRect(0,0,640,400);
    const horizon = 90;
    for(let i=0;i<52;i++){
      ctx.fillStyle = i%3 ? '#5751a1' : '#203560';
      ctx.fillRect(i*13, horizon-(i*37%57), 11,i*37%57);
    }
    for (const edge of [-1.5,-.5,.5,1.5]) {
      line([[320+edge*40,horizon],[320+edge*270,400]],Math.abs(edge)>1?'#30dff8':'#4b4e99',4);
    }
    for(let i=0;i<10;i++) {
      const p = ((i+(reduced.matches ? 0 : progress*4%1))/10)**2;
      line([[260-345*p,horizon+310*p],[380+345*p,horizon+310*p]],'#363969');
    }
    const p = reduced.matches ? .65 : (progress-passed)**2;
    const x=320+goal*(40+p*122), y=horizon+164*p, half=18+52*p;
    line([[x-half,y],[x-half,y-half*1.55],[x+half,y-half*1.55],[x+half,y]],'#b4ff56',8);
    const ship = 320+position*162;
    line([[ship-36,278],[ship,215],[ship+36,278],[ship,264],[ship-36,278]],'#80e9ff',6);
    ctx.fillStyle='#eefaff';
    ctx.fill();
    line([[ship,270],[ship,302]],'#ff81eb',11);
    frame = requestAnimationFrame(draw);
  }
  start.onclick=()=>{
    if (frame) return stop();
    lane=position=passed=hits=0;
    canvas.hidden = left.disabled = right.disabled = false;
    start.textContent='Stop';
    startTime=performance.now();
    draw(startTime);
  };
  left.onclick=()=>{ lane=Math.max(-1,lane-1); };
  right.onclick=()=>{ lane=Math.min(1,lane+1); };
  portal.onkeydown=e=>{
    if (!frame || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    (e.key==='ArrowLeft'?left:right).click();
  };
  portal.onpointermove=e=>{
    if (e.target.closest('button')) return;
    const r=portal.getBoundingClientRect(), offset = (e.clientX-r.left)/r.width-.5;
    if (frame) lane=clamp(Math.round(offset*3),-1,1);
    else if (!reduced.matches) poster.style.transform=`scale(1.12) rotate(${offset*14}deg)`;
  };
  portal.onpointerleave=()=>{ poster.style.transform=''; };
  stop();
  return stop;
}

const studies = new Map([
  ['hexgl-racer',[gateRun,'Steer through eight gates']],
  ['excalidraw',[flowchart,'Build a flowchart']],
  ['synth-drift',[synth,'Play Synth Drift']],
  ['strudel-repl',[pattern,'Edit a Strudel pattern']],
  ['photopea',[layers,'Toggle landscape layers']]
]);

export function setupStudy(portal, slug) {
  const study = studies.get(slug);
  if (!study) return null;
  const [create, label] = study;
  portal.removeAttribute('aria-hidden');
  portal.setAttribute('role','group');
  portal.setAttribute('aria-label',label);
  portal.classList.add('study',slug);
  return create(portal);
}
