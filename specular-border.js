(() => {
  const PAD = 24;
  const TAU = Math.PI * 2;

  const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uRadius;
uniform float uPx;
uniform float uSpot;
uniform vec2 uEntry;
uniform vec3 uLineColor;
uniform vec3 uBaseColor;
uniform float uIntensity;
uniform vec2 uWindow;
uniform float uThickness;
uniform float uGlow;
out vec4 outColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float loopPosition(vec2 p, vec2 b, float r) {
  vec2 inner = b - r;
  float arc = 1.5707963 * r;
  float quarter = inner.x + inner.y + arc;
  vec2 a = abs(p);
  vec2 q = a - inner;
  float s = q.x > 0.0 && q.y > 0.0
    ? inner.y + atan(q.y, q.x) * r
    : (q.x > q.y ? min(a.y, inner.y) : inner.y + arc + inner.x - min(a.x, inner.x));
  if (p.x < 0.0) s = p.y >= 0.0 ? 2.0 * quarter - s : 2.0 * quarter + s;
  else if (p.y < 0.0) s = 4.0 * quarter - s;
  return s / max(4.0 * quarter, 0.0001);
}

float lobe(float position, float center) {
  float gap = abs(fract(position - center + 0.5) - 0.5);
  return 1.0 - smoothstep(uWindow.x, uWindow.x + uWindow.y, gap);
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float d = roundedBox(p, uHalf, uRadius);
  float position = loopPosition(p, uHalf, uRadius);
  float key = lobe(position, uSpot);
  float back = lobe(position, uSpot + 0.5);
  float streak = key + back * 0.45;
  float width = max(uThickness * uPx * mix(1.0, max(key, back), 0.6), 0.35);
  float band = smoothstep(-width - 0.6, -width + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float hair = smoothstep(-uPx - 0.6, -uPx + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float inside = 1.0 - smoothstep(-0.6, 0.6, d);
  vec2 pool = (p - uEntry) / (uHalf.y * vec2(1.6, 1.1));
  float glow = streak * 0.2 * exp(-abs(d + width * 0.5) / (5.0 * uPx)) + inside * 0.08 * exp(-dot(pool, pool));
  float light = clamp((band * streak + glow * uGlow) * uIntensity, 0.0, 1.0);
  vec4 base = vec4(uBaseColor, 1.0) * hair * 0.6;
  outColor = vec4(uLineColor, 1.0) * light + base * (1.0 - light);
}`;

  const UNIFORMS = [
    'uCenter',
    'uHalf',
    'uRadius',
    'uPx',
    'uSpot',
    'uEntry',
    'uLineColor',
    'uBaseColor',
    'uIntensity',
    'uWindow',
    'uThickness',
    'uGlow'
  ];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = (value) => value - Math.floor(value);

  const loopPosition = (x, y, halfX, halfY, r) => {
    const innerX = halfX - r;
    const innerY = halfY - r;
    const arc = (Math.PI / 2) * r;
    const quarter = innerX + innerY + arc;
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const qx = ax - innerX;
    const qy = ay - innerY;
    let s;
    if (qx > 0 && qy > 0) s = innerY + Math.atan2(qy, qx) * r;
    else if (qx > qy) s = Math.min(ay, innerY);
    else s = innerY + arc + innerX - Math.min(ax, innerX);
    if (x < 0) s = y >= 0 ? 2 * quarter - s : 2 * quarter + s;
    else if (y < 0) s = 4 * quarter - s;
    return wrap(s / Math.max(4 * quarter, 0.0001));
  };

  const rimPoint = (position, halfX, halfY, r) => {
    const innerX = halfX - r;
    const innerY = halfY - r;
    const arc = (Math.PI / 2) * r;
    const quarter = innerX + innerY + arc;
    let s = wrap(position) * 4 * quarter;
    let signX = 1;
    let signY = 1;
    if (s > 3 * quarter) {
      s = 4 * quarter - s;
      signY = -1;
    } else if (s > 2 * quarter) {
      s -= 2 * quarter;
      signX = -1;
      signY = -1;
    } else if (s > quarter) {
      s = 2 * quarter - s;
      signX = -1;
    }
    let x = innerX - (s - innerY - arc);
    let y = halfY;
    if (s <= innerY) {
      x = halfX;
      y = s;
    } else if (s <= innerY + arc) {
      const angle = (s - innerY) / Math.max(r, 0.0001);
      x = innerX + Math.cos(angle) * r;
      y = innerY + Math.sin(angle) * r;
    }
    return [x * signX, y * signY];
  };

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };

  const link = (gl) => {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
  };

  let sharedRenderer = null;
  const getSharedRenderer = () => {
    if (sharedRenderer) return sharedRenderer;

    const sharedCanvas = document.createElement('canvas');
    const gl = sharedCanvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false
    });
    if (!gl) return null;

    let program = null;
    let uniforms = {};
    let buffer = null;
    let vao = null;

    const initResources = () => {
      program = link(gl);
      if (!program) return false;
      uniforms = {};
      for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
      buffer = gl.createBuffer();
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return true;
    };

    if (!initResources()) return null;

    sharedCanvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    sharedCanvas.addEventListener('webglcontextrestored', () => {
      initResources();
    });

    sharedRenderer = {
      renderTo(targetCanvas, targetCtx2d, p) {
        const w = targetCanvas.width;
        const h = targetCanvas.height;
        if (!w || !h || gl.isContextLost() || !program) return;
        if (sharedCanvas.width !== w) sharedCanvas.width = w;
        if (sharedCanvas.height !== h) sharedCanvas.height = h;

        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.uniform2f(uniforms.uCenter, p.cx, p.cy);
        gl.uniform2f(uniforms.uHalf, p.hx, p.hy);
        gl.uniform1f(uniforms.uRadius, p.radius);
        gl.uniform1f(uniforms.uPx, p.ratio);
        gl.uniform1f(uniforms.uSpot, p.spot);
        gl.uniform2f(uniforms.uEntry, p.ex, p.ey);
        gl.uniform3fv(uniforms.uLineColor, p.lineColor);
        gl.uniform3fv(uniforms.uBaseColor, p.baseColor);
        gl.uniform1f(uniforms.uIntensity, p.intensity);
        gl.uniform2f(uniforms.uWindow, p.winX, p.winY);
        gl.uniform1f(uniforms.uThickness, p.thickness);
        gl.uniform1f(uniforms.uGlow, p.glow);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);

        targetCtx2d.clearRect(0, 0, w, h);
        targetCtx2d.drawImage(sharedCanvas, 0, 0, w, h, 0, 0, w, h);
      }
    };

    return sharedRenderer;
  };

  window.initSpecularBorder = function initSpecularBorder(targetEl, options = {}) {
    if (!targetEl) return () => {};

    let canvas = targetEl.querySelector(':scope > .specular-border__light');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'specular-border__light';
      canvas.setAttribute('aria-hidden', 'true');
      targetEl.prepend(canvas);
    }
    targetEl.classList.add('has-specular-border');

    const ctx2d = canvas.getContext('2d');
    const renderer = getSharedRenderer();
    if (!ctx2d || !renderer) return () => {};

    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const colors = new Map();
    const view = { width: 1, height: 1, ratio: 1, radius: typeof options.radius === 'number' ? options.radius : 18 };
    const pointer = { x: 0, y: 0, known: false };
    const state = { spot: 0, level: 0, press: 0, ready: false };
    let raf = 0;
    let last = 0;
    let visible = true;

    const getSettings = () => {
      const isLight = document.documentElement.dataset.theme === 'light';
      const defaultLine = isLight ? options.lightLineColor ?? '#1d1d1f' : options.darkLineColor ?? '#ffffff';
      const defaultBase = isLight ? options.lightBaseColor ?? '#a1a1a6' : options.darkBaseColor ?? '#525252';
      const defaultGlow = isLight ? options.lightGlow ?? 0.45 : options.glow ?? 1;
      return {
        radius: Math.max(0, typeof options.radius === 'number' ? options.radius : view.radius),
        lineColor: String(options.lineColor ?? defaultLine),
        baseColor: String(options.baseColor ?? defaultBase),
        intensity: Math.max(0, options.intensity ?? 1),
        idleIntensity: clamp(options.idleIntensity ?? 0.35, 0, 1),
        shineSize: Math.max(0, options.shineSize ?? 10),
        shineFade: Math.max(0, options.shineFade ?? 34),
        thickness: Math.max(0, options.thickness ?? 1.2),
        glow: Math.max(0, defaultGlow),
        speed: options.speed ?? 0.35,
        followMouse: options.followMouse ?? true,
        proximity: Math.max(1, options.proximity ?? 250),
        autoAnimate: options.autoAnimate ?? false,
        disabled: Boolean(options.disabled ?? false)
      };
    };

    const toRgb = (value) => {
      if (colors.has(value)) return colors.get(value);
      let rgb = [1, 1, 1];
      if (probe) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = '#000000';
        probe.fillStyle = value;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        rgb = [r / 255, g / 255, b / 255];
      }
      colors.set(value, rgb);
      return rgb;
    };

    const cornerRadius = (s) => Math.min(s.radius, view.width / 2, view.height / 2);

    const restSpot = (s) => {
      const r = cornerRadius(s);
      const inset = r * (1 - Math.SQRT1_2);
      return loopPosition(inset - view.width / 2, view.height / 2 - inset, view.width / 2, view.height / 2, r);
    };

    const aim = (s) => {
      if (!s.followMouse || s.disabled || !pointer.known) return null;
      const rect = targetEl.getBoundingClientRect();
      const scale = rect.width / view.width || 1;
      const halfX = view.width / 2;
      const halfY = view.height / 2;
      const x = (pointer.x - rect.left - rect.width / 2) / scale;
      const y = (rect.top + rect.height / 2 - pointer.y) / scale;
      const distance = Math.hypot(Math.max(Math.abs(x) - halfX, 0), Math.max(Math.abs(y) - halfY, 0));
      const t = clamp(1 - distance / s.proximity, 0, 1);
      const near = t * t * (3 - 2 * t);
      const nearest = loopPosition(x, y, halfX, halfY, cornerRadius(s));
      if (distance > 0) return { spot: nearest, near };
      const depth = clamp(Math.min(halfX - Math.abs(x), halfY - Math.abs(y)) / (halfY * 0.8), 0, 1);
      const sway = restSpot(s) - (x / halfX) * 0.06 - (y / halfY) * 0.02;
      const offset = sway - nearest - Math.round(sway - nearest);
      return { spot: wrap(nearest + offset * depth * depth * (3 - 2 * depth)), near };
    };

    const draw = (s) => {
      const { width, height } = view;
      const scaleX = canvas.width / (width + PAD * 2);
      const scaleY = canvas.height / (height + PAD * 2);
      const r = Math.min(s.radius, width / 2, height / 2);
      const [rimX, rimY] = rimPoint(state.spot, width / 2, height / 2, r);
      const pull =
        1 - Math.min(0.35 * (height / 2), Math.hypot(rimX, rimY)) / Math.max(Math.hypot(rimX, rimY), 0.0001);
      renderer.renderTo(canvas, ctx2d, {
        cx: (PAD + width / 2) * scaleX,
        cy: (PAD + height / 2) * scaleY,
        hx: (width / 2) * scaleX,
        hy: (height / 2) * scaleY,
        radius: r * scaleX,
        ratio: view.ratio,
        spot: state.spot,
        ex: rimX * pull * scaleX,
        ey: rimY * pull * scaleY,
        lineColor: toRgb(s.lineColor),
        baseColor: toRgb(s.baseColor),
        intensity: s.intensity * (state.level + state.press * 0.8),
        winX: s.shineSize / 360 + state.press * 0.06,
        winY: s.shineFade / 360 + 0.0001,
        thickness: s.thickness,
        glow: s.glow
      });
    };

    const frame = (now) => {
      raf = 0;
      if (!visible) return;
      const s = getSettings();
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = aim(s);
      const spinning = s.autoAnimate && !reduce;
      const steering = !!target && target.near > 0;
      if (!state.ready) {
        state.spot = restSpot(s);
        state.level = s.autoAnimate ? 1 : s.idleIntensity;
        state.ready = true;
      }
      let diff = 0;
      if (spinning && !steering) state.spot = wrap(state.spot + (s.speed / TAU) * dt);
      else {
        diff = (steering ? target.spot : restSpot(s)) - state.spot;
        diff -= Math.round(diff);
        state.spot = wrap(state.spot + diff * (1 - Math.exp(-dt * 8)));
      }
      const level = s.autoAnimate ? 1 : s.idleIntensity + (1 - s.idleIntensity) * (target ? target.near : 0);
      state.level += (level - state.level) * (1 - Math.exp(-dt * 7));
      state.press *= Math.exp(-dt * 5);
      draw(s);
      const settling = Math.abs(diff) > 0.0002 || Math.abs(level - state.level) > 0.001 || state.press > 0.002;
      if (settling || (spinning && !steering)) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const measure = (entry) => {
      const cs = getComputedStyle(targetEl);
      const borderLeft = parseFloat(cs.borderLeftWidth) || 0;
      const borderRight = parseFloat(cs.borderRightWidth) || 0;
      const borderTop = parseFloat(cs.borderTopWidth) || 0;
      const borderBottom = parseFloat(cs.borderBottomWidth) || 0;
      if (typeof options.radius !== 'number') {
        view.radius = parseFloat(cs.borderTopLeftRadius) || 18;
      }

      const box = entry?.borderBoxSize?.[0];
      view.width = Math.max(1, box ? box.inlineSize : targetEl.offsetWidth);
      view.height = Math.max(1, box ? box.blockSize : targetEl.offsetHeight);
      view.ratio = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);

      canvas.style.left = `${-(PAD + borderLeft)}px`;
      canvas.style.top = `${-(PAD + borderTop)}px`;
      canvas.style.width = `calc(100% + ${PAD * 2 + borderLeft + borderRight}px)`;
      canvas.style.height = `calc(100% + ${PAD * 2 + borderTop + borderBottom}px)`;

      canvas.width = Math.max(1, Math.round((view.width + PAD * 2) * view.ratio));
      canvas.height = Math.max(1, Math.round((view.height + PAD * 2) * view.ratio));
      if (state.ready) draw(getSettings());
      wake();
    };

    const onPointerMove = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
      wake();
    };

    const onPointerDown = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
      if (!getSettings().disabled) state.press = 1;
      wake();
    };

    const onPointerEnd = (event) => {
      if (event.pointerType === 'mouse') return;
      pointer.known = false;
      wake();
    };

    const onPointerLeave = () => {
      pointer.known = false;
      wake();
    };

    const resizeObserver = new ResizeObserver((entries) => measure(entries[entries.length - 1]));
    resizeObserver.observe(targetEl);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(targetEl);
    const themeObserver = new MutationObserver(() => {
      if (state.ready) draw(getSettings());
      wake();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    targetEl.addEventListener('pointerdown', onPointerDown);
    measure();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      targetEl.removeEventListener('pointerdown', onPointerDown);
    };
  };
})();
