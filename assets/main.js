(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const moving = () => root.dataset.motion === 'on';
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* optional */ } };
  const emit = (name) => dispatchEvent(new Event(name));

  /* Theme and motion ---------------------------------------------------- */
  function setTheme(name) {
    root.dataset.theme = name;
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === name)));
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    emit('themechange');
  }
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    setTheme(b.dataset.pick);
    save('theme', b.dataset.pick);
  }));
  setTheme(root.dataset.theme);

  const motionBtn = $('.motion-btn');
  const syncMotion = () => motionBtn.setAttribute('aria-pressed', String(!moving()));
  motionBtn.addEventListener('click', () => {
    root.dataset.motion = moving() ? 'off' : 'on';
    save('motion', root.dataset.motion);
    syncMotion();
    emit('motionchange');
  });
  syncMotion();

  /* Navigation with a glass lens on the current section ----------------- */
  const nav = $('.nav');
  const menuBtn = $('.menu-btn');
  const links = $$('.menu nav a');
  const lens = $('.lens');
  function closeMenu() {
    nav.classList.remove('expanded');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('expanded');
    menuBtn.setAttribute('aria-expanded', String(open));
    placeLens();
  });
  links.forEach((a) => a.addEventListener('click', closeMenu));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      closeMenu();
      menuBtn.focus();
    }
  });

  let current = '';
  function placeLens() {
    const link = links.find((a) => a.hash === `#${current}`);
    links.forEach((a) => (a === link ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    lens.style.opacity = link ? 1 : 0;
    if (!link) return;
    lens.style.width = `${link.offsetWidth}px`;
    lens.style.height = `${link.offsetHeight}px`;
    lens.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
  }
  const sections = $$('main > section');
  const journey = $('.journey');
  function onScroll() {
    const mark = innerHeight * 0.4;
    let id = '';
    for (const s of sections) if (s.getBoundingClientRect().top < mark) id = s.id;
    if (innerHeight + scrollY >= root.scrollHeight - 4) id = 'contact';
    if (id === 'journey') id = 'lab';
    if (id !== current) {
      current = id;
      placeLens();
    }
    const r = journey.getBoundingClientRect();
    const progress = Math.min(Math.max((innerHeight * 0.85 - r.top) / (innerHeight * 0.5), 0), 1);
    journey.style.setProperty('--progress', progress);
    nav.classList.toggle('scrolled', scrollY > 24);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { onScroll(); placeLens(); });
  document.fonts.ready.then(() => { onScroll(); placeLens(); });

  /* Reveal on scroll and count up --------------------------------------- */
  const years = (() => {
    const start = new Date(2018, 6, 1);
    const now = new Date();
    const full = now.getFullYear() - start.getFullYear();
    return now.getMonth() < start.getMonth() ? full - 1 : full;
  })();
  $$('[data-years]').forEach((el) => { el.textContent = years; });

  function countUp(el) {
    const end = Number(el.dataset.count);
    if (!moving()) return;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min((now - t0) / 1100, 1);
      el.textContent = Math.round(end * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      $$('[data-count]', entry.target).forEach(countUp);
      revealer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => revealer.observe(el));

  /* Cursor spotlight on cards ------------------------------------------- */
  $$('.card').forEach((card) => card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - r.left}px`);
    card.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  /* Clock, year and the three scripts of my name ------------------------ */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
  const tick = () => { clock.textContent = `· ${fmt.format(new Date())} IST`; };
  tick();
  setInterval(tick, 15000);
  $('#year').textContent = new Date().getFullYear();

  const scripts = [['gu', 'મિહિર શાહ'], ['hi', 'मिहिर शाह'], ['ar', 'ميهير شاه']];
  const script = $('#script');
  let turn = 0;
  setInterval(() => {
    if (!moving() || document.hidden) return;
    turn = (turn + 1) % scripts.length;
    script.classList.add('out');
    setTimeout(() => {
      [script.lang, script.textContent] = scripts[turn];
      script.classList.remove('out');
    }, 350);
  }, 2800);

  /* Particle name ------------------------------------------------------- */
  const stage = $('.name-stage');
  const title = $('#name');
  const dust = $('#dust');
  const ctx = dust.getContext('2d');
  const PAD = 48;
  let particles = [];
  let colors = [];
  let size = 2;
  let raf = 0;
  let onScreen = true;
  const pointer = { x: -1e4, y: -1e4 };

  function buildDust(scatter) {
    cancelAnimationFrame(raf);
    raf = 0;
    stage.classList.remove('dusted');
    if (!moving()) return;
    const box = stage.getBoundingClientRect();
    const w = Math.ceil(box.width + PAD * 2);
    const h = Math.ceil(box.height + PAD * 2);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    dust.width = w * dpr;
    dust.height = h * dpr;
    dust.style.width = `${w}px`;
    dust.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    const m = mask.getContext('2d', { willReadFrequently: true });
    const style = getComputedStyle(title);
    m.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in m) m.letterSpacing = style.letterSpacing;
    const metrics = m.measureText('MIHIR');
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    for (const span of $$('span', title)) {
      const r = span.getBoundingClientRect();
      const baseline = r.top - box.top + PAD + (r.height + ascent - descent) / 2;
      m.fillText(span.textContent.toUpperCase(), r.left - box.left + PAD, baseline, r.width);
    }

    const gap = Math.max(2, Math.round(parseFloat(style.fontSize) / 80));
    size = gap * 0.84;
    const data = m.getImageData(0, 0, w, h).data;
    const css = getComputedStyle(root);
    colors = [css.getPropertyValue('--ink').trim(), css.getPropertyValue('--accent').trim()];
    particles = [];
    for (let y = 0; y < h; y += gap) {
      for (let x = 0; x < w; x += gap) {
        if (data[(y * w + x) * 4 + 3] < 130) continue;
        const accent = Math.random() < 0.05 + (x / w) ** 3 * 0.6 ? 1 : 0;
        particles.push({
          x: scatter ? Math.random() * w : x,
          y: scatter ? Math.random() * h : y,
          tx: x, ty: y, vx: 0, vy: 0, c: accent,
        });
      }
    }
    particles.sort((a, b) => a.c - b.c);
    stage.classList.add('dusted');
    wake();
  }

  function animateDust() {
    raf = 0;
    ctx.clearRect(0, 0, dust.width, dust.height);
    let energy = 0;
    let color = -1;
    for (const p of particles) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 8100) {
        const d = Math.sqrt(d2) || 1;
        const push = ((90 - d) / 90) * 4;
        p.vx += (dx / d) * push;
        p.vy += (dy / d) * push;
      }
      p.vx = (p.vx + (p.tx - p.x) * 0.035) * 0.84;
      p.vy = (p.vy + (p.ty - p.y) * 0.035) * 0.84;
      p.x += p.vx;
      p.y += p.vy;
      energy = Math.max(energy, Math.abs(p.vx) + Math.abs(p.vy));
      if (p.c !== color) {
        color = p.c;
        ctx.fillStyle = colors[color];
      }
      ctx.fillRect(p.x, p.y, size, size);
    }
    if (energy > 0.05 && onScreen) raf = requestAnimationFrame(animateDust);
  }
  function wake() {
    if (!raf && moving() && onScreen) raf = requestAnimationFrame(animateDust);
  }

  stage.addEventListener('pointermove', (e) => {
    const r = dust.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    wake();
  });
  const release = () => { pointer.x = pointer.y = -1e4; wake(); };
  stage.addEventListener('pointerleave', release);
  stage.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') release(); });
  stage.addEventListener('pointerdown', () => {
    for (const p of particles) {
      p.vx += (Math.random() - 0.5) * 36;
      p.vy += (Math.random() - 0.5) * 36;
    }
    wake();
  });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  }).observe(stage);

  document.fonts.ready.then(() => buildDust(true));
  let width = innerWidth;
  let timer;
  addEventListener('resize', () => {
    if (innerWidth === width) return; // mobile toolbars only change the height
    width = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(() => buildDust(false), 200);
  });
  addEventListener('themechange', () => { if (particles.length) buildDust(false); });
  addEventListener('motionchange', () => buildDust(false));

  /* Flashlight ---------------------------------------------------------- */
  const beyond = $('.beyond');
  const torch = $('.torch');
  const lights = $('.lights');
  let lit = !moving() || matchMedia('(pointer: coarse)').matches;
  function setLights(on) {
    lit = on;
    beyond.classList.toggle('lit', on);
    lights.textContent = on ? 'Flashlight mode' : 'Lights on';
  }
  lights.addEventListener('click', () => setLights(!lit));
  const aim = (e) => {
    const r = beyond.getBoundingClientRect();
    torch.style.setProperty('--x', `${e.clientX - r.left}px`);
    torch.style.setProperty('--y', `${e.clientY - r.top}px`);
  };
  beyond.addEventListener('pointermove', aim);
  beyond.addEventListener('pointerdown', aim);
  beyond.addEventListener('focusin', (e) => { if (e.target !== lights) setLights(true); });
  addEventListener('motionchange', () => { if (!moving()) setLights(true); });
  setLights(lit);

  /* Case studies -------------------------------------------------------- */
  const dialog = $('#case');
  $$('.case').forEach((card) => {
    const button = $('.open', card);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', `Read case study: ${$('h3', card).textContent}`);
    button.addEventListener('click', () => {
      $('#case-label').textContent = $('.label', card).textContent;
      $('#case-title').textContent = $('h3', card).textContent;
      $('#case-body').replaceChildren($('template', card).content.cloneNode(true));
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  $$('[data-filter]').forEach((button) => button.addEventListener('click', () => {
    const tag = button.dataset.filter;
    $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    $$('.case').forEach((card) => {
      card.hidden = tag !== 'all' && !card.dataset.tags.split(' ').includes(tag);
      card.classList.add('in');
    });
    emit('resize');
  }));

  /* Copy email ---------------------------------------------------------- */
  const toast = $('.toast');
  $('#copy').addEventListener('click', async () => {
    const email = 'mihirvilasshah@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      toast.textContent = 'Email copied.';
    } catch {
      toast.textContent = `Copy this: ${email}`;
    }
    setTimeout(() => { toast.textContent = ''; }, 4000);
  });

  /* Fresh data from GitHub; the page is complete without it ------------- */
  fetch('https://api.github.com/users/mihirvilasshah/repos?per_page=100')
    .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
    .then((repos) => {
      $('#repo-count').textContent = `${repos.length} public repositories and counting.`;
      const month = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });
      for (const card of $$('[data-repo]')) {
        const repo = repos.find((r) => r.name === card.dataset.repo);
        if (repo) $('.updated', card).textContent = `Updated ${month.format(new Date(repo.pushed_at))}`;
      }
    })
    .catch(() => { /* rate limited or offline */ });
})();
