(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const progressBar = document.getElementById('scroll-progress');
  const copyBtn = document.getElementById('copy-email');
  const copyLabel = document.getElementById('copy-label');
  const copyStatus = document.getElementById('copy-status');
  const yearEl = document.getElementById('year');

  // Dynamic copyright year
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Theme management with black-and-white diagonal pixel transition
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  };

  const persistTheme = (theme) => {
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {}
  };

  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');

  const BAYER_4X4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5
  ];
  let activeThemeCleanup = null;

  const createPixelWaveCanvas = (vw, vh, dpr, pad) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const cw = Math.max(1, Math.round(vw * dpr));
    const ch = Math.max(1, Math.round(vh * dpr));
    canvas.className = 'theme-pixel-wave';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = cw;
    canvas.height = ch;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const cellSize = Math.max(8, Math.round((vw < 768 ? 11 : 14) * dpr));
    const cols = Math.ceil(cw / cellSize);
    const rows = Math.ceil(ch / cellSize);
    const medSize = Math.max(4, Math.round(cellSize * 0.72));
    const medOffset = Math.floor((cellSize - medSize) * 0.5);
    const sparkSize = Math.max(3, Math.round(cellSize * 0.52));
    const sparkOffset = Math.floor((cellSize - sparkSize) * 0.5);
    const tinySize = Math.max(2, Math.round(cellSize * 0.34));
    const tinyOffset = Math.floor((cellSize - tinySize) * 0.5);

    for (let row = 0; row < rows; row += 1) {
      const y = row * cellSize;
      const cy = y + cellSize * 0.5;
      for (let col = 0; col < cols; col += 1) {
        const x = col * cellSize;
        const cx = x + cellSize * 0.5;
        const kCanvas = (cw - cx) / cw + cy / ch;
        const dist = Math.abs(kCanvas - 1.0) * 1.25;
        if (dist > pad) continue;

        const h = ((col * 73856093) ^ (row * 19349663) ^ ((col + row) * 83492791)) >>> 0;
        const bayer = BAYER_4X4[(row & 3) * 4 + (col & 3)] / 15;
        const isWhite = ((col + row + (h & 1)) & 1) === 0;
        ctx.fillStyle = isWhite ? '#ffffff' : '#000000';

        if (dist < 0.055) {
          ctx.fillRect(x, y, cellSize, cellSize);
        } else if (dist < 0.135) {
          const density = 1 - (dist - 0.055) / 0.08;
          const threshold = bayer * 0.72 + ((h % 100) / 100) * 0.28;
          if (density <= threshold) continue;
          if (dist < 0.095) {
            ctx.fillRect(x, y, cellSize, cellSize);
          } else {
            ctx.fillRect(x + medOffset, y + medOffset, medSize, medSize);
          }
        } else {
          const density = Math.max(0, 1 - (dist - 0.135) / Math.max(0.01, pad - 0.135));
          const threshold = bayer * 0.65 + ((h % 100) / 100) * 0.35;
          if (density * 0.78 <= threshold) continue;
          if ((h & 2) === 0) {
            ctx.fillRect(x + sparkOffset, y + sparkOffset, sparkSize, sparkSize);
          } else {
            ctx.fillRect(x + tinyOffset, y + tinyOffset, tinySize, tinySize);
          }
        }
      }
    }

    return canvas;
  };

  const runFallbackPixelDissolve = (nextTheme) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    applyTheme(nextTheme);
    persistTheme(nextTheme);
    if (!ctx) return;

    const vw = root.clientWidth || window.innerWidth;
    const vh = root.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(vw * dpr));
    const ch = Math.max(1, Math.round(vh * dpr));

    canvas.className = 'theme-pixel-overlay';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = cw;
    canvas.height = ch;
    document.body.appendChild(canvas);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const cellSize = Math.max(10, Math.round((vw < 768 ? 14 : 18) * dpr));
    const cols = Math.ceil(cw / cellSize);
    const rows = Math.ceil(ch / cellSize);
    const totalCells = cols * rows;
    const cellPos = new Float32Array(totalCells);
    const cellHash = new Uint8Array(totalCells);

    for (let row = 0; row < rows; row += 1) {
      const cy = (row + 0.5) * cellSize;
      for (let col = 0; col < cols; col += 1) {
        const cx = (col + 0.5) * cellSize;
        const idx = row * cols + col;
        const h = ((col * 73856093) ^ (row * 19349663) ^ ((col + row) * 83492791)) >>> 0;
        cellHash[idx] = h & 255;
        const k = ((cw - cx) / cw + cy / ch) * 0.5;
        const bayer = (BAYER_4X4[(row & 3) * 4 + (col & 3)] / 15) - 0.5;
        cellPos[idx] = Math.min(1, Math.max(0, k + bayer * 0.14));
      }
    }

    const duration = 1200;
    const band = 0.28;
    const smallSize = Math.max(4, Math.round(cellSize * 0.55));
    const smallOffset = Math.floor((cellSize - smallSize) * 0.5);
    const startedAt = performance.now();
    let rafId = 0;
    let cancelled = false;

    const cleanup = () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      if (activeThemeCleanup === cleanup) activeThemeCleanup = null;
    };
    activeThemeCleanup = cleanup;

    const tick = (now) => {
      if (cancelled) return;
      const elapsed = now - startedAt;
      const progress = Math.min(1, Math.max(0, elapsed / duration));
      const stepFrame = Math.floor(elapsed / 40);

      ctx.clearRect(0, 0, cw, ch);
      for (let row = 0; row < rows; row += 1) {
        const y = row * cellSize;
        for (let col = 0; col < cols; col += 1) {
          const idx = row * cols + col;
          const start = cellPos[idx] * (1 - band);
          const local = (progress - start) / band;
          if (local <= 0 || local >= 1) continue;
          const x = col * cellSize;
          const h = cellHash[idx];
          ctx.fillStyle = ((h + stepFrame + row + col) & 1) === 0 ? '#ffffff' : '#000000';
          if (local < 0.55) {
            ctx.fillRect(x, y, cellSize, cellSize);
          } else {
            ctx.fillRect(x + smallOffset, y + smallOffset, smallSize, smallSize);
          }
        }
      }

      if (elapsed >= duration) {
        cleanup();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
  };

  const runThemePixelTransition = (nextTheme) => {
    if (activeThemeCleanup) {
      activeThemeCleanup();
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !themeToggle) {
      applyTheme(nextTheme);
      persistTheme(nextTheme);
      return;
    }

    if (typeof document.startViewTransition !== 'function') {
      runFallbackPixelDissolve(nextTheme);
      return;
    }

    const vw = root.clientWidth || window.innerWidth;
    const vh = root.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = 0.2;
    const span = 2 + 2 * pad;
    const u0 = pad / span;
    const u1 = (2 + pad) / span;
    const waveCanvas = createPixelWaveCanvas(vw, vh, dpr, pad);

    if (!waveCanvas) {
      runFallbackPixelDissolve(nextTheme);
      return;
    }

    let cleaned = false;
    let transition = null;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (waveCanvas.parentNode) waveCanvas.parentNode.removeChild(waveCanvas);
      root.classList.remove('is-theme-switching');
      if (activeThemeCleanup === cleanup) activeThemeCleanup = null;
    };

    const forceCleanup = () => {
      if (transition && typeof transition.skipTransition === 'function') {
        try {
          transition.skipTransition();
        } catch (e) {}
      }
      cleanup();
    };
    activeThemeCleanup = forceCleanup;

    transition = document.startViewTransition(() => {
      root.classList.add('is-theme-switching');
      applyTheme(nextTheme);
      persistTheme(nextTheme);
      document.body.appendChild(waveCanvas);
    });

    transition.ready
      .then(() => {
        if (cleaned) return;
        const duration = 1500;
        const easing = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
        const startX = ((1 + pad) * vw) / 2;
        const startY = -((1 + pad) * vh) / 2;

        root.animate(
          [
            { offset: 0, clipPath: 'polygon(100% 0%, 100% 0%, 100% 0%, 100% 0%, 100% 0%)' },
            { offset: u0, clipPath: 'polygon(100% 0%, 100% 0%, 100% 0%, 100% 0%, 100% 0%)' },
            { offset: 0.5, clipPath: 'polygon(100% 0%, 100% 100%, 100% 100%, 0% 0%, 0% 0%)' },
            { offset: u1, clipPath: 'polygon(100% 0%, 100% 100%, 0% 100%, 0% 100%, 0% 0%)' },
            { offset: 1, clipPath: 'polygon(100% 0%, 100% 100%, 0% 100%, 0% 100%, 0% 0%)' }
          ],
          {
            duration,
            easing,
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)'
          }
        );

        root.animate(
          [
            { transform: `translate(${startX}px, ${startY}px) scale(1.25)` },
            { transform: `translate(${-startX}px, ${-startY}px) scale(1.25)` }
          ],
          {
            duration,
            easing,
            fill: 'forwards',
            pseudoElement: '::view-transition-group(theme-pixel-wave)'
          }
        );
      })
      .catch(() => {
        cleanup();
      });

    transition.finished.finally(cleanup);
  };

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      if (activeThemeCleanup) {
        activeThemeCleanup();
      }
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      runThemePixelTransition(next);
    });
  }

  // Mobile navigation drawer with pixelated dissolve & stepped tab reveal
  const pixelGrid = document.getElementById('pixel-grid');
  const pixelCells = [];
  let menuCloseTimer = null;

  const assignPixelDelays = (randomize = false) => {
    pixelCells.forEach((cell, index) => {
      const row = Math.floor(index / 12);
      const col = index % 12;
      const base = row * 18 + ((col * 7 + row * 13) % 5) * 14;
      const jitter = randomize ? Math.floor(Math.random() * 55) : ((index * 19) % 45);
      cell.style.setProperty('--px-delay', `${Math.min(220, base + jitter)}ms`);

      const closeBase = (4 - row) * 18 + ((col * 5 + row * 11) % 4) * 10;
      const closeJitter = randomize ? Math.floor(Math.random() * 35) : ((index * 13) % 25);
      cell.style.setProperty('--px-close-delay', `${Math.min(125, closeBase + closeJitter)}ms`);
    });
  };

  if (pixelGrid) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 60; i += 1) {
      const cell = document.createElement('span');
      const tone = ((i * 7 + Math.floor(i / 12) * 3) % 3) + 1;
      cell.className = `pixel-cell tone-${tone}`;
      pixelCells.push(cell);
      frag.appendChild(cell);
    }
    pixelGrid.appendChild(frag);
    assignPixelDelays(false);
  }

  const setMenuOpen = (open, immediate = false) => {
    if (!menuToggle || !mobileMenu) return;
    if (menuCloseTimer) {
      window.clearTimeout(menuCloseTimer);
      menuCloseTimer = null;
    }

    if (open) {
      mobileMenu.classList.remove('is-closing', 'is-opening');
      mobileMenu.hidden = false;
      assignPixelDelays(true);
      void mobileMenu.offsetWidth;
      mobileMenu.classList.add('is-opening');
      menuToggle.setAttribute('aria-expanded', 'true');
      return;
    }

    menuToggle.setAttribute('aria-expanded', 'false');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (immediate || reduceMotion || mobileMenu.hidden) {
      mobileMenu.classList.remove('is-opening', 'is-closing');
      mobileMenu.hidden = true;
      return;
    }

    mobileMenu.classList.remove('is-opening');
    void mobileMenu.offsetWidth;
    mobileMenu.classList.add('is-closing');
    menuCloseTimer = window.setTimeout(() => {
      mobileMenu.hidden = true;
      mobileMenu.classList.remove('is-closing');
      menuCloseTimer = null;
    }, 350);
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false, true));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (e) => {
      if (
        menuToggle.getAttribute('aria-expanded') === 'true' &&
        !mobileMenu.contains(e.target) &&
        !menuToggle.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false, true);
      }
    });
  }

  // Scroll progress bar & top-of-page scrollspy reset
  const navLinks = Array.from(document.querySelectorAll('.nav-links a, .mobile-nav-links a'));
  const trackedSections = Array.from(document.querySelectorAll('main section[id]')).filter(
    (section) => section.id !== 'top'
  );

  const setActiveNav = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', Boolean(id) && link.getAttribute('href') === `#${id}`);
    });
  };

  let ticking = false;
  const updateOnScroll = () => {
    ticking = false;
    const scrollMax = root.scrollHeight - window.innerHeight;
    if (progressBar) {
      const ratio = scrollMax > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollMax)) : 0;
      progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
      progressBar.classList.toggle('is-visible', window.scrollY > 4);
    }

    if (window.scrollY < 160) {
      setActiveNav(null);
      return;
    }

    // Highlight section currently overlapping the upper-middle viewport
    const marker = window.scrollY + window.innerHeight * 0.35;
    let currentId = null;
    for (const section of trackedSections) {
      if (section.offsetTop <= marker) {
        currentId = section.id;
      }
    }
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 40) {
      currentId = 'contact';
    }
    setActiveNav(currentId);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );
  updateOnScroll();

  // Lightweight scroll reveal with safety fallback
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const showAll = () => revealEls.forEach((el) => el.classList.add('is-visible'));

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showAll();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));

    // Ensure elements already above or near viewport never stay invisible
    window.setTimeout(() => {
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add('is-visible');
          observer.unobserve(el);
        }
      });
    }, 1200);
  }

  // Copy email helper
  if (copyBtn && copyLabel) {
    let resetTimer = null;
    const setCopiedState = (ok) => {
      if (resetTimer) window.clearTimeout(resetTimer);
      copyLabel.textContent = ok ? 'Copied!' : 'Copy failed';
      if (copyStatus) {
        copyStatus.textContent = ok ? 'Email address copied to clipboard.' : 'Could not copy email address.';
      }
      resetTimer = window.setTimeout(() => {
        copyLabel.textContent = 'Copy email';
        if (copyStatus) copyStatus.textContent = '';
      }, 2000);
    };

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'nikhilmeshram894@gmail.com';
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          setCopiedState(true);
          return;
        }
      } catch (e) {}

      // Fallback for non-secure contexts
      try {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedState(Boolean(copied));
      } catch (e) {
        setCopiedState(false);
      }
    });
  }

  // Hero TechText wordmark ("Nikhil Meshram")
  const heroTechText = document.getElementById('hero-tech-text');
  if (heroTechText && typeof window.initTechText === 'function') {
    window.initTechText(heroTechText, {
      text: 'Nikhil Meshram',
      fontFamily: '',
      fontWeight: 600,
      fontSize: 150,
      letterSpacing: -0.05,
      align: 'left',
      color: 'currentColor',
      accentColor: 'currentColor',
      reveal: 'letter',
      dashLength: 4,
      dashGap: 2,
      specks: 15,
      intro: 'none',
      introDuration: 2,
      clickKick: true,
      guides: false
    });
  }

  // Contact cards StarBorder effect (Email, LinkedIn, GitHub, Phone, X)
  if (typeof window.initStarBorder === 'function') {
    const contactTargets = document.querySelectorAll('#contact .email-bar, #contact .social-card');
    contactTargets.forEach((el) => {
      window.initStarBorder(el, {
        duration: 4,
        direction: 'clockwise',
        stars: 1,
        trailLength: 0.3,
        thickness: 1,
        glow: 0.6,
        hover: 'lap',
        sparkle: false,
        clickPulse: true,
        phaseOffset: 0
      });
    });
  }

  // Featured Projects & Technical Skills cards SpecularBorder effect
  if (typeof window.initSpecularBorder === 'function') {
    document.querySelectorAll('#projects .project-card, #skills .skill-card').forEach((card) => {
      window.initSpecularBorder(card, {
        radius: card.classList.contains('skill-card') ? 16 : 18,
        intensity: 1,
        idleIntensity: 0.35,
        shineSize: 10,
        shineFade: 34,
        thickness: 1.2,
        glow: 1,
        followMouse: true,
        proximity: 250,
        autoAnimate: false
      });
    });
  }

  // Section heading ShinyText effect (About Me, Technical Skills, Featured Projects, Education, Let's Connect)
  if (typeof window.initShinyText === 'function') {
    document.querySelectorAll('.section-header h2 .shiny-text').forEach((el) => {
      window.initShinyText(el, {
        speed: 3.4,
        shineWidth: 71,
        softness: 0.8,
        trigger: 'loop',
        glow: 0.55,
        followPointer: true
      });
    });
  }

  // Education card BorderGlow effect
  const educationCard = document.querySelector('#education .education-card');
  if (educationCard && typeof window.initBorderGlow === 'function') {
    window.initBorderGlow(educationCard, {
      edgeSensitivity: 69,
      glowColor: '40 80 80',
      glowRadius: 80,
      glowIntensity: 1.6,
      coneSpread: 29,
      animated: false,
      colors: ['#c084fc', '#f472b6', '#38bdf8'],
      fillOpacity: 0.5
    });
  }

  // Footer Lanyard-only LetterGlitch background
  const footerLanyardBg = document.getElementById('footer-lanyard-bg');
  if (footerLanyardBg && typeof window.initLetterGlitch === 'function') {
    window.initLetterGlitch(footerLanyardBg, {
      glitchColors: ['#000000', '#ffffff'],
      glitchAmount: 0.5,
      speed: 1,
      flow: 0.5,
      clickEffect: 'tear',
      density: 0.78,
      edgeFade: 0.07,
      fontFamily: "'Geist Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace"
    });
  }
})();
