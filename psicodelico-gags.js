/* ═══════════════════════════════════════════════════════════════════════════
   MODO PSICODÉLICO · GAGS
   Solo actúan con html.psy activo:
   1. Los títulos académicos saltan de la página y se persiguen.
   2. Estela de símbolos estadísticos detrás del cursor.
   3. Clic en el avatar «FJ»: giro y explosión de símbolos.
   4. Etiquetas de gelatina que saltan al hacer clic.
   5. Si nadie mueve el mouse, la página se queda dormida.
   6. Código Konami (↑↑↓↓←→←→BA): la página da una vuelta completa.
   7. Frase estadística en el pie de página.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isOn = () => root.classList.contains('psy');
  const lang = () => (root.lang === 'es' ? 'es' : 'en');
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  const SYMBOLS = ['σ', 'μ', 'β̂', 'Σ', '∫', 'π', 'χ²', 'ρ', 'λ', '∂', 'R²', 'p<.05', 'x̄', 'H₀', 'ε', '∞', 'ŷ', 'θ'];

  const TEXT = {
    es: {
      escaped: '¡Los títulos académicos se escaparon! Atrápalos con un clic.',
      ouch: ['¡Ay!', '¡Te tengo!', '¡Plagio!', '¡Tú la llevas!', '¡Sin p-hacking!', '¡Revisión por pares!'],
      caught: ['¡Atrapado!', 'De vuelta al CV', 'Homologado'],
      allBack: 'Títulos recuperados. Aprobado con honores.',
      tired: 'Se cansaron de correr. Todos de vuelta al CV.',
      again: 'Haz clic para liberar los títulos otra vez',
      sleepy: 'Los datos se están durmiendo… mueve el mouse.',
      awake: '¡Despertaron! Muestra activa otra vez.',
      konami: 'Resultado significativo: p < 0.001',
      avatar: ['Varianza explicada: 100 %', 'Intervalo de confianza: infinito', 'Outlier detectado: yo', 'Modelo sobreajustado a la diversión'],
      quip: 'Diseñado con un 95 % de confianza · error estándar mínimo',
    },
    en: {
      escaped: 'The academic degrees escaped! Click them to catch them.',
      ouch: ['Ouch!', 'Got you!', 'Plagiarism!', "You're it!", 'No p-hacking!', 'Peer review!'],
      caught: ['Caught!', 'Back to the CV', 'Accredited'],
      allBack: 'All degrees recovered. Graduated with honors.',
      tired: 'They got tired of running. Everyone back to the CV.',
      again: 'Click to set the degrees free again',
      sleepy: 'The data is falling asleep… move the mouse.',
      awake: 'Awake again! Active sample restored.',
      konami: 'Significant result: p < 0.001',
      avatar: ['Variance explained: 100%', 'Confidence interval: infinite', 'Outlier detected: me', 'Model overfitted to fun'],
      quip: 'Designed with 95% confidence · minimal standard error',
    },
  };
  const t = key => TEXT[lang()][key];

  /* ── Avisos (toasts) ───────────────────────────────────────────────────── */
  const toast = document.createElement('div');
  toast.id = 'psy-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  let toastTimer = null;
  function say(msg, ms = 3200) {
    if (!isOn()) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
  }

  /* Bocadillo sobre un punto de la pantalla */
  function bubble(x, y, msg) {
    const b = document.createElement('div');
    b.className = 'psy-bubble';
    b.textContent = msg;
    b.style.left = x + 'px';
    b.style.top = y + 'px';
    document.body.appendChild(b);
    b.addEventListener('animationend', () => b.remove());
  }

  /* ══ 1. PERSECUCIÓN DE TÍTULOS ════════════════════════════════════════════ */
  let runners = [];
  let chaseRaf = null, chaseTimer = null, lastT = 0;
  const TOP = 76, BOTTOM_GAP = 96;

  function releaseTitles() {
    if (!isOn() || runners.length || reduceMotion) return;
    const roles = [...document.querySelectorAll('main .job-role')]
      .filter(el => el.offsetParent !== null)
      .slice(0, 8);
    if (roles.length < 2) return;

    runners = roles.map((el, i) => {
      const r = el.getBoundingClientRect();
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'psy-runner';
      c.textContent = el.textContent.trim();
      c.style.setProperty('--hue', (i * 360 / roles.length) | 0);
      document.body.appendChild(c);
      el.classList.add('psy-gone');
      const run = {
        el, c,
        x: Math.min(Math.max(r.left, 8), innerWidth - c.offsetWidth - 8),
        y: Math.min(Math.max(r.top, TOP), innerHeight - BOTTOM_GAP),
        vx: rand(-7, 7), vy: rand(-16, -10),       // el salto inicial
        w: c.offsetWidth, h: c.offsetHeight,
        max: rand(4.2, 6.8), cooldown: 60, done: false,   // cooldown: deja que el salto inicial sea alto
      };
      c.addEventListener('click', e => { e.stopPropagation(); catchRunner(run, true); });
      return run;
    });

    say(t('escaped'), 4200);
    lastT = performance.now();
    chaseRaf = requestAnimationFrame(chaseStep);
    chaseTimer = setTimeout(() => {
      if (runners.some(r => !r.done)) { say(t('tired')); runners.forEach(r => catchRunner(r, false)); }
    }, 20000);
  }

  function chaseStep(now) {
    const dt = Math.min(2.5, (now - lastT) / 16.67);   // normalizado a 60 fps
    lastT = now;
    const active = runners.filter(r => !r.done);
    const n = active.length;
    active.forEach((r, i) => {
      const target = active[(i + 1) % n];   // persigo al siguiente…
      const hunter = active[(i - 1 + n) % n]; // …y huyo del anterior
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      let ax = 0, ay = 0;
      if (n > 1 && target !== r) {
        const dx = target.x + target.w / 2 - cx, dy = target.y + target.h / 2 - cy;
        const d = Math.hypot(dx, dy) || 1;
        ax += dx / d * 0.38; ay += dy / d * 0.38;
        // ¡Contacto!
        if (d < 46 && r.cooldown <= 0) {
          r.cooldown = 70;
          target.vx += dx / d * 14; target.vy += dy / d * 14;
          bubble(target.x + target.w / 2, target.y - 6, pick(t('ouch')));
          target.c.classList.remove('psy-hit'); void target.c.offsetWidth; target.c.classList.add('psy-hit');
        }
      }
      if (n > 2 && hunter !== r) {
        const dx = cx - (hunter.x + hunter.w / 2), dy = cy - (hunter.y + hunter.h / 2);
        const d = Math.hypot(dx, dy) || 1;
        if (d < 180) { ax += dx / d * 0.3; ay += dy / d * 0.3; }
      }
      ax += rand(-0.25, 0.25); ay += rand(-0.25, 0.25) + 0.02;   // nervios + un poco de gravedad
      r.vx = (r.vx + ax * dt) * 0.985;
      r.vy = (r.vy + ay * dt) * 0.985;
      const sp = Math.hypot(r.vx, r.vy);
      const lim = r.cooldown > 40 ? r.max * 2.4 : r.max;   // tras un golpe, corren más
      if (sp > lim) { r.vx *= lim / sp; r.vy *= lim / sp; }
      r.x += r.vx * dt; r.y += r.vy * dt;
      r.cooldown -= dt;

      // Rebote en los bordes
      const maxX = innerWidth - r.w - 6, maxY = innerHeight - r.h - BOTTOM_GAP;
      if (r.x < 6) { r.x = 6; r.vx = Math.abs(r.vx); }
      if (r.x > maxX) { r.x = maxX; r.vx = -Math.abs(r.vx); }
      if (r.y < TOP) { r.y = TOP; r.vy = Math.abs(r.vy); }
      if (r.y > maxY) { r.y = maxY; r.vy = -Math.abs(r.vy) * 0.9; }

      const tilt = Math.max(-22, Math.min(22, r.vx * 3.2));
      r.c.style.transform = `translate(${r.x}px, ${r.y}px) rotate(${tilt}deg)`;
    });
    if (n) chaseRaf = requestAnimationFrame(chaseStep);
  }

  function catchRunner(r, byClick) {
    if (r.done) return;
    r.done = true;
    r.c.disabled = true;
    if (byClick) bubble(r.x + r.w / 2, r.y - 6, pick(t('caught')));
    const home = r.el.getBoundingClientRect();
    const anim = r.c.animate(
      [
        { transform: r.c.style.transform },
        { transform: `translate(${(r.x + home.left) / 2}px, ${Math.min(r.y, home.top) - 120}px) rotate(200deg) scale(1.15)`, offset: 0.5 },
        { transform: `translate(${home.left}px, ${home.top}px) rotate(360deg)` },
      ],
      { duration: 900, easing: 'cubic-bezier(0.5, 0, 0.3, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => land(r);
    setTimeout(() => land(r), 950);   // respaldo si el navegador no avisa el final
    if (runners.every(x => x.done)) {
      cancelAnimationFrame(chaseRaf);
      clearTimeout(chaseTimer);
      if (byClick) setTimeout(() => say(t('allBack')), 900);
    }
  }

  function land(r) {
    if (!r.c.isConnected) return;   // ya aterrizó
    r.c.remove();
    r.el.classList.remove('psy-gone');
    r.el.classList.add('psy-landed');
    r.el.addEventListener('animationend', () => r.el.classList.remove('psy-landed'), { once: true });
    r.el.title = t('again');
    if (runners.every(x => !x.c.isConnected)) runners = [];
  }

  function resetChase() {
    cancelAnimationFrame(chaseRaf);
    clearTimeout(chaseTimer);
    runners.forEach(r => { r.c.remove(); r.el.classList.remove('psy-gone'); });
    runners = [];
  }

  // Disparadores: al ver la lista por primera vez, o al hacer clic en un título
  let autoReleased = false;
  const firstList = document.querySelector('main .job-list');
  if (firstList && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && isOn() && !autoReleased) {
        autoReleased = true;
        io.disconnect();
        setTimeout(releaseTitles, 1100);
      }
    }, { threshold: 0.5 });
    io.observe(firstList);
  }
  document.addEventListener('click', e => {
    if (isOn() && e.target.closest('main .job-role')) releaseTitles();
  });

  /* ══ 2. ESTELA DE SÍMBOLOS ════════════════════════════════════════════════ */
  let lastX = 0, lastY = 0, trailCount = 0;
  window.addEventListener('pointermove', e => {
    if (!isOn() || reduceMotion || e.pointerType !== 'mouse') return;
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 46 || trailCount > 24) return;
    lastX = e.clientX; lastY = e.clientY;
    const s = document.createElement('span');
    s.className = 'psy-trail';
    s.textContent = pick(SYMBOLS);
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    s.style.setProperty('--hue', (Math.random() * 360) | 0);
    s.style.setProperty('--dx', rand(-30, 30) + 'px');
    document.body.appendChild(s);
    trailCount++;
    s.addEventListener('animationend', () => { s.remove(); trailCount--; });
  }, { passive: true });

  /* ══ 3. AVATAR EXPLOSIVO ══════════════════════════════════════════════════ */
  const avatar = document.querySelector('.avatar');
  if (avatar) {
    avatar.addEventListener('click', () => {
      if (!isOn()) return;
      avatar.classList.remove('psy-spin'); void avatar.offsetWidth; avatar.classList.add('psy-spin');
      say(pick(t('avatar')));
      if (reduceMotion) return;
      const r = avatar.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let i = 0; i < 22; i++) {
        const s = document.createElement('span');
        s.className = 'psy-burst';
        s.textContent = pick(SYMBOLS);
        const ang = (i / 22) * Math.PI * 2 + rand(-0.2, 0.2), dist = rand(120, 300);
        s.style.left = cx + 'px';
        s.style.top = cy + 'px';
        s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        s.style.setProperty('--rot', rand(-360, 360) + 'deg');
        s.style.setProperty('--hue', (Math.random() * 360) | 0);
        document.body.appendChild(s);
        s.addEventListener('animationend', () => s.remove());
      }
    });
  }

  /* ══ 4. ETIQUETAS DE GELATINA ═════════════════════════════════════════════ */
  document.addEventListener('click', e => {
    const tag = isOn() && e.target.closest('.tag');
    if (!tag) return;
    tag.classList.remove('psy-boing'); void tag.offsetWidth; tag.classList.add('psy-boing');
  });

  /* ══ 5. SIESTA POR INACTIVIDAD ════════════════════════════════════════════ */
  let idleTimer = null;
  const zzz = document.createElement('div');
  zzz.id = 'psy-zzz';
  zzz.setAttribute('aria-hidden', 'true');
  zzz.innerHTML = '<span>z</span><span>z</span><span>Z</span>';
  document.body.appendChild(zzz);

  function wake() {
    if (root.classList.contains('psy-sleepy')) {
      root.classList.remove('psy-sleepy');
      say(t('awake'), 2200);
    }
    clearTimeout(idleTimer);
    if (isOn()) idleTimer = setTimeout(() => {
      if (!isOn() || runners.length) return;
      root.classList.add('psy-sleepy');
      say(t('sleepy'), 4000);
    }, 30000);
  }
  ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, wake, { passive: true }));

  /* ══ 6. CÓDIGO KONAMI ═════════════════════════════════════════════════════ */
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kPos = 0;
  window.addEventListener('keydown', e => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = key === KONAMI[kPos] ? kPos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (kPos === KONAMI.length) {
      kPos = 0;
      if (!isOn()) return;
      const main = document.querySelector('main');
      main.classList.remove('psy-roll'); void main.offsetWidth; main.classList.add('psy-roll');
      say(t('konami'));
    }
  });

  /* ══ 7. FRASE EN EL PIE ═══════════════════════════════════════════════════ */
  const footer = document.querySelector('footer');
  const quip = document.createElement('div');
  quip.className = 'psy-quip';
  if (footer) footer.appendChild(quip);
  const setQuip = () => { quip.textContent = t('quip'); };
  new MutationObserver(setQuip).observe(root, { attributes: true, attributeFilter: ['lang'] });
  setQuip();

  /* ── Encendido / apagado ───────────────────────────────────────────────── */
  function onChange(on) {
    if (on) { wake(); return; }
    resetChase();
    clearTimeout(idleTimer);
    root.classList.remove('psy-sleepy');
    toast.classList.remove('show');
  }
  document.addEventListener('psy:change', e => onChange(e.detail.on));
  onChange(isOn());

  console.log('%c¿Buscas un secreto? ↑ ↑ ↓ ↓ ← → ← → B A  (en modo psicodélico)',
    'font:600 13px sans-serif;color:#ff3cac');
})();
