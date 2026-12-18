/* nasteklo · итерация 2 — толстое стекло.
   Диск без отверстия и без второго кольца; внутренняя окружность — по золотому сечению.
   Фрагменты разной длины (не равные по углу), могут выходить за край.
   Прокрутка: ровный диск → фрагменты растягиваются → ломаются.
   В фрагментах — картинки, радуга, заливка или видео; в видео можно «провалиться».
   Разметка: <div class="glass" data-glass='{...}' data-frag="scope|view|fixed" data-p="0.5"></div> */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const PHI = (1 + Math.sqrt(5)) / 2;
  const T = window.GLASS_THEME || {};
  let uid = 0;

  /* ---------- радужная текстура записи ---------- */
  const texCache = {};
  function tex(style) {
    if (texCache[style]) return texCache[style];
    const S = 640, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    const pale = style === 'pale';
    const cg = g.createConicGradient ? g.createConicGradient(-Math.PI / 2, S / 2, S / 2) : null;
    if (cg) {
      [0, 40, 70, 130, 190, 240, 290, 330, 360].forEach((h, i, a) =>
        cg.addColorStop(i / (a.length - 1), `hsl(${h} ${pale ? 60 : 80}% ${pale ? 82 : 62}%)`));
      g.fillStyle = cg;
    } else g.fillStyle = '#ccd';
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = pale ? 'multiply' : 'screen';
    for (let i = 0; i < 240; i++) {
      g.strokeStyle = `hsla(${Math.random() * 360} 100% ${pale ? 70 : 60}% / .2)`;
      g.lineWidth = Math.random() * 1.3 + .3;
      const a = Math.random() * Math.PI * 2, a2 = a + (Math.random() - .5) * .9;
      g.beginPath();
      g.moveTo(S / 2 + Math.cos(a) * S * .1, S / 2 + Math.sin(a) * S * .1);
      g.bezierCurveTo(S / 2 + Math.cos(a + .3) * S * .3, S / 2 + Math.sin(a + .3) * S * .3,
        S / 2 + Math.cos(a2 - .2) * S * .4, S / 2 + Math.sin(a2 - .2) * S * .4,
        S / 2 + Math.cos(a2) * S * .52, S / 2 + Math.sin(a2) * S * .52);
      g.stroke();
    }
    return (texCache[style] = c.toDataURL('image/jpeg', .86));
  }

  /* ---------- геометрия ---------- */
  const rad = a => (a - 90) * Math.PI / 180;
  const pt = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  function sector(r0, r1, a0, a1) {
    const large = a1 - a0 > 180 ? 1 : 0;
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${x0.toFixed(2)},${y0.toFixed(2)}A${r1},${r1} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}` +
      `L${x2.toFixed(2)},${y2.toFixed(2)}A${r0},${r0} 0 ${large} 0 ${x3.toFixed(2)},${y3.toFixed(2)}Z`;
  }
  const el = (n, a, p) => {
    const e = document.createElementNS(NS, n);
    for (const k in a) {
      // CSS-переменные (цвета темы) работают только через style — так диск перекрашивается при инверсии
      if (typeof a[k] === 'string' && a[k].includes('var(')) e.style.setProperty(k, a[k]);
      else e.setAttribute(k, a[k]);
    }
    if (p) p.appendChild(e); return e;
  };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function rng(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  /* ---------- сборка ---------- */
  function build(host) {
    const o = Object.assign({
      inner: 100 / (PHI * PHI),       // ≈ 38.2 — внутренняя окружность по золотому сечению
      hole: 100 * 15 / 124,           // отверстие Ø15 при Ø124 — по чертежу (0 — без отверстия)
      innerLine: false, stroke: T.stroke || 'currentColor', strokeW: .5,
      body: T.body || 'rgba(255,255,255,.5)', texture: T.texture || 'pale',
      bevel: true, frags: [], seed: 3, spread: 1, rays: null, raysBase: .45, raysIn: [.15, .7]
    }, JSON.parse(host.dataset.glass || '{}'));
    const id = 'g' + (++uid);
    const svg = el('svg', { viewBox: '-130 -130 260 260', class: 'glass-svg', 'aria-hidden': 'true' });
    const defs = el('defs', {}, svg);

    // толстый край: покатые бока дают светлый и тёмный ободок
    const bev = el('radialGradient', { id: id + 'bv', cx: 0, cy: 0, r: 100, gradientUnits: 'userSpaceOnUse' }, defs);
    [[.80, T.bevel0 || 'rgba(255,255,255,0)'], [.9, T.bevel1 || 'rgba(0,0,0,.035)'], [.955, T.bevel2 || 'rgba(0,0,0,.09)'],
     [.975, T.bevel3 || 'rgba(255,255,255,.95)'], [.995, T.bevel4 || 'rgba(0,0,0,.28)'], [1, T.bevel5 || 'rgba(0,0,0,.4)']]
      .forEach(([o2, c]) => el('stop', { offset: o2, 'stop-color': c }, bev));

    // лучи из центра: лазер (тонкая линия) и прожектор (мягкий клин). Свет не вращается вместе с диском
    let raysG = null;
    if (o.rays) {
      const gl = el('filter', { id: id + 'gl', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      el('feGaussianBlur', { stdDeviation: 1.4, result: 'b' }, gl);
      const mg = el('feMerge', {}, gl); el('feMergeNode', { in: 'b' }, mg); el('feMergeNode', { in: 'SourceGraphic' }, mg);
      raysG = el('g', { class: 'rays', 'pointer-events': 'none' }, svg);
      o.rays.forEach((r, i) => {
        const L = r.len || 420, c = r.c || '#00d26a';
        if (r.wedge) {
          const gid = `${id}rg${i}`, rg = el('radialGradient', { id: gid, cx: 0, cy: 0, r: L, gradientUnits: 'userSpaceOnUse' }, defs);
          el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': .55 }, rg); el('stop', { offset: .35, 'stop-color': c, 'stop-opacity': .16 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
          const [x1, y1] = pt(L, r.a - r.wedge / 2), [x2, y2] = pt(L, r.a + r.wedge / 2);
          el('path', { d: `M0,0L${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}Z`, fill: `url(#${gid})` }, raysG);
        } else {
          const [x0, y0] = pt(r.r0 ?? 4, r.a), [x1, y1] = pt(L, r.a);
          el('line', { x1: x0.toFixed(1), y1: y0.toFixed(1), x2: x1.toFixed(1), y2: y1.toFixed(1), stroke: c, 'stroke-width': r.w || .9, 'stroke-linecap': 'round', filter: `url(#${id}gl)` }, raysG);
        }
      });
      const cg = el('radialGradient', { id: id + 'cg', cx: 0, cy: 0, r: 26, gradientUnits: 'userSpaceOnUse' }, defs);
      el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .9 }, cg); el('stop', { offset: .25, 'stop-color': '#c9ffe3', 'stop-opacity': .45 }, cg); el('stop', { offset: 1, 'stop-color': '#00d26a', 'stop-opacity': 0 }, cg);
      host._glow = el('circle', { r: 26, fill: `url(#${id}cg)`, opacity: 0 }, svg);
    }
    const rot = el('g', { class: 'rot' }, svg);
    const h0 = o.hole;
    const ring = r => `M${r},0A${r},${r} 0 1 0 ${-r},0A${r},${r} 0 1 0 ${r},0Z`;
    const body = el('path', { d: ring(100) + (h0 ? ring(h0) : ''), 'fill-rule': 'evenodd', fill: o.body, stroke: o.stroke, 'stroke-width': o.strokeW }, rot);
    const innerC = o.innerLine ? el('circle', { r: o.inner, fill: 'none', stroke: o.stroke, 'stroke-width': o.strokeW * .7, opacity: .7 }, rot) : null;

    const rnd = rng(o.seed);
    const bands = [], upright = [], videos = [];
    o.frags.forEach((f, i) => {
      const k = f.type === 'video' ? 1 : (f.bands || 2);
      const r0 = f.r0 ?? (o.hole + 4 + rnd() * 30), r1 = f.r1 ?? 100;   // разная глубина — без «кольца» как на CD
      for (let j = 0; j < k; j++) {
        const b0 = r0 + (r1 - r0) * j / k, b1 = r0 + (r1 - r0) * (j + 1) / k;
        const cid = `${id}c${i}_${j}`;
        const cp = el('path', { d: sector(b0, b1, f.a0, f.a1) }, el('clipPath', { id: cid }, defs));
        const g = el('g', { class: 'band' + (f.href ? ' link' : '') }, rot);
        const inner = el('g', { 'clip-path': `url(#${cid})` }, g);
        if (f.type === 'iri') el('image', { href: tex(f.texture || o.texture), x: -130, y: -130, width: 260, height: 260, preserveAspectRatio: 'none' }, inner);
        else if (f.type === 'fill') el('rect', { x: -130, y: -130, width: 260, height: 260, fill: f.color }, inner);
        else if (f.type === 'img') { const im = el('image', { href: f.src, x: -100, y: -100, width: 200, height: 200, preserveAspectRatio: 'xMidYMid slice' }, inner); upright.push(im); }
        else if (f.type === 'video') {
          const fo = el('foreignObject', { x: -100, y: -100, width: 200, height: 200 }, inner);
          const v = document.createElement('video');
          Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
          v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
          if (f.poster) v.poster = f.poster;
          v.src = f.src;
          v.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
          fo.appendChild(v); upright.push(fo); videos.push(v);
          g._video = v;
        }
        if (f.edge !== false) el('path', { d: sector(b0, b1, f.a0, f.a1), fill: 'none', stroke: f.edgeColor || o.stroke, 'stroke-width': o.strokeW, class: 'edge' }, g);
        const mid = (f.a0 + f.a1) / 2;
        bands.push({
          g, cp, edge: g.querySelector('.edge'), a0: f.a0, a1: f.a1, b0, b1, mid, j, k,
          stretch: (f.stretch ?? 1) * (8 + rnd() * 34) * (j + 1) / k,        // насколько вытягивается
          fly: (f.fly ?? 1) * (10 + rnd() * 40) * (1 + j * .7) * o.spread,  // насколько улетает
          twist: (rnd() - .5) * 40 * (j + 1) / k,                            // поворот осколка
          drift: (rnd() - .5) * 14,
          href: f.href
        });
        if (f.href) {
          g.style.cursor = 'pointer';
          g.addEventListener('click', e => fall(e, f));
        }
      }
    });

    // неподвижный свет поверх: край стекла и блик (свет не вращается вместе с диском)
    const light = el('g', { class: 'light', 'pointer-events': 'none' }, svg);
    if (o.bevel) {
      el('circle', { r: 100, fill: `url(#${id}bv)` }, light);
      if (o.hole) el('circle', { r: o.hole, fill: 'none', stroke: 'rgba(255,255,255,.4)', 'stroke-width': .5 }, light);
      el('path', { d: `M${pt(95, -64).join(',')}A95,95 0 0 1 ${pt(95, 8).join(',')}`, fill: 'none', stroke: T.glint || 'rgba(255,255,255,.95)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, light);
      el('path', { d: `M${pt(93, 150).join(',')}A93,93 0 0 1 ${pt(93, 196).join(',')}`, fill: 'none', stroke: T.glint || 'rgba(255,255,255,.8)', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: .7 }, light);
    }
    host.appendChild(svg);
    Object.assign(host, { _rays: raysG, _raysBase: o.raysBase, _raysIn: o.raysIn, _rot: rot, _bands: bands, _upright: upright, _videos: videos, _body: body, _inner: innerC, _light: light });
    host._spin = parseFloat(host.dataset.spin ?? '0.05');
    host._idle = parseFloat(host.dataset.idle ?? '2');
    host._base = parseFloat(host.dataset.angle ?? '0');
  }

  /* ---------- провалиться в видео ---------- */
  function fall(e, f) {
    const x = e.clientX, y = e.clientY;
    const ov = document.createElement('div');
    ov.className = 'fall';
    ov.style.cssText = `position:fixed;inset:0;z-index:100;background:#000;clip-path:circle(0px at ${x}px ${y}px);transition:clip-path .9s cubic-bezier(.7,0,.2,1)`;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, src: f.src });
    v.style.cssText = 'width:100%;height:100%;object-fit:cover';
    ov.appendChild(v); document.body.appendChild(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.style.clipPath = `circle(150vmax at ${x}px ${y}px)`));
    try { sessionStorage.setItem('fall', JSON.stringify({ src: f.src, x: x / innerWidth, y: y / innerHeight })); } catch (_) {}
    setTimeout(() => location.href = f.href, 950);
  }

  /* ---------- прогресс фрагментации ---------- */
  function progress(h, vh) {
    const mode = h.dataset.frag || 'fixed';
    if (mode === 'fixed') return parseFloat(h.dataset.p || '0');
    const max = parseFloat(h.dataset.max || '1');
    if (mode === 'scope') { // липкая сцена: 0 в начале секции, 1 в конце
      const sc = h.closest('[data-scope]'); const r = sc.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - vh)) * max;
    }
    // view: ровно, пока в центре экрана; ломается, когда уходит вверх
    const r = h.getBoundingClientRect();
    const c = (r.top + r.height / 2) / vh;      // 1 → снизу, 0 → сверху
    return clamp((.62 - c) / .8) * max;
  }

  const hosts = [];
  function frame(t) {
    const vh = innerHeight, y = scrollY;
    for (const h of hosts) {
      const p = progress(h, vh);
      const a = h._base + y * h._spin + t / 1000 * h._idle;
      h._rot.setAttribute('transform', `rotate(${a.toFixed(2)})`);
      for (const u of h._upright) u.setAttribute('transform', `rotate(${(-a).toFixed(2)})`);
      const e1 = smooth(.08, .5, p), e2 = Math.pow(smooth(.3, 1, p), 1.4), e3 = smooth(.55, 1, p);
      h._body.setAttribute('opacity', (1 - e2 * .9).toFixed(3));
      if (h._inner) h._inner.setAttribute('opacity', (.7 * (1 - e1)).toFixed(3));
      h._light.setAttribute('opacity', (1 - e2).toFixed(3));
      if (h._glow) h._glow.setAttribute('opacity', smooth(h._raysIn[0] + .05, h._raysIn[1] + .1, p).toFixed(3));
      if (h._rays) h._rays.setAttribute('opacity', (h._raysBase + (1 - h._raysBase) * smooth(h._raysIn[0], h._raysIn[1], p)) * (.88 + .12 * Math.sin(t / 700)));
      if (h._lens) h._lens.style.opacity = (1 - e2).toFixed(3);
      for (const b of h._bands) {
        const r1 = b.b1 + b.stretch * e1, r0 = b.b0 + b.stretch * e1 * .25 * b.j;
        const d = sector(r0, r1, b.a0 - b.drift * e3 * .3, b.a1 + b.drift * e3 * .3);
        b.cp.setAttribute('d', d); if (b.edge) b.edge.setAttribute('d', d);
        const [dx, dy] = pt(b.fly * e2, b.mid + b.drift * e3);
        const [cx, cy] = pt((r0 + r1) / 2, b.mid);
        b.g.setAttribute('transform', `translate(${dx.toFixed(2)},${dy.toFixed(2)}) rotate(${(b.twist * e3).toFixed(2)},${cx.toFixed(1)},${cy.toFixed(1)})`);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- линза: само стекло преломляет то, что под ним ---------- */
  function lensMap(N) { // карта смещения толстой линзы: к краю сильнее (покатые бока)
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const nx = (x + .5) / N * 2 - 1, ny = (y + .5) / N * 2 - 1, r = Math.hypot(nx, ny);
      let dx = 0, dy = 0;
      if (r < 1) { const k = Math.pow(r, 2.6) * .9 + .12; dx = -nx * k; dy = -ny * k; }
      const i = (y * N + x) * 4;
      im.data[i] = 128 + dx * 127; im.data[i + 1] = 128 + dy * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c.toDataURL();
  }
  function setupLens(h) {
    const lens = h.querySelector('.glass-lens'); if (!lens) return;
    const fid = 'lens' + (++uid);
    const svg = el('svg', { width: 0, height: 0, style: 'position:absolute' });
    const f = el('filter', { id: fid, x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' }, svg);
    const img = el('feImage', { href: lensMap(256), x: 0, y: 0, preserveAspectRatio: 'none', result: 'm' }, f);
    const dm = el('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    document.body.appendChild(svg);
    const size = () => { const w = lens.offsetWidth; img.setAttribute('width', w); img.setAttribute('height', w); dm.setAttribute('scale', (w * .16).toFixed(0)); };
    size(); addEventListener('resize', size);
    lens.style.backdropFilter = `url(#${fid}) brightness(1.03) saturate(1.15)`;
    h._lens = lens;
  }

  function init() {
    document.querySelectorAll('.glass[data-glass]').forEach(h => { build(h); setupLens(h); hosts.push(h); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) hosts.forEach(h => h._idle = 0);
    // видео играют только на экране
    const vio = new IntersectionObserver(es => es.forEach(e => (e.target._videos || []).forEach(v => e.isIntersecting ? v.play().catch(() => {}) : v.pause())));
    hosts.forEach(h => h._videos.length && vio.observe(h));
    requestAnimationFrame(frame);

    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
    document.querySelectorAll('.reveal').forEach(n => io.observe(n));

    // инверсия: чёрные секции перекрашивают всю страницу
    const themed = [...document.querySelectorAll('[data-theme]')];
    if (themed.length) {
      const upd = () => {
        const mid = innerHeight * .5; let cur = 'light';
        for (const s of themed) {
          const r = s.getBoundingClientRect();
          if (!(r.top < mid && r.bottom > mid)) continue;
          if (s.dataset.theme === 'split') { // липкая сцена: светлая, потом уходит в чёрное
            const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
            cur = p > parseFloat(s.dataset.split || '.6') ? 'dark' : 'light';
          } else cur = s.dataset.theme;
        }
        document.body.classList.toggle('dark', cur === 'dark');
      };
      addEventListener('scroll', upd, { passive: true }); upd();
    }
  }
  window.NasGlass = { tex, sector, PHI };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
