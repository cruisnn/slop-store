import { interactiveCover } from './preview.js';
import { coverFor } from './covers.js';
import {
  STORE_CONFIG as config,
  WORLDS,
  loadCatalog,
  cardLink,
  linkedIndex,
  categoryOf,
  resolveSandboxUrl,
  computeEconomics,
  createStoreState
} from './catalog.js';

const $ = id => document.getElementById(id);
const catalogList = await loadCatalog();

const categories = [
  'ALL',
  'SHADER',
  'AUDIO',
  'DESIGN',
  'PLAYABLE',
  'TOOL'
];

const deck = $('deck');
const frame = $('sandboxFrame');
const form = $('submission');
const drawer = $('drawer');

// The static header also works while the brand metadata is offline.
fetch('./brand.json')
  .then(r => (r.ok ? r.json() : null))
  .then(b => {
    if (!b) return;
    if (b.name) {
      $('brand').alt = b.name;
      document.title = `${b.name} — ${b.tagline || ''}`.trim();
    }
    if (b.tagline && $('brandTagline')) $('brandTagline').textContent = b.tagline;
    if (b.logoPath) $('brand').src = b.logoPath;
    if (b.iconPath) {
      const mark = $('brandMark');
      const intro = b.introPath || b.iconPath;
      if (mark.getAttribute('src') !== intro) mark.src = intro;
      document.querySelector('link[rel="icon"]').href = b.iconPath;
    }
    if (b.feedbackUrl?.startsWith('https://')) {
      $('feedback').href = b.feedbackUrl;
      $('feedback').hidden = false;
    }
    if (b.accentPrimary) document.documentElement.style.setProperty('--brand', b.accentPrimary);
    if (b.accentSecondary) document.documentElement.style.setProperty('--brand-pink', b.accentSecondary);
    if (b.accentCyan) document.documentElement.style.setProperty('--brand-cyan', b.accentCyan);
    if (b.bgBase) document.documentElement.style.setProperty('--ink', b.bgBase);
  })
  .catch(() => {});

if ($('shareBtn')) {
  $('shareBtn').onclick = async () => {
    const shareUrl = cardLink(location.href, surface === 'deck' ? current() : null);
    try {
      await navigator.clipboard.writeText(shareUrl);
      $('shareBtn').textContent = '✓ Link Copied';
      setTimeout(() => { $('shareBtn').textContent = 'Share'; }, 1800);
    } catch {
      window.prompt('Copy & share this Slop Store world link:', shareUrl);
    }
  };
}

let active = linkedIndex(catalogList, location.hash);
let flipped = false;
let surface = 'deck';
let category = 'ALL';
const previews = [];
const spacing = 101;
let openProfile = null;

const state = createStoreState(catalogList);
const drafts = new Set();

const money = n => '$' + Number(n).toFixed(2);

const price = w => w.priceUsd
  ? '$' + w.priceUsd
  : 'Free';

const pct = n =>
  Number((n <= 1 ? n * 100 : n).toFixed(2)) + '%';

const esc = s => String(s)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

const current = () => catalogList[active];

const bundle = () => [
  ...state.getCartWorlds(),
  ...drafts
];

const urlFor = w => new URL(
  w.draft ? w.externalUrl : resolveSandboxUrl(w.previewPath),
  document.baseURI
);

const pressed = (el, value) => {
  el.setAttribute('aria-pressed', String(value));
};

$('priceLabel').firstChild.data =
  `Price USD (free or $${config.minPriceUsd} minimum)`;

form.elements.price.defaultValue = config.minPriceUsd;

for (const cat of categories) {
  const button = document.createElement('button');

  button.textContent = cat;

  button.onclick = () => {
    category = cat;
    grid();
  };

  $('filters').append(button);

  if (cat !== 'ALL') {
    form.elements.category.add(new Option(cat, cat));
  }
}

function actions(i, kind) {
  const w = catalogList[i];
  const full = kind !== 'tile';

  const label = w.repo
    ? 'View repo ↗'
    : kind === 'front'
      ? '▶ TRY LIVE'
      : kind === 'spec'
        ? 'Launch'
        : 'Try Live';

  return `
    <div class="actions">
      <button data-play="${i}">${label}</button>
      <button data-buy="${i}"></button>
      ${full
        ? '<button data-flip aria-label="Flip card">↻</button>'
        : ''}
    </div>
  `;
}

function rows(entries) {
  return '<dl>' + entries.map(([key, val]) => `
    <div>
      <dt>${esc(key)}</dt>
      <dd>${esc(val)}</dd>
    </div>
  `).join('') + '</dl>';
}

function colors(el, w) {
  el.style.setProperty('--a', w.accentHex);
  el.style.setProperty('--shade', w.bgTintHex);
  const [r, g, b] = w.accentHex.slice(1).match(/../g).map(x => parseInt(x, 16));
  const light = r * .299 + g * .587 + b * .114 > 145;
  el.style.setProperty('--button-text', light ? '#06080f' : 'white');
  el.style.setProperty('--label', light ? w.accentHex : 'white');
}

function closeProfile() {
  if (!openProfile) return;
  openProfile.panel.hidden = true;
  openProfile.trigger.setAttribute('aria-expanded', 'false');
  openProfile = null;
}

function profile(signature, maker, id) {
  if (!maker.links) return;
  const name = signature.querySelector('strong');
  const trigger = document.createElement('button');
  trigger.className = 'maker-name';
  trigger.textContent = maker.name;
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', id);
  name.replaceChildren(trigger);
  const panel = document.createElement('div');
  panel.className = 'profile';
  panel.id = id;
  panel.hidden = true;
  const heading = document.createElement('b');
  heading.textContent = maker.name;
  panel.append(heading);
  trigger.setAttribute('aria-label', maker.name + ' links');
  for (const [label, url] of Object.entries(maker.links)) {
    if (!url.startsWith('https://')) continue;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label + ' ↗';
    panel.append(link);
  }
  name.after(panel);
  function showProfile(pinned) {
    closeProfile();
    openProfile = {trigger, panel, signature, pinned};
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  }
  trigger.onpointerenter = e => {
    if (e.pointerType === 'mouse' && openProfile?.trigger !== trigger) showProfile(false);
  };
  trigger.onclick = () => {
    if (openProfile?.trigger === trigger && openProfile.pinned) closeProfile();
    else showProfile(true);
  };
  signature.onpointerleave = () => {
    if (openProfile?.trigger === trigger && !panel.contains(document.activeElement) && !openProfile.pinned) closeProfile();
  };
  signature.onfocusout = e => {
    if (openProfile?.trigger === trigger && !signature.contains(e.relatedTarget)) closeProfile();
  };
}

document.addEventListener('pointerdown', e => {
  if (openProfile && !openProfile.signature.contains(e.target)) closeProfile();
});

function story(app, i, kind) {
  const m = app.maker;
  const node = document.createElement('div');
  node.className = 'info';
  node.innerHTML = `
    <small>${esc(app.category)}</small>
    <h2>${esc(app.name)}</h2>
    <p class="pitch">${esc(app.pitch)}</p>
    <div class="signature">
      <span class="portraits" aria-hidden="true"></span>
      <div><strong>${esc(m.name)}</strong>
        <span class="credit">${esc(m.credit)}</span>
      </div>
    </div>
    <p class="story">${m.quote ? '“' + esc(m.line) + '”' : esc(m.line)}</p>
    ${actions(i, kind)}`;
  profile(node.querySelector('.signature'), m, 'profile-' + kind + '-' + i);
  const portraits = node.querySelector('.portraits');
  for (const path of m.avatars) {
    const img = new Image();
    img.alt = '';
    img.src = app.draft ? path : './creators/' + path;
    img.draggable = false;
    portraits.append(img);
  }
  if (app.id === 'synth-drift') {
    const mark = new Image();
    mark.src = './assets/brand/icon.svg';
    mark.alt = '';
    portraits.append(mark);
  } else if (!m.avatars.length) {
    portraits.textContent = m.name.slice(0, 1).toUpperCase();
  }
  if (m.source && m.source.startsWith('https://')) {
    const credit = node.querySelector('.credit');
    const link = document.createElement('a');
    link.href = m.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = m.credit + ' ↗';
    credit.replaceChildren(link);
  }
  return node;
}

function appendCard(w, i) {
  const card = document.createElement('article');
  const t = w.trust;

  card.className = 'card';
  colors(card, w);

  card.innerHTML = `
    <div class="rotor">
      <div class="face front">
        <div class="portal" aria-hidden="true"></div>
      </div>

      <div class="face spec">
        <small>P&amp;L / Trust card</small>
        <h2>${esc(w.name)}</h2>

        ${rows([
          [w.draft ? 'Price' : 'Demo price', price(w)],
          ['Slop fee', pct(config.platformFeePct)],
          ['Apple standard', '30%'],
          [
            urlFor(w).origin === location.origin
              ? 'Shared origin'
              : 'Isolated origin',
            urlFor(w).origin
          ],
          ['Security stamp', t.tier],
          ['Checked', t.checkedDate],
          ['Publish lane', t.publishLane]
        ])}

        <p>Scope · ${esc(t.scope)}</p>
        ${actions(i, 'spec')}
      </div>
    </div>

    <button class="select" data-select="${i}"></button>
  `;

  card.querySelector('.portal').append(coverFor(w));
  card.querySelector('.front').append(story(w, i, 'front'));
  card.querySelector('.select').ariaLabel = 'Show ' + w.name;
  $('cards').append(card);
  previews.push(interactiveCover(card.querySelector('.portal'), w));
}

function layout() {
  const n = catalogList.length;
  $('stage').style.setProperty('--accent', current().accentHex);
  $('stage').style.setProperty('--tint', current().bgTintHex);

  $('position').ariaLabel =
    current().name + ', ' + (active + 1) + ' of ' + n;

  $('position').textContent =
    `${String(active + 1).padStart(2, '0')} / ${n}`;

  Array.from($('cards').children).forEach((card, i) => {
    let d = i - active;

    if (Math.abs(d) > n / 2) {
      d -= Math.sign(d) * n;
    }

    const k = Math.abs(d);
    const on = !d;

    const vars = {
      x: d * spacing + '%',
      z: -k * 190 + 'px',
      angle: -32 * Math.sign(d) + 'deg',
      order: 10 - k,
      opacity: k > 2 ? 0 : 1 - k * .19,
      dof: k === 0 ? '0px' : k === 1 ? '.55px' : '1.7px',
      dim: k === 0 ? '1' : k === 1 ? '.84' : '.62'
    };

    for (const [key, val] of Object.entries(vars)) {
      card.style.setProperty('--' + key, val);
    }

    card.classList.toggle('active', on);
    card.classList.toggle('flipped', on && flipped);

    card.inert = k > 2;

    card.querySelector('.front').inert = !on || flipped;
    card.querySelector('.spec').inert = !on || !flipped;
    card.querySelector('.select').hidden = on;
  });
}

function select(i) {
  closeProfile();
  previews[active]();
  active = (i + catalogList.length) % catalogList.length;
  flipped = false;
  layout();
}

function flip() {
  closeProfile();
  previews[active]();
  flipped = !flipped;
  layout();
}

/* Accessible 2D index */

function grid() {
  const q = $('search').value.trim().toLowerCase();

  for (const b of $('filters').children) {
    pressed(b, b.textContent === category);
  }

  $('results').replaceChildren();

  catalogList.forEach((w, i) => {
    if (
      category !== 'ALL' &&
      category !== categoryOf(w)
    ) {
      return;
    }

    const searchable = [
      w.name,
      w.pitch,
      w.category,
      w.maker.name,
      w.maker.line
    ].join(' ').toLowerCase();

    if (!searchable.includes(q)) {
      return;
    }

    const tile = document.createElement('article');

    tile.className = 'tile';
    colors(tile, w);

    const art = document.createElement('div');
    art.className = 'portal';
    art.setAttribute('aria-hidden', 'true');
    art.append(coverFor(w));
    tile.append(art, story(w, i, 'tile'));

    $('results').append(tile);
  });

  if (!$('results').childElementCount) {
    $('results').textContent = 'No matching apps.';
  }

  updateBundle();
}

/* Surface and renderer lifecycle */

function show(next) {
  closeProfile();
  previews[active]();
  surface = next;

  $('shop').hidden = next === 'sandbox';
  $('player').hidden = next !== 'sandbox';
  $('stage').hidden = next !== 'deck';
  $('directory').hidden = next !== 'index';

  pressed($('explore'), next === 'deck');
  pressed($('index'), next === 'index');


  if (next !== 'sandbox') {
    frame.removeAttribute('src');
  }

  if (next === 'index') {
    grid();
    $('search').focus();
  }
}

function play(i) {
  const w = catalogList[i];
  const url = urlFor(w);

  if (w.repo) {
    return window.open(
      url.href,
      '_blank',
      'noopener,noreferrer'
    );
  }

  show('sandbox');
  select(i);

  frame.title = $('appTitle').textContent = w.name;

  const shared = url.origin === location.origin;

  // Prevent same-origin sandbox escape: omit allow-same-origin whenever framing a same-origin bundle
  frame.setAttribute(
    'sandbox',
    shared
      ? 'allow-scripts allow-forms allow-pointer-lock'
      : 'allow-scripts allow-same-origin allow-forms allow-pointer-lock'
  );

  $('origin').toggleAttribute(
    'data-warning',
    shared || !!w.draft
  );

  $('origin').textContent = (
    w.draft
      ? 'Unreviewed · '
      : shared
        ? 'Shared origin · '
        : ''
  ) + url.origin;

  $('origin').title = url.href;
  $('external').href = url.href;

  $('add').dataset.buy = i;

  updateBundle();

  $('back').focus();
  frame.src = url.href;
}

/* Multi-app bundle */

function updateBundle() {
  const items = bundle();

  $('count').textContent = items.length;

  for (const b of document.querySelectorAll('[data-buy]')) {
    const w = catalogList[b.dataset.buy];
    const added = items.some(item => item.id === w.id);

    b.textContent = added
      ? '✓ Bundle'
      : '+ Bundle';

    b.ariaLabel =
      (added ? 'Remove ' : 'Add ') +
      w.name +
      ' · ' +
      price(w);

    pressed(b, added);
  }
}

function toggle(i) {
  const w = catalogList[i];

  if (w.draft) {
    if (!drafts.delete(w)) {
      drafts.add(w);
    }
  } else {
    state.toggleCart(w.id);
  }

  updateBundle();

  if (drawer.open) {
    renderCart();
  }
}

function renderCart() {
  const items = bundle();
  const e = computeEconomics(items);

  $('cart').innerHTML = items.length
    ? items.map(w => `
        <div class="row">
          <span>${esc(w.name)}</span>
          <strong>${money(w.priceUsd)}</strong>
          <button
            data-remove="${catalogList.findIndex(x => x.id === w.id)}"
          >Remove</button>
        </div>
      `).join('') +
      rows([
        ['Bundle total', money(e.totalUsd)],
        [
          `Stripe · ${pct(config.stripePct)} + ${money(config.stripeFixedUsd)}`,
          money(e.processingUsd)
        ],
        [
          `Slop Store · ${pct(config.platformFeePct)}`,
          money(e.storeFeeUsd)
        ],
        [
          `Creator net · ${e.totalUsd ? pct(e.creatorPct) : 'Free'}`,
          money(e.creatorNetUsd)
        ],
        ['Saved vs Apple 30%', money(e.savedVsAppleUsd)]
      ]) +
      '<p>Demo prices illustrate creator payouts. No payment is collected.</p>'
    : '<p>Your bundle is empty. Add an app to see creator payouts.</p>';
}

function openDrawer(submit) {
  $('heading').textContent = submit
    ? 'Submit App'
    : 'Your bundle';

  $('cart').hidden = submit;
  form.hidden = !submit;

  if (!submit) {
    renderCart();
  }

  previews[active]();
  drawer.showModal();
}

/* Builder submission and manifest generation */

form.oninput = e => e.target.setCustomValidity('');

form.onsubmit = event => {
  event.preventDefault();

  const fields = form.elements;

  const {
    name,
    url,
    price,
    pitch,
    category
  } = Object.fromEntries(new FormData(form));

  const priceUsd = Number(price);

  let link;

  function invalid(field, message) {
    fields[field].setCustomValidity(message);
    fields[field].reportValidity();
  }

  try {
    link = new URL(url);
  } catch {
    return invalid('url', 'Enter a complete URL.');
  }

  if (!name.trim() || !pitch.trim()) {
    return invalid(
      !name.trim() ? 'name' : 'pitch',
      'Enter some text.'
    );
  }

  if (
    !Number.isFinite(priceUsd) ||
    (priceUsd && priceUsd < config.minPriceUsd)
  ) {
    return invalid(
      'price',
      `Use 0 or at least $${config.minPriceUsd}.`
    );
  }

  if (
    !['http:', 'https:'].includes(link.protocol) ||
    link.origin === location.origin ||
    link.username ||
    link.password
  ) {
    return invalid(
      'url',
      'Use a separate HTTP(S) origin without embedded credentials.'
    );
  }

  const repo = [
    'github.com',
    'www.github.com'
  ].includes(link.hostname);

  if (repo && link.pathname.split('/').filter(Boolean).length < 2) {
    return invalid(
      'url',
      'Include the GitHub owner and repository.'
    );
  }

  const makerName = fields.makerName.value.trim();
  const line = fields.makerLine.value.trim();
  if (!makerName || !line) {
    return invalid(makerName ? 'makerLine' : 'makerName', 'Enter some text.');
  }
  for (const field of ['avatar', 'artwork']) {
    const image = fields[field].files[0];
    if (image && !['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) {
      return invalid(field, 'Choose a PNG, JPEG or WebP image.');
    }
  }
  const avatar = fields.avatar.files[0];
  const artwork = fields.artwork.files[0];
  const id = 'preview-' + catalogList.length;

  const base = WORLDS.find(
    w => categoryOf(w) === category
  ) || WORLDS[0];

  const w = {
    ...base,
    id,
    slug: id,
    name: name.trim(),
    category,
    priceUsd,
    pitch: pitch.trim(),
    draft: true,
    repo,
    builderBadge: makerName,
    maker: {
      name: makerName, line, quote: true, credit: 'In their own words', source: '',
      avatars: avatar ? [URL.createObjectURL(avatar)] : []
    },
    cover: artwork ? URL.createObjectURL(artwork) : '',
    previewStyle: fields.previewStyle.value,
    accentHex: fields.accent.value,
    externalUrl: link.href,
    previewPath: link.href,
    rating: 'Unrated',
    lcpLabel: '—',
    pins: [],
    trust: {
      tier: 'Unreviewed',
      scope: 'No checks performed',
      checkedDate: '—',
      originLabel: link.origin,
      publishLane: 'Draft'
    }
  };

  const manifest = {
    schema: 1,
    name: w.name,
    maker: { name: makerName, line },
    previewStyle: w.previewStyle,
    accentHex: w.accentHex,
    category,
    pitch: w.pitch,
    hosting: {
      type: repo ? 'github' : 'external',
      url: link.href
    },
    pricing: {
      currency: 'USD',
      priceUsd
    },
    permissions: []
  };

  $('json').textContent = JSON.stringify(manifest, null, 2);
  $('copy').textContent = 'Copy JSON';

  $('manifest').hidden = false;
  $('manifest').open = false;

  catalogList.push(w);
  appendCard(w, catalogList.length - 1);


  drawer.close();

  show('deck');
  select(catalogList.length - 1);
  updateBundle();

  form.reset();
};

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      $('json').textContent
    );

    $('copy').textContent = 'Copied';
  } catch {
    const range = document.createRange();

    range.selectNodeContents($('json'));

    getSelection().removeAllRanges();
    getSelection().addRange(range);

    $('copy').textContent = 'Selected · Ctrl/Cmd+C';
  }
};

/* Navigation */

window.addEventListener('hashchange', () => {
  show('deck');
  select(linkedIndex(catalogList, location.hash));
});

$('explore').onclick = () => show('deck');
$('index').onclick = () => show('index');
$('search').oninput = grid;

$('submitApp').onclick = () => openDrawer(true);
$('bundle').onclick = () => openDrawer(false);
$('close').onclick = () => drawer.close();

$('back').onclick = () => {
  show('deck');
  $('explore').focus();
};

$('prev').onclick = () => select(active - 1);
$('next').onclick = () => select(active + 1);

document.addEventListener('click', event => {
  if (event.target.closest('a,.profile')) return;
  const b = event.target.closest('button');

  if (!b) {
    if (event.target.closest('.active') && !event.target.closest('.portal,.signature')) {
      flip();
    }

    return;
  }

  const d = b.dataset;

  if ('select' in d) select(+d.select);
  if ('play' in d) play(+d.play);
  if ('buy' in d) toggle(+d.buy);
  if ('remove' in d) toggle(+d.remove);

  if ('flip' in d) {
    flip();

    deck.querySelector(
      '.active :not([inert]).face [data-flip]'
    ).focus();
  }
});

/* Keyboard controls */

document.addEventListener('keydown', e => {
  if (drawer.open || e.altKey || e.ctrlKey || e.metaKey) {
    return;
  }

  if (openProfile && e.key === 'Escape') {
    openProfile.trigger.focus();
    closeProfile();
    return;
  }
  if (e.key === 'Escape') {
    if (surface !== 'deck') {
      $('back').click();
    } else if ($('manifest').open) {
      $('manifest').open = false;
    } else if (flipped) {
      flip();
    }

    return;
  }

  if (
    surface !== 'deck' ||
    e.target.closest('input,textarea,select,summary')
  ) {
    return;
  }

  if (e.key === 'ArrowLeft') {
    select(active - 1);
  } else if (e.key === 'ArrowRight') {
    select(active + 1);
  } else if (
    e.code === 'Space' &&
    !e.target.closest('button,a')
  ) {
    flip();
  } else {
    return;
  }

  e.preventDefault();
});

/* Wheel, drag, flick and holographic tracking */

let start;
let lastWheel = 0;
let suppress = false;

deck.onwheel = e => {
  const spec = e.target.closest('.spec');

  if (e.ctrlKey || (spec && spec.scrollHeight > spec.clientHeight)) {
    return;
  }

  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY)
    ? e.deltaX
    : e.deltaY;

  if (!delta) {
    return;
  }

  e.preventDefault();

  if (Date.now() - lastWheel > 320) {
    select(active + Math.sign(delta));
  }

  lastWheel = Date.now();
};

deck.onpointerdown = e => {
  if (!e.isPrimary || e.button) return;
  suppress = false;
  if (e.target.closest('button:not(.select),a,.profile,input,[data-interactive]')) return;
  const cover = e.target.closest('.active .portal');
  const canPaint = cover && (e.pointerType !== 'mouse' || cover.classList.contains('ink-cover'));
  start = {x: e.clientX, y: e.clientY, id: e.pointerId, time: performance.now(), canPaint};
  e.target.setPointerCapture(e.pointerId);
};

deck.onpointermove = e => {
  if (start?.id !== e.pointerId) return;
  // Hold to paint. A quick horizontal drag still grabs the deck.
  if (start.canPaint && !suppress && performance.now() - start.time >= 320) return;
  const dx = e.clientX - start.x;
  if (!suppress && Math.abs(dx) <= Math.max(7, Math.abs(e.clientY-start.y))) return;
  if (!suppress) {
    suppress = true;
    closeProfile();
    previews[active]();
    deck.classList.add('dragging');
  }
  const offset = Math.max(-1, Math.min(1, dx / (deck.querySelector('.active').offsetWidth * spacing / 100)));
  for (const card of $('cards').children) {
    if (card.inert) continue;
    const d = parseFloat(card.style.getPropertyValue('--x')) / spacing + offset;
    const distance = Math.abs(d);
    card.style.transform = `translate3d(${spacing*d}%,0,${-190*distance}px) rotateY(${-32*Math.max(-1,Math.min(1,d))}deg)`;
    card.style.zIndex = Math.round(100-10*distance);
    card.style.opacity = Math.max(0, 1-distance*.22);
  }
};

deck.onpointerup = deck.onpointercancel = deck.onlostpointercapture = e => {
  if (start?.id !== e.pointerId) return;
  const dx = e.clientX - start.x;
  const elapsed = performance.now() - start.time;
  start = null;
  if (!suppress) return;
  deck.classList.remove('dragging');
  for (const card of $('cards').children) {
    card.style.transform = '';
    card.style.zIndex = '';
    card.style.opacity = '';
  }
  if (e.type === 'pointerup' && Math.abs(dx) > (elapsed < 220 ? 25 : 52)) {
    select(active - Math.sign(dx));
  }
};

deck.addEventListener('click', e => {
  if (suppress && e.detail) {
    e.stopPropagation();
  }
}, true);

catalogList.forEach(appendCard);
layout();
updateBundle();
show('deck');

document.addEventListener('visibilitychange', () => {
  if (document.hidden) previews[active]();
});
window.addEventListener('resize', () => previews[active]());
window.addEventListener('blur', () => previews[active]());
