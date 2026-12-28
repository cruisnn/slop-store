// Interactive sketches are local and keep their edits while browsing the deck.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function flowchart(portal) {
  portal.innerHTML = `
    <div class="diagram-tools">
      <button data-shape="box" aria-label="Add a step" title="Add a step">▭</button>
      <button data-shape="gate" aria-label="Add a decision" title="Add a decision">◇</button>
      <button data-shape="end" aria-label="Add an end" title="Add an end">◯</button>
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
    <span class="synth-help">Hover to bend · Tap a key for sound</span>`;
  const scope = portal.querySelector('canvas');
  const ctx = scope.getContext('2d');
  const keys = [...portal.querySelectorAll('.mini-keys button')];
  const waves = [...portal.querySelectorAll('[data-wave]')];
  let audio, master, wave = 'sine', phase = 0, index = 3, lift = .48;
  let frame, last = 0, until = 0, hover = false;
  const bursts = new Set();
  function draw() {
    ctx.clearRect(0,0,700,230);
    for (let layer=0;layer<18;layer++) {
      ctx.beginPath();
      for (let x=0;x<=700;x+=2) {
        const t = x/700;
        const angle = t*Math.PI*2*frequencies[index]/180 + phase + layer*.075;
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
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.type = wave;
    osc.frequency.value = frequencies[i];
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(.075,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.52);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t+.54);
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
    if (master) master.gain.value = 0;
    bursts.forEach(r=>r.remove());
    bursts.clear();
    keys.forEach(b=>b.classList.remove('sounding'));
  };
}

function pattern(portal) {
  const wheel = portal.querySelector('svg > g');
  portal.querySelector('svg').setAttribute('preserveAspectRatio','xMidYMid meet');
  portal.querySelector('svg > g:last-child').remove();
  portal.insertAdjacentHTML('beforeend', `
    <div class="pattern-strip">
      <code></code>
      <div>${Array.from({length:8},(_,i)=>`<button aria-label="Toggle step ${i+1}" aria-pressed="${i%3===0}">${i+1}</button>`).join('')}</div>
      <span>Tap steps to edit · Silent preview</span>
    </div>`);
  const steps = [...portal.querySelectorAll('button')];
  let timer, beat = 0, end = 0, inside = false;
  function update() {
    const sequence = steps.map(b=>b.ariaPressed === 'true' ? 'bd' : '~');
    portal.querySelector('code').textContent = 's("' + sequence.join(' ') + '")';
    Array.from(wheel.children).forEach((c,i)=>c.style.opacity = sequence[i%8]==='bd' ? 1 : .18);
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    inside = false;
    steps.forEach(b=>b.classList.remove('beat'));
  }
  function tick() {
    if ((!inside && performance.now() > end) || reduced.matches) return stop();
    steps.forEach((b,i)=>b.classList.toggle('beat',i===beat%8));
    const pulse = steps[beat%8].ariaPressed==='true' ? 1.1 : 1;
    wheel.style.transform = `translate(300px,235px) rotate(${++beat*9}deg) scale(${pulse})`;
  }
  function play() {
    if (timer || reduced.matches) return;
    timer = setInterval(tick,220);
    tick();
  }
  steps.forEach(b=>b.onclick=()=>{
    b.ariaPressed = String(b.ariaPressed !== 'true');
    update();
    end = performance.now()+1800;
    play();
  });
  portal.onpointerenter = e => {
    if (e.pointerType !== 'touch') { inside = true; play(); }
  };
  portal.onpointerleave = portal.onpointercancel = () => { inside = false; };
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
    <div class="layer-tools">${['Sun','Peaks','Trees'].map(name=>`<button aria-pressed="true">${name}</button>`).join('')}</div>`;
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

const studies = new Map([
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
