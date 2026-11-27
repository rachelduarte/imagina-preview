/* Hero de Imagina: el hero queda fijo (pin) y cada tramo de scroll
   cambia de escena — imagen y texto — en vez de reproducir un video. */

(() => {
  // ---------- Menú ----------
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  const wa = document.querySelector('.wa-float');

  if (!window.gsap || !window.ScrollTrigger) { // sin GSAP: escena 1 estática y WhatsApp siempre visible
    wa && wa.classList.add('is-visible');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const hero = document.querySelector('.hero');
  const imgs = gsap.utils.toArray('.hero__img');
  const scenes = gsap.utils.toArray('.scene');
  const hint = document.querySelector('.hero__hint');
  const last = scenes.length - 1;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = (s) => (reduce ? 0 : s);

  let current = 0;

  gsap.set(imgs, { autoAlpha: 0 });
  gsap.set(imgs[0], { autoAlpha: 1 });
  scenes.forEach((s, i) => gsap.set(s.querySelectorAll('[data-anim]'), { autoAlpha: i === 0 ? 1 : 0 }));

  function show(next) {
    if (next === current) return;
    const dir = next > current ? 1 : -1;
    const prev = current;
    current = next;

    // Imagen: la nueva entra con un leve zoom-out, las demás se apagan
    imgs.forEach((img, i) => {
      if (i === next) {
        gsap.fromTo(img, { autoAlpha: 0, scale: 1.08 },
          { autoAlpha: 1, scale: 1, duration: t(1.3), ease: 'power3.out', overwrite: true });
      } else {
        gsap.to(img, { autoAlpha: 0, duration: t(0.9), ease: 'power2.inOut', overwrite: true });
      }
    });

    // Texto: sale la escena anterior y entra la nueva, línea por línea
    scenes.forEach((s, i) => {
      const lines = s.querySelectorAll('[data-anim]');
      if (i === next) {
        s.classList.add('is-active');
        s.removeAttribute('aria-hidden');
        gsap.fromTo(lines, { y: 28 * dir, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: t(0.7), stagger: t(0.07), delay: t(0.4), ease: 'power3.out', overwrite: true });
      } else {
        s.setAttribute('aria-hidden', 'true');
        gsap.to(lines, {
          y: i === prev ? -20 * dir : 0, autoAlpha: 0,
          duration: t(0.35), stagger: t(0.03), ease: 'power2.in', overwrite: true,
          onComplete: () => s.classList.remove('is-active'),
        });
      }
    });
  }

  const st = ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: () => '+=' + window.innerHeight * last,   // un alto de pantalla por cambio de escena
    pin: true,
    anticipatePin: 1,
    onUpdate(self) {
      show(Math.round(self.progress * last));
      if (hint) hint.style.opacity = self.progress > 0.02 ? 0 : 1;
    },
  });


  // Imán: al soltar el scroll dentro del hero, se acomoda en la escena más cercana.
  // Propio en vez de `snap` de ScrollTrigger, que devolvía al usuario al hero
  // cuando ya había bajado a la sección siguiente.
  if (!reduce) {
    const pos = { y: 0 };
    let snapping = null;
    ScrollTrigger.addEventListener('scrollEnd', () => {
      const y = window.scrollY;
      if (snapping || y <= st.start + 1 || y >= st.end - 1) return;
      const step = (st.end - st.start) / last;
      const target = st.start + Math.round((y - st.start) / step) * step;
      if (Math.abs(target - y) < 2) return;
      pos.y = y;
      snapping = gsap.to(pos, {
        y: target, duration: 0.5, ease: 'power2.inOut',
        onUpdate: () => window.scrollTo(0, pos.y),
        onComplete: () => { snapping = null; },
      });
    });
    // Si el usuario vuelve a tocar la pantalla, el imán se suelta
    ['wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => {
      if (snapping) { snapping.kill(); snapping = null; }
    }, { passive: true }));
  }

  // WhatsApp flotante: aparece recién cuando terminan las 3 escenas del hero
  if (wa) {
    ScrollTrigger.create({
      start: () => st.end - 1,
      end: 'max',
      onToggle: (self) => wa.classList.toggle('is-visible', self.isActive),
    });
  }

  // Bloques: entran con un leve fade-up al aparecer en pantalla
  if (!reduce) {
    gsap.set('[data-reveal]', { autoAlpha: 0, y: 32 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }),
    });
  }
})();
