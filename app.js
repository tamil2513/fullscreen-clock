/* Fullscreen Clock — no build step, no dependencies. */
'use strict';

(() => {
  /* ---------------------------------------------------------------- helpers */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = n => String(n).padStart(2, '0');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => String(v).replace(/[&<>"']/g, c => ESC[c]);

  const STORE_KEY = 'fullscreen-clock:settings:v1';
  const SCHEMA = 3; // bump when a default changes and old saved settings need a nudge
  const SEEN_KEY = 'fullscreen-clock:seen';
  const root = document.documentElement;

  const isAppleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
  const isStandalone = () =>
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;

  /* ---------------------------------------------------------------- catalogue */

  const FONTS = [
    { id: 'inter', name: 'Inter', family: 'Inter', min: 100, max: 900 },
    { id: 'manrope', name: 'Manrope', family: 'Manrope', min: 200, max: 800 },
    { id: 'outfit', name: 'Outfit', family: 'Outfit', min: 100, max: 900 },
    { id: 'sora', name: 'Sora', family: 'Sora', min: 100, max: 800 },
    { id: 'space-grotesk', name: 'Space Grotesk', family: 'Space Grotesk', min: 300, max: 700 },
    { id: 'unbounded', name: 'Unbounded', family: 'Unbounded', min: 200, max: 900 },
    { id: 'comfortaa', name: 'Comfortaa', family: 'Comfortaa', min: 300, max: 700 },
    { id: 'oswald', name: 'Oswald', family: 'Oswald', min: 200, max: 700 },
    { id: 'bebas', name: 'Bebas Neue', family: 'Bebas Neue', min: 400, max: 400 },
    { id: 'big-shoulders', name: 'Big Shoulders', family: 'Big Shoulders Display', min: 100, max: 900 },
    { id: 'orbitron', name: 'Orbitron', family: 'Orbitron', min: 400, max: 900 },
    { id: 'jetbrains', name: 'JetBrains Mono', family: 'JetBrains Mono', min: 100, max: 800, fb: 'monospace' },
    { id: 'roboto-mono', name: 'Roboto Mono', family: 'Roboto Mono', min: 100, max: 700, fb: 'monospace' },
    { id: 'share-tech', name: 'Share Tech Mono', family: 'Share Tech Mono', min: 400, max: 400, fb: 'monospace' },
    { id: 'major-mono', name: 'Major Mono', family: 'Major Mono Display', min: 400, max: 400, fb: 'monospace' },
    { id: 'vt323', name: 'VT323 (pixel)', family: 'VT323', min: 400, max: 400, fb: 'monospace' },
    { id: 'playfair', name: 'Playfair Display', family: 'Playfair Display', min: 400, max: 900, fb: 'serif' },
    { id: 'fraunces', name: 'Fraunces', family: 'Fraunces', min: 100, max: 900, fb: 'serif' },
    { id: 'dm-serif', name: 'DM Serif Display', family: 'DM Serif Display', min: 400, max: 400, fb: 'serif' },
    { id: 'system', name: 'System', stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', min: 100, max: 900 },
    { id: 'rounded', name: 'System Rounded', stack: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif', min: 100, max: 900 },
    { id: 'mono', name: 'System Mono', stack: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', min: 100, max: 900 },
    { id: 'serif', name: 'System Serif', stack: 'ui-serif, "New York", Georgia, "Times New Roman", serif', min: 100, max: 900 },
  ];
  const fontStack = f => f.stack || `"${f.family}", ${f.fb || 'system-ui, sans-serif'}`;
  const currentFont = () => FONTS.find(f => f.id === s.font) || FONTS[0];

  const THEMES = [
    { name: 'Classic', fg: '#ffffff', bg: '#000000', accent: '#ff9f0a' },
    { name: 'Soft', fg: '#a8a8ad', bg: '#000000', accent: '#5c5c62' },
    { name: 'Amber', fg: '#ffb347', bg: '#000000', accent: '#ff6a00' },
    { name: 'Night red', fg: '#ff3b30', bg: '#000000', accent: '#8a1c16' },
    { name: 'Matrix', fg: '#39ff6a', bg: '#000000', accent: '#138a35' },
    { name: 'Ice', fg: '#8fd8ff', bg: '#000000', accent: '#2f8fd0' },
    { name: 'Lavender', fg: '#c9b6ff', bg: '#05030a', accent: '#7a5cff', card: '#161226' },
    { name: 'Rose', fg: '#ff8fb1', bg: '#000000', accent: '#ff3d7f' },
    { name: 'Midnight', fg: '#e8ecff', bg: '#070b1a', accent: '#5b7cff', card: '#111833' },
    { name: 'Paper', fg: '#1b1b1b', bg: '#efebe2', accent: '#d1462f', card: '#e0dbcf' },
  ];

  const LOCALES = ['en-US', 'en-GB', 'en-IN', 'en-AU', 'ta-IN', 'hi-IN', 'te-IN', 'ml-IN', 'kn-IN', 'bn-IN', 'mr-IN',
    'gu-IN', 'si-LK', 'fr-FR', 'de-DE', 'es-ES', 'it-IT', 'pt-BR', 'pt-PT', 'nl-NL', 'sv-SE', 'nb-NO', 'da-DK', 'fi-FI',
    'pl-PL', 'cs-CZ', 'tr-TR', 'ru-RU', 'uk-UA', 'el-GR', 'ar-SA', 'he-IL', 'fa-IR', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW',
    'th-TH', 'vi-VN', 'id-ID', 'ms-MY', 'fil-PH'];

  const DATE_FORMATS = {
    none: { label: 'None', opts: null, hide: true },
    full: { label: 'Full', opts: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } },
    weekdayDay: { label: 'Day and date', opts: { weekday: 'long', day: 'numeric', month: 'long' } },
    long: { label: 'Long', opts: { day: 'numeric', month: 'long', year: 'numeric' } },
    medium: { label: 'Short', opts: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } },
    short: { label: 'Numbers', opts: { day: '2-digit', month: '2-digit', year: 'numeric' } },
    weekday: { label: 'Weekday only', opts: { weekday: 'long' } },
    iso: { label: 'ISO', opts: null },
  };

  const TYPES = ['digital', 'flip', 'analog', 'stacked', 'led'];
  const AMPM_POSITIONS = ['side', 'after', 'before', 'below'];
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const CITY_ALIAS = { Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh City', Ho_Chi_Minh: 'Ho Chi Minh City', Katmandu: 'Kathmandu', Rangoon: 'Yangon', Kiev: 'Kyiv' };

  /* ---------------------------------------------------------------- settings */

  function detectHour12() {
    try {
      const o = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
      if (typeof o.hour12 === 'boolean') return o.hour12;
      return /h1[12]/.test(o.hourCycle || '');
    } catch { return false; }
  }

  const DEFAULTS = Object.freeze({
    type: 'digital', font: 'inter', weight: 200, tracking: 0,
    fg: '#ffffff', bg: '#000000', accent: '#ff9f0a', card: '#161616', glow: 0, accentSeconds: false,
    hour12: detectHour12(), showAmPm: true, ampmPos: 'after', leadingZero: true, showSeconds: true, secondsSize: 'small',
    blink: false, separator: ':',
    analogNumbers: 'quarters', analogTicks: true, smoothSeconds: true,
    showDate: true, dateFormat: 'full', dateUpper: false, dateSize: 14,
    locale: 'auto', timeZone: 'local', showZone: false, zones: [],
    size: 100, posX: 0, posY: 0, centerMain: true, brightness: 100, keepAwake: true, pixelShift: true,
    nightMode: false, nightStart: '22:00', nightEnd: '07:00', nightBrightness: 20, nightTint: false, nightColor: '#ff3b30',
  });

  function freshDefaults() { return { ...DEFAULTS, zones: [] }; }

  function loadSettings() {
    const out = freshDefaults();
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { /* ignore */ }
    for (const k of Object.keys(DEFAULTS)) {
      if (k === 'zones') continue;
      if (k in saved && typeof saved[k] === typeof DEFAULTS[k]) out[k] = saved[k];
    }
    if (Array.isArray(saved.zones)) out.zones = saved.zones.filter(z => typeof z === 'string').slice(0, 6);
    if (!FONTS.some(f => f.id === out.font)) out.font = DEFAULTS.font;
    if (!TYPES.includes(out.type)) out.type = DEFAULTS.type;
    if (!DATE_FORMATS[out.dateFormat]) out.dateFormat = DEFAULTS.dateFormat;
    if (!AMPM_POSITIONS.includes(out.ampmPos)) out.ampmPos = DEFAULTS.ampmPos;
    // Settings saved before schema 2 used the old corner default: move AM/PM after the seconds.
    if (!saved.schema && out.ampmPos === 'side') out.ampmPos = 'after';
    // Schema 3 made the clock fill more of the screen: lift the old 88% default to 100%.
    if ((saved.schema || 0) < 3 && out.size === 88) out.size = 100;
    return out;
  }

  let s = loadSettings();
  /* Saved straight away on every change, so nothing is lost if the app is closed at once. */
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...s, schema: SCHEMA })); } catch { /* storage blocked */ }
  }

  /* ---------------------------------------------------------------- state */

  const st = {
    renderer: null,
    timeFmt: null, dateFmt: null, ymdFmt: null, zoneFmts: [],
    am: 'AM', pm: 'PM',
    base: { H: 0, M: 0, S: 0, epoch: 0 },
    metaKey: '', metaHTML: '', layoutKey: '',
    night: false,
    layout: null, posRange: null, maxSize: 100, shift: { x: 0, y: 0 },
    tickTimer: 0, shiftTimer: 0, driftTimer: 0, idleTimer: 0, hudTimer: 0, toastTimer: 0, raf: 0,
  };

  const els = {
    app: $('#app'), stage: $('#stage'), clock: $('#clock'), ampmBelow: $('#ampmBelow'), date: $('#date'),
    zoneLabel: $('#zoneLabel'), zones: $('#zones'), dimmer: $('#dimmer'), panel: $('#panel'),
    hud: $('#hud'), toast: $('#toast'), video: $('#wakeVideo'),
  };

  /* ---------------------------------------------------------------- time & formatting */

  const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
  const tzOption = () => (s.timeZone === 'local' ? undefined : s.timeZone);
  const localeOption = () => (s.locale === 'auto' ? undefined : s.locale);

  function cityName(tz) {
    if (!tz) return '';
    const last = tz.split('/').pop();
    return CITY_ALIAS[last] || last.replace(/_/g, ' ');
  }

  function partsOf(fmt, date) {
    const o = {};
    for (const p of fmt.formatToParts(date)) o[p.type] = p.value;
    return o;
  }

  function ymdOf(fmt, date) {
    const p = partsOf(fmt, date);
    return `${p.year}-${p.month}-${p.day}`;
  }

  function makeFmt(locale, opts) {
    try { return new Intl.DateTimeFormat(locale, opts); } catch { return new Intl.DateTimeFormat(undefined, opts); }
  }

  function offsetOf(tz, date = new Date()) {
    for (const style of ['shortOffset', 'short']) {
      try {
        const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: style })
          .formatToParts(date).find(x => x.type === 'timeZoneName');
        if (p) return p.value;
      } catch { /* try next */ }
    }
    return '';
  }

  function dayPeriods(locale) {
    try {
      const f = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' });
      const get = h => (f.formatToParts(new Date(Date.UTC(2024, 0, 1, h))).find(p => p.type === 'dayPeriod') || {}).value;
      return [get(9) || 'AM', get(21) || 'PM'];
    } catch { return ['AM', 'PM']; }
  }

  function buildFormatters() {
    const timeZone = tzOption();
    try {
      st.timeFmt = new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    } catch {
      s.timeZone = 'local';
      return buildFormatters();
    }
    const df = DATE_FORMATS[s.dateFormat] || DATE_FORMATS.full;
    st.dateFmt = df.opts ? makeFmt(localeOption(), { ...df.opts, timeZone }) : null;
    st.ymdFmt = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    [st.am, st.pm] = dayPeriods(localeOption());
    st.zoneFmts = [];
    for (const id of s.zones) {
      try {
        st.zoneFmts.push({
          id,
          label: cityName(id),
          time: new Intl.DateTimeFormat('en-US', { timeZone: id, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
          ymd: new Intl.DateTimeFormat('en-US', { timeZone: id, year: 'numeric', month: '2-digit', day: '2-digit' }),
        });
      } catch { /* unknown zone: skip */ }
    }
  }

  function hourText(H) {
    const h = s.hour12 ? (H % 12 || 12) : H;
    return s.leadingZero ? pad(h) : String(h);
  }

  function computeTime(now) {
    const p = partsOf(st.timeFmt, now);
    const H = Number(p.hour) % 24, M = Number(p.minute), S = Number(p.second);
    return {
      H, M, S,
      hh: hourText(H), mm: pad(M), ss: pad(S),
      ampm: s.hour12 && s.showAmPm ? (H >= 12 ? st.pm : st.am) : '',
    };
  }

  /* Wrap digits in fixed-width spans so nothing shifts as the time changes. */
  function digitsHTML(str) {
    let out = '';
    for (const ch of str) {
      if (ch >= '0' && ch <= '9') out += `<span class="d">${ch}</span>`;
      else if (ch === ' ') out += '<span class="d"></span>';
      else out += esc(ch);
    }
    return out;
  }

  function sepHTML() {
    if (s.separator === '') return '';
    if (s.separator === ' ') return '<span class="sep sp"></span>';
    return `<span class="sep">${esc(s.separator)}</span>`;
  }

  /* ---------------------------------------------------------------- renderers */

  /* AM/PM placed before or after the whole time (the 'side' and 'below' spots are handled elsewhere). */
  function setAmPmSlots(before, after, ampm) {
    const b = s.ampmPos === 'before' ? ampm : '';
    const a = s.ampmPos === 'after' ? ampm : '';
    if (before.textContent !== b) before.textContent = b;
    if (after.textContent !== a) after.textContent = a;
    before.hidden = !b;
    after.hidden = !a;
  }

  const Digital = {
    mount(el) {
      el.innerHTML = '<div class="digital"><div class="lft"><div class="ap ap-before"></div></div><div class="main"></div><div class="rgt"><div class="side"></div><div class="ap ap-after"></div></div></div>';
      this.main = $('.main', el);
      this.side = $('.side', el);
      this.before = $('.ap-before', el);
      this.after = $('.ap-after', el);
      this.lastMain = this.lastSide = null;
    },
    update(t) {
      const sep = sepHTML();
      let main = `${digitsHTML(t.hh)}${sep}${digitsHTML(t.mm)}`;
      let side = t.ampm && s.ampmPos === 'side' ? `<span class="ampm">${esc(t.ampm)}</span>` : '';
      setAmPmSlots(this.before, this.after, t.ampm);
      if (s.showSeconds) {
        const secs = `<span class="secs">${digitsHTML(t.ss)}</span>`;
        if (s.secondsSize === 'same') main += sep + secs;
        else side += secs;
      }
      if (main !== this.lastMain) { this.main.innerHTML = main; this.lastMain = main; }
      if (side !== this.lastSide) { this.side.innerHTML = side; this.lastSide = side; this.side.hidden = !side; }
    },
  };

  const Stacked = {
    mount(el) {
      el.innerHTML = '<div class="stacked"><div class="hh"></div><div class="mm"></div><div class="sub"></div></div>';
      this.hh = $('.hh', el);
      this.mm = $('.mm', el);
      this.sub = $('.sub', el);
      this.last = '';
    },
    update(t) {
      const ap = t.ampm ? `<span class="ampm">${esc(t.ampm)}</span>` : '';
      const secs = s.showSeconds ? `<span class="secs">${digitsHTML(t.ss)}</span>` : '';
      const sub = s.ampmPos === 'after' ? secs + ap : ap + secs;
      const key = t.hh + t.mm + sub;
      if (key === this.last) return;
      this.last = key;
      this.hh.innerHTML = digitsHTML(t.hh);
      this.mm.innerHTML = digitsHTML(t.mm);
      this.sub.innerHTML = sub;
      this.sub.hidden = !sub;
    },
  };

  const Flip = {
    mount(el) {
      const card = (u, small) => `
        <div class="fcard${small ? ' small' : ''}${u === 's' ? ' secs' : ''}" data-u="${u}">
          <div class="half top"><span></span></div><div class="half bottom"><span></span></div>
          <div class="flap ftop"><span></span></div><div class="flap fbottom"><span></span></div>
          ${u === 'h' ? '<b class="flabel"></b>' : ''}
        </div>`;
      el.innerHTML = `<div class="flip"><div class="lft"><div class="ap ap-before"></div></div><div class="mid">${card('h')}${card('m')}</div><div class="rgt">${s.showSeconds ? card('s', s.secondsSize === 'small') : ''}<div class="ap ap-after"></div></div></div>`;
      this.before = $('.ap-before', el);
      this.after = $('.ap-after', el);
      this.cards = {};
      for (const c of $$('.fcard', el)) {
        this.cards[c.dataset.u] = { el: c, spans: $$(':scope > div > span', c), value: null, timer: 0 };
      }
      this.label = $('.flabel', el);
    },
    set(card, value) {
      if (!card || card.value === value) return;
      const old = card.value;
      card.value = value;
      const [top, bottom, ftop, fbottom] = card.spans;
      const html = digitsHTML(value);
      const animate = old !== null && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!animate) {
        for (const sp of card.spans) sp.innerHTML = html;
        return;
      }
      const oldHTML = digitsHTML(old);
      top.innerHTML = html;
      bottom.innerHTML = oldHTML;
      ftop.innerHTML = oldHTML;
      fbottom.innerHTML = html;
      card.el.classList.remove('flipping');
      void card.el.offsetWidth; // restart the animation
      card.el.classList.add('flipping');
      clearTimeout(card.timer);
      card.timer = setTimeout(() => {
        bottom.innerHTML = html;
        card.el.classList.remove('flipping');
      }, 540);
    },
    update(t) {
      this.set(this.cards.h, t.hh);
      this.set(this.cards.m, t.mm);
      this.set(this.cards.s, t.ss);
      if (this.label) this.label.textContent = s.ampmPos === 'side' ? t.ampm : '';
      setAmPmSlots(this.before, this.after, t.ampm);
    },
  };

  const Analog = {
    mount(el) {
      let ticks = '';
      for (let i = 0; i < 60; i++) {
        const major = i % 5 === 0;
        if (!major && !s.analogTicks) continue;
        ticks += `<line class="tick${major ? ' major' : ''}" y1="${major ? -84 : -89}" y2="-94" stroke-width="${major ? 2.6 : 1}" transform="rotate(${i * 6})"/>`;
      }
      let nums = '';
      const mode = s.analogNumbers;
      if (mode !== 'none') {
        const r = 70;
        const size = mode === 'quarters' ? 17 : mode === 'roman' ? 12.5 : 14;
        for (let i = 1; i <= 12; i++) {
          if (mode === 'quarters' && i % 3) continue;
          const a = (i * 30 * Math.PI) / 180;
          const label = mode === 'roman' ? ROMAN[i] : String(i);
          nums += `<text class="num" x="${(r * Math.sin(a)).toFixed(2)}" y="${(-r * Math.cos(a)).toFixed(2)}" font-size="${size}">${label}</text>`;
        }
      }
      el.innerHTML = `
        <svg class="analog" viewBox="-100 -100 200 200" aria-hidden="true">
          <circle class="ring" r="98"/>
          ${ticks}${nums}
          <text class="a-ampm" y="40"></text>
          <g class="hand hour"><line y1="0" y2="-48"/></g>
          <g class="hand minute"><line y1="0" y2="-72"/></g>
          <g class="hand second"${s.showSeconds ? '' : ' style="display:none"'}><line y1="18" y2="-84"/><circle r="3.4"/></g>
          <circle class="cap" r="1.4"/>
        </svg>`;
      this.h = $('.hour', el);
      this.m = $('.minute', el);
      this.sec = $('.second', el);
      this.ampm = $('.a-ampm', el);
    },
    draw(H, M, S, frac) {
      const sec = S + frac;
      const min = M + sec / 60;
      const hr = (H % 12) + min / 60;
      this.h.setAttribute('transform', `rotate(${(hr * 30).toFixed(3)})`);
      this.m.setAttribute('transform', `rotate(${(min * 6).toFixed(3)})`);
      this.sec.setAttribute('transform', `rotate(${(sec * 6).toFixed(3)})`);
    },
    update(t) {
      this.ampm.textContent = t.ampm;
      this.draw(t.H, t.M, t.S, 0);
    },
    frame() {
      const b = st.base;
      const frac = clamp((Date.now() - b.epoch) / 1000, 0, 0.999);
      this.draw(b.H, b.M, b.S, frac);
    },
  };

  /* Seven-segment geometry, slightly slanted. */
  const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ' ': '' };
  const SEG_POLYS = (() => {
    const w = 60, h = 100, t = 11, g = 1.6, slant = 0.1;
    const H = y => [[t / 2 + g, y], [t + g, y - t / 2], [w - t - g, y - t / 2], [w - t / 2 - g, y], [w - t - g, y + t / 2], [t + g, y + t / 2]];
    const V = (x, y1, y2) => [[x, y1 + g], [x + t / 2, y1 + t / 2 + g], [x + t / 2, y2 - t / 2 - g], [x, y2 - g], [x - t / 2, y2 - t / 2 - g], [x - t / 2, y1 + t / 2 + g]];
    const segs = { a: H(t / 2), b: V(w - t / 2, t / 2, h / 2), c: V(w - t / 2, h / 2, h - t / 2), d: H(h - t / 2), e: V(t / 2, h / 2, h - t / 2), f: V(t / 2, t / 2, h / 2), g: H(h / 2) };
    const pt = ([x, y]) => `${(x + (h / 2 - y) * slant).toFixed(2)},${y.toFixed(2)}`;
    return Object.entries(segs).map(([k, pts]) => `<polygon data-seg="${k}" points="${pts.map(pt).join(' ')}"/>`).join('');
  })();
  const segDigitSVG = () => `<svg class="seg-digit" viewBox="-6 -1 72 102" aria-hidden="true">${SEG_POLYS}</svg>`;
  const segColonSVG = () => '<svg class="seg-colon" viewBox="0 -1 16 102" aria-hidden="true"><circle cx="9.8" cy="32" r="5.5"/><circle cx="6.2" cy="68" r="5.5"/></svg>';
  function setSegDigit(svg, ch) {
    const on = SEGMENTS[ch] ?? '';
    for (const p of svg.children) p.classList.toggle('on', on.includes(p.dataset.seg));
  }

  const Led = {
    mount(el) {
      const colon = s.separator === '' ? '' : segColonSVG();
      const pair = () => segDigitSVG() + segDigitSVG();
      let main = `<span class="hh">${pair()}</span>${colon}<span class="mm">${pair()}</span>`;
      let side = '<span class="ampm"></span>';
      if (s.showSeconds) {
        const secs = `<span class="secs">${pair()}</span>`;
        if (s.secondsSize === 'same') main += colon + secs;
        else side += secs;
      }
      el.innerHTML = `<div class="led"><div class="lft"><div class="ap ap-before"></div></div><div class="main">${main}</div><div class="rgt"><div class="side">${side}</div><div class="ap ap-after"></div></div></div>`;
      this.before = $('.ap-before', el);
      this.after = $('.ap-after', el);
      this.hh = $$('.hh .seg-digit', el);
      this.mm = $$('.mm .seg-digit', el);
      this.ss = $$('.secs .seg-digit', el);
      this.ampm = $('.ampm', el);
      this.side = $('.side', el);
    },
    update(t) {
      const hh = t.hh.padStart(2, ' ');
      this.hh.forEach((svg, i) => setSegDigit(svg, hh[i]));
      this.mm.forEach((svg, i) => setSegDigit(svg, t.mm[i]));
      this.ss.forEach((svg, i) => setSegDigit(svg, t.ss[i]));
      const sideAp = s.ampmPos === 'side' ? t.ampm : '';
      this.ampm.textContent = sideAp;
      this.ampm.hidden = !sideAp;
      this.side.hidden = !sideAp && !(s.showSeconds && s.secondsSize !== 'same');
      setAmPmSlots(this.before, this.after, t.ampm);
    },
  };

  const RENDERERS = { digital: Digital, stacked: Stacked, flip: Flip, analog: Analog, led: Led };

  /* ---------------------------------------------------------------- clock loop */

  function mountClock() {
    cancelAnimationFrame(st.raf);
    st.renderer = RENDERERS[s.type] || Digital;
    els.clock.className = `clock type-${s.type}${s.centerMain ? ' balanced' : ''}`;
    st.renderer.mount(els.clock);
    st.layoutKey = '';
    st.metaKey = '';
    if (s.type === 'analog' && s.smoothSeconds) st.raf = requestAnimationFrame(loop);
  }

  function loop() {
    if (st.renderer !== Analog || !s.smoothSeconds) return;
    Analog.frame();
    st.raf = requestAnimationFrame(loop);
  }

  function tick(force = false) {
    clearTimeout(st.tickTimer);
    const now = new Date();
    const t = computeTime(now);
    st.base = { H: t.H, M: t.M, S: t.S, epoch: now.getTime() - now.getMilliseconds() };
    const below = s.ampmPos === 'below' ? t.ampm : '';
    st.renderer.update(below ? { ...t, ampm: '' } : t);
    if (els.ampmBelow.textContent !== below) els.ampmBelow.textContent = below;
    els.ampmBelow.hidden = !below;
    els.clock.classList.toggle('blink-off', s.blink && t.S % 2 === 1);
    const metaChanged = updateMeta(now, t, force);
    const layoutKey = `${t.hh.length}|${t.ampm}`;
    if (metaChanged || layoutKey !== st.layoutKey) {
      st.layoutKey = layoutKey;
      fit();
    }
    checkNight();
    st.tickTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 10);
  }

  function updateMeta(now, t, force) {
    const key = `${t.H}:${t.M}`;
    if (!force && key === st.metaKey) return false;
    st.metaKey = key;

    let dateText = '';
    if (s.showDate && s.dateFormat !== 'none') dateText = st.dateFmt ? st.dateFmt.format(now) : ymdOf(st.ymdFmt, now);

    let zoneLabel = '';
    if (s.showZone) {
      const tz = s.timeZone === 'local' ? localTz() : s.timeZone;
      zoneLabel = `${cityName(tz)} · ${offsetOf(tz, now)}`;
    }

    let zonesHTML = '';
    if (st.zoneFmts.length) {
      const mainDay = ymdOf(st.ymdFmt, now);
      zonesHTML = st.zoneFmts.map(z => {
        const p = partsOf(z.time, now);
        const H = Number(p.hour) % 24;
        const day = ymdOf(z.ymd, now);
        const diff = day > mainDay ? '+1' : day < mainDay ? '−1' : '';
        const ap = s.hour12 && s.showAmPm ? ` ${H >= 12 ? st.pm : st.am}` : '';
        return `<span class="zone"><span class="zl">${esc(z.label)}</span><span class="zt">${digitsHTML(`${hourText(H)}:${p.minute}`)}${esc(ap)}</span>${diff ? `<sup>${diff}</sup>` : ''}</span>`;
      }).join('');
    }

    const combined = `${dateText}|${zoneLabel}|${zonesHTML}|${s.dateUpper}`;
    if (combined === st.metaHTML && !force) return false;
    st.metaHTML = combined;

    els.date.textContent = dateText;
    els.date.hidden = !dateText;
    els.date.classList.toggle('upper', s.dateUpper);
    els.zoneLabel.textContent = zoneLabel;
    els.zoneLabel.hidden = !zoneLabel;
    els.zones.innerHTML = zonesHTML;
    els.zones.hidden = !zonesHTML;
    return true;
  }

  /* ---------------------------------------------------------------- layout */

  const measureCtx = document.createElement('canvas').getContext('2d');

  function measureDigits() {
    const f = currentFont();
    measureCtx.font = `${clamp(s.weight, f.min, f.max)} 100px ${fontStack(f)}`;
    let max = 0;
    for (let i = 0; i < 10; i++) max = Math.max(max, measureCtx.measureText(String(i)).width);
    if (max > 0) root.style.setProperty('--dw', `${(max / 100).toFixed(4)}em`);
  }

  /* The parts of the clock you can actually see. In the exact-centre layout the stage also holds
     an empty balancing space; that space may go off screen, the visible parts may not. */
  const VISIBLE_PARTS = '#clock .main, #clock .mid, #clock .side, #clock .ap, #clock .fcard, #clock .stacked, #clock .analog, #ampmBelow, #date, #zoneLabel, #zones';

  function visibleRect() {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const el of $$(VISIBLE_PARTS)) {
      const q = el.getBoundingClientRect();
      if (!q.width || !q.height) continue;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    }
    return l === Infinity ? null : { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  }

  /* Size: 100% = the whole clock fits centred. Above 100% is allowed until the visible parts
     fill the screen; the clock then slides sideways so nothing is cut off. */
  function fit() {
    const stage = els.stage;
    stage.style.fontSize = '100px';
    const S = stage.getBoundingClientRect();
    if (!S.width || !S.height) return;
    const C = visibleRect() || S;
    const W = els.app.clientWidth, H = els.app.clientHeight;
    const base = Math.min((W * 0.98) / S.width, (H * 0.98) / S.height);
    const cap = Math.min((W * 0.98) / C.width, (H * 0.98) / C.height);
    st.maxSize = Math.max(100, Math.floor((cap / base) * 100));
    const scale = Math.min((base * clamp(s.size, 20, 400)) / 100, cap);
    stage.style.fontSize = `${(100 * scale).toFixed(2)}px`;
    st.layout = { f: scale, sw: S.width, sh: S.height, cl: C.left - S.left, cr: C.right - S.left, ct: C.top - S.top, cb: C.bottom - S.top };
    for (const input of $$('[data-s="size"]')) { input.max = st.maxSize; input.value = Math.min(s.size, st.maxSize); }
    applyPosition();
  }

  /* Moves the clock by the user's position (posX / posY, % of the screen) plus the small
     burn-in drift, but never so far that a visible part leaves the screen. */
  function applyPosition() {
    const L = st.layout;
    if (!L) return;
    const W = els.app.clientWidth, H = els.app.clientHeight;
    const left0 = (W - L.sw * L.f) / 2, top0 = (H - L.sh * L.f) / 2;
    const m = Math.min(W, H) * 0.01;
    let minX = m - (left0 + L.cl * L.f), maxX = W - m - (left0 + L.cr * L.f);
    let minY = m - (top0 + L.ct * L.f), maxY = H - m - (top0 + L.cb * L.f);
    if (minX > maxX) minX = maxX = (minX + maxX) / 2;
    if (minY > maxY) minY = maxY = (minY + maxY) / 2;
    st.posRange = { minX, maxX, minY, maxY, W, H };
    const ox = clamp((s.posX / 100) * W, minX, maxX);
    const oy = clamp((s.posY / 100) * H, minY, maxY);
    root.style.setProperty('--sx', `${clamp(ox + st.shift.x, minX, maxX).toFixed(1)}px`);
    root.style.setProperty('--sy', `${clamp(oy + st.shift.y, minY, maxY).toFixed(1)}px`);
    for (const [key, lo, hi, dim] of [['posX', minX, maxX, W], ['posY', minY, maxY, H]]) {
      const input = $(`[data-s="${key}"]`);
      if (!input) continue;
      input.min = Math.min(0, Math.floor((lo / dim) * 100));
      input.max = Math.max(0, Math.ceil((hi / dim) * 100));
      input.value = s[key];
    }
  }

  const posText = (v, neg, pos) => (Math.abs(v) < 0.5 ? 'Centre' : `${v < 0 ? neg : pos} ${Math.round(Math.abs(v))}%`);

  function setPos(axis, v) {
    const R = st.posRange;
    if (!R) return;
    const dim = axis === 'x' ? R.W : R.H;
    const lo = ((axis === 'x' ? R.minX : R.minY) / dim) * 100;
    const hi = ((axis === 'x' ? R.maxX : R.maxY) / dim) * 100;
    const key = axis === 'x' ? 'posX' : 'posY';
    s[key] = Math.round(clamp(v, lo, hi) * 10) / 10; // only positions the clock can really reach
    stopDrift();
    applyPosition();
    syncOutputs();
    hud('move', 50 + s[key], axis === 'x' ? posText(s.posX, '← Left', 'Right →') : posText(s.posY, '↑ Up', 'Down ↓'));
  }

  function stopDrift() {
    clearTimeout(st.driftTimer);
    document.body.classList.remove('drifting');
  }

  async function loadFont() {
    const f = currentFont();
    if (f.stack || !document.fonts) return;
    try { await document.fonts.load(`${clamp(s.weight, f.min, f.max)} 100px "${f.family}"`, '0123456789:APM'); } catch { /* offline */ }
  }

  function relayout() {
    measureDigits();
    fit();
    loadFont().then(() => { measureDigits(); fit(); });
  }

  let resizeRaf = 0;
  function onResize() {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(fit);
  }

  /* ---------------------------------------------------------------- styles, light & night */

  function toMinutes(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function isNight() {
    if (!s.nightMode) return false;
    const n = new Date();
    const cur = n.getHours() * 60 + n.getMinutes();
    const a = toMinutes(s.nightStart), b = toMinutes(s.nightEnd);
    if (a === b) return false;
    return a < b ? cur >= a && cur < b : cur >= a || cur < b;
  }

  function checkNight() {
    const n = isNight();
    if (n !== st.night) {
      st.night = n;
      applyStyles();
    }
  }

  const activeBrightness = () => (st.night ? s.nightBrightness : s.brightness);

  function applyStyles() {
    const f = currentFont();
    const weight = clamp(s.weight, f.min, f.max);
    const tint = st.night && s.nightTint;
    const p = root.style;
    p.setProperty('--fg', tint ? s.nightColor : s.fg);
    p.setProperty('--accent', tint ? s.nightColor : s.accent);
    p.setProperty('--bg', s.bg);
    p.setProperty('--card', s.card);
    p.setProperty('--glow', String(s.glow / 100));
    p.setProperty('--font', fontStack(f));
    p.setProperty('--weight', String(weight));
    p.setProperty('--meta-weight', String(clamp(Math.max(weight, 300), f.min, Math.min(f.max, 500))));
    p.setProperty('--tracking', `${s.tracking / 100}em`);
    p.setProperty('--date-size', String(s.dateSize));
    document.body.classList.toggle('has-glow', s.glow > 0);
    document.body.classList.toggle('accent-secs', s.accentSeconds);
    els.dimmer.style.opacity = String(1 - clamp(activeBrightness(), 2, 100) / 100);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = s.bg;
  }

  function setBrightness(v, showHud = true) {
    v = Math.round(clamp(v, 2, 100));
    if (st.night) s.nightBrightness = v; else s.brightness = v;
    applyStyles();
    syncOutputs();
    const input = $(`[data-s="${st.night ? 'nightBrightness' : 'brightness'}"]`);
    if (input) input.value = v;
    if (showHud) hud('light', v, `${v}%${st.night ? ' night' : ''}`);
  }

  /* Small pill at the top: shows brightness or size while you change it. */
  function hud(kind, percent, text) {
    els.hud.classList.toggle('size', kind === 'size');
    els.hud.classList.toggle('move', kind === 'move');
    $('.hud-bar i', els.hud).style.width = `${clamp(percent, 0, 100)}%`;
    $('.hud-value', els.hud).textContent = text;
    els.hud.classList.add('show');
    clearTimeout(st.hudTimer);
    st.hudTimer = setTimeout(() => els.hud.classList.remove('show'), 1100);
  }

  function setSize(v) {
    v = Math.round(clamp(v, 30, st.maxSize));
    if (v !== s.size) {
      s.size = v;
      stopDrift();
      fit();
      syncOutputs();
    }
    hud('size', ((v - 30) / (st.maxSize - 30)) * 100, `Size ${v}%`);
  }

  function schedulePixelShift() {
    clearInterval(st.shiftTimer);
    if (!s.pixelShift) { st.shift = { x: 0, y: 0 }; applyPosition(); return; }
    const move = () => {
      if (pointer || pinch) return; // not while the user is moving it
      const m = Math.min(window.innerWidth, window.innerHeight) * 0.014;
      st.shift = { x: (Math.random() * 2 - 1) * m, y: (Math.random() * 2 - 1) * m };
      document.body.classList.add('drifting'); // slow 4 s glide, only for this drift
      clearTimeout(st.driftTimer);
      st.driftTimer = setTimeout(() => document.body.classList.remove('drifting'), 4200);
      applyPosition();
    };
    st.shiftTimer = setInterval(move, 60_000);
  }

  /* ---------------------------------------------------------------- keep awake */

  const wake = {
    lock: null,
    mode: 'off', // off | lock | video | lock+video | needs-tap | unsupported
    async enable() {
      if (!s.keepAwake) return this.disable();
      let locked = false;
      if ('wakeLock' in navigator) {
        try {
          if (!this.lock || this.lock.released) {
            this.lock = await navigator.wakeLock.request('screen');
            this.lock.addEventListener('release', () => {
              this.lock = null;
              if (this.mode === 'lock') this.set('needs-tap');
            });
          }
          locked = true;
        } catch { /* no permission yet, or not allowed in this context */ }
      }
      // Apple devices: a silent looping video also keeps the screen on, which covers
      // older iPadOS versions and home-screen web apps where Wake Lock is unreliable.
      let video = false;
      if (!locked || isAppleTouch) {
        try {
          els.video.muted = true;
          await els.video.play();
          video = true;
        } catch { /* needs a tap first */ }
      }
      this.set(locked && video ? 'lock+video' : locked ? 'lock' : video ? 'video' : 'needs-tap');
    },
    async disable() {
      if (this.lock) { try { await this.lock.release(); } catch { /* already gone */ } }
      this.lock = null;
      els.video.pause();
      this.set('off');
    },
    active() { return ['lock', 'video', 'lock+video'].includes(this.mode); },
    set(mode) {
      this.mode = mode;
      const dot = $('#awakeDot');
      dot.classList.toggle('on', this.active());
      dot.classList.toggle('warn', mode === 'needs-tap');
      dot.title = this.active() ? 'Screen stays on' : mode === 'needs-tap' ? 'Tap the clock to keep the screen on' : 'Screen can sleep';
      const status = $('#awakeStatus');
      const text = {
        lock: 'On. The screen will not turn off while this page is open.',
        video: 'On (fallback mode). The screen will not turn off while this page is open.',
        'lock+video': 'On. The screen will not turn off while this page is open.',
        'needs-tap': 'Tap anywhere on the clock to turn this on.',
        off: 'Off. The screen follows the device auto-lock setting.',
      }[mode];
      status.textContent = text || '';
      status.className = `status ${this.active() ? 'ok' : mode === 'needs-tap' ? 'warn' : ''}`;
    },
  };

  /* ---------------------------------------------------------------- full screen */

  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsSupported = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);

  async function toggleFullscreen() {
    if (s.keepAwake) wake.enable();
    if (fsElement()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try { await exit.call(document); } catch { /* ignore */ }
      return;
    }
    if (!fsSupported()) { showInstallHelp(); return; }
    const el = root;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    try { await req.call(el, { navigationUI: 'hide' }); } catch { showInstallHelp(); }
  }

  function onFullscreenChange() {
    const on = !!fsElement();
    document.body.classList.toggle('is-fs', on);
    const btn = $('#fsButton');
    if (btn) btn.textContent = on ? 'Exit full screen' : 'Enter full screen';
    if (s.keepAwake) wake.enable();
    onResize();
  }

  function showInstallHelp() {
    const body = $('#installBody');
    if (isAppleTouch) {
      body.innerHTML = `
        <ol>
          <li>Tap the <b>Share</b> button in Safari.</li>
          <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          <li>Open <b>Clock</b> from your Home Screen. It opens without the browser bars.</li>
        </ol>
        <p>${isIPhone ? 'iPhone does not allow web pages to go full screen, so this is the way to hide the browser.' : 'Full screen was blocked. The Home Screen app gives the same result.'}</p>`;
    } else {
      body.innerHTML = `
        <ol>
          <li>Open the browser menu.</li>
          <li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>
          <li>Open the installed Clock. It runs full screen.</li>
        </ol>
        <p>Or press <b>F11</b> on a computer.</p>`;
    }
    const dlg = $('#installDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else alert(body.textContent.replace(/\s+/g, ' ').trim());
  }

  /* ---------------------------------------------------------------- chrome (toolbar, toast, idle) */

  const panelOpen = () => els.panel.classList.contains('open');

  function showChrome() {
    document.body.classList.remove('idle');
    clearTimeout(st.idleTimer);
    st.idleTimer = setTimeout(() => {
      if (!panelOpen() && !$('#toolbar').matches(':hover')) document.body.classList.add('idle');
      else showChrome();
    }, 3500);
  }

  function toast(msg, ms = 4000) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(st.toastTimer);
    st.toastTimer = setTimeout(() => els.toast.classList.remove('show'), ms);
  }

  /* ---------------------------------------------------------------- settings panel */

  let panelBuilt = false;

  function tzOptionsHTML() {
    let list;
    try { list = Intl.supportedValuesOf('timeZone'); } catch {
      list = ['UTC', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow', 'Africa/Cairo', 'Africa/Johannesburg',
        'Asia/Dubai', 'Asia/Kolkata', 'Asia/Colombo', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney',
        'Pacific/Auckland', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto',
        'America/Sao_Paulo'];
    }
    const now = new Date();
    const groups = {};
    for (const tz of list) {
      const g = tz.includes('/') ? tz.split('/')[0] : 'Other';
      (groups[g] ||= []).push(tz);
    }
    return Object.keys(groups).sort().map(g =>
      `<optgroup label="${esc(g)}">${groups[g].map(tz => {
        const name = tz.includes('/') ? tz.split('/').slice(1).map(x => CITY_ALIAS[x] || x.replace(/_/g, ' ')).join(' / ') : tz;
        const off = offsetOf(tz, now);
        return `<option value="${esc(tz)}">${esc(name)}${off ? ` (${esc(off)})` : ''}</option>`;
      }).join('')}</optgroup>`).join('');
  }

  function localeLabel(code) {
    try {
      const native = new Intl.DisplayNames([code], { type: 'language' }).of(code);
      const en = new Intl.DisplayNames(['en'], { type: 'language' }).of(code);
      return native && native !== en ? `${native} — ${en}` : en || code;
    } catch { return code; }
  }

  function buildDateOptions() {
    const sel = $('#sel-date');
    const now = new Date();
    sel.innerHTML = Object.entries(DATE_FORMATS).map(([id, f]) => {
      if (f.hide) return `<option value="${id}">None — no date</option>`;
      let sample;
      try {
        sample = f.opts ? makeFmt(localeOption(), { ...f.opts, timeZone: tzOption() }).format(now) : ymdOf(st.ymdFmt, now);
      } catch { sample = ''; }
      return `<option value="${id}">${esc(f.label)} — ${esc(sample)}</option>`;
    }).join('');
    sel.value = s.dateFormat;
  }

  function buildLedArt() {
    const art = $('#ledArt');
    art.innerHTML = segDigitSVG() + segDigitSVG();
    const [a, b] = $$('.seg-digit', art);
    setSegDigit(a, '1');
    setSegDigit(b, '2');
  }

  function buildPanel() {
    if (panelBuilt) return;
    panelBuilt = true;

    $('#fontGrid').innerHTML = FONTS.map(f =>
      `<button type="button" class="font-card" data-font="${f.id}">
        <span class="fc-sample" style="font-family:${esc(fontStack(f))};font-weight:${clamp(300, f.min, f.max)}">12:45</span>
        <span class="fc-name">${esc(f.name)}</span>
      </button>`).join('');

    $('#themeGrid').innerHTML = THEMES.map((t, i) =>
      `<button type="button" class="theme" data-theme="${i}" aria-label="${esc(t.name)} theme">
        <span class="th-chip" style="background:${t.bg};color:${t.fg}">12<i style="background:${t.accent}"></i></span>
        <span>${esc(t.name)}</span>
      </button>`).join('');

    $('#localeSelect').innerHTML =
      `<option value="auto">Device language (${esc(navigator.language || 'default')})</option>` +
      LOCALES.map(code => `<option value="${code}">${esc(localeLabel(code))}</option>`).join('');

    const tzHTML = tzOptionsHTML();
    $('#tzSelect').innerHTML = `<option value="local">Device time zone — ${esc(cityName(localTz()))}</option>${tzHTML}`;
    $('#zoneAdd').innerHTML = `<option value="">Choose a city…</option>${tzHTML}`;

    buildDateOptions();
    syncUI();
  }

  function ensureOption(select, value, label) {
    if (!select || !value) return;
    if (![...select.options].some(o => o.value === value)) {
      select.insertAdjacentHTML('afterbegin', `<option value="${esc(value)}">${esc(label || value)}</option>`);
    }
  }

  const OUTPUT_FORMAT = {
    posX: v => posText(v, 'Left', 'Right'),
    posY: v => posText(v, 'Up', 'Down'),
    weight: v => { const f = currentFont(); return f.min === f.max ? `${f.min} (only weight)` : String(clamp(v, f.min, f.max)); },
    tracking: v => `${(v / 100).toFixed(2)} em`,
    glow: v => `${v}%`,
    dateSize: v => `${v}%`,
    size: v => `${v}%`,
    brightness: v => `${v}%`,
    nightBrightness: v => `${v}%`,
  };

  function syncOutputs() {
    for (const o of $$('output[data-o]')) {
      const k = o.dataset.o;
      o.textContent = (OUTPUT_FORMAT[k] || String)(s[k]);
    }
  }

  function syncUI() {
    ensureOption($('#tzSelect'), s.timeZone === 'local' ? '' : s.timeZone, cityName(s.timeZone));
    for (const el of $$('[data-s]')) {
      const v = s[el.dataset.s];
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.type === 'radio') el.checked = String(v) === el.value;
      else el.value = v;
    }
    const f = currentFont();
    const w = $('[data-s="weight"]');
    w.min = f.min;
    w.max = f.max;
    w.disabled = f.min === f.max;
    w.value = clamp(s.weight, f.min, f.max);
    for (const c of $$('.font-card')) c.classList.toggle('active', c.dataset.font === s.font);
    for (const b of $$('.theme')) {
      const t = THEMES[b.dataset.theme];
      b.classList.toggle('active', t.fg === s.fg.toLowerCase() && t.bg === s.bg.toLowerCase());
    }
    for (const el of $$('[data-dep]')) el.classList.toggle('off', !s[el.dataset.dep]);
    renderZoneList();
    syncOutputs();
  }

  function renderZoneList() {
    const list = $('#zoneList');
    list.innerHTML = s.zones.length
      ? s.zones.map((z, i) => `
        <div class="zone-item">
          <span>${esc(cityName(z))}<small>${esc(offsetOf(z))}</small></span>
          <button type="button" class="icon-btn" data-action="remove-zone" data-i="${i}" aria-label="Remove ${esc(cityName(z))}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>`).join('')
      : '<p class="hint">No world clocks yet.</p>';
  }

  function openPanel() {
    buildPanel();
    els.panel.classList.add('open');
    els.panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('panel-open');
    els.toast.classList.remove('show');
    fit();
    showChrome();
  }

  function closePanel() {
    els.panel.classList.remove('open');
    els.panel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('panel-open');
    fit();
    showChrome();
  }

  function selectTab(name) {
    for (const b of $$('[data-tab]')) b.classList.toggle('active', b.dataset.tab === name);
    for (const p of $$('[data-pane]')) p.classList.toggle('active', p.dataset.pane === name);
    $('.panel-body').scrollTop = 0;
  }

  /* Settings that only change colours or light: no need to rebuild the clock. */
  const STYLE_KEYS = new Set(['fg', 'bg', 'accent', 'card', 'glow', 'accentSeconds', 'brightness', 'nightBrightness', 'nightTint', 'nightColor']);
  /* Settings that change the size of things: refit, no rebuild. */
  const FIT_KEYS = new Set(['size', 'dateSize', 'tracking', 'weight']);

  function onSettingInput(e) {
    const el = e.target.closest('[data-s]');
    if (!el) return;
    const key = el.dataset.s;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'radio') { if (!el.checked) return; v = el.value; }
    else v = el.value;
    if (el.dataset.type === 'bool') v = v === true || v === 'true';
    else if (el.type === 'range') v = Number(v);
    if (s[key] === v) return;
    s[key] = v;
    save();
    syncOutputs();
    for (const d of $$(`[data-dep="${key}"]`)) d.classList.toggle('off', !v);

    if (key === 'nightMode' || key === 'nightStart' || key === 'nightEnd') {
      st.night = isNight();
      applyStyles();
      return;
    }
    if (key === 'keepAwake') { v ? wake.enable() : wake.disable(); return; }
    if (key === 'pixelShift') { schedulePixelShift(); return; }
    if (key === 'posX' || key === 'posY') { stopDrift(); applyPosition(); return; }
    if (STYLE_KEYS.has(key)) {
      applyStyles();
      for (const b of $$('.theme')) {
        const t = THEMES[b.dataset.theme];
        b.classList.toggle('active', t.fg === s.fg.toLowerCase() && t.bg === s.bg.toLowerCase());
      }
      return;
    }
    if (FIT_KEYS.has(key)) { applyStyles(); relayout(); return; }
    if (key === 'locale' || key === 'timeZone') {
      rebuild();
      buildDateOptions();
      return;
    }
    rebuild();
  }

  function rebuild() {
    applyStyles();
    buildFormatters();
    mountClock();
    tick(true);
    relayout();
  }

  /* ---------------------------------------------------------------- events */

  function onClick(e) {
    const action = e.target.closest('[data-action]');
    if (action) {
      switch (action.dataset.action) {
        case 'fullscreen': toggleFullscreen(); break;
        case 'settings': panelOpen() ? closePanel() : openPanel(); break;
        case 'close-panel': closePanel(); break;
        case 'center-pos':
          s.posX = 0;
          s.posY = 0;
          save();
          stopDrift();
          applyPosition();
          syncOutputs();
          break;
        case 'add-zone': {
          const v = $('#zoneAdd').value;
          if (!v) { toast('Choose a city first.'); break; }
          if (s.zones.includes(v)) { toast(`${cityName(v)} is already on the list.`); break; }
          if (s.zones.length >= 6) { toast('Up to 6 world clocks.'); break; }
          s.zones.push(v);
          save();
          renderZoneList();
          rebuild();
          $('#zoneAdd').value = '';
          break;
        }
        case 'remove-zone':
          s.zones.splice(Number(action.dataset.i), 1);
          save();
          renderZoneList();
          rebuild();
          break;
        case 'reset':
          if (!confirm('Reset all clock settings to the defaults?')) break;
          s = freshDefaults();
          save();
          st.night = isNight();
          buildDateOptions();
          syncUI();
          rebuild();
          schedulePixelShift();
          wake.enable();
          toast('Settings reset.');
          break;
      }
      return;
    }
    const fontBtn = e.target.closest('[data-font]');
    if (fontBtn) {
      s.font = fontBtn.dataset.font;
      const f = currentFont();
      s.weight = clamp(s.weight, f.min, f.max);
      save();
      syncUI();
      applyStyles();
      relayout();
      return;
    }
    const themeBtn = e.target.closest('[data-theme]');
    if (themeBtn) {
      const t = THEMES[themeBtn.dataset.theme];
      Object.assign(s, { fg: t.fg, bg: t.bg, accent: t.accent, card: t.card || '#161616' });
      save();
      syncUI();
      applyStyles();
      return;
    }
    const tab = e.target.closest('[data-tab]');
    if (tab) selectTab(tab.dataset.tab);
  }

  /* Tap = show buttons, double-tap = full screen, vertical drag = brightness,
     two-finger pinch = clock size. */
  let pointer = null;
  let lastTap = 0;
  const touches = new Map();
  let pinch = null;

  function touchDistance() {
    const [a, b] = [...touches.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onPointerDown(e) {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && !panelOpen()) {
      pointer = null; // a second finger turns the gesture into a pinch
      lastTap = 0;
      pinch = { dist: touchDistance(), size: Math.min(s.size, st.maxSize) };
      stopDrift();
      return;
    }
    if (!e.isPrimary) return;
    if (s.keepAwake && !wake.active()) wake.enable();
    if (panelOpen()) { closePanel(); pointer = null; return; }
    pointer = { x: e.clientX, y: e.clientY, start: activeBrightness(), startX: s.posX, mode: null, moved: false };
  }

  function onPointerMove(e) {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) {
      if (touches.size >= 2 && pinch.dist > 0) setSize(pinch.size * (touchDistance() / pinch.dist));
      return;
    }
    if (e.pointerType === 'mouse' && !pointer) { showChrome(); return; }
    if (!pointer) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    if (!pointer.mode && Math.hypot(dx, dy) > 14) {
      pointer.mode = Math.abs(dx) > Math.abs(dy) ? 'move' : 'light';
      pointer.moved = true;
    }
    if (pointer.mode === 'light') setBrightness(pointer.start - (dy / window.innerHeight) * 160);
    else if (pointer.mode === 'move') setPos('x', pointer.startX + (dx / els.app.clientWidth) * 100);
  }

  function endTouch(e) {
    touches.delete(e.pointerId);
    if (pinch && touches.size < 2) { pinch = null; pointer = null; save(); return true; }
    if (pinch) return true; // one finger lifted but two or more still down
    return false;
  }

  function onPointerUp(e) {
    if (endTouch(e)) return;
    if (!pointer || !e.isPrimary) return;
    const p = pointer;
    pointer = null;
    if (p.moved) { save(); return; }
    const now = performance.now();
    if (now - lastTap < 320) {
      lastTap = 0;
      toggleFullscreen();
    } else {
      lastTap = now;
      showChrome();
    }
  }

  function onKey(e) {
    if (e.target.closest('input, select, textarea')) {
      if (e.key === 'Escape') closePanel();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'f': case 'F': toggleFullscreen(); break;
      case 's': case 'S': case ',': panelOpen() ? closePanel() : openPanel(); break;
      case 'Escape': if (panelOpen()) closePanel(); break;
      case 'ArrowUp': e.preventDefault(); e.shiftKey ? setPos('y', s.posY - 2) : setBrightness(activeBrightness() + 5); save(); break;
      case 'ArrowDown': e.preventDefault(); e.shiftKey ? setPos('y', s.posY + 2) : setBrightness(activeBrightness() - 5); save(); break;
      case 'ArrowLeft': e.preventDefault(); setPos('x', s.posX - 2); save(); break;
      case 'ArrowRight': e.preventDefault(); setPos('x', s.posX + 2); save(); break;
      case 'c': case 'C': s.posX = 0; s.posY = 0; save(); stopDrift(); applyPosition(); syncOutputs(); break;
      case '+': case '=': setSize(s.size + 4); save(); break;
      case '-': case '_': setSize(s.size - 4); save(); break;
      case 't': case 'T': {
        s.type = TYPES[(TYPES.indexOf(s.type) + 1) % TYPES.length];
        save();
        syncUI();
        rebuild();
        break;
      }
      default: return;
    }
  }

  function onVisibility() {
    if (document.visibilityState !== 'visible') { save(); return; }
    tick(true);
    if (s.keepAwake) wake.enable();
    if (s.type === 'analog' && s.smoothSeconds) {
      cancelAnimationFrame(st.raf);
      st.raf = requestAnimationFrame(loop);
    }
  }

  /* ---------------------------------------------------------------- start */

  function init() {
    save(); // store any setting upgrades from loadSettings straight away
    buildLedArt();
    st.night = isNight();
    applyStyles();
    buildFormatters();
    mountClock();
    tick(true);
    relayout();
    syncUI();
    schedulePixelShift();
    wake.set(s.keepAwake ? 'needs-tap' : 'off');
    if (s.keepAwake) wake.enable();

    els.panel.addEventListener('input', onSettingInput);
    els.panel.addEventListener('change', onSettingInput);
    document.addEventListener('click', onClick);
    els.app.addEventListener('pointerdown', onPointerDown);
    els.app.addEventListener('pointermove', onPointerMove);
    els.app.addEventListener('pointerup', onPointerUp);
    els.app.addEventListener('pointercancel', e => { endTouch(e); pointer = null; });
    // Trackpad pinch / Ctrl + scroll on a computer resizes the clock.
    els.app.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setSize(s.size * Math.exp(-e.deltaY * 0.01));
      save();
    }, { passive: false });
    // Stop Safari's own page zoom from fighting the pinch.
    document.addEventListener('gesturestart', e => e.preventDefault());
    els.app.addEventListener('contextmenu', e => e.preventDefault());
    $('#toolbar').addEventListener('pointerdown', () => { if (s.keepAwake && !wake.active()) wake.enable(); });
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* optional */ });
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    if (document.fonts) document.fonts.addEventListener('loadingdone', () => { measureDigits(); fit(); });

    if (isStandalone()) document.body.classList.add('standalone');
    requestAnimationFrame(() => document.body.classList.remove('booting'));
    showChrome();

    let seen = false;
    try { seen = !!localStorage.getItem(SEEN_KEY); localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
    if (!seen) setTimeout(() => toast('Tap for controls · Double-tap for full screen · Swipe up or down to dim', 6000), 600);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
    }
  }

  init();
})();
