/* nasteklo — изделие: лицевая сторона диска по чертежу (Ø124, отверстие Ø15 или Ø25, 4 мм)
   и показ «как в жизни» на чёрном. Никаких внутренних колец — только отверстие.
   <svg data-face="print|glass" data-hole="15|25"> — плоская раскладка
   <div class="scene" data-product3d>               — диск в перспективе: толщина, грани, радуга, гравировка, свет */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const rad = a => (a - 90) * Math.PI / 180;
  const pt = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  const f2 = v => v.toFixed(2);
  const sector = (r0, r1, a0, a1) => {
    const L = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${f2(x0)},${f2(y0)}A${r1},${r1} 0 ${L} 1 ${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}A${r0},${r0} 0 ${L} 0 ${f2(x3)},${f2(y3)}Z`;
  };
  const el = (n, a, p, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; if (p) p.appendChild(e); return e; };

  /* раскладка: данные — фрагменты разной длины и глубины, ни один не начинается на общей окружности.
     Верхняя левая четверть свободна — там ровным блоком гравировка. Луч входит справа сверху, как в знаке. */
  const DATA = [[4, 30, 64, 96], [48, 96, 30, 92], [102, 112, 62, 99], [118, 176, 22, 78], [182, 196, 50, 96], [204, 232, 26, 70], [240, 251, 70, 98], [150, 160, 82, 99]];
  const BEAM = 38;
  const GREYS = ['#dbdbdb', '#929292', '#b6b6b6', '#6d6d6d', '#b6b6b6', '#494949', '#929292', '#242424'];
  const holeR = d => 100 * (d || 15) / 124;
  const dataPath = () => DATA.map(([a0, a1, r0, r1]) => sector(r0, r1, a0, a1)).join('');

  let qrCache = null;
  function qrPath(size) {
    const N = 21, s = size / N; let x = 7; const rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
    const F = [[0, 0], [N - 7, 0], [0, N - 7]];
    const fin = (i, j) => { for (const [a, b] of F) if (i >= a && i < a + 7 && j >= b && j < b + 7) { const u = i - a, v = j - b; return u == 0 || v == 0 || u == 6 || v == 6 || (u > 1 && u < 5 && v > 1 && v < 5); } return null; };
    let d = ''; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = fin(i, j); if (f === null ? rnd() > .52 : f) d += `M${f2(i * s)},${f2(j * s)}h${f2(s)}v${f2(s)}h-${f2(s)}z`; }
    return d;
  }

  let uid = 0;
  function face(svg, mode, hole) {
    const id = 'pf' + (++uid), glass = mode === 'glass', H = holeR(hole);
    svg.setAttribute('viewBox', '-104 -104 208 208');
    const defs = el('defs', {}, svg);
    const ring = r => `M${r},0A${r},${r} 0 1 0 ${-r},0A${r},${r} 0 1 0 ${r},0Z`;
    // тело диска
    if (glass) {
      const g = el('radialGradient', { id: id + 'b', cx: -.25, cy: -.3, r: 1.1 }, defs);
      el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .07 }, g); el('stop', { offset: .7, 'stop-color': '#fff', 'stop-opacity': .02 }, g); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': .06 }, g);
      el('path', { d: ring(100) + ring(H), 'fill-rule': 'evenodd', fill: `url(#${id}b)` }, svg);
    } else {
      el('path', { d: ring(100) + ring(H), 'fill-rule': 'evenodd', fill: '#fff', stroke: '#b6b6b6', 'stroke-width': .7 }, svg);
    }
    // данные
    if (glass) {
      const cp = el('clipPath', { id: id + 'd' }, defs); el('path', { d: dataPath() }, cp);
      const g = el('g', { 'clip-path': `url(#${id}d)` }, svg);
      if (window.NasGlass) el('image', { href: NasGlass.tex('vivid'), x: -104, y: -104, width: 208, height: 208, preserveAspectRatio: 'none', opacity: .28 }, g);
      el('rect', { x: -104, y: -104, width: 208, height: 208, fill: 'rgba(255,255,255,.05)' }, g);
      for (let r = H + 3; r < 100; r += 1.5) el('circle', { r: f2(r), fill: 'none', stroke: 'rgba(255,255,255,.11)', 'stroke-width': .28 }, g); // слои записи
    } else {
      DATA.forEach(([a0, a1, r0, r1], i) => el('path', { d: sector(r0, r1, a0, a1), fill: GREYS[i % GREYS.length] }, svg));
    }
    // гравировка: всё ровно, по одной вертикали слева
    const ink = glass ? 'rgba(238,243,255,.9)' : '#000', ink2 = glass ? 'rgba(238,243,255,.62)' : '#494949';
    let gg = svg;
    if (glass) {
      const fl = el('filter', { id: id + 'f', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
      el('feGaussianBlur', { stdDeviation: .5, result: 'b' }, fl);
      const m = el('feMerge', {}, fl); el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'SourceGraphic' }, m);
      gg = el('g', { filter: `url(#${id}f)` }, svg);
    }
    const [bx0, by0] = pt(99, BEAM), [bx1, by1] = pt(H + 4, BEAM);
    el('line', { x1: f2(bx0), y1: f2(by0), x2: f2(bx1), y2: f2(by1), stroke: ink, 'stroke-width': .7 }, gg);
    el('circle', { cx: f2(bx1), cy: f2(by1), r: 1.5, fill: ink }, gg);
    const u = el('use', { href: '#mFocus', x: -66, y: -61.4, width: 10.5, height: 10.5 }, gg); u.style.color = ink;
    const T = (x, y, s, w, t, c, fam) => el('text', { x, y, 'font-size': s, 'font-weight': w, 'font-family': fam || 'Inter Tight', 'letter-spacing': fam ? .1 : -s * .035, fill: c }, gg, t);
    T(-53, -52.6, 9, 500, 'nasteklo', ink);
    T(-66, -38.5, 6.3, 500, 'Вид на Нотр-Дам', ink);
    T(-66, -31, 6.3, 500, 'и остров Сите', ink);
    T(-66, -24.6, 3.4, 400, 'К. КУЗНЕЦОВ · 1926', ink2, 'IBM Plex Mono');
    const im = el('image', { href: 'img/portrait-8.png', x: -66, y: -19.5, width: 19, height: 19 }, gg);
    if (glass) im.style.mixBlendMode = 'screen';
    el('path', { d: qrCache || (qrCache = qrPath(19)), fill: ink, transform: 'translate(-43.5 -19.5)' }, gg);
    T(-66, 5.6, 3, 400, '№ 001 · 2027', ink2, 'IBM Plex Mono');
    // фаска на отверстии и полированная кромка — одна тонкая линия, без лишних колец
    if (glass) {
      el('circle', { r: H, fill: 'none', stroke: 'rgba(255,255,255,.5)', 'stroke-width': .5 }, svg);
      el('circle', { r: 99.6, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': .6 }, svg);
    }
  }

  const maskURL = () => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-104 -104 208 208'><path fill='#fff' d='${dataPath()}'/></svg>`)}")`;

  /* диск «в жизни» на чёрном */
  function scene(sc) {
    const hole = parseFloat(sc.dataset.hole || '15');
    const p = document.createElement('div'); p.className = 'p3d';
    const holePct = (50 * hole / 124).toFixed(2) + '%';
    p.style.setProperty('--hole', holePct);
    for (let k = 9; k >= 1; k--) { const e = document.createElement('div'); e.className = 'edge' + (k === 9 ? ' bottom' : ''); e.style.transform = `translateZ(${-k * 1.7}px)`; p.appendChild(e); }
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'face'); p.appendChild(svg); face(svg, 'glass', hole);
    const st = document.createElement('div'); st.className = 'streak'; st.style.webkitMaskImage = st.style.maskImage = maskURL(); p.appendChild(st);
    const rim = document.createElement('div'); rim.className = 'rim'; p.appendChild(rim);
    const focus = document.createElement('i'); focus.className = 'focus';
    const [fx, fy] = pt(holeR(hole) + 4, BEAM); focus.style.left = (50 + fx / 2.08) + '%'; focus.style.top = (50 + fy / 2.08) + '%';
    p.appendChild(focus);
    sc.appendChild(p);
    const laser = document.createElement('div'); laser.className = 'laser'; sc.appendChild(laser);
    const flare = document.createElement('div'); flare.className = 'flare'; sc.appendChild(flare);
    const rays = document.createElement('div'); rays.className = 'rays3d'; sc.insertBefore(rays, sc.firstChild);

    let rz = -20, tx = 0, ty = 0, cx = 0, cy = 0, last = performance.now();
    sc.addEventListener('pointermove', e => { const r = sc.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; });
    sc.addEventListener('pointerleave', () => { tx = ty = 0; });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(t) {
      const dt = Math.min(64, t - last); last = t;
      if (!still) rz += dt * .004;
      cx += (tx - cx) * .06; cy += (ty - cy) * .06;
      const rx = 60 - cy * 14, light = 200 + cx * 70;
      p.style.transform = `translate(-50%,-50%) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      p.style.setProperty('--s', (light - rz).toFixed(1) + 'deg');      // радуга привязана к свету, а не к диску
      p.style.setProperty('--l', (light - 150 - rz).toFixed(1) + 'deg');
      const sr = sc.getBoundingClientRect(), fr = focus.getBoundingClientRect();
      const X = fr.left + fr.width / 2 - sr.left, Y = fr.top + fr.height / 2 - sr.top;
      flare.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
      laser.style.transform = `translate(${X.toFixed(1)}px,0)`; laser.style.height = Y.toFixed(1) + 'px';
      const pr = p.getBoundingClientRect();
      rays.style.transform = `translate(${(pr.left + pr.width / 2 - sr.left).toFixed(1)}px,${(pr.top + pr.height / 2 - sr.top).toFixed(1)}px)`;
      if (sc._vis !== false) requestAnimationFrame(tick); else sc._paused = true;
    }
    new IntersectionObserver(es => es.forEach(en => { sc._vis = en.isIntersecting; if (en.isIntersecting && sc._paused !== false) { sc._paused = false; last = performance.now(); requestAnimationFrame(tick); } })).observe(sc);
  }

  function init() {
    document.querySelectorAll('svg[data-face]').forEach(s => face(s, s.dataset.face, parseFloat(s.dataset.hole || '15')));
    document.querySelectorAll('[data-product3d]').forEach(scene);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
