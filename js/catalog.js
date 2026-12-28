// Typed public showcase catalog, Stripe Connect fee math & state machine for SLOP STORE
// 100% public open-source / indie community web apps + 1 local offline T0 WebAudio demo. Zero private projects.

export const STORE_CONFIG = Object.freeze({
  platformFeePct: 0.08,
  stripePct: 0.0365, // 2.9% domestic + 0.75% blended international
  stripeFixedUsd: 0.30,
  minPriceUsd: 7,
  sandboxPort: 8781,
  storePort: 8780,
});

/**
 * Resolves either a verified external community URL (BYO origin) or a local T0 bundle
 * routed to the isolated sandbox origin (localhost:8781) when served via serve.py.
 */
export function resolveSandboxUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const { protocol, hostname, port } = window.location;
  if (port === String(STORE_CONFIG.storePort)) {
    return `${protocol}//${hostname}:${STORE_CONFIG.sandboxPort}${path}`;
  }
  return `.${path}`;
}

export function categoryOf(app) {
  return app.category.split('·', 1)[0].trim().toUpperCase();
}

export function cardLink(href, app) {
  const url = new URL(href);
  url.search = '';
  url.hash = app && !app.draft ? app.slug : '';
  return url.href;
}

export function linkedIndex(apps, hash) {
  return Math.max(0, apps.findIndex(app => !app.draft && app.slug === hash.slice(1)));
}

export const WORLDS = Object.freeze([{"id": "webgl-fluid", "slug": "webgl-fluid", "name": "WebGL Fluid Sim", "category": "SHADER · WEBGL", "builderBadge": "Pavel Dobryakov", "maker": {"name": "Pavel Dobryakov", "credit": "On rebuilding Fluid", "line": "It will be done in an open-source way and hopefully will inspire many people around the world.", "quote": true, "source": "https://github.com/PavelDoGreat/Fluid-Simulation", "links": {"Website": "https://paveldogreat.games/", "GitHub": "https://github.com/PavelDoGreat", "Instagram": "https://www.instagram.com/paveldogreat/", "X": "https://twitter.com/PavelDoGreat"}, "avatars": []}, "cover": "", "priceUsd": 9, "pitch": "Drag a fingertip through a pool of liquid light.", "accentHex": "#00f5d4", "accent2Hex": "#ff2e93", "bgTintHex": "#071b24", "dioramaType": "kiln", "glbAssets": null, "lcpLabel": "0.42s", "rating": "5.0★", "pins": ["NAVIER-STOKES", "60 FPS GPU", "MIT OPEN"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Live Embedded WebGL Demo", "tier": "T2 Public Showcase", "originLabel": "paveldogreat.github.io", "publishLane": "GitHub Pages · MIT"}, "previewPath": "https://paveldogreat.github.io/WebGL-Fluid-Simulation/", "externalUrl": "https://paveldogreat.github.io/WebGL-Fluid-Simulation/"}, {"id": "strudel-repl", "slug": "strudel-repl", "name": "Strudel", "category": "AUDIO · LIVE CODE", "builderBadge": "Alex McLean & Felix Roos", "maker": {"name": "Alex McLean & Felix Roos", "credit": "Strudel co-founders", "line": "They brought TidalCycles to the browser. A community of musicians and coders took it from there.", "quote": false, "source": "https://strudel.cc/learn/", "links": {"Alex on GitHub": "https://github.com/yaxu", "Felix on GitHub": "https://github.com/felixroos"}, "avatars": []}, "cover": "", "priceUsd": 14, "pitch": "Change a pattern while the beat keeps playing.", "accentHex": "#b8ff2c", "accent2Hex": "#00f5d4", "bgTintHex": "#121f0c", "dioramaType": "synth", "glbAssets": null, "lcpLabel": "0.55s", "rating": "4.9★", "pins": ["LIVE CODING", "WEBAUDIO DSP", "ZERO INSTALL"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Live Embedded Audio REPL", "tier": "T2 Public Showcase", "originLabel": "strudel.cc", "publishLane": "Open Source Web App"}, "previewPath": "https://strudel.cc/", "externalUrl": "https://strudel.cc/"}, {"id": "excalidraw", "slug": "excalidraw", "name": "Excalidraw", "category": "DESIGN · CANVAS", "builderBadge": "Christopher Chedeau", "maker": {"name": "Christopher Chedeau", "credit": "Started Excalidraw", "line": "On New Year’s Day in 2020, he shared a little drawing app for sketching wonky boxes and arrows.", "quote": false, "source": "https://plus.excalidraw.com/blog/excalidraw-and-fugu", "links": {"GitHub": "https://github.com/vjeux"}, "avatars": []}, "cover": "", "priceUsd": 12, "pitch": "Sketch a diagram with a friend on a shared canvas.", "accentHex": "#818cf8", "accent2Hex": "#38bdf8", "bgTintHex": "#11122e", "dioramaType": "cluster", "glbAssets": null, "lcpLabel": "0.38s", "rating": "4.9★", "pins": ["INFINITE CANVAS", "LOCAL-FIRST", "MIT OPEN"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · End-to-End Encrypted Local Canvas", "tier": "T2 Public Showcase", "originLabel": "excalidraw.com", "publishLane": "Open Source Web App"}, "previewPath": "https://excalidraw.com/", "externalUrl": "https://excalidraw.com/"}, {"id": "sandspiel", "slug": "sandspiel", "name": "Sandspiel", "category": "PLAYABLE · WASM", "builderBadge": "Max Bittker", "maker": {"name": "Max Bittker", "credit": "Making Sandspiel", "line": "Playing with the elements means asking questions, building experiments, and inventing stories and games of your own.", "quote": true, "source": "https://maxbittker.com/making-sandspiel/", "links": {"Website": "https://maxbittker.com/", "GitHub": "https://github.com/MaxBittker"}, "avatars": []}, "cover": "", "priceUsd": 7, "pitch": "Draw a garden, pour in rain and see what grows.", "accentHex": "#fbbf24", "accent2Hex": "#fb7185", "bgTintHex": "#241409", "dioramaType": "monolith", "glbAssets": null, "lcpLabel": "0.34s", "rating": "4.9★", "pins": ["RUST + WASM", "20 ELEMENTS", "INSTANT PLAY"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Client-Side Rust/WASM Sandbox", "tier": "T2 Public Showcase", "originLabel": "sandspiel.club", "publishLane": "Open Source Web App"}, "previewPath": "https://sandspiel.club/", "externalUrl": "https://sandspiel.club/"}, {"id": "hexgl-racer", "slug": "hexgl-racer", "name": "HexGL", "category": "PLAYABLE · WEBGL", "builderBadge": "Thibaut Despoulain", "maker": {"name": "Thibaut Despoulain", "credit": "BKcore · About HexGL", "line": "He built this browser racer as a tribute to Wipeout and F-Zero.", "quote": false, "source": "https://hexgl.bkcore.com/", "links": {"Website": "https://hexgl.bkcore.com/", "GitHub": "https://github.com/BKcore"}, "avatars": []}, "cover": "", "priceUsd": 11, "pitch": "Bank a hovercraft around a futuristic raceway.", "accentHex": "#38bdf8", "accent2Hex": "#f43f5e", "bgTintHex": "#0a162b", "dioramaType": "racer", "glbAssets": null, "lcpLabel": "0.49s", "rating": "4.8★", "pins": ["THREE.JS 3D", "60 FPS RACER", "MIT OPEN"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Pure Browser WebGL Game", "tier": "T2 Public Showcase", "originLabel": "hexgl.bkcore.com", "publishLane": "Open Source WebGL"}, "previewPath": "https://hexgl.bkcore.com/play/", "externalUrl": "https://hexgl.bkcore.com/play/"}, {"id": "photopea", "slug": "photopea", "name": "Photopea", "category": "DESIGN · PRO TOOL", "builderBadge": "Ivan Kutskir", "maker": {"name": "Ivan Kutskir", "credit": "Creating Photopea", "line": "At the beginning, I had no hopes of making anything useful, I was just playing around.", "quote": true, "source": "https://blog.photopea.com/creating-photopea.html", "links": {"Blog": "https://blog.photopea.com/", "Project GitHub": "https://github.com/photopea"}, "avatars": []}, "cover": "", "priceUsd": 19, "pitch": "Open a PSD and edit its layers in your browser.", "accentHex": "#10b981", "accent2Hex": "#22d3ee", "bgTintHex": "#07201b", "dioramaType": "prism", "glbAssets": null, "lcpLabel": "0.62s", "rating": "4.9★", "pins": ["PSD + FIGMA", "LOCAL CPU/GPU", "NO INSTALL"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Client-Side Browser Pro Tool", "tier": "T2 Public Showcase", "originLabel": "www.photopea.com", "publishLane": "Web Native App"}, "previewPath": "https://www.photopea.com/", "externalUrl": "https://www.photopea.com/"}, {"id": "hydra-vj", "slug": "hydra-vj", "name": "Hydra", "category": "SHADER · VJ SYNTH", "builderBadge": "Olivia Jack", "maker": {"name": "Olivia Jack", "credit": "Artists and Hackers interview", "line": "I think I just like the browser as a place to share my ideas with other people.", "quote": true, "source": "https://www.artistsandhackers.org/hydra", "links": {"GitHub": "https://github.com/ojack", "Hydra": "https://hydra.ojack.xyz/"}, "avatars": []}, "cover": "", "priceUsd": 10, "pitch": "Rewrite a line of code to bend a live video pattern.", "accentHex": "#ff2e93", "accent2Hex": "#a855f7", "bgTintHex": "#24081c", "dioramaType": "kiln", "glbAssets": null, "lcpLabel": "0.41s", "rating": "4.9★", "pins": ["GLSL SHADERS", "VJ LIVE CODE", "OPEN SOURCE"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Live WebGL Shader Sandbox", "tier": "T2 Public Showcase", "originLabel": "hydra.ojack.xyz", "publishLane": "Open Source Web App"}, "previewPath": "https://hydra.ojack.xyz/", "externalUrl": "https://hydra.ojack.xyz/"}, {"id": "threejs-editor", "slug": "threejs-editor", "name": "Three.js Editor", "category": "TOOL · 3D ENGINE", "builderBadge": "mrdoob & contributors", "maker": {"name": "mrdoob & contributors", "credit": "The Three.js project", "line": "The team wants to make 3D graphics easier to build across browsers with a lightweight library.", "quote": false, "source": "https://github.com/mrdoob/three.js", "links": {"Website": "https://mrdoob.com/", "GitHub": "https://github.com/mrdoob"}, "avatars": []}, "cover": "", "priceUsd": 15, "pitch": "Build a scene and look through its camera.", "accentHex": "#22d3ee", "accent2Hex": "#e0f2fe", "bgTintHex": "#081b26", "dioramaType": "cluster", "glbAssets": null, "lcpLabel": "0.46s", "rating": "4.9★", "pins": ["GLTF EXPORT", "WEBGL STUDIO", "MIT OPEN"], "trust": {"checkedDate": "2026-12-28", "scope": "Public Community Showcase · Official Three.js Editor", "tier": "T2 Public Showcase", "originLabel": "threejs.org", "publishLane": "Open Source Web App"}, "previewPath": "https://threejs.org/editor/", "externalUrl": "https://threejs.org/editor/"}, {"id": "synth-drift", "slug": "synth-drift", "name": "Synth Drift", "category": "AUDIO · PLAYABLE", "builderBadge": "SLOP STORE", "maker": {"name": "SLOP STORE", "credit": "In-house demo", "line": "Eight keys, three wave shapes and a little oscilloscope. Play it even when you’re offline.", "quote": false, "source": "", "avatars": []}, "cover": "", "priceUsd": 8, "pitch": "Play a note and watch its waveform.", "accentHex": "#c084fc", "accent2Hex": "#f472b6", "bgTintHex": "#1b0b29", "dioramaType": "synth", "glbAssets": null, "lcpLabel": "0.19s", "rating": "4.9★", "pins": ["T0 SANDBOX", "ZERO NETWORK", "INSTANT JAM"], "trust": {"checkedDate": "2026-12-28", "scope": "T0 Immutable Local Bundle · Isolated Port :8781 Origin", "tier": "T0 Managed Static", "originLabel": "synthdrift-1a7f.apps-sandbox.slop", "publishLane": "MCP 2026-07 + R2"}, "previewPath": "/apps/synth-drift/index.html", "externalUrl": null}]);

/**
 * Loads the externalized catalog from ./apps.json (fallback to bundled WORLDS on offline/file://).
 */
export async function loadCatalog(url = './apps.json') {
  try {
    const res = await fetch(url);
    if (!res.ok) return [...WORLDS];
    const data = await res.json();
    if (!data || !Array.isArray(data.apps) || data.apps.length === 0) return [...WORLDS];
    return data.apps.map((app) => Object.freeze({
      ...app,
      pins: Object.freeze(Array.isArray(app.pins) ? app.pins : []),
      trust: Object.freeze({ ...(app.trust || {}) }),
    }));
  } catch {
    return [...WORLDS];
  }
}

/**
 * Pure Stripe Connect marketplace economics calculator (8% platform fee + processing at cost).
 */
export function computeEconomics(items) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return {
      count: 0,
      totalUsd: 0,
      processingUsd: 0,
      storeFeeUsd: 0,
      creatorNetUsd: 0,
      creatorPct: 0,
      appleStdCreatorUsd: 0,
      savedVsAppleUsd: 0,
    };
  }
  const totalUsd = list.reduce((sum, w) => sum + Number(w.priceUsd || 0), 0);
  const processingUsd = totalUsd * STORE_CONFIG.stripePct + STORE_CONFIG.stripeFixedUsd;
  const storeFeeUsd = totalUsd * STORE_CONFIG.platformFeePct;
  const creatorNetUsd = Math.max(0, totalUsd - processingUsd - storeFeeUsd);
  const creatorPct = totalUsd > 0 ? (creatorNetUsd / totalUsd) * 100 : 0;
  const appleStdCreatorUsd = totalUsd * 0.70;
  const savedVsAppleUsd = creatorNetUsd - appleStdCreatorUsd;

  return {
    count: list.length,
    totalUsd,
    processingUsd,
    storeFeeUsd,
    creatorNetUsd,
    creatorPct,
    appleStdCreatorUsd,
    savedVsAppleUsd,
  };
}

export function creatorKeepLabel(world) {
  const econ = computeEconomics([world]);
  return `${econ.creatorPct.toFixed(1)}%`;
}

/**
 * Explicit store state machine (replaces scattered booleans).
 */
export function createStoreState(items = WORLDS) {
  let activeCatalog = items;
  const state = {
    surface: 'deck',
    activeIndex: 0,
    flippedIndex: null,
    sandboxIndex: null,
    cartIds: new Set(),
    searchQuery: '',
    categoryFilter: 'ALL',
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false,
  };
  const listeners = new Set();

  function emit(reason) {
    for (const fn of listeners) fn(state, reason);
  }

  return {
    get: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setActive(index) {
      const n = WORLDS.length;
      const next = ((index % n) + n) % n;
      if (next === state.activeIndex) return;
      const dir = next > state.activeIndex ? 1 : -1;
      state.activeIndex = next;
      state.flippedIndex = null;
      emit({ type: 'active', dir });
    },
    step(delta) {
      const n = WORLDS.length;
      state.activeIndex = ((state.activeIndex + delta) % n + n) % n;
      state.flippedIndex = null;
      emit({ type: 'active', dir: Math.sign(delta) || 1 });
    },
    toggleFlip(index) {
      state.flippedIndex = state.flippedIndex === index ? null : index;
      emit('flip');
    },
    setSurface(surface, sandboxIndex = null) {
      if (!['deck', 'index', 'sandbox'].includes(surface)) return;
      state.surface = surface;
      state.sandboxIndex = surface === 'sandbox' ? sandboxIndex : null;
      emit('surface');
    },
    toggleCart(worldId) {
      if (state.cartIds.has(worldId)) state.cartIds.delete(worldId);
      else state.cartIds.add(worldId);
      emit('cart');
    },
    addToCart(worldId) {
      state.cartIds.add(worldId);
      emit('cart');
    },
    removeFromCart(worldId) {
      state.cartIds.delete(worldId);
      emit('cart');
    },
    setSearch(q) {
      state.searchQuery = String(q || '').trim().toLowerCase();
      emit('filter');
    },
    setCategory(cat) {
      state.categoryFilter = cat || 'ALL';
      emit('filter');
    },
    setCatalog(nextItems) {
      if (Array.isArray(nextItems) && nextItems.length) activeCatalog = nextItems;
    },
    getCartWorlds() {
      return activeCatalog.filter((w) => state.cartIds.has(w.id));
    },
  };
}
