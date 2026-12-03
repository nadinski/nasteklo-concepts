/* nasteklo — общий движок концептов: диски с секторами, радужная текстура,
   вращение от прокрутки, стеклянная линза с преломлением.
   Разметка: <div class="disc" data-disc='{"sectors":[...]}' data-spin="0.08"></div> */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const theme = window.DISC_THEME || {};
  let uid = 0;

  /* ---------- радужная текстура (как запись на настоящем диске) ---------- */
  function iriTexture(style) {
    const S = 640, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const sat = style === 'pale' ? 55 : style === 'cool' ? 70 : 78;
    const light = style === 'pale' ? 82 : style === 'cool' ? 62 : 64;
    if (g.createConicGradient) {
      const cg = g.createConicGradient(-Math.PI / 2, S / 2, S / 2);
      const hues = style === 'cool' ? [200, 230, 260, 290, 250, 190, 160, 200] : [0, 40, 70, 130, 190, 240, 290, 330, 360];
      hues.forEach((h, i) => cg.addColorStop(i / (hues.length - 1), `hsl(${h} ${sat}% ${light}%)`));
      g.fillStyle = cg;
    } else g.fillStyle = `hsl(220 ${sat}% ${light}%)`;
    g.fillRect(0, 0, S, S);
    // «паутина» тонких радужных нитей, как на фотографиях дисков
    g.globalCompositeOperation = style === 'pale' ? 'multiply' : 'screen';
    for (let i = 0; i < 260; i++) {
      const h = Math.random() * 360;
      g.strokeStyle = `hsla(${h} 100% ${style === 'pale' ? 70 : 60}% / ${style === 'pale' ? 0.18 : 0.22})`;
      g.lineWidth = Math.random() * 1.4 + 0.3;
      const a = Math.random() * Math.PI * 2, r = S * 0.12;
      g.beginPath();
      g.moveTo(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r);
      const a2 = a + (Math.random() - 0.5) * 0.9;
      g.bezierCurveTo(
        S / 2 + Math.cos(a + 0.3) * S * 0.3, S / 2 + Math.sin(a + 0.3) * S * 0.3,
        S / 2 + Math.cos(a2 - 0.2) * S * 0.4, S / 2 + Math.sin(a2 - 0.2) * S * 0.4,
        S / 2 + Math.cos(a2) * S * 0.52, S / 2 + Math.sin(a2) * S * 0.52);
      g.stroke();
    }
    // радиальный свет: центр темнее/светлее
    g.globalCompositeOperation = 'source-over';
    const rg = g.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5);
    rg.addColorStop(0, style === 'pale' ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.35)');
    rg.addColorStop(0.6, 'rgba(255,255,255,0)');
    rg.addColorStop(1, style === 'pale' ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.12)');
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
    return c.toDataURL('image/jpeg', 0.86);
  }
  const textures = {};
  const tex = s => textures[s] || (textures[s] = iriTexture(s));

  /* ---------- геометрия ---------- */
  const rad = a => (a - 90) * Math.PI / 180; // 0° = верх, по часовой
  const pt = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  function sectorPath(r0, r1, a0, a1) {
    const large = (a1 - a0) % 360 > 180 ? 1 : 0;
    if (a1 - a0 >= 359.9) { // полное кольцо
      return `M${r1},0A${r1},${r1} 0 1 1 ${-r1},0A${r1},${r1} 0 1 1 ${r1},0Z` +
        (r0 > 0 ? `M${r0},0A${r0},${r0} 0 1 0 ${-r0},0A${r0},${r0} 0 1 0 ${r0},0Z` : '');
    }
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  }
  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function dotsPattern(defs, id, color, seed) {
    const p = el('pattern', { id, width: 24, height: 24, patternUnits: 'userSpaceOnUse' }, defs);
    let s = seed || 7;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++)
      if (rnd() > 0.5) el('rect', { x: x * 3, y: y * 3, width: 2.4, height: 2.4, fill: color }, p);
    return `url(#${id})`;
  }

  /* ---------- сборка диска ---------- */
  function build(host) {
    const o = Object.assign({
      hub: 30, hole: 11, rim: 97, inner: 33, stroke: theme.stroke || 'currentColor',
      strokeW: 0.5, hubFill: theme.hubFill || 'none', texture: theme.texture || 'pale',
      glass: theme.glass || 'none', sectors: [], rings: 0, ticks: false
    }, JSON.parse(host.dataset.disc || '{}'));
    const id = 'd' + (++uid);
    const svg = el('svg', { viewBox: '-101 -101 202 202', class: 'disc-svg', 'aria-hidden': 'true' });
    const defs = el('defs', {}, svg);
    const rot = el('g', { class: 'rot' }, svg);

    // стекло — сама пластина
    el('circle', { r: 100, fill: o.glass, stroke: o.stroke, 'stroke-width': o.strokeW }, rot);
    if (o.rimInner) el('circle', { r: o.rim, fill: 'none', stroke: o.stroke, 'stroke-width': o.strokeW * 0.6 }, rot);

    const upright = [];
    o.sectors.forEach((s, i) => {
      const r0 = s.r0 ?? o.inner, r1 = s.r1 ?? o.rim;
      const d = sectorPath(r0, r1, s.a0, s.a1);
      const cid = `${id}c${i}`;
      el('path', { d }, el('clipPath', { id: cid }, defs));
      const g = el('g', { 'clip-path': `url(#${cid})` }, rot);
      if (s.type === 'iri') {
        el('image', { href: tex(s.texture || o.texture), x: -100, y: -100, width: 200, height: 200, preserveAspectRatio: 'none', opacity: s.opacity ?? 1 }, g);
      } else if (s.type === 'img') {
        // картинка всегда стоит вертикально, сектор вращается вокруг неё
        const im = el('image', { href: s.src, x: -100, y: -100, width: 200, height: 200, preserveAspectRatio: 'xMidYMid slice' }, g);
        if (s.filter) im.setAttribute('style', `filter:${s.filter}`);
        upright.push(im);
      } else if (s.type === 'dots') {
        el('path', { d, fill: dotsPattern(defs, cid + 'p', s.color || o.stroke, i * 13 + 5) }, g);
      } else if (s.type === 'fill') {
        el('path', { d, fill: s.color }, g);
      } else if (s.type === 'lines') {
        for (let r = r0 + 2; r < r1; r += s.step || 2.2)
          el('circle', { r, fill: 'none', stroke: s.color || o.stroke, 'stroke-width': 0.25, opacity: 0.7 }, g);
      }
      if (s.edge !== false) el('path', { d, fill: 'none', stroke: s.edgeColor || o.stroke, 'stroke-width': o.strokeW }, rot);
    });
    for (let k = 0; k < o.rings; k++)
      el('circle', { r: o.inner + (o.rim - o.inner) * (k + 1) / (o.rings + 1), fill: 'none', stroke: o.stroke, 'stroke-width': 0.2, opacity: 0.6 }, rot);
    if (o.ticks) for (let a = 0; a < 360; a += 6)
      el('line', { x1: pt(98.5, a)[0], y1: pt(98.5, a)[1], x2: pt(a % 30 ? 100 : 102, a)[0], y2: pt(a % 30 ? 100 : 102, a)[1], stroke: o.stroke, 'stroke-width': 0.35 }, rot);

    // ступица и отверстие
    el('circle', { r: o.hub, fill: o.hubFill, stroke: o.stroke, 'stroke-width': o.strokeW }, rot);
    el('circle', { r: o.hole, fill: theme.holeFill || 'none', stroke: o.holeStroke || o.stroke, 'stroke-width': o.strokeW * 1.6 }, rot);
    if (o.mark) { // метка-ориентир на ступице: видно, что диск вращается
      el('circle', { cx: 0, cy: -(o.hole + (o.hub - o.hole) / 2), r: 1.6, fill: o.markColor || o.stroke }, rot);
    }
    host.appendChild(svg);
    host._rot = rot; host._upright = upright;
    host._spin = parseFloat(host.dataset.spin || '0.06');
    host._idle = parseFloat(host.dataset.idle || '2');
    host._base = parseFloat(host.dataset.angle || '0');
    host._drift = parseFloat(host.dataset.drift || '0');
  }

  /* ---------- анимация: диски крутятся и плывут при прокрутке ---------- */
  const discs = [];
  function init() {
    document.querySelectorAll('.disc[data-disc]').forEach(h => { build(h); discs.push(h); });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = performance.now();
    function frame(t) {
      const y = scrollY, sec = (t - t0) / 1000;
      for (const h of discs) {
        const a = h._base + y * h._spin + (reduce ? 0 : sec * h._idle);
        h._rot.setAttribute('transform', `rotate(${a})`);
        for (const im of h._upright) im.setAttribute('transform', `rotate(${-a})`);
        if (h._drift) h.style.translate = `0 ${(-y * h._drift).toFixed(1)}px`;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // линза: следует за курсором внутри своего блока
    document.querySelectorAll('[data-lens-zone]').forEach(zone => {
      const lens = zone.querySelector('.lens');
      if (!lens) return;
      let tx = zone.clientWidth * (parseFloat(zone.dataset.lx)||0.5), ty = zone.clientHeight * (parseFloat(zone.dataset.ly)||0.4), x = tx, y = ty;
      zone.addEventListener('pointermove', e => {
        const r = zone.getBoundingClientRect();
        tx = e.clientX - r.left; ty = e.clientY - r.top;
      });
      zone.addEventListener('pointerleave', () => { tx = zone.clientWidth * (parseFloat(zone.dataset.lx)||0.5); ty = zone.clientHeight * (parseFloat(zone.dataset.ly)||0.4); });
      (function loop() {
        x += (tx - x) * 0.08; y += (ty - y) * 0.08;
        lens.style.transform = `translate(${x - lens.offsetWidth / 2}px, ${y - lens.offsetHeight / 2}px)`;
        requestAnimationFrame(loop);
      })();
    });

    // появление блоков
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(n => io.observe(n));

    // псевдо-QR / матрица данных
    document.querySelectorAll('canvas.matrix').forEach(c => {
      const n = +(c.dataset.n || 25), s = c.width / n, g = c.getContext('2d');
      g.fillStyle = c.dataset.color || '#111';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const finder = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
        if (finder) {
          const fx = x < 7 ? x : x - (n - 7), fy = y < 7 ? y : y - (n - 7);
          const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
          if (ring !== 2) g.fillRect(x * s, y * s, s, s);
        } else if (Math.random() > 0.52) g.fillRect(x * s, y * s, s * 0.92, s * 0.92);
      }
    });
  }
  window.NasDisc = { init, sectorPath, tex };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
