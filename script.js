/* =========================================================
   LABORATÓRIO CAVALCANTI ORSI — script.js
   Módulos: util · scroll (Lenis) · nav/menu · glow/magnet
            hero · quadrantes · abas · scroll-reveal · cena 3D
   Tudo degrada com elegância: sem JS, sem WebGL ou com
   "reduzir movimento", o conteúdo continua legível.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- util ---------- */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = () => innerWidth < 860;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const root = document.documentElement;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const animate = hasGsap && !reduced;
  let lenis = null;

  $('#year') && ($('#year').textContent = new Date().getFullYear());

  if (animate) {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('anim');
  }

  /* ---------- 1. rolagem suave (Lenis) ---------- */
  function initScroll() {
    if (animate && window.Lenis) {
      lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else if (!reduced) {
      root.style.scrollBehavior = 'smooth';
    }

    // âncoras internas
    $$('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        closeMenu(true);
        if (lenis) lenis.scrollTo(target, { offset: id === '#inicio' ? 0 : -10, duration: 1.5 });
        else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', id);
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    });
  }

  /* ---------- 2. navegação, progresso e menu móvel ---------- */
  const nav = $('#nav');
  const burger = $('#burger');
  const menu = $('#menu');
  let menuOpen = false;

  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add('is-open'));
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fechar menu');
    lenis && lenis.stop();
    document.body.style.overflow = 'hidden';
    const first = $('a', menu);
    first && setTimeout(() => first.focus(), 60);
  }
  function closeMenu(instant) {
    if (!menuOpen) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menu');
    lenis && lenis.start();
    document.body.style.overflow = '';
    setTimeout(() => { if (!menuOpen) menu.hidden = true; }, instant ? 0 : 450);
  }
  burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { closeMenu(); burger.focus(); } });

  function initNav() {
    const bar = $('.progress span');
    const sections = $$('main section[id]');
    const links = $$('.nav__links a');

    const onScroll = (y, dir, progress) => {
      nav.classList.toggle('is-scrolled', y > 24);
      nav.classList.toggle('is-hidden', dir === 1 && y > 520 && !menuOpen);
      bar.style.transform = `scaleX(${progress})`;
    };

    if (animate) {
      ScrollTrigger.create({
        start: 0, end: 'max',
        onUpdate: s => onScroll(s.scroll(), s.direction, s.progress),
      });
      sections.forEach(sec => {
        ScrollTrigger.create({
          trigger: sec, start: 'top 50%', end: 'bottom 50%',
          onToggle: s => {
            if (!s.isActive) return;
            links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + sec.id));
          },
        });
      });
    } else {
      let last = 0;
      addEventListener('scroll', () => {
        const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
        onScroll(y, y > last ? 1 : -1, max > 0 ? y / max : 0);
        last = y;
      }, { passive: true });
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id));
      }), { rootMargin: '-50% 0px -50% 0px' });
      sections.forEach(s => io.observe(s));
    }
  }

  /* ---------- 3. microinterações: brilho do vidro e botões magnéticos ---------- */
  function initPointerFx() {
    if (!finePointer) return;
    document.addEventListener('pointermove', e => {
      const g = e.target.closest && e.target.closest('.glass, .glass-dark');
      if (!g) return;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', e.clientX - r.left + 'px');
      g.style.setProperty('--my', e.clientY - r.top + 'px');
    }, { passive: true });

    if (reduced) return;
    $$('[data-magnet]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', clamp((e.clientX - r.left - r.width / 2) * .22, -10, 10) + 'px');
        b.style.setProperty('--by', clamp((e.clientY - r.top - r.height / 2) * .32, -8, 8) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
  }

  /* ---------- 4. hero ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function initHero() {
    const hero = $('#inicio');
    const floats = $$('.float', hero);
    const orbs = $$('.orb', hero);

    // paralaxe por cursor (CSS translate, independente do transform do GSAP)
    if (finePointer && !reduced) {
      addEventListener('pointermove', e => {
        pointer.tx = e.clientX / innerWidth - .5;
        pointer.ty = e.clientY / innerHeight - .5;
      }, { passive: true });
      const loop = () => {
        pointer.x += (pointer.tx - pointer.x) * .06;
        pointer.y += (pointer.ty - pointer.y) * .06;
        floats.forEach(f => {
          const d = parseFloat(f.dataset.depth || .5);
          f.style.setProperty('--tx', (-pointer.x * 46 * d).toFixed(2) + 'px');
          f.style.setProperty('--ty', (-pointer.y * 36 * d).toFixed(2) + 'px');
        });
        orbs.forEach((o, i) => {
          o.style.translate = `${(pointer.x * 30 * (i + 1)).toFixed(1)}px ${(pointer.y * 22 * (i + 1)).toFixed(1)}px`;
        });
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    if (!animate) return;

    // entrada em camadas de profundidade
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .15 });
    tl.from('.hero__bg .orb', { opacity: 0, scale: .6, duration: 2.2, stagger: .15 }, 0)
      .to('.display .line > span', { y: 0, duration: 1.5, stagger: .14 }, .15)
      .to('[data-hero="up"]', { opacity: 1, y: 0, duration: 1.1, stagger: .12 }, .6)
      .fromTo(floats, { opacity: 0, y: 70, scale: .88 }, { opacity: 1, y: 0, scale: 1, duration: 1.6, stagger: .18 }, .9)
      .fromTo(scene3d.intro, { v: 0 }, { v: 1, duration: 2.4, ease: 'power3.out' }, 0);

    // saída do hero acompanhando a rolagem
    gsap.to('.hero__inner', {
      yPercent: -14, opacity: .15, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
    floats.forEach(f => {
      const d = parseFloat(f.dataset.depth || .5);
      gsap.to(f, { y: -140 * d, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    });
    gsap.to('#scene', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- 5. quadrantes ---------- */
  function initQuad() {
    const grid = $('#quadGrid');
    if (!grid) return;
    const qs = $$('.q', grid);
    let current = null;

    const set = n => {
      if (current === n) return;
      current = n;
      if (n) grid.dataset.active = n; else delete grid.dataset.active;
      qs.forEach(q => q.classList.toggle('is-active', q.dataset.q === String(n)));
    };

    qs.forEach(q => {
      q.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !isMobile()) set(q.dataset.q); });
      q.addEventListener('focus', () => set(q.dataset.q));
      q.addEventListener('click', () => set(current === q.dataset.q ? null : q.dataset.q));
      q.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(current === q.dataset.q ? null : q.dataset.q); }
      });
    });
    grid.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') set(null); });
    grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget)) set(null); });

    if (animate) {
      gsap.from(qs, {
        opacity: 0, y: 60, duration: 1.2, ease: 'expo.out', stagger: .12,
        scrollTrigger: { trigger: grid, start: 'top 80%', once: true },
      });
      gsap.from('.quad__core', {
        scale: 0, rotation: -180, duration: 1.4, ease: 'back.out(1.6)',
        scrollTrigger: { trigger: grid, start: 'top 70%', once: true },
      });
    }
  }

  /* ---------- 6. abas acessíveis (especialidades e orientações) ---------- */
  function tabs(listSel, panelSel, onChange) {
    const list = $(listSel);
    if (!list) return;
    const btns = $$('[role="tab"]', list);
    const panels = btns.map(b => $('#' + b.getAttribute('aria-controls')));

    const select = (i, focus) => {
      btns.forEach((b, k) => {
        const on = k === i;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      if (focus) btns[i].focus();
      const p = panels[i];
      if (animate) gsap.fromTo(p.children, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .8, stagger: .08, ease: 'expo.out', overwrite: true });
      onChange && onChange(i, p);
    };

    btns.forEach((b, i) => {
      b.addEventListener('click', () => select(i));
      b.addEventListener('keydown', e => {
        const n = btns.length;
        const map = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        select((map[e.key] + n) % n, true);
      });
    });
  }

  function initTabs() {
    const ghost = $('#specGhost');
    tabs('#specTabs', '.spec__panel', i => { if (ghost) ghost.textContent = String(i + 1).padStart(2, '0'); });
    tabs('#guideTabs', '.guide__panel');
  }

  /* ---------- 7. revelação e rolagem narrativa ---------- */
  function initScrollStory() {
    if (!animate) return;

    // revelação progressiva em lote
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%', once: true,
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .1, overwrite: true }),
    });

    // linha do tempo
    const tl = $('#timeline');
    if (tl) {
      ScrollTrigger.create({
        trigger: tl, start: 'top 65%', end: 'bottom 70%', scrub: true,
        onUpdate: s => tl.style.setProperty('--p', s.progress.toFixed(3)),
      });
    }

    // contador do ano
    const num = $('[data-count]');
    if (num) {
      const target = parseInt(num.dataset.count, 10);
      const o = { v: target - 69 };
      ScrollTrigger.create({
        trigger: num, start: 'top 85%', once: true,
        onEnter: () => gsap.to(o, { v: target, duration: 2.2, ease: 'power3.out', onUpdate: () => (num.textContent = Math.round(o.v)) }),
      });
      num.textContent = target - 69;
    }

    // mosaico com parallax discreto (desligado no celular)
    ScrollTrigger.matchMedia({
      '(min-width: 760px)': () => {
        $$('.m[data-speed]').forEach(el => {
          const s = parseFloat(el.dataset.speed);
          gsap.fromTo(el, { yPercent: -s }, { yPercent: s, ease: 'none', scrollTrigger: { trigger: '.mosaic', start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      },
    });

    // fundo escuro das orientações "respira" com a rolagem
    gsap.fromTo('.guide__bg span', { yPercent: -10 }, { yPercent: 14, ease: 'none', stagger: .2, scrollTrigger: { trigger: '.guide', start: 'top bottom', end: 'bottom top', scrub: true } });

    // palavra gigante do rodapé desliza
    gsap.fromTo('.footer__word', { xPercent: 6 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------- 8. cena 3D (Three.js) ---------- */
  const scene3d = { intro: { v: reduced ? 1 : 0 } };

  function initScene() {
    const canvas = $('#scene');
    if (!canvas || !window.THREE) return;
    const THREE = window.THREE;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: finePointer, powerPreference: 'high-performance' });
    } catch (err) { canvas.remove(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, finePointer ? 2 : 1.5));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 60);
    camera.position.set(0, 0, 12);

    const uFade = { value: 0 };
    const C = { g1: new THREE.Color('#438C54'), g2: new THREE.Color('#77A878'), g3: new THREE.Color('#263C32'), pale: new THREE.Color('#d9efdc') };

    // material de vidro por fresnel: translúcido, com borda luminosa e brilho especular
    const glassMat = (color, rim, op) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uColor: { value: color }, uRim: { value: rim }, uOp: { value: op }, uFade },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform vec3 uRim; uniform float uOp; uniform float uFade;
        varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN); vec3 v = normalize(vV);
          float f = pow(1.0 - max(dot(n, v), 0.0), 2.2);
          vec3 c = mix(uColor, uRim, f);
          float s = pow(max(dot(reflect(-v, n), normalize(vec3(.4,.8,.6))), 0.0), 26.0);
          c += vec3(s) * .9;
          float a = clamp(uOp * (.28 + f * 1.1) + s * .55, 0.0, 1.0) * uFade;
          gl_FragColor = vec4(c, a);
        }`,
    });

    const group = new THREE.Group();
    scene.add(group);

    // estrutura: icosaedro (12 vértices) + núcleo, ligados por "ligações" finas
    const R = 2.1;
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]];
    const verts = raw.map(v => new THREE.Vector3(...v).normalize().multiplyScalar(R));
    const radii = [.46, .34, .4, .3, .5, .32, .38, .28, .44, .34, .3, .42];
    const edge = verts[0].distanceTo(verts[1]);

    const atomGeo = new THREE.SphereGeometry(1, 48, 48);
    verts.forEach((p, i) => {
      const m = new THREE.Mesh(atomGeo, glassMat(i % 3 === 0 ? C.g1 : C.g2, C.pale, .95));
      m.position.copy(p); m.scale.setScalar(radii[i]);
      group.add(m);
    });
    const core = new THREE.Mesh(atomGeo, glassMat(C.g3, C.g2, 1));
    core.scale.setScalar(.78); group.add(core);

    const bondGeo = new THREE.CylinderGeometry(.035, .035, 1, 10, 1, true);
    const bondMat = glassMat(C.g2, C.pale, .8);
    const addBond = (a, b) => {
      const mesh = new THREE.Mesh(bondGeo, bondMat);
      const d = new THREE.Vector3().subVectors(b, a);
      mesh.position.copy(a).addScaledVector(d, .5);
      mesh.scale.set(1, d.length(), 1);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      group.add(mesh);
    };
    verts.forEach((a, i) => verts.forEach((b, j) => { if (j > i && a.distanceTo(b) < edge * 1.05) addBond(a, b); }));
    [0, 3, 4, 7, 9, 10].forEach(i => addBond(new THREE.Vector3(), verts[i]));

    // casca externa em arame e anéis orbitais com satélites
    const shell = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.5, 1)),
      new THREE.LineBasicMaterial({ color: C.g2, transparent: true, opacity: .32 })
    );
    group.add(shell);

    const rings = [];
    [[3.1, 1.1, .4], [4.1, -.5, 1.2]].forEach(([r, rx, rz], k) => {
      const ring = new THREE.Group();
      const torus = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 8, 160), new THREE.MeshBasicMaterial({ color: C.g1, transparent: true, opacity: .35 }));
      ring.add(torus);
      const sat = new THREE.Mesh(atomGeo, glassMat(C.g1, C.pale, 1));
      sat.scale.setScalar(.14 + k * .05);
      ring.add(sat);
      ring.rotation.set(rx, 0, rz);
      ring.userData = { sat, r, speed: .5 - k * .22, a: k * 2 };
      group.add(ring); rings.push(ring);
    });

    // partículas
    const N = finePointer ? 260 : 120;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = 4 + Math.random() * 4, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t) * .8, r * Math.cos(p)], i * 3);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const particles = new THREE.Points(pg, new THREE.PointsMaterial({ color: C.g1, size: .055, transparent: true, opacity: .55, sizeAttenuation: true, depthWrite: false }));
    group.add(particles);

    /* layout responsivo */
    let baseScale = 1;
    const layout = () => {
      const box = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, box.width), h = Math.max(1, box.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (camera.aspect > 1.15) { group.position.set(Math.min(4.2, camera.aspect * 1.9), -.1, 0); baseScale = 1.08; }
      else { group.position.set(0, 1.9, 0); baseScale = .78; }
    };
    layout();
    new ResizeObserver(() => { layout(); if (reduced) renderer.render(scene, camera); }).observe(canvas.parentElement);

    const apply = () => {
      const k = baseScale * (.45 + .55 * scene3d.intro.v);
      group.scale.setScalar(k);
      uFade.value = clamp(scene3d.intro.v * 1.4, 0, 1);
    };

    if (reduced) { scene3d.intro.v = 1; apply(); renderer.render(scene, camera); return; }

    /* loop — pausa quando o hero sai da tela ou a aba fica oculta */
    let visible = true, running = false, last = performance.now();
    const frame = now => {
      if (!visible || document.hidden) { running = false; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const sy = scrollY / innerHeight;

      group.rotation.y += dt * .22;
      group.rotation.x += (pointer.y * .5 + sy * .6 - group.rotation.x + Math.sin(now * .0003) * .05) * .04;
      group.rotation.z += (-pointer.x * .25 - group.rotation.z) * .04;
      shell.rotation.y -= dt * .1; shell.rotation.x += dt * .06;
      particles.rotation.y += dt * .02;
      core.scale.setScalar(.78 + Math.sin(now * .0016) * .04);
      rings.forEach(rg => {
        const u = rg.userData; u.a += dt * u.speed;
        u.sat.position.set(Math.cos(u.a) * u.r, Math.sin(u.a) * u.r, 0);
        rg.rotation.y += dt * .05;
      });

      apply();
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    };
    const start = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe($('#inicio'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();
  }

  /* ---------- boot ---------- */
  try {
    initScroll();
    initNav();
    initPointerFx();
    initTabs();
    initQuad();
    initScene();
    initHero();
    initScrollStory();
  } catch (err) {
    // qualquer falha em animações nunca pode esconder o conteúdo
    console.error(err);
    root.classList.remove('anim');
  }

  if (animate) {
    addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
