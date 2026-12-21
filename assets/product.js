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
  // край: скругление R2 съедает 2 мм, поэтому запись не заходит дальше радиуса 60 мм (96 единиц)
  const DATA = [[4, 30, 64, 95], [48, 96, 30, 92], [102, 112, 62, 96], [118, 176, 22, 78], [182, 196, 50, 95], [204, 232, 26, 70], [240, 251, 70, 96], [150, 160, 82, 96]];
  const VARS = {
    base: DATA,
    // сектора накладываются
    overlap: [[4, 34, 52, 92], [46, 108, 26, 72], [62, 88, 48, 96], [92, 152, 52, 90], [130, 200, 22, 68], [146, 168, 40, 96], [186, 234, 46, 86], [220, 256, 66, 96]],
    // дуги, как кольца Сатурна: разной ширины и длины, ни одна не замыкается
    saturn: [[-72, 26, 92.5, 96], [50, 128, 92.5, 96], [46, 236, 85, 90], [52, 118, 79, 83], [130, 252, 79, 83], [48, 204, 61, 76], [72, 246, 56, 59], [46, 166, 43, 53], [104, 250, 38.5, 40.5], [116, 212, 27, 35]],
    // тонкие и длинные
    rays: [[3, 4.4, 40, 96], [9, 12, 62, 92], [17, 18, 30, 96], [23, 27, 54, 84], [46, 47.4, 24, 96], [52, 56, 44, 90], [61, 62, 30, 80], [67, 70, 22, 96], [76, 77, 50, 96], [82, 87, 34, 74], [93, 94.2, 20, 96], [100, 103, 56, 94], [109, 110, 28, 88], [115, 119, 40, 96], [125, 126.4, 20, 78], [132, 133, 46, 96], [139, 143, 26, 86], [150, 151.2, 36, 96], [157, 160, 60, 96], [166, 167, 20, 90], [173, 178, 38, 80], [185, 186.4, 24, 96], [192, 195, 52, 92], [202, 203, 30, 96], [209, 213, 24, 72], [220, 221.2, 44, 96], [228, 231, 32, 88], [239, 240.2, 26, 96], [247, 250, 56, 94]],
    // всё вместе
    mix: [[-72, 28, 92.5, 96], [6, 8, 34, 88], [14, 15, 48, 88], [21, 27, 58, 82], [48, 100, 28, 70], [70, 148, 52, 78], [84, 85.2, 22, 96], [92, 93, 22, 96], [106, 226, 86, 90], [112, 113.2, 20, 96], [126, 184, 24, 60], [160, 236, 64, 82], [154, 155, 20, 96], [192, 193.2, 24, 96], [200, 202, 24, 96], [122, 206, 93, 96], [212, 250, 40, 48], [241, 242.2, 30, 96]]
  };
  // объём: четыре слоя, сверху вниз
  const LAYERS = [
    [[4, 5.2, 34, 96], [12, 14, 50, 92], [22, 23, 40, 96], [50, 51.4, 22, 96], [60, 64, 42, 88], [78, 79, 22, 96], [96, 98, 30, 92], [120, 121.2, 20, 96], [142, 145, 36, 90], [168, 169, 22, 96], [190, 193, 40, 94], [214, 215.2, 24, 96], [236, 239, 48, 92]],
    [[48, 106, 30, 74], [122, 168, 44, 92], [184, 236, 26, 68]],
    [[-72, 28, 92.5, 96], [46, 236, 84, 89], [60, 200, 58, 74], [90, 250, 50, 53], [104, 220, 28, 38]],
    [[2, 34, 40, 88], [66, 148, 22, 80], [156, 214, 48, 96]]
  ];
  // пересечение двух кольцевых секторов — тоже кольцевой сектор
  const cross = (a, b) => { const c = [Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3])]; return c[1] > c[0] && c[3] > c[2] ? c : null; };
  const crosses = D => { const two = [], three = []; D.forEach((a, i) => D.forEach((b, j) => { if (j <= i) return; const c = cross(a, b); if (!c) return; two.push(c); D.forEach((d, k) => { if (k <= j) return; const t = cross(c, d); if (t) three.push(t); }); })); return [two, three]; };
  const BEAM = 38;
  const GREYS = ['#dbdbdb', '#929292', '#b6b6b6', '#6d6d6d', '#b6b6b6', '#494949', '#929292', '#242424'];
  const holeR = d => 100 * (d || 15) / 124;
  const dataPath = D => D.map(([a0, a1, r0, r1]) => sector(r0, r1, a0, a1)).join('');

  function qrPath(size) {
    const M = NAS_QR.m, s = size / M.length; let d = '';
    M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') { let n = 1; while (row[i + n] === '1') n++; d += `M${(i * s).toFixed(3)},${(j * s).toFixed(3)}h${(n * s).toFixed(3)}v${(s * 1.02).toFixed(3)}h-${(n * s).toFixed(3)}z`; i += n - 1; } });
    return d;
  }
  const dot = (x, y, r) => `M${(x - r).toFixed(3)},${y.toFixed(3)}a${r.toFixed(3)},${r.toFixed(3)} 0 1 0 ${(2 * r).toFixed(3)},0a${r.toFixed(3)},${r.toFixed(3)} 0 1 0 ${(-2 * r).toFixed(3)},0z`;
  /* круглый QR: внутри обычный код, точки вокруг — украшение. Центр 0,0, m — размер модуля, R — радиус круга, gap — тихая зона в модулях, hole — отверстие */
  function roundQR(M, m, R, gap, hole) {
    const N = M.length, h = N / 2; let d = '', x = 5; const rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
    const inF = (i, j) => (i < 7 && j < 7) || (i >= N - 7 && j < 7) || (i < 7 && j >= N - 7);
    const K = Math.ceil(R / m) + 1;
    for (let j = -K; j < N + K; j++) for (let i = -K; i < N + K; i++) {
      const cx = (i + .5 - h) * m, cy = (j + .5 - h) * m, r = Math.hypot(cx, cy), on = i >= 0 && j >= 0 && i < N && j < N;
      if (r > R - m * .5 || (hole && r < hole + m * .9)) continue;
      if (on) { if (!inF(i, j) && M[j][i] === '1') d += dot(cx, cy, m * .47); }
      else if ((i < -gap || j < -gap || i >= N + gap || j >= N + gap) && rnd() > .5) d += dot(cx, cy, m * .47);
    }
    for (const [a, b] of [[0, 0], [N - 7, 0], [0, N - 7]]) { const cx = (a + 3.5 - h) * m, cy = (b + 3.5 - h) * m; for (const k of [3.5, 2.5, 1.5]) d += `M${f2(cx - k * m)},${f2(cy - k * m)}h${f2(2 * k * m)}v${f2(2 * k * m)}h${f2(-2 * k * m)}z`; }   // метки только квадратные: с круглыми декодер код не находит
    return d;   // fill-rule: evenodd
  }
  /* свой круговой код: 24 бита номера + CRC-16, пять колец по 8 ячеек в четверти, рисунок повторён 4 раза —
     поэтому он центрально симметричен и читается под любым углом. Нужен свой считыватель. */
  // байты перед отрисовкой складываются с маской, чтобы рисунок не был пустым
  const crc16 = b => { let c = 0xffff; for (const v of b) { c ^= v << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c; };
  function radialBits(id) { const b = [id >> 16 & 255, id >> 8 & 255, id & 255], c = crc16(b); return [...b, c >> 8, c & 255].map((v, i) => (v ^ [0xb5, 0x6a, 0xd3, 0x4d, 0x96][i]).toString(2).padStart(8, '0')).join(''); }
  function radialCode(svg, id, r0, step, w, color) {
    const bits = radialBits(id), A = 360 / 32;
    for (let k = 0; k < 5; k++) {
      const r = r0 + k * step, row = bits.slice(k * 8, k * 8 + 8).repeat(4), cap = w / 2 / r * 180 / Math.PI;
      if (!row.includes('0')) { el('circle', { r, fill: 'none', stroke: color, 'stroke-width': w }, svg); continue; }
      const st = row.indexOf('0');
      for (let i = 0; i < 32; i++) { const q = (st + i) % 32; if (row[q] !== '1') continue; let n = 1; while (i + n < 32 && row[(q + n) % 32] === '1') n++;
        const [x0, y0] = pt(r, q * A + cap + .8), [x1, y1] = pt(r, (q + n) * A - cap - .8);
        el('path', { d: `M${f2(x0)},${f2(y0)}A${r},${r} 0 ${n * A > 180 ? 1 : 0} 1 ${f2(x1)},${f2(y1)}`, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }, svg); i += n - 1; }
    }
  }
  function code(svg) {
    const kind = svg.dataset.code; svg.setAttribute('viewBox', '-104 -104 208 208');
    if (kind === 'round') { const M = NAS_QR.m, m = 200 / (M.length * Math.SQRT2 + 5); el('path', { d: roundQR(M, m, 100, 2, 0), 'fill-rule': 'evenodd', fill: '#0b0b0c' }, svg); }
    if (kind === 'disc') {
      const M = NAS_QR.h, H = holeR(15), m = 128 / M.length;
      el('path', { d: `M100,0A100,100 0 1 0 -100,0A100,100 0 1 0 100,0Z` + dot(0, 0, H), 'fill-rule': 'evenodd', fill: '#fff', stroke: '#b6b6b6', 'stroke-width': .7 }, svg);
      el('path', { d: roundQR(M, m, 96, 2, H), 'fill-rule': 'evenodd', fill: '#0b0b0c' }, svg);
    }
    if (kind === 'radial') { radialCode(svg, 1, 40, 13, 7.5, '#f1f0ec'); const u = el('use', { href: '#mFocus', x: -17, y: -17, width: 34, height: 34 }, svg); u.style.color = '#f1f0ec'; }
  }

  let uid = 0;
  function face(svg, mode, hole, variant, D, bare) {
    D = D || VARS[variant || 'base'];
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
      const cp = el('clipPath', { id: id + 'd' }, defs); el('path', { d: dataPath(D) }, cp);
      const g = el('g', { 'clip-path': `url(#${id}d)` }, svg);
      if (window.NasGlass) el('image', { href: NasGlass.tex('vivid'), x: -104, y: -104, width: 208, height: 208, preserveAspectRatio: 'none', opacity: .28 }, g);
      el('rect', { x: -104, y: -104, width: 208, height: 208, fill: 'rgba(255,255,255,.05)' }, g);
      for (let r = H + 3; r < 100; r += 1.5) el('circle', { r: f2(r), fill: 'none', stroke: 'rgba(255,255,255,.11)', 'stroke-width': .28 }, g); // слои записи
      for (const c of crosses(D)[0]) el('path', { d: sector(c[2], c[3], c[0], c[1]), fill: 'rgba(255,255,255,.13)' }, svg);
    } else {
      const [two, three] = crosses(D), put = (L, c) => L.forEach(([a0, a1, r0, r1]) => el('path', { d: sector(r0, r1, a0, a1), fill: c }, svg));
      if (two.length) { put(D, '#dbdbdb'); put(two, '#929292'); put(three, '#494949'); }   // нахлёст темнее, но в тех же 8 серых
      else D.forEach(([a0, a1, r0, r1], i) => el('path', { d: sector(r0, r1, a0, a1), fill: GREYS[(variant === 'rays' ? i * 3 + 3 : i) % GREYS.length] }, svg));
    }
    if (!bare) engrave();
    function engrave() {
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
    const u = el('use', { href: '#' + (svg.dataset.mark || 'mFocus'), x: -66, y: -61.4, width: 10.5, height: 10.5 }, gg); u.style.color = ink;
    const T = (x, y, s, w, t, c, fam) => el('text', { x, y, 'font-size': s, 'font-weight': w, 'font-family': fam || 'Inter Tight', 'letter-spacing': fam ? .1 : -s * .035, fill: c }, gg, t);
    T(-53, -52.6, 9, 500, 'nasteklo', ink);
    T(-66, -38.5, 6.3, 500, 'Вид на Нотр-Дам', ink);
    T(-66, -31, 6.3, 500, 'и остров Сите', ink);
    T(-66, -24.6, 3.4, 400, 'К. КУЗНЕЦОВ · 1926', ink2, 'IBM Plex Mono');
    const im = el('image', { href: 'img/portrait-8.png', x: -66, y: -19.5, width: 19, height: 19 }, gg);
    if (glass) im.style.mixBlendMode = 'screen';
    el('path', { d: qrPath(19), fill: ink, transform: 'translate(-43.5 -19.5)' }, gg);
    T(-66, 5.6, 3, 400, '№ 001 · 2027', ink2, 'IBM Plex Mono');
    }
    // фаска на отверстии и полированная кромка — одна тонкая линия, без лишних колец
    if (glass) {
      el('circle', { r: H, fill: 'none', stroke: 'rgba(255,255,255,.5)', 'stroke-width': .5 }, svg);
      el('circle', { r: 99.6, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': .6 }, svg);
    }
  }

  const maskURL = D => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-104 -104 208 208'>${D.map(d => `<path fill='#fff' fill-opacity='.72' d='${dataPath([d])}'/>`).join('')}</svg>`)}")`;

  /* диск «в жизни» на чёрном */
  function scene(sc) {
    const hole = parseFloat(sc.dataset.hole || '15');
    const p = document.createElement('div'); p.className = 'p3d';
    const holePct = (50 * hole / 124).toFixed(2) + '%';
    p.style.setProperty('--hole', holePct);
    for (let k = 9; k >= 1; k--) { const e = document.createElement('div'); e.className = 'edge' + (k === 9 ? ' bottom' : ''); e.style.transform = `translateZ(${-k * 1.7}px)`; p.appendChild(e); }
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'face'); p.appendChild(svg); face(svg, 'glass', hole);
    const st = document.createElement('div'); st.className = 'streak'; st.style.webkitMaskImage = st.style.maskImage = maskURL(DATA); p.appendChild(st);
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

  /* вариант рисунка: стекло с радугой + та же раскладка в печати */
  function flat(box) {
    const v = box.dataset.variant, D = VARS[v];
    const a = document.createElementNS(NS, 'svg'); a.setAttribute('class', 'g'); box.appendChild(a); face(a, 'glass', 15, v);
    const st = document.createElement('div'); st.className = 'streak'; st.style.webkitMaskImage = st.style.maskImage = maskURL(D); box.appendChild(st);
    const b = document.createElementNS(NS, 'svg'); b.setAttribute('class', 'p'); box.appendChild(b); face(b, 'print', 15, v);
    let px = 0; const upd = () => { const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; box.style.setProperty('--s', (200 + px * 90 + (r.top / innerHeight - .3) * 70).toFixed(1) + 'deg'); };
    box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; upd(); });
    addEventListener('scroll', upd, { passive: true }); upd(); box.style.setProperty('--s', '200deg');
  }

  /* объём: слои записи один над другим; ползунок раздвигает 4 мм стекла */
  function volume(sc) {
    const p = document.createElement('div'); p.className = 'p3d'; sc.appendChild(p);
    const n = LAYERS.length, H = holeR(15);
    const ls = LAYERS.map((D, i) => {
      const l = document.createElement('div'); l.className = 'layer';
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'face'); l.appendChild(svg); face(svg, 'glass', 15, null, D, i > 0);
      const st = document.createElement('div'); st.className = 'streak'; st.style.webkitMaskImage = st.style.maskImage = maskURL(D); l.appendChild(st);
      return l;
    });
    ls.slice().reverse().forEach(l => p.appendChild(l));
    const inp = sc.querySelector('input'); let g = 0, rz = -14, tx = 0, ty = 0, cx = 0, cy = 0, last = performance.now(), run = false;
    sc.addEventListener('pointermove', e => { const r = sc.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; });
    sc.addEventListener('pointerleave', () => { tx = ty = 0; });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(t) {
      const dt = Math.min(64, t - last); last = t; if (!still) rz += dt * .003;
      cx += (tx - cx) * .06; cy += (ty - cy) * .06; g += (inp.value / 100 - g) * (still ? 1 : .07);
      const gap = p.offsetWidth * (4 / 124 / (n - 1) + g * .19), light = 200 + cx * 70;
      p.style.transform = `translate(-50%,-50%) rotateX(${(64 - cy * 12).toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      p.style.setProperty('--s', (light - rz).toFixed(1) + 'deg');
      ls.forEach((l, i) => { l.style.transform = `translateZ(${(((n - 1) / 2 - i) * gap).toFixed(1)}px)`; });
      if (run) requestAnimationFrame(tick);
    }
    new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !run) { run = true; last = performance.now(); requestAnimationFrame(tick); } else if (!v) run = false; }).observe(sc);
  }

  function init() {
    document.querySelectorAll('.flat[data-variant]').forEach(flat);
    document.querySelectorAll('[data-volume]').forEach(volume);
    document.querySelectorAll('svg[data-code]').forEach(code);
    document.querySelectorAll('[data-print-toggle]').forEach(b => b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; document.getElementById(b.dataset.printToggle).classList.toggle('is-print', t.dataset.m === 'print'); b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === t)); }));
    document.querySelectorAll('svg[data-face]').forEach(s => face(s, s.dataset.face, parseFloat(s.dataset.hole || '15')));
    document.querySelectorAll('[data-product3d]').forEach(scene);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
