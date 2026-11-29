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

  // Theme management
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  };

  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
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

  // Featured Projects cards SpecularBorder effect
  if (typeof window.initSpecularBorder === 'function') {
    document.querySelectorAll('#projects .project-card').forEach((card) => {
      window.initSpecularBorder(card, {
        radius: 18,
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
})();
