/* ═══════════════════════════════════════════════════════════════════════════
   MODO PSICODÉLICO · v2.0
   Inserta el botón inferior, el fondo animado (plasma en canvas) y la
   animación de entrada de las secciones. La preferencia se guarda en
   localStorage ('psy' = '1') y se mantiene al cambiar de página.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LABELS = {
    es: { on: 'Modo psicodélico', off: 'Volver al modo clásico' },
    en: { on: 'Psychedelic mode', off: 'Back to classic mode' },
  };

  /* ── Fuente (solo se carga al activar el modo) ─────────────────────────── */
  function loadFont() {
    if (document.getElementById('psy-font')) return;
    const link = document.createElement('link');
    link.id = 'psy-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  /* ── Elementos ─────────────────────────────────────────────────────────── */
  const canvas = document.createElement('canvas');
  canvas.id = 'psy-bg';
  canvas.setAttribute('aria-hidden', 'true');
  const veil = document.createElement('div');
  veil.id = 'psy-veil';
  veil.setAttribute('aria-hidden', 'true');

  const button = document.createElement('button');
  button.id = 'psy-toggle';
  button.type = 'button';
  button.innerHTML = '<span class="psy-dot" aria-hidden="true"></span><span class="psy-label"></span>';

  document.body.prepend(veil);
  document.body.prepend(canvas);
  document.body.appendChild(button);

  function updateLabel() {
    const lang = root.lang === 'es' ? 'es' : 'en';
    const on = root.classList.contains('psy');
    button.querySelector('.psy-label').textContent = on ? LABELS[lang].off : LABELS[lang].on;
    button.setAttribute('aria-pressed', String(on));
  }
  // El selector EN/ES de cada página cambia <html lang>: seguimos ese cambio.
  new MutationObserver(updateLabel).observe(root, { attributes: true, attributeFilter: ['lang'] });

  /* ── Fondo: plasma a baja resolución, suavizado por CSS ────────────────── */
  const ctx = canvas.getContext('2d');
  const SCALE = 10;                 // 1 píxel del canvas = 10 px de pantalla
  let W = 0, H = 0, image = null, rafId = null, lastFrame = 0;
  let mx = 0.5, my = 0.4, tx = 0.5, ty = 0.4;   // posición del puntero (0–1)

  // Paleta cíclica: magenta → violeta → azul → turquesa → amarillo → naranja
  const STOPS = [
    [255, 60, 172], [120, 75, 160], [43, 134, 197],
    [43, 255, 176], [249, 248, 113], [255, 120, 60], [255, 60, 172],
  ];
  const LUT = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = (i / 256) * (STOPS.length - 1);
    const k = Math.floor(p), f = p - k;
    for (let c = 0; c < 3; c++) {
      // 0.6: oscurece el fondo para que el texto se lea bien
      LUT[i * 3 + c] = (STOPS[k][c] + (STOPS[k + 1][c] - STOPS[k][c]) * f) * 0.6;
    }
  }

  function resize() {
    W = Math.max(32, Math.ceil(canvas.clientWidth / SCALE));
    H = Math.max(32, Math.ceil(canvas.clientHeight / SCALE));
    canvas.width = W;
    canvas.height = H;
    image = ctx.createImageData(W, H);
  }

  function draw(t) {
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;
    const data = image.data;
    const cx = mx * W, cy = my * H;
    const s = t * 0.00035;
    let i = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = x - cx, dy = y - cy;
        const v =
          Math.sin(x * 0.055 + s * 2.1) +
          Math.sin(y * 0.07 - s * 1.6) +
          Math.sin((x + y) * 0.035 + s * 1.2) +
          Math.sin(Math.sqrt(dx * dx + dy * dy) * 0.11 - s * 3);
        // v ∈ [-4, 4] → índice de la paleta, desplazado en el tiempo
        const idx = (((v + 4) * 32 + s * 60) & 255) * 3;
        data[i] = LUT[idx];
        data[i + 1] = LUT[idx + 1];
        data[i + 2] = LUT[idx + 2];
        data[i + 3] = 255;
        i += 4;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    if (t - lastFrame < 33) return;   // ~30 fps es suficiente con el desenfoque
    lastFrame = t;
    draw(t);
  }

  function startBackground() {
    resize();
    if (reduceMotion) { draw(0); return; }
    if (!rafId) rafId = requestAnimationFrame(loop);
  }
  function stopBackground() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  window.addEventListener('resize', () => { if (root.classList.contains('psy')) startBackground(); });
  window.addEventListener('pointermove', e => {
    tx = e.clientX / window.innerWidth;
    ty = e.clientY / window.innerHeight;
  }, { passive: true });

  /* ── Entrada de las secciones al hacer scroll ──────────────────────────── */
  const sections = document.querySelectorAll('main .content-section');
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('psy-in');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 })
    : null;

  function enableReveal() {
    sections.forEach(sec => {
      if (sec.classList.contains('psy-in')) return;
      sec.classList.add('psy-reveal');
      if (observer) observer.observe(sec); else sec.classList.add('psy-in');
    });
  }

  /* ── Activar / desactivar ──────────────────────────────────────────────── */
  function apply(on) {
    root.classList.toggle('psy', on);
    localStorage.setItem('psy', on ? '1' : '0');
    if (on) { loadFont(); startBackground(); enableReveal(); }
    else stopBackground();
    updateLabel();
    document.dispatchEvent(new CustomEvent('psy:change', { detail: { on } }));
  }

  button.addEventListener('click', () => {
    const next = !root.classList.contains('psy');
    if (!document.startViewTransition || reduceMotion) { apply(next); return; }

    // Círculo que se expande desde el botón
    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => apply(next));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  });

  apply(localStorage.getItem('psy') === '1');
})();
