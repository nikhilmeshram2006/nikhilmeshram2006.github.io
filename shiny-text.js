(() => {
  const EASINGS = {
    linear: (t) => t,
    smooth: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
    snappy: (t) => (t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2)
  };
  const TRIGGERS = ['loop', 'hover', 'view'];
  const FALLOFF = [0, 0.2, 0.4, 0.6, 0.8, 1];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  let paint = null;

  const parseColor = (value) => {
    if (typeof document === 'undefined') return null;
    if (!paint) paint = document.createElement('canvas').getContext('2d');
    if (!paint) return null;
    paint.fillStyle = '#000000';
    paint.fillStyle = value;
    const resolved = String(paint.fillStyle);
    if (resolved.startsWith('#')) {
      return [1, 3, 5].map((i) => parseInt(resolved.slice(i, i + 2), 16)).concat(1);
    }
    const parts = resolved.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return null;
    return [Number(parts[0]), Number(parts[1]), Number(parts[2]), parts.length > 3 ? Number(parts[3]) : 1];
  };

  const blend = (from, to, amount) => {
    const channel = (a, b) =>
      Math.round(Math.pow(Math.pow(a / 255, 2.2) * (1 - amount) + Math.pow(b / 255, 2.2) * amount, 1 / 2.2) * 255);
    const alpha = from[3] * (1 - amount) + to[3] * amount;
    if (alpha <= 0) return 'rgba(0, 0, 0, 0)';
    const weigh = (a, b) => (a * from[3] * (1 - amount) + b * to[3] * amount) / alpha;
    const r = from[3] === to[3] ? channel(from[0], to[0]) : Math.round(weigh(from[0], to[0]));
    const g = from[3] === to[3] ? channel(from[1], to[1]) : Math.round(weigh(from[1], to[1]));
    const b = from[3] === to[3] ? channel(from[2], to[2]) : Math.round(weigh(from[2], to[2]));
    return `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 1000) / 1000})`;
  };

  window.initShinyText = function initShinyText(root, options = {}) {
    if (!root) return () => {};

    const textContent = root.textContent;
    let glowEl = root.querySelector(':scope > .shiny-text__glow');
    const initialGlow = clamp(options.glow ?? 0, 0, 1);
    if (initialGlow > 0 && !glowEl) {
      glowEl = document.createElement('span');
      glowEl.className = 'shiny-text__glow';
      glowEl.setAttribute('aria-hidden', 'true');
      glowEl.textContent = textContent;
      root.appendChild(glowEl);
    }

    const getSettings = () => {
      const isLight = document.documentElement.dataset.theme === 'light';
      const defaultColor = isLight ? options.lightColor ?? '#1d1d1f' : options.darkColor ?? '#b5b5b5';
      const defaultShine = isLight ? options.lightShineColor ?? '#98989d' : options.darkShineColor ?? '#ffffff';
      const defaultGlow = isLight ? options.lightGlow ?? 0.28 : options.glow ?? 0;
      return {
        color: options.color ?? defaultColor,
        shineColor: options.shineColor ?? defaultShine,
        speed: Math.max(0.1, options.speed ?? 2),
        delay: Math.max(0, options.delay ?? 0),
        angle: options.angle ?? 120,
        shineWidth: clamp(options.shineWidth ?? 40, 2, 200),
        softness: clamp(options.softness ?? 0.8, 0, 1),
        bands: clamp(Math.round(options.bands ?? 1), 1, 3),
        glow: clamp(defaultGlow, 0, 1),
        sign: options.direction === 'right' ? 1 : -1,
        ease: EASINGS[options.easing] ?? EASINGS.smooth,
        trigger: TRIGGERS.includes(options.trigger) ? options.trigger : 'loop',
        yoyo: Boolean(options.yoyo ?? false),
        followPointer: Boolean(options.followPointer ?? false),
        pauseOnHover: Boolean(options.pauseOnHover ?? false),
        disabled: Boolean(options.disabled ?? false)
      };
    };

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const state = {
      pos: null,
      vel: 0,
      phase: 'idle',
      from: 0,
      to: 0,
      start: 0,
      duration: 1,
      resume: 0,
      flip: false,
      inside: false,
      target: 0,
      visible: true,
      seen: false,
      colors: ''
    };
    let base = null;
    let shine = null;
    let clear = null;
    let raf = 0;
    let timer = 0;
    let last = 0;
    let alive = true;

    const extent = (s) => s.shineWidth / 2 + (s.bands - 1) * s.shineWidth * 1.3 + 2;
    const entry = (s) => (s.sign > 0 ? -extent(s) : 100 + extent(s));
    const exit = (s) => (s.sign > 0 ? 100 + extent(s) : -extent(s));
    const nearest = (s) => (state.target < 50 ? -extent(s) : 100 + extent(s));

    const gradient = (s, pos, fill) => {
      const half = s.shineWidth / 2;
      const core = half * (1 - s.softness);
      const fade = half - core;
      const stops = [];
      for (let band = 0; band < s.bands; band++) {
        const center = pos - s.sign * band * s.shineWidth * 1.3;
        const strength = 1 - band * 0.28;
        for (const side of [-1, 1]) {
          for (const f of FALLOFF) {
            const at = center + side * (core + fade * (1 - f));
            const amount = f * f * (3 - 2 * f) * strength;
            stops.push([at, amount]);
          }
        }
      }
      stops.sort((a, b) => a[0] - b[0]);
      const list = stops.map(([at, amount]) => `${blend(fill, shine, amount)} ${at.toFixed(2)}%`);
      return `linear-gradient(${s.angle}deg, ${blend(fill, shine, 0)} 0%, ${list.join(', ')}, ${blend(fill, shine, 0)} 100%)`;
    };

    const draw = () => {
      const s = getSettings();
      const key = `${s.color}|${s.shineColor}`;
      if (key !== state.colors) {
        state.colors = key;
        base = parseColor(s.color);
        shine = parseColor(s.shineColor);
        clear = shine ? [shine[0], shine[1], shine[2], 0] : null;
      }
      if (!base || !shine) {
        root.style.backgroundImage = `linear-gradient(${s.color}, ${s.color})`;
        if (glowEl) glowEl.style.backgroundImage = 'none';
        return;
      }
      if (state.pos === null || s.disabled) {
        root.style.backgroundImage = `linear-gradient(${s.color}, ${s.color})`;
        if (glowEl) glowEl.style.backgroundImage = 'none';
        return;
      }
      root.style.backgroundImage = gradient(s, state.pos, base);
      if (glowEl) {
        glowEl.style.backgroundImage = gradient(s, state.pos, clear);
        glowEl.style.opacity = String(s.glow);
      }
    };

    const sweep = (s, from, to, now) => {
      const span = Math.abs(exit(s) - entry(s)) || 1;
      state.phase = 'sweep';
      state.from = from;
      state.to = to;
      state.start = now;
      state.duration = s.speed * 1000 * Math.max(0.15, Math.abs(to - from) / span);
    };

    let wake = () => {};

    const tick = (now) => {
      raf = 0;
      if (!alive) return;
      const s = getSettings();
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (s.disabled) {
        state.pos = null;
        state.phase = 'idle';
        draw();
        return;
      }
      const following = s.followPointer && state.inside;
      if (following) {
        if (state.pos === null) state.pos = nearest(s);
        const stiffness = 220;
        state.vel += ((state.target - state.pos) * stiffness - state.vel * 2 * Math.sqrt(stiffness)) * dt;
        state.pos += state.vel * dt;
        state.phase = 'follow';
        draw();
        raf = requestAnimationFrame(tick);
        return;
      }
      if (state.phase === 'follow') {
        state.vel = 0;
        sweep(s, state.pos ?? nearest(s), nearest(s), now);
      }
      if (state.phase === 'sweep') {
        if (s.pauseOnHover && state.inside) {
          state.start += dt * 1000;
          raf = requestAnimationFrame(tick);
          return;
        }
        const t = clamp((now - state.start) / state.duration, 0, 1);
        state.pos = state.from + (state.to - state.from) * s.ease(t);
        draw();
        if (t < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        if (s.trigger !== 'loop' || reduce) {
          state.phase = 'idle';
          state.pos = null;
          draw();
          return;
        }
        state.phase = 'wait';
        state.resume = now + s.delay * 1000;
      }
      if (state.phase === 'wait') {
        if (!state.visible) return;
        if (now < state.resume) {
          window.clearTimeout(timer);
          timer = window.setTimeout(wake, state.resume - now);
          return;
        }
        if (s.yoyo) {
          state.flip = !state.flip;
          sweep(s, state.flip ? exit(s) : entry(s), state.flip ? entry(s) : exit(s), now);
        } else {
          sweep(s, entry(s), exit(s), now);
        }
        raf = requestAnimationFrame(tick);
        return;
      }
      if (state.phase === 'idle' && s.trigger === 'loop' && !reduce && state.visible) {
        state.flip = false;
        sweep(s, entry(s), exit(s), now);
        raf = requestAnimationFrame(tick);
      }
    };

    wake = () => {
      if (raf || !alive) return;
      window.clearTimeout(timer);
      timer = 0;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const locate = (event) => {
      const s = getSettings();
      const rect = root.getBoundingClientRect();
      const radians = (s.angle * Math.PI) / 180;
      const dx = Math.sin(radians);
      const dy = -Math.cos(radians);
      const length = Math.abs(rect.width * dx) + Math.abs(rect.height * dy) || 1;
      const along =
        (event.clientX - rect.left - rect.width / 2) * dx + (event.clientY - rect.top - rect.height / 2) * dy;
      return 50 + (along / length) * 100;
    };

    const onEnter = (event) => {
      const s = getSettings();
      state.inside = true;
      state.target = locate(event);
      if (s.disabled) return;
      if (s.followPointer) {
        if (state.pos === null) state.pos = nearest(s);
      } else if (s.trigger === 'hover' && state.phase === 'idle' && !reduce) {
        sweep(s, entry(s), exit(s), performance.now());
      }
      wake();
    };
    const onMove = (event) => {
      state.target = locate(event);
      if (getSettings().followPointer) wake();
    };
    const onLeave = () => {
      state.inside = false;
      wake();
    };

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.some((item) => item.isIntersecting);
      state.visible = visible;
      const s = getSettings();
      if (!visible) return;
      if (s.trigger === 'view' && !state.seen && !reduce && !s.disabled) {
        state.seen = true;
        sweep(s, entry(s), exit(s), performance.now());
      }
      wake();
    });
    observer.observe(root);

    const themeObserver = new MutationObserver(() => {
      draw();
      wake();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);

    draw();
    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      observer.disconnect();
      themeObserver.disconnect();
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  };
})();
