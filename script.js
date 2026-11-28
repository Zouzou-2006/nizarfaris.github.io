/* Nizar A. Faris — portfolio interactions. No dependencies. */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)').matches;

  const LINKS = {
    resume: 'Nizar%20Faris%20-%20Resume.pdf',
    github: 'https://github.com/Zouzou-2006',
    linkedin: 'https://www.linkedin.com/in/nizar-faris',
    email: 'farisnizaradam@gmail.com',
  };

  /* ---------- Header state + scroll progress ---------- */
  const header = $('.site-header');
  const progress = $('.progress');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      header.classList.toggle('is-scrolled', y > 8);
      progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Active section in nav ---------- */
  const navLinks = $$('.nav a');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => (a.getAttribute('href') === '#' + e.target.id
        ? a.setAttribute('aria-current', 'true')
        : a.removeAttribute('aria-current')));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => navObserver.observe(s));

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('.menu-btn');
  const menu = $('#mobile-menu');
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) header.classList.add('is-scrolled'); else onScroll();
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 821px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        // Stagger siblings that enter together.
        const siblings = [...e.target.parentElement.children].filter(c => c.classList.contains('reveal'));
        e.target.style.transitionDelay = Math.min(siblings.indexOf(e.target), 5) * 70 + 'ms';
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-in'));
  }

  /* ---------- Pointer-following border glow on cards ---------- */
  if (finePointer) {
    document.addEventListener('pointermove', e => {
      const card = e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ---------- Copy email ---------- */
  const copyStatus = $('#copy-status');
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(LINKS.email);
      return true;
    } catch { return false; }
  };
  $$('[data-copy]').forEach(btn => {
    const label = btn.querySelector('span');
    btn.addEventListener('click', async () => {
      const ok = await copyEmail();
      label.textContent = ok ? 'Copied' : 'Copy failed';
      copyStatus.textContent = ok ? 'Email address copied to clipboard' : 'Could not copy email';
      setTimeout(() => { label.textContent = 'Copy email'; }, 1800);
    });
  });

  /* ---------- Footer year + HUD clock ---------- */
  $('#year').textContent = new Date().getFullYear();
  const clock = $('#hud-clock');
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 1000);

  /* ---------- Hero canvas: rotating point sphere ----------
     ~600 points on a Fibonacci sphere, projected in 2D. A handful of
     "active" nodes link to near neighbours in scarlet. Pauses when offscreen
     or when the tab is hidden; draws one still frame for reduced motion. */
  const canvas = $('#hero-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const N = innerWidth < 640 ? 380 : 620;
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = golden * i;
      pts.push({ x: Math.cos(t) * r, y, z: Math.sin(t) * r });
    }
    // Pick active nodes and precompute their neighbours on the sphere.
    const active = [];
    for (let k = 1; k <= 22; k++) {
      const i = Math.floor(((k * 0.6180339887) % 1) * N); // golden-ratio stride scatters nodes
      const p = pts[i];
      const near = pts
        .map((q, j) => ({ j, d: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 }))
        .filter(o => o.d > 0 && o.d < 0.09)
        .sort((a, b) => a.d - b.d).slice(0, 4).map(o => o.j);
      active.push({ i, near, phase: Math.random() * Math.PI * 2 });
    }
    $('#hud-nodes').textContent = N;

    let w = 0, h = 0, dpr = 1, rotY = 0, rotX = -0.35;
    let targetTiltX = 0, targetTiltY = 0, tiltX = 0, tiltY = 0;
    let running = false, raf = 0, visible = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const project = (p, cy, sy, cx, sx) => {
      // rotate Y then X
      let x = p.x * cy - p.z * sy;
      let z = p.x * sy + p.z * cy;
      let y = p.y * cx - z * sx;
      z = p.y * sx + z * cx;
      const R = Math.min(w, h) * 0.36;
      const persp = 2.6 / (2.6 + z);
      return { x: w / 2 + x * R * persp, y: h / 2 + y * R * persp, z, s: persp };
    };

    const draw = (time = 0) => {
      tiltX += (targetTiltX - tiltX) * 0.05;
      tiltY += (targetTiltY - tiltY) * 0.05;
      const ay = rotY + tiltY, ax = rotX + tiltX;
      const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);

      ctx.clearRect(0, 0, w, h);
      const proj = pts.map(p => project(p, cy, sy, cx, sx));

      // equator ring
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, Math.min(w, h) * 0.46, Math.min(w, h) * 0.46 * Math.abs(Math.sin(ax + 1.2)) * 0.35 + 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      // links from active nodes (front hemisphere only)
      active.forEach(a => {
        const p = proj[a.i];
        if (p.z > 0.15) return;
        const pulse = 0.45 + 0.55 * Math.sin(time * 0.0016 + a.phase) ** 2;
        a.near.forEach(j => {
          const q = proj[j];
          ctx.strokeStyle = `rgba(224,49,43,${0.5 * pulse})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        });
        ctx.fillStyle = `rgba(224,49,43,${0.25 * pulse})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 7 * p.s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff3b30';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.2 * p.s, 0, Math.PI * 2); ctx.fill();
      });

      // points, depth-shaded
      for (let i = 0; i < proj.length; i++) {
        const p = proj[i];
        const depth = (1 - p.z) / 2; // 0 back .. 1 front
        ctx.fillStyle = `rgba(245,245,245,${0.08 + depth * 0.62})`;
        const r = (0.6 + depth * 1.1) * p.s;
        ctx.fillRect(p.x - r / 2, p.y - r / 2, r, r);
      }
    };

    const loop = time => {
      rotY += 0.0022;
      draw(time);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reducedMotion.matches || !visible || document.hidden) return;
      running = true; raf = requestAnimationFrame(loop);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    draw(0);
    new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    reducedMotion.addEventListener('change', () => (reducedMotion.matches ? (stop(), draw(0)) : start()));

    if (finePointer) {
      addEventListener('pointermove', e => {
        targetTiltY = (e.clientX / innerWidth - 0.5) * 0.6;
        targetTiltX = (e.clientY / innerHeight - 0.5) * 0.4;
      }, { passive: true });
    }
    start();
  }

  /* ---------- Command palette ---------- */
  const palette = $('#palette');
  const input = $('#palette-input');
  const list = $('#palette-list');
  const out = $('#palette-out');
  const go = hash => () => { palette.close(); location.hash = hash; };
  const open = url => () => { palette.close(); window.open(url, '_blank', 'noopener'); };

  const commands = [
    { name: 'about', hint: 'jump to section', run: go('#about') },
    { name: 'experience', hint: 'jump to section', run: go('#experience') },
    { name: 'projects', hint: 'jump to section', run: go('#projects') },
    { name: 'education', hint: 'jump to section', run: go('#education') },
    { name: 'contact', hint: 'jump to section', run: go('#contact') },
    { name: 'resume', hint: 'open PDF', run: open(LINKS.resume) },
    { name: 'github', hint: 'github.com/Zouzou-2006', run: open(LINKS.github) },
    { name: 'linkedin', hint: 'open profile', run: open(LINKS.linkedin) },
    { name: 'email', hint: 'copy address', run: async () => { out.textContent = (await copyEmail()) ? `copied ${LINKS.email}` : LINKS.email; } },
    { name: 'agent-auditor', hint: 'live demo', run: open('https://agentauditor-kappa.vercel.app') },
    { name: 'whoami', hint: 'print', run: () => { out.textContent = 'Nizar A. Faris: software & AI engineer, Ohio State.\nInterests: AI systems · software engineering · quant tech.'; } },
    { name: 'top', hint: 'scroll to top', run: () => { palette.close(); scrollTo({ top: 0 }); } },
  ];
  let filtered = commands, sel = 0;

  const render = () => {
    const q = input.value.trim().toLowerCase();
    filtered = commands.filter(c => c.name.includes(q) || c.hint.toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(filtered.length - 1, 0));
    list.innerHTML = '';
    filtered.forEach((c, i) => {
      const li = document.createElement('li');
      li.id = 'cmd-' + c.name;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === sel));
      li.innerHTML = `<span></span><small></small>`;
      li.firstChild.textContent = c.name;
      li.lastChild.textContent = c.hint;
      li.addEventListener('click', () => c.run());
      li.addEventListener('pointermove', () => { if (sel !== i) { sel = i; mark(); } });
      list.appendChild(li);
    });
    if (!filtered.length) {
      const li = document.createElement('li');
      li.textContent = `command not found: ${q}. Try "help".`;
      list.appendChild(li);
    }
    mark();
  };
  const mark = () => {
    $$('li[role="option"]', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === sel)));
    const cur = filtered[sel];
    if (cur) { input.setAttribute('aria-activedescendant', 'cmd-' + cur.name); $('#cmd-' + cur.name)?.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  };
  const openPalette = () => {
    if (palette.open) return;
    input.value = ''; out.textContent = ''; sel = 0;
    render();
    palette.showModal();
    input.focus();
  };

  input.addEventListener('input', () => { sel = 0; out.textContent = ''; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(filtered.length, 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + filtered.length) % Math.max(filtered.length, 1); mark(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const q = input.value.trim().toLowerCase();
      if (q === 'help') { out.textContent = commands.map(c => c.name).join('  '); return; }
      if (q === 'clear') { input.value = ''; out.textContent = ''; render(); return; }
      filtered[sel]?.run();
    }
  });
  palette.addEventListener('click', e => { if (e.target === palette) palette.close(); }); // backdrop click
  $$('[data-open-palette]').forEach(b => b.addEventListener('click', openPalette));

  addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      openPalette();
    }
  });
})();
