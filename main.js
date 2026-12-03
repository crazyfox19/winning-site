// Ember & Ash — page behaviour. Everything here enhances; the page reads fully without it.
(function () {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Entrances: each part of a section rises in turn ── */
  const revealables = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('in'));
  }

  /* ── Hero: the beans in the frame roast, slowly, green to dark ── */
  const heroImgs = document.querySelectorAll('.hero-object img');
  if (!reduce && heroImgs.length > 1) {
    let i = 0;
    let timer = null;
    const step = () => {
      heroImgs[i].classList.remove('on');
      i = (i + 1) % heroImgs.length;
      heroImgs[i].classList.add('on');
    };
    const start = () => { if (!timer) timer = setInterval(step, 5600); };
    const stop = () => { clearInterval(timer); timer = null; };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    start();
  }

  /* ── The coffees: the active row lights, the photograph follows ── */
  const rows = Array.from(document.querySelectorAll('.coffee'));
  const pics = document.querySelectorAll('.coffee-frame img');
  const caption = document.querySelector('.coffee-caption');
  let active = rows.find((r) => r.classList.contains('is-active')) || rows[0];

  function activate(row) {
    if (!row || row === active) return;
    active.classList.remove('is-active');
    active.querySelector('button').setAttribute('aria-expanded', 'false');
    row.classList.add('is-active');
    row.querySelector('button').setAttribute('aria-expanded', 'true');
    const id = row.dataset.id;
    pics.forEach((p) => p.classList.toggle('on', p.dataset.for === id));
    if (caption) caption.textContent = row.dataset.caption;
    active = row;
  }
  rows.forEach((row) => {
    const btn = row.querySelector('button');
    btn.addEventListener('click', () => activate(row));
    btn.addEventListener('focus', () => activate(row));
    btn.addEventListener('mouseenter', () => { if (window.matchMedia('(hover: hover)').matches) activate(row); });
  });

  // As the list scrolls, the row nearest the reading line becomes active.
  const list = document.querySelector('.coffee-list');
  let ticking = false;
  function onScroll() {
    ticking = false;
    if (!list) return;
    const box = list.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const line = innerHeight * (innerWidth <= 680 ? 0.62 : 0.45);
    const dist = (r) => Math.abs(r.querySelector('button').getBoundingClientRect().top + 28 - line);
    let best = active;
    rows.forEach((r) => { if (dist(r) < dist(best)) best = r; });
    if (best !== active && dist(best) < dist(active) - 40) activate(best);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ── The dial: stop the roast yourself ── */
  // Bean-probe temperature through a typical roast on our drum (seconds, °C).
  const curve = [[0, 200], [75, 95], [180, 120], [300, 150], [420, 172], [540, 196], [600, 203], [660, 209], [720, 214], [780, 219], [840, 224], [900, 228], [960, 232]];
  // Bean colour through the same roast; at the very end it greys into ash.
  const colours = [[0, '#8e9868'], [240, '#a3a165'], [330, '#c7ae66'], [420, '#b07c40'], [540, '#8b5629'], [600, '#764622'], [660, '#5f3719'], [760, '#432714'], [870, '#26160c'], [920, '#1b120c'], [960, '#5f5b56']];
  const stages = [
    [0, 'Drying. The beans smell of cut grass and hay. Nothing here is coffee yet.'],
    [300, 'Yellowing. Bread crust and toasted rice. Dropped now it would taste of cereal and sour lemon.'],
    [420, 'Browning. Caramel is forming, but it is still thin and sour. We never stop before the crack.'],
    [540, 'First crack. Bright, floral and tea-like. Our lightest coffees drop here.'],
    [600, 'Medium. Sweet and round; the fruit holds and chocolate begins.'],
    [670, 'Medium-dark. Heavier and bittersweet, with molasses. This is espresso country.'],
    [760, 'Dark. Oil comes to the surface and the roast drowns out the farm. We don’t sell this.'],
    [860, 'Second crack and beyond. Smoke, bitterness and charcoal.'],
    [925, 'Ash. This is where our name ends. Nobody should drink it.'],
  ];
  const coffees = [
    ['Kochere', 590], ['Harmattan', 600], ['Nyeri', 610], ['Mambilla Plateau', 630],
    ['Huye', 640], ['Boyo', 680], ['Danfo espresso', 745],
  ];

  const lerp = (a, b, t) => a + (b - a) * t;
  function sample(points, x) {
    for (let i = 1; i < points.length; i++) {
      if (x <= points[i][0]) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        return lerp(y0, y1, (x - x0) / (x1 - x0));
      }
    }
    return points[points.length - 1][1];
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function colourAt(x) {
    for (let i = 1; i < colours.length; i++) {
      if (x <= colours[i][0]) {
        const t = (x - colours[i - 1][0]) / (colours[i][0] - colours[i - 1][0]);
        const a = hex(colours[i - 1][1]);
        const b = hex(colours[i][1]);
        return a.map((v, k) => Math.round(lerp(v, b[k], t)));
      }
    }
    return hex(colours[colours.length - 1][1]);
  }
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const spoken = (s) => `${Math.floor(s / 60)} minutes ${Math.round(s % 60)} seconds`;

  const input = document.getElementById('roast');
  if (input) {
    const outTime = document.getElementById('dial-time');
    const outTemp = document.getElementById('dial-temp');
    const outStage = document.getElementById('dial-stage');
    const outMatch = document.getElementById('dial-match');
    const fill = document.querySelector('.bean-fill');
    const crease = document.querySelector('.bean-crease');
    const body = document.querySelector('.bean-body');
    const track = document.querySelector('.dial-control');

    function render() {
      const s = Number(input.value);
      const temp = Math.round(sample(curve, s));
      const rgb = colourAt(s);
      fill.setAttribute('fill', `rgb(${rgb.join(',')})`);
      crease.setAttribute('stroke', `rgb(${rgb.map((v) => Math.round(v * 0.45)).join(',')})`);
      const grow = 1 + 0.14 * Math.min(1, Math.max(0, (s - 300) / 540));
      body.style.transform = `scale(${grow.toFixed(3)})`;
      track.style.setProperty('--p', (s / Number(input.max)).toFixed(4));

      outTime.textContent = clock(s);
      outTemp.textContent = `${temp}°C`;
      let stage = stages[0][1];
      stages.forEach(([at, text]) => { if (s >= at) stage = text; });
      outStage.textContent = stage;

      let near = null;
      coffees.forEach((c) => { if (!near || Math.abs(c[1] - s) < Math.abs(near[1] - s)) near = c; });
      const gap = Math.abs(near[1] - s);
      if (gap <= 6) outMatch.textContent = `Our ${near[0]} drops here, at ${clock(near[1])}.`;
      else if (s < 540) outMatch.textContent = 'None of our coffees stop this early.';
      else if (s > 790) outMatch.textContent = 'None of ours go this far.';
      else outMatch.textContent = `Nearest: our ${near[0]}, dropped at ${clock(near[1])}.`;

      input.setAttribute('aria-valuetext', `${spoken(s)}, ${temp} degrees`);
    }
    input.addEventListener('input', render);
    render();
  }

  /* ── Footage: no autoplay for people who asked for less motion ── */
  const video = document.querySelector('.st-f3 video');
  if (video && reduce) { video.removeAttribute('autoplay'); video.pause(); video.controls = true; }
})();
