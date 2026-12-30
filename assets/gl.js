// Flowing "silk sky" background plus liquid-metal buttons that reflect it.
(() => {
  const root = document.documentElement;
  const sky = document.getElementById('sky');

  // Shared by both shaders, so the metal mirrors exactly what is behind it.
  const ENV = `
    precision highp float;
    uniform float uTime, uScroll, uAspect;
    uniform vec3 uBg, uSurf, uA, uB;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
      return v;
    }
    vec3 env(vec2 uv){
      vec2 p = vec2(uv.x * uAspect, uv.y - uScroll * 1.3);
      float t = uTime * 0.04;
      vec2 q = vec2(fbm(p * 1.2 + t), fbm(p * 1.2 - t + 5.2));
      float f = fbm(p + q * 1.7 + vec2(t * 0.5, -t));
      float fold = sin((p.x * 1.4 + p.y * 1.1 + q.x * 3.6) * 2.4 - t * 3.0);
      vec3 col = mix(uBg, uSurf, smoothstep(0.3, 0.8, f));
      col = mix(col, uB, smoothstep(0.45, 0.85, q.y) * smoothstep(-0.3, 1.0, fold) * 0.42);
      col += uA * pow(max(fold, 0.0), 12.0) * smoothstep(0.42, 0.75, f) * 0.17;

      // The sun sinks as the page scrolls; night brings out stars.
      vec2 sun = vec2(0.84 * uAspect, 0.9 - uScroll * 1.1);
      float d = distance(vec2(uv.x * uAspect, uv.y), sun);
      vec3 sunCol = mix(uA, uB, smoothstep(0.1, 0.65, uScroll));
      col += sunCol * (exp(-d * 3.4) * 0.3 + exp(-d * 16.0) * 0.22) * (1.0 - smoothstep(0.7, 0.95, uScroll));
      vec2 cell = vec2(uv.x * uAspect, uv.y) * 80.0;
      float star = step(0.985, hash(floor(cell))) * smoothstep(0.22, 0.0, length(fract(cell) - 0.5));
      star *= 0.55 + 0.45 * sin(uTime * 1.6 + hash(floor(cell) + 3.0) * 6.28);
      col += star * smoothstep(0.55, 0.95, uScroll) * 0.9;
      return col;
    }`;

  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

  const SKY = ENV + `
    uniform vec2 uRes;
    void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec3 col = env(uv);
      col = mix(col, uBg, smoothstep(0.35, 1.25, distance(uv, vec2(0.62, 0.6))) * 0.7);
      col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
      gl_FragColor = vec4(col, 1.0);
    }`;

  const METAL = ENV + `
    uniform vec2 uSize, uPointer;
    uniform vec4 uRect;
    uniform vec3 uTint;
    uniform float uRadius, uHover;
    float box(vec2 p){
      vec2 q = abs(p) - uSize * 0.5 + uRadius;
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    }
    void main(){
      vec2 st = gl_FragCoord.xy / uSize;
      vec2 p = gl_FragCoord.xy - uSize * 0.5;
      float d = box(p);
      float alpha = clamp(0.5 - d, 0.0, 1.0);
      float h = clamp(-d / (uSize.y * 0.24), 0.0, 1.0);
      vec2 grad = vec2(box(p + vec2(1,0)) - box(p - vec2(1,0)), box(p + vec2(0,1)) - box(p - vec2(0,1)));
      vec2 n = normalize(grad + 1e-4) * pow(1.0 - h, 1.3);

      float x = p.x / uSize.y;
      float wob = 0.06 * sin(x * 1.6 + uTime * 1.3 + uPointer.x * 4.0) + 0.025 * sin(x * 3.7 - uTime * 0.9);
      vec3 refl = env(uRect.xy + st * uRect.zw + n * 0.3 + wob * 0.2);

      float y = n.y + wob + (st.y - 0.5) * 0.3;
      float soft = smoothstep(0.1, 0.4, y) * (1.0 - smoothstep(0.6, 0.95, y))
                 + 0.6 * smoothstep(-0.95, -0.65, y) * (1.0 - smoothstep(-0.5, -0.2, y));
      float dark = smoothstep(-0.35, -0.05, y) * (1.0 - smoothstep(0.0, 0.2, y));
      vec3 rim = uTint * (0.56 + 0.62 * soft - 0.22 * dark) + refl * 0.7;

      // Satin face stays light so the dark label keeps its contrast.
      float brush = noise(vec2(p.x * 0.015, p.y * 0.9)) - 0.5;
      vec3 face = uTint * (0.84 + 0.2 * smoothstep(-0.1, 1.0, st.y + wob * 0.6) + brush * 0.05) + refl * 0.08;
      face += exp(-distance(st * vec2(uSize.x / uSize.y, 1.0), uPointer * vec2(uSize.x / uSize.y, 1.0)) * 2.6) * uHover * 0.3;

      vec3 col = mix(rim, face, smoothstep(0.2, 0.85, h));
      col += smoothstep(2.5, 0.0, abs(d + 1.5)) * 0.35 * smoothstep(-0.2, 1.0, n.y + 0.4);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0) * alpha, alpha);
    }`;

  function program(gl, frag) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const cache = {};
    return (name) => cache[name] ?? (cache[name] = gl.getUniformLocation(prog, name));
  }

  const hex = (v) => {
    const n = parseInt(v.trim().slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  let palette, tints;
  function readPalette() {
    const css = getComputedStyle(root);
    const get = (name) => hex(css.getPropertyValue(name));
    palette = { uBg: get('--bg'), uSurf: get('--surface'), uA: get('--accent'), uB: get('--accent-2') };
    tints = { silver: [0.86, 0.88, 0.9], copper: [0.93, 0.66, 0.48], accent: get('--accent') };
  }

  let time = 8;
  let scroll = 0;
  function setEnv(gl, u) {
    for (const key in palette) gl.uniform3fv(u(key), palette[key]);
    gl.uniform1f(u('uTime'), time);
    gl.uniform1f(u('uScroll'), scroll);
    gl.uniform1f(u('uAspect'), innerWidth / innerHeight);
  }

  let skyGl, skyU, metalCanvas, metalGl, metalU;
  const options = { alpha: true, antialias: false, powerPreference: 'low-power' };
  function init() {
    skyGl = sky.getContext('webgl', options);
    metalCanvas = document.createElement('canvas');
    metalGl = metalCanvas.getContext('webgl', options);
    if (!skyGl || !metalGl) return false;
    skyU = program(skyGl, SKY);
    metalU = program(metalGl, METAL);
    return true;
  }

  try {
    readPalette();
    if (!init()) return;
  } catch (error) {
    console.warn('WebGL effects disabled:', error.message);
    return; // CSS gradients remain as the fallback.
  }
  root.classList.add('gl');

  const metals = [...document.querySelectorAll('.metal')].map((el) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    const item = { el, canvas, ctx: canvas.getContext('2d'), visible: false, hover: 0, over: false, px: 0.3, py: 0.7 };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      item.px = (e.clientX - r.left) / r.width;
      item.py = 1 - (e.clientY - r.top) / r.height;
      item.over = true;
      dirty = true;
    });
    el.addEventListener('pointerleave', () => { item.over = false; dirty = true; });
    return item;
  });

  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      metals.find((m) => m.el === entry.target).visible = entry.isIntersecting;
    }
    dirty = true;
  });
  metals.forEach((m) => seen.observe(m.el));

  function drawSky() {
    const w = Math.round(innerWidth * 0.6);
    const h = Math.round(innerHeight * 0.6);
    if (sky.width !== w || sky.height !== h) {
      sky.width = w;
      sky.height = h;
    }
    skyGl.viewport(0, 0, w, h);
    setEnv(skyGl, skyU);
    skyGl.uniform2f(skyU('uRes'), w, h);
    skyGl.drawArrays(skyGl.TRIANGLES, 0, 3);
  }

  function drawMetal(m) {
    const rect = m.el.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(m.el.offsetWidth * dpr);
    const h = Math.round(m.el.offsetHeight * dpr);
    if (!w || !h) return;
    if (m.canvas.width !== w || m.canvas.height !== h) {
      m.canvas.width = w;
      m.canvas.height = h;
    }
    // Only grow the shared canvas; resizing it per button is expensive.
    if (metalCanvas.width < w) metalCanvas.width = w;
    if (metalCanvas.height < h) metalCanvas.height = h;
    m.hover += ((m.over ? 1 : 0) - m.hover) * 0.2;

    metalGl.viewport(0, 0, w, h);
    setEnv(metalGl, metalU);
    metalGl.uniform2f(metalU('uSize'), w, h);
    metalGl.uniform1f(metalU('uRadius'), h / 2);
    metalGl.uniform4f(metalU('uRect'), rect.left / innerWidth, 1 - rect.bottom / innerHeight, rect.width / innerWidth, rect.height / innerHeight);
    metalGl.uniform2f(metalU('uPointer'), m.px, m.py);
    metalGl.uniform1f(metalU('uHover'), m.hover);
    metalGl.uniform3fv(metalU('uTint'), tints[m.el.dataset.metal] || tints.silver);
    metalGl.drawArrays(metalGl.TRIANGLES, 0, 3);
    m.ctx.clearRect(0, 0, w, h);
    m.ctx.drawImage(metalCanvas, 0, metalCanvas.height - h, w, h, 0, 0, w, h);
  }

  let dirty = true;
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const moving = root.dataset.motion === 'on';
    if (now - last < 32 || (!moving && !dirty)) return;
    if (moving) time += Math.min(now - last, 100) / 1000;
    last = now;
    dirty = false;
    const max = root.scrollHeight - innerHeight;
    scroll = max > 0 ? Math.min(scrollY / max, 1) : 0;
    drawSky();
    for (const m of metals) if (m.visible) drawMetal(m);
  }
  requestAnimationFrame(frame);

  const invalidate = () => { dirty = true; };
  addEventListener('scroll', invalidate, { passive: true });
  addEventListener('resize', invalidate);
  addEventListener('themechange', () => { readPalette(); dirty = true; });
  addEventListener('motionchange', invalidate);
  document.fonts.ready.then(invalidate);

  sky.addEventListener('webglcontextlost', () => root.classList.remove('gl'));
  metalCanvas.addEventListener('webglcontextlost', () => root.classList.remove('gl'));
})();
