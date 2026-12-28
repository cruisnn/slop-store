import { setupStudy } from './studies.js';

// A small, local sketch on the selected cover. External apps load only via Try Live.
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Advect velocity and two dyes on a coarse grid. Pressure projection curls the
// moving brush's wake without running a second GPU renderer behind the cards.
function ink(canvas) {
  const w = canvas.width = 230;
  const h = canvas.height = Math.round(w * canvas.clientHeight / canvas.clientWidth);
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(w, h);
  const field = () => new Float32Array(w * h);
  const u = field(), v = field(), blue = field(), pink = field();
  const next = field(), pressure = field(), div = field(), curl = field();

  function advect(a, decay) {
    for (let j = 1; j < h - 1; j++) {
      for (let i = 1; i < w - 1; i++) {
        const k = j * w + i;
        const x = clamp(i - u[k], .5, w - 1.5);
        const y = clamp(j - v[k], .5, h - 1.5);
        const p = Math.floor(y) * w + Math.floor(x);
        const dx = x % 1, dy = y % 1;
        next[k] = decay * ((1-dy) * ((1-dx)*a[p] + dx*a[p+1])
          + dy * ((1-dx)*a[p+w] + dx*a[p+w+1]));
      }
    }
    a.set(next);
  }

  let px, py;
  return (x, y, time, strength, palette) => {
    x *= w;
    y *= h;
    const dx = clamp(x - (px ?? x), -10, 10);
    const dy = clamp(y - (py ?? y), -10, 10);
    px = x;
    py = y;
    if (strength > 0) {
      const spin = Math.sin(time * 4.8);
      const flow = .32 + Math.min(.4, Math.hypot(dx,dy)*.055);
      for (let j = Math.max(1, Math.floor(y)-24); j < Math.min(h-1, y+24); j++) {
        for (let i = Math.max(1, Math.floor(x)-24); i < Math.min(w-1, x+24); i++) {
          const k = j*w+i, rx = i-x, ry = j-y;
          const f = strength * Math.exp(-(rx*rx + ry*ry)/85);
          u[k] += f * (.48*dx - .24*ry*spin + .76*Math.cos(time*6));
          v[k] += f * (.48*dy + .24*rx*spin - .92);
          // Split the stream into cyan and magenta filaments.
          const offset = rx*Math.cos(time*5) + ry*Math.sin(time*5);
          blue[k] += flow*f*Math.exp(-((offset-3)**2)/5);
          pink[k] += flow*f*Math.exp(-((offset+3)**2)/5);
        }
      }
    }
    advect(u, .978);
    advect(v, .978);
    // Restore small vortices lost to interpolation on the low-resolution grid.
    for (let k = w; k < w*(h-1); k++) {
      curl[k] = .5*(v[k+1]-v[k-1] - u[k+w]+u[k-w]);
    }
    for (let k = 2*w; k < w*(h-2); k++) {
      const ax = Math.abs(curl[k+1])-Math.abs(curl[k-1]);
      const ay = Math.abs(curl[k+w])-Math.abs(curl[k-w]);
      const force = .32*curl[k]/(Math.sqrt(ax*ax+ay*ay)+.001);
      u[k] += ay*force;
      v[k] -= ax*force;
    }
    for (let k = w; k < w*(h-1); k++) {
      div[k] = (u[k+1]-u[k-1] + v[k+w]-v[k-w]) * .5;
      pressure[k] *= .6;
    }
    for (let pass = 0; pass < 7; pass++) {
      for (let k = w; k < w*(h-1); k++) {
        pressure[k] = (pressure[k-1]+pressure[k+1]+pressure[k-w]+pressure[k+w]-div[k])*.25;
      }
    }
    for (let k = w; k < w*(h-1); k++) {
      u[k] -= (pressure[k+1] - pressure[k-1])*.5;
      v[k] -= (pressure[k+w] - pressure[k-w])*.5;
    }
    advect(blue, .955);
    advect(pink, .955);
    for (let i=0; i<blue.length; i++) {
      const b = blue[i], p = pink[i], k = i*4;
      const cool = 300*Math.sqrt(b), warm = 300*Math.sqrt(p);
      pixels.data[k] = palette === 'Ember' ? 255 : palette === 'Jade' ? warm*.8 : warm + 28*b;
      pixels.data[k+1] = palette === 'Ember' ? 44+cool*.8 : palette === 'Jade' ? 255 : cool + 12*p;
      pixels.data[k+2] = palette === 'Ember' ? warm*.4 : palette === 'Jade' ? 70+cool : 245 + b*10;
      pixels.data[k+3] = 245*(b+p)/(.32+b+p);
    }
    ctx.putImageData(pixels, 0, 0);
  };
}

// Rain waters the patch underneath the pointer. Keep stems and blossom
// positions on a small pixel grid so they match Sandspiel's garden.
function garden(canvas, terrain) {
  const w = canvas.width = 144;
  const h = canvas.height = Math.round(w*canvas.clientHeight/canvas.clientWidth);
  const ctx = canvas.getContext('2d');
  canvas.style.imageRendering = 'pixelated';
  const drops = [];
  const {plants, sand} = terrain;
  return (x,y,time,tool) => {
    ctx.clearRect(0,0,w,h);
    const floor = Math.floor(h*.91);
    if (tool==='Eraser') {
      for (let i=0;i<w;i++) if (Math.abs(i-x*w)<8) {
        sand[i] = 0;
        plants.delete(i);
      }
      drops.length = 0;
    } else for (let n=0; n<3; n++) {
      drops.push({x:clamp(Math.round(x*w + Math.random()*18-9),2,w-3),
        y:Math.min(y*h,h*.79) + Math.random()*3, speed:1+Math.random()*2, tool});
    }
    for (let i=drops.length-1;i>=0;i--) {
      const d = drops[i];
      d.y += d.speed;
      ctx.fillStyle = d.tool==='Sand' ? '#ffbe48' : '#168ff5';
      ctx.fillRect(d.x, Math.floor(d.y),1,3);
      if (d.y<floor-sand[d.x]) continue;
      drops.splice(i,1);
      if (d.tool==='Sand') {
        let x = d.x;
        while (sand[x]>Math.min(sand[x-1]??Infinity,sand[x+1]??Infinity)+1) {
          x += (sand[x-1]??Infinity)<(sand[x+1]??Infinity) ? -1 : 1;
        }
        if (sand[x]<floor*.68) sand[x]++;
        continue;
      }
      const col = Math.floor(d.x/6)*6+3;
      plants.set(col, Math.min(6+col%17, (plants.get(col)||0)+1));
    }
    sand.forEach((height,i)=>{
      if (!height) return;
      ctx.fillStyle = i%3 ? '#dd8d48' : '#ffbc4e';
      ctx.fillRect(i,floor-height,1,height);
      ctx.fillStyle = '#ffe58a';
      ctx.fillRect(i,floor-height,1,1);
    });
    plants.forEach((size,col)=>{
      const top = floor-sand[col]-size;
      ctx.fillStyle = '#1a9151';
      ctx.fillRect(col,top,1,size+1);
      if (size<5) return;
      ctx.fillRect(col-2,top+3,5,1);
      ctx.fillStyle = ['#ff5295','#974cf8','#ff6327'][col%7%3];
      ctx.fillRect(col-2,top-2,5,3);
      ctx.fillRect(col-1,top-3,3,5);
      ctx.fillStyle = '#fff394';
      ctx.fillRect(col,top-1,1,1);
    });
  };
}

function sketch(portal, slug, canvas, terrain) {
  if (slug==='sandspiel') return garden(canvas, terrain);
  const art = portal.firstElementChild;
  const w = canvas.width = 640;
  const h = canvas.height = Math.round(w * portal.clientHeight / portal.clientWidth);
  const ctx = canvas.getContext('2d');

  return (x, y, time, tool) => {
    const a = x - .5, b = y - .5;
    ctx.clearRect(0,0,w,h);
    switch (slug) {
      case 'hydra-vj':
        art.querySelectorAll('g rect').forEach((r,i) => {
          const petals = tool==='Petals', tunnel = tool==='Tunnel';
          const twist = tunnel ? 0 : petals ? 30 : 5+a*6;
          const turn = tunnel ? a*90 : time*45;
          const offset = petals ? (50+y*115) : b*i*.65;
          const size = tunnel ? .8+.4*Math.sin(i*.16-time*3) : 1;
          r.setAttribute('rx', petals ? 55+i*3 : 8+i*1.2);
          r.setAttribute('transform', `rotate(${i*twist+turn}) translate(${offset} 0) scale(${size})`);
        });
        break;
      case 'threejs-editor':
        // Project the rings around a tilted torus with per-ring perspective.
        art.querySelector('svg > g:nth-of-type(2)').style.opacity = 0;
        if (tool==='Cube' || tool==='Pyramid') {
          const angle = a*4 + time*.35, tilt = b*2+.45;
          const vertices = [[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];
          const faces = [[0,1,2,3]];
          if (tool==='Cube') {
            vertices.push(...vertices.map(([x,_,z])=>[x,-1,z]));
            faces.push([4,5,6,7]);
          } else vertices.push([0,-1.35,0]);
          for (let i=0;i<4;i++) {
            const next = (i+1)%4;
            faces.push(tool==='Cube' ? [i,next,next+4,i+4] : [i,next,4]);
          }
          const points = vertices.map(([x,y,z])=>{
            const X=x*Math.cos(angle)-z*Math.sin(angle), depth=x*Math.sin(angle)+z*Math.cos(angle);
            const Y=y*Math.cos(tilt)-depth*Math.sin(tilt), Z=y*Math.sin(tilt)+depth*Math.cos(tilt);
            const scale = Math.min(w,h)*1.18/(5-Z);
            return [w/2+X*scale,h*.53+Y*scale,Z];
          });
          const depth = face=>face.reduce((sum,i)=>sum+points[i][2],0)/face.length;
          faces.sort((a,b)=>depth(a)-depth(b)).forEach(face=>{
            ctx.beginPath();
            face.forEach(i=>ctx.lineTo(points[i][0],points[i][1]));
            ctx.closePath();
            ctx.fillStyle = `hsla(${188+depth(face)*32},85%,58%,.38)`;
            ctx.fill();
            ctx.strokeStyle='#befbff';
            ctx.lineWidth=2.5;
            ctx.stroke();
          });
          break;
        }
        for (let i=0;i<42;i++) {
          const theta = i*Math.PI/21 + time*.25;
          const pitch = b*2 + .55, roll = a*2;
          ctx.beginPath();
          for (let j=0;j<=32;j++) {
            const t = j*Math.PI/16;
            const r = 122 + 54*Math.cos(t);
            const X = r*Math.cos(theta), Y = r*Math.sin(theta), Z = 54*Math.sin(t);
            const up = Y*Math.cos(pitch) - Z*Math.sin(pitch);
            const z = Y*Math.sin(pitch) + Z*Math.cos(pitch);
            const scale = Math.min(1,h/400)*520/(520-z);
            ctx.lineTo(w/2 + (X*Math.cos(roll)-up*Math.sin(roll))*scale,
              h/2 + (X*Math.sin(roll)+up*Math.cos(roll))*scale);
          }
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(148,246,255,.9)';
          ctx.stroke();
        }
        break;
    }
  };
}

const tips = {
  'webgl-fluid':'Stir the ink · Pull it past the edge',
  sandspiel:'Make it rain to grow flowers',
  'hydra-vj':'Twist the spiral', 'threejs-editor':'Orbit the mesh'
};

const toolsByApp = {
  'webgl-fluid': ['Neon','Ember','Jade'],
  'hydra-vj': ['Spiral','Petals','Tunnel'],
  'threejs-editor': ['Torus','Cube','Pyramid'],
  sandspiel: ['Rain','Sand','Eraser']
};

// The ink lives on a non-interactive layer beyond the transformed artwork.
// Keep the simulation coordinates stable while the card tilts underneath it.
function plume(portal) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ink-plume';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const padX = Math.min(184, portal.clientWidth * .48);
  const padY = Math.min(128, portal.clientHeight * .44);
  const width = portal.clientWidth + padX*2, height = portal.clientHeight + padY*2;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const paint = ink(canvas);
  let left, top, x, y, tx, ty;
  function align() {
    // Anchor to the deck center even when the next card is still sliding in.
    const deck = portal.closest('#deck').getBoundingClientRect();
    left = deck.left + (deck.width-width)/2;
    top = deck.top + portal.offsetTop - padY;
    canvas.style.transform = `translate3d(${left}px,${top}px,0)`;
  }
  align();
  window.addEventListener('scroll', align, {passive:true});
  function track(e) {
    tx = clamp((e.clientX-left)/width, .035, .965);
    ty = clamp((e.clientY-top)/height, .035, .965);
    x ??= tx;
    y ??= ty;
  }
  return {
    track,
    draw(time, age, palette) {
      x += (tx-x)*.45;
      y += (ty-y)*.45;
      const distance = Math.max(0, Math.abs(x-.5)*width-width/2+padX,
        Math.abs(y-.5)*height-height/2+padY);
      const feed = Math.max(0, 1-age/550) * Math.max(0, 1-distance/170);
      paint(x, y, time, feed, palette);
      canvas.style.opacity = Math.min(1, Math.max(0, (2100-age)/1450));
    },
    dispose() {
      window.removeEventListener('scroll', align);
      canvas.remove();
    }
  };
}

export function interactiveCover(portal, app) {
  const slug = app.draft ? app.previewStyle : app.slug;
  if (slug === 'still') return () => {};
  const study = setupStudy(portal, slug);
  if (study) return study;
  const fluid = slug === 'webgl-fluid';
  const terrain = slug === 'sandspiel' ? {plants:new Map(),sand:new Uint8Array(144)} : null;
  const choices = toolsByApp[slug];
  let tool = choices?.[0];
  const card = portal.closest('.card');
  const tip = document.createElement('span');
  tip.className = 'preview-hint';
  tip.textContent = tips[slug] || 'Tilt cover';
  portal.append(tip);
  if (fluid) portal.classList.add('ink-cover');
  let frame, paint, smoke, exit, previous, x, y;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('pointermove', follow);
    smoke?.dispose();
    // Keep the last drawn mesh, garden or video frame on the resting cover.
    paint = smoke = null;
    card.classList.remove('exploring');
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  }
  function render(now) {
    frame = 0;
    const age = exit === null ? 0 : Math.max(0, now-exit);
    if (exit !== null && age >= (fluid ? 2100 : 380)) return stop();
    if (now-previous >= 28) {
      if (smoke) smoke.draw(now/1000, age, tool);
      else paint(x, y, now/1000, tool);
      previous = now;
    }
    frame = requestAnimationFrame(render);
  }
  function follow(e) {
    if (performance.now()-exit < 550) smoke?.track(e);
    else window.removeEventListener('pointermove', follow);
  }
  function leave(e) {
    if (slug === 'tilt') return stop();
    if (!frame || exit !== null) return;
    exit = performance.now();
    card.classList.remove('exploring');
    if (smoke && e.type === 'pointerleave' && e.pointerType !== 'touch') {
      smoke.track(e);
      window.addEventListener('pointermove', follow);
    }
  }
  function move(e, explicit=false) {
    if ((reduced.matches && !explicit) || !card.matches('.active:not(.flipped)') || card.closest('.dragging')) return;
    if (!explicit && (e.target?.closest('.cover-tools') || portal.querySelector('.cover-tools:hover'))) return;
    if (exit !== null) window.removeEventListener('pointermove', follow);
    exit = null;
    const r = portal.getBoundingClientRect();
    x = clamp((e.clientX-r.left)/r.width,0,1);
    y = clamp((e.clientY-r.top)/r.height,0,1);
    if (!paint && !smoke && slug !== 'tilt') {
      if (fluid) smoke = plume(portal);
      else {
        const canvas = portal.querySelector('canvas') || document.createElement('canvas');
        canvas.setAttribute('aria-hidden','true');
        portal.append(canvas);
        paint = sketch(portal, slug, canvas, terrain);
      }
      previous = 0;
    }
    smoke?.track(e);
    if (reduced.matches) {
      if (smoke) {
        portal.firstElementChild.style.filter = 'hue-rotate(' + ({Neon:0,Ember:125,Jade:-90})[tool] + 'deg)';
        stop();
      } else {
        const frames = terrain ? 45 : 1;
        for (let i=0;i<frames;i++) paint(x,y,0,tool);
      }
      return;
    }
    card.classList.add('exploring');
    card.style.setProperty('--rx', (0.5-y)*7 + 'deg');
    card.style.setProperty('--ry', (x-0.5)*10 + 'deg');
    if (!frame && (paint || smoke)) render(performance.now());
  }
  if (choices) {
    portal.removeAttribute('aria-hidden');
    portal.firstElementChild.setAttribute('aria-hidden','true');
    const bar = document.createElement('div');
    bar.className = 'cover-tools';
    bar.onpointerenter = () => leave({type:'toolbar'});
    portal.append(bar);
    for (const choice of choices) {
      const button = document.createElement('button');
      button.textContent = choice;
      button.ariaPressed = String(choice===tool);
      button.onclick = () => {
        tool = choice;
        for (const b of bar.children) b.ariaPressed = String(b===button);
        if (terrain) tip.textContent = {Rain:tips.sandspiel,Sand:'Pour sand to build hills',Eraser:'Sweep to clear a patch'}[tool];
        const r = portal.getBoundingClientRect();
        move({clientX:r.left+r.width/2,clientY:r.top+r.height*.53},true);
        // A button press previews the tool briefly. Moving onto the art takes over.
        if (!reduced.matches) exit = performance.now() + (fluid ? 400 : 900);
      };
      bar.append(button);
    }
  }
  reduced.addEventListener('change', () => {
    if (fluid) portal.firstElementChild.style.removeProperty('filter');
    stop();
  });
  portal.addEventListener('pointerenter', move);
  portal.addEventListener('pointermove', move);
  portal.addEventListener('pointerleave', leave);
  portal.addEventListener('pointercancel', leave);
  portal.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(e); });
  return stop;
}
