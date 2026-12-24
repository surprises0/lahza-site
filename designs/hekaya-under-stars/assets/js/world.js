/* ============================================================
   LAHZA — the memory world (Three.js)
   عالم خيالي مبني بالكود: سماء متدرجة، جبال بعيدة، جزر طايرة،
   بلورات، غبار سحري، سحاب، وبارالاكس مع حركة الإصبع/الماوس
   ============================================================ */

import { THREE } from '../vendor/three-loader.js';

const SKY_VERT = /* glsl */ `
  varying vec3 vPos;
  void main(){
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  precision mediump float;
  varying vec3 vPos;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBot;
  uniform vec3 uGlow;
  uniform float uTime;

  void main(){
    vec3 dir = normalize(vPos);
    float h = dir.y;
    vec3 col = mix(uBot, uMid, smoothstep(-0.55, 0.12, h));
    col = mix(col, uTop, smoothstep(0.08, 0.85, h));

    // soft glow near the horizon centre
    float d = distance(vec2(dir.x, dir.z * 0.6), vec2(0.0, -0.4));
    col += uGlow * (0.22 * (1.0 - smoothstep(0.0, 0.9, d)));
    col += uGlow * 0.03 * sin(uTime * 0.25 + dir.x * 3.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function radialTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(225,215,255,0.55)');
  g.addColorStop(0.65, 'rgba(150,130,225,0.16)');
  g.addColorStop(1, 'rgba(90,70,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRidge({ width, baseY, height, seed, color, crest, segments = 110 }) {
  const rnd = mulberry32(seed);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = -width / 2 + u * width;
    let y = Math.sin(u * 6.2 + ph[0]) * 0.46
          + Math.sin(u * 13.7 + ph[1]) * 0.24
          + Math.sin(u * 29.3 + ph[2]) * 0.12
          + Math.sin(u * 61.1 + ph[3]) * 0.05;
    y = (y * 0.5 + 0.5);
    pts.push(new THREE.Vector2(x, baseY + y * height));
  }

  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, baseY - height * 2.2);
  pts.forEach((p) => shape.lineTo(p.x, p.y));
  shape.lineTo(width / 2, baseY - height * 2.2);
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
  );

  const group = new THREE.Group();
  group.add(mesh);

  const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({
    color: crest,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  group.add(line);

  return group;
}

function makeIsland({ r, seed, crystal = 0xD9BB83 }) {
  const rnd = mulberry32(seed);
  const g = new THREE.Group();
  const H = r * 2.15;

  /* ---------- جسم الصخرة: كتلة مستديرة مشوّهة، مش مخروط ---------- */
  const rockGeo = new THREE.SphereGeometry(r, 20, 15);
  const pos = rockGeo.attributes.position;
  const colors = [];
  const strata = [
    new THREE.Color(0x9a86c8),
    new THREE.Color(0x7b63b0),
    new THREE.Color(0x5a4791),
    new THREE.Color(0x3f3070),
    new THREE.Color(0x281f52)
  ];
  const gold = new THREE.Color(0xE3C08A);
  const sway = rnd() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const d = Math.max(0, -y / r);
    const shrink = y < 0 ? 1 - 0.74 * Math.pow(d, 0.5) : 1 - 0.05 * (y / r) * (y / r);
    const n = 1
      + 0.20 * Math.sin(a * 2.7 + sway)
      + 0.13 * Math.sin(a * 5.3 - sway * 1.6)
      + 0.10 * Math.sin(y * 2.4 + sway);
    x = x * shrink * n * 1.12;
    z = z * shrink * n * 0.96;
    y = y * 0.92 + Math.sin(a * 3.3 + sway) * r * 0.06;
    const floorY = -r * 1.02;
    if (y < floorY) y = floorY + (y - floorY) * 0.25;

    pos.setX(i, x); pos.setY(i, y); pos.setZ(i, z);

    const t = THREE.MathUtils.clamp((0.62 - y / r) / 1.5, 0, 1);
    const band = Math.min(4, Math.floor(t * 5.0));
    const col = strata[band].clone();
    if (t < 0.14) col.lerp(gold, 0.30 * (1 - t / 0.14));
    col.multiplyScalar(0.82 + 0.32 * (0.5 + 0.5 * Math.sin(a * 4.9 + y * 1.7 + sway)));
    colors.push(col.r, col.g, col.b);
  }
  rockGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  rockGeo.computeVertexNormals();

  const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, metalness: 0.02,
    flatShading: true, emissive: 0x150f2e, emissiveIntensity: 0.30
  }));
  g.add(rock);

  /* ---------- سطح الجزيرة: عشب/طحالب بحواف غير متماثلة ---------- */
  const mossGeo = new THREE.SphereGeometry(r * 0.99, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const mp = mossGeo.attributes.position;
  const mossCols = [];
  const cMossA = new THREE.Color(0x86996a);
  const cMossB = new THREE.Color(0x4d5c40);
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i);
    const a = Math.atan2(z, x);
    const n = 1 + (Math.sin(a * 3.1 + sway) * 0.10 + Math.sin(a * 6.7 - sway) * 0.06);
    mp.setX(i, x * n);
    mp.setZ(i, z * n);
    mp.setY(i, y + Math.sin(a * 4.1 + sway) * r * 0.035);
    const c = cMossB.clone().lerp(cMossA, 0.30 + 0.70 * Math.min(1, y / (r * 0.55)));
    mossCols.push(c.r, c.g, c.b);
  }
  mossGeo.setAttribute('color', new THREE.Float32BufferAttribute(mossCols, 3));
  mossGeo.computeVertexNormals();
  const moss = new THREE.Mesh(mossGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, metalness: 0.0, flatShading: true,
    emissive: 0x1e2a19, emissiveIntensity: 0.45
  }));
  moss.scale.set(1.0, 0.26, 1.0);
  moss.position.y = r * 0.55;
  g.add(moss);

  /* ---------- ظل واضح تحتها ---------- */
  const shade = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture(), color: 0x04030c, transparent: true,
    opacity: 0.72, depthWrite: false, blending: THREE.NormalBlending, fog: false
  }));
  shade.scale.set(r * 3.4, r * 2.0, 1);
  shade.position.y = -r * 1.5;
  g.add(shade);

  /* ---------- ضوء دهبي بيمسك الحافة ---------- */
  for (let i = 0; i < 3; i++) {
    const a = sway + i * 2.1 + rnd() * 0.5;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: radialTexture(), color: 0xEBC98F, transparent: true,
      opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    const s = r * (0.5 + rnd() * 0.35);
    gl.scale.set(s, s, 1);
    gl.position.set(Math.cos(a) * r * 0.95, -r * 0.12 - rnd() * r * 0.3, Math.sin(a) * r * 0.9);
    g.add(gl);
  }

  /* ---------- بلورات ---------- */
  const crystalCount = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < crystalCount; i++) {
    const h = r * (0.12 + rnd() * 0.14);
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.085, h, 6),
      new THREE.MeshBasicMaterial({ color: crystal, transparent: true, opacity: 0.92, fog: false })
    );
    const a = rnd() * Math.PI * 2;
    const rad = rnd() * r * 0.55;
    c.position.set(Math.cos(a) * rad, h * 0.4 + r * 0.62, Math.sin(a) * rad);
    c.rotation.z = (rnd() - 0.5) * 0.3;
    g.add(c);
  }

  /* ---------- حجر صغير عايم ---------- */
  const debris = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.2, 0), new THREE.MeshStandardMaterial({
    color: 0x453473, roughness: 0.95, flatShading: true, emissive: 0x17102f, emissiveIntensity: 0.45
  }));
  debris.position.set(r * 0.85, -r * 1.7, r * 0.3);
  debris.rotation.set(rnd(), rnd(), rnd());
  g.add(debris);

  /* ---------- هالة خارجية خفيفة ---------- */
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture(), color: 0xb79bf0, transparent: true,
    opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }));
  halo.scale.set(r * 4.6, r * 4.6, 1);
  halo.position.y = -r * 0.4;
  g.add(halo);

  return g;
}


/* ============================================================
   THEMED WORLDS — 05 المدينة / 06 الورق / 07 الفجر
   كل فصل ليه عالمه المرسوم بالكود، مش نفس المشهد بلون تاني
   ============================================================ */

function canvasTexture(draw, W, H) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  draw(x, W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

/* 05 — مدينة بالليل: عمارات، شبابيك مولّعة، نيون، أرض مبلولة */
function cityTexture() {
  return canvasTexture((x, W, H) => {
    const rnd = mulberry32(24680);
    const groundY = H * 0.74;

    let g = x.createLinearGradient(0, H * 0.26, 0, groundY);
    g.addColorStop(0, 'rgba(255,150,90,0)');
    g.addColorStop(1, 'rgba(255,140,80,0.24)');
    x.fillStyle = g; x.fillRect(0, H * 0.26, W, groundY - H * 0.26);

    const lit = ['#FFD9A0', '#FFB570', '#FFF0C8', '#FFC98A', '#9FE6FF'];
    const rows = [
      { n: 32, col: '#191434', alpha: 0.55, win: 0.28, minH: 0.10, maxH: 0.30, wMin: 40, wMax: 110 },
      { n: 24, col: '#0E0B20', alpha: 0.92, win: 0.40, minH: 0.16, maxH: 0.48, wMin: 55, wMax: 150 }
    ];

    rows.forEach((row) => {
      let cx = -70;
      for (let i = 0; i < row.n; i++) {
        const w = row.wMin + rnd() * (row.wMax - row.wMin);
        const h = H * (row.minH + rnd() * (row.maxH - row.minH));
        const bx = cx + rnd() * 26;
        const by = groundY - h;
        x.globalAlpha = row.alpha;
        x.fillStyle = row.col;
        x.fillRect(bx, by, w, h);
        if (rnd() < 0.3) x.fillRect(bx + w * 0.32, by - 8 - rnd() * 16, w * 0.14, 22);
        x.globalAlpha = 1;

        const cols = Math.max(2, Math.floor(w / 17));
        const rws = Math.max(3, Math.floor(h / 21));
        const padX = w * 0.12, padY = 12;
        const cw = (w - padX * 2) / cols, chh = (h - padY) / rws;
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rws; r++) {
            if (rnd() > row.win) continue;
            x.fillStyle = lit[(rnd() * lit.length) | 0];
            x.globalAlpha = 0.26 + rnd() * 0.64;
            x.fillRect(bx + padX + c * cw + cw * 0.18, by + padY + r * chh + chh * 0.22,
              Math.max(2, cw * 0.5), Math.max(2, chh * 0.4));
          }
        }
        x.globalAlpha = 1;
        cx = bx + w + 6 + rnd() * 18;
      }
    });

    const neon = ['#FF4FA3', '#5FE0FF', '#FFB347', '#B87BFF', '#7BFFD0'];
    for (let i = 0; i < 8; i++) {
      const c = neon[(rnd() * neon.length) | 0];
      const bx = 40 + rnd() * (W - 120);
      const by = groundY - 70 - rnd() * 250;
      const vert = rnd() < 0.45;
      x.save();
      x.shadowColor = c; x.shadowBlur = 36;
      x.fillStyle = c; x.globalAlpha = 0.8;
      x.fillRect(bx, by, vert ? 9 : 54 + rnd() * 90, vert ? 66 + rnd() * 120 : 12 + rnd() * 9);
      x.restore();
    }

    const gr = x.createLinearGradient(0, groundY, 0, H);
    gr.addColorStop(0, '#120D22');
    gr.addColorStop(1, '#05030C');
    x.fillStyle = gr; x.fillRect(0, groundY, W, H - groundY);

    const band = x.createLinearGradient(0, groundY - 4, 0, groundY + 70);
    band.addColorStop(0, 'rgba(255,175,115,0.20)');
    band.addColorStop(1, 'rgba(255,175,115,0)');
    x.fillStyle = band; x.fillRect(0, groundY - 4, W, 74);

    for (let i = 0; i < 95; i++) {
      const rx = rnd() * W;
      const rh = 26 + rnd() * (H - groundY - 30);
      const c = lit[(rnd() * lit.length) | 0];
      const rg = x.createLinearGradient(0, groundY, 0, groundY + rh);
      rg.addColorStop(0, c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.save();
      x.shadowColor = c; x.shadowBlur = 14;
      x.globalAlpha = 0.05 + rnd() * 0.11;
      x.fillStyle = rg;
      x.fillRect(rx, groundY, 3 + rnd() * 12, rh);
      x.restore();
    }
    x.globalAlpha = 1;
  }, 2048, 1024);
}

/* 06 — ورقة ولمبة: غرفة دافية، لهب لمبة، ألياف ورق، سطح مكتب تحت */
function paperTexture() {
  return canvasTexture((x, W, H) => {
    const rnd = mulberry32(777);

    let g = x.createLinearGradient(0, 0, W * 0.35, H);
    g.addColorStop(0, '#3E2716');
    g.addColorStop(0.45, '#6B4622');
    g.addColorStop(0.8, '#96663A');
    g.addColorStop(1, '#54351A');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    const lamp = x.createRadialGradient(W * 0.74, H * 0.16, 0, W * 0.74, H * 0.16, W * 0.6);
    lamp.addColorStop(0, 'rgba(255,232,182,0.72)');
    lamp.addColorStop(0.32, 'rgba(255,200,132,0.28)');
    lamp.addColorStop(1, 'rgba(255,180,110,0)');
    x.fillStyle = lamp; x.fillRect(0, 0, W, H);

    for (let i = 0; i < 3000; i++) {
      const fx = rnd() * W, fy = rnd() * H, len = 5 + rnd() * 26, ang = (rnd() - 0.5) * 0.5;
      x.strokeStyle = rnd() < 0.5 ? 'rgba(255,242,214,0.055)' : 'rgba(52,30,10,0.055)';
      x.lineWidth = 0.8;
      x.beginPath(); x.moveTo(fx, fy);
      x.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len); x.stroke();
    }

    const desk = x.createLinearGradient(0, H * 0.78, 0, H);
    desk.addColorStop(0, 'rgba(40,22,8,0)');
    desk.addColorStop(0.4, 'rgba(36,19,7,0.72)');
    desk.addColorStop(1, 'rgba(22,11,4,0.96)');
    x.fillStyle = desk; x.fillRect(0, H * 0.78, W, H * 0.22);

    const vig = x.createRadialGradient(W / 2, H * 0.42, H * 0.22, W / 2, H * 0.42, H * 0.98);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(16,8,2,0.78)');
    x.fillStyle = vig; x.fillRect(0, 0, W, H);
  }, 2048, 1024);
}

/* 07 — الفجر: شمس بتطلع، أشعة، وسلسلة جبال على الأفق */
function dawnTexture() {
  return canvasTexture((x, W, H) => {
    const rnd = mulberry32(1357);
    const horizon = H * 0.68;

    const sun = x.createRadialGradient(W * 0.5, horizon + 10, 0, W * 0.5, horizon + 10, W * 0.45);
    sun.addColorStop(0, 'rgba(255,246,214,0.95)');
    sun.addColorStop(0.12, 'rgba(255,214,150,0.6)');
    sun.addColorStop(0.45, 'rgba(255,170,130,0.2)');
    sun.addColorStop(1, 'rgba(255,150,130,0)');
    x.fillStyle = sun; x.fillRect(0, 0, W, H);

    for (let i = 0; i < 22; i++) {
      const a = Math.PI + 0.18 + rnd() * (Math.PI - 0.36);
      const len = 320 + rnd() * 620;
      const rg = x.createLinearGradient(W * 0.5, horizon + 10,
        W * 0.5 + Math.cos(a) * len, horizon + 10 + Math.sin(a) * len);
      rg.addColorStop(0, 'rgba(255,235,200,0.10)');
      rg.addColorStop(1, 'rgba(255,235,200,0)');
      x.strokeStyle = rg;
      x.lineWidth = 6 + rnd() * 26;
      x.beginPath(); x.moveTo(W * 0.5, horizon + 10);
      x.lineTo(W * 0.5 + Math.cos(a) * len, horizon + 10 + Math.sin(a) * len);
      x.stroke();
    }

    x.beginPath();
    x.moveTo(0, H);
    x.lineTo(0, horizon + 46);
    for (let px = 0; px <= W; px += 32) {
      const y = horizon + 46 - (Math.sin(px * 0.0031) * 30 + Math.sin(px * 0.0107 + 1.3) * 15 + rnd() * 9);
      x.lineTo(px, y);
    }
    x.lineTo(W, H); x.closePath();
    const ridge = x.createLinearGradient(0, horizon - 40, 0, H);
    ridge.addColorStop(0, '#6B3548');
    ridge.addColorStop(1, '#2A1220');
    x.fillStyle = ridge; x.fill();

    const haze = x.createLinearGradient(0, horizon - 30, 0, horizon + 90);
    haze.addColorStop(0, 'rgba(255,205,160,0)');
    haze.addColorStop(0.5, 'rgba(255,205,160,0.22)');
    haze.addColorStop(1, 'rgba(255,205,160,0)');
    x.fillStyle = haze; x.fillRect(0, horizon - 30, W, 120);
  }, 2048, 1024);
}

export function createWorld(canvas, opts = {}) {
  const quality = opts.quality || 'high';
  const low = quality === 'low';
  const reduceMotion = !!opts.reduceMotion;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !low,
      alpha: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false
    });
  } catch (err) {
    throw new Error('webgl-unavailable');
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.2 : 1.9));
  renderer.setClearColor(0x0a0b1c, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x171136, 0.0125);

  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 400);
  camera.position.set(0, 0.5, 10);

  const camTarget = { x: 0, y: 0.5, z: 10 };

  /* ---------- sky ---------- */
  const skyUniforms = {
    uTop: { value: new THREE.Color(0x050616) },
    uMid: { value: new THREE.Color(0x241a52) },
    uBot: { value: new THREE.Color(0x4a3480) },
    uGlow: { value: new THREE.Color(0x9b7ce6) },
    uTime: { value: 0 }
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(220, 32, 24),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  scene.add(sky);

  /* ---------- stars ---------- */
  const glowTex = radialTexture();
  const sCount = low ? 520 : 1200;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(sCount * 3);
  const sCol = new Float32Array(sCount * 3);
  const cGold = new THREE.Color(0xF3D49B);
  const cLav = new THREE.Color(0xCFC0FF);
  for (let i = 0; i < sCount; i++) {
    const r = 70 + Math.random() * 110;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 1.35 - 0.35);
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.9 - 6;
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = Math.random() < 0.14 ? cGold : cLav;
    sCol[i * 3] = c.r; sCol[i * 3 + 1] = c.g; sCol[i * 3 + 2] = c.b;
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({
    size: 1.15,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false
  }));
  scene.add(stars);

  /* ---------- ridges ---------- */
  const ridges = new THREE.Group();
  ridges.add(makeRidge({ width: 260, baseY: -9, height: 26, seed: 11, color: 0x2b2159, crest: 0x7d64cf, segments: 130 }));
  ridges.children[0].position.set(0, 0, -78);
  ridges.add(makeRidge({ width: 220, baseY: -9, height: 20, seed: 42, color: 0x362a68, crest: 0x9c84e8, segments: 120 }));
  ridges.children[1].position.set(0, -1.5, -58);
  ridges.add(makeRidge({ width: 170, baseY: -9.5, height: 15, seed: 77, color: 0x43337c, crest: 0xb79ffb, segments: 110 }));
  ridges.children[2].position.set(0, -2.5, -40);
  scene.add(ridges);

  /* ---------- moon ---------- */
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xc0aef8, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }));
  moonGlow.scale.set(30, 30, 1);
  moonGlow.position.set(-9, 12.5, -56);
  scene.add(moonGlow);

  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(3.0, 64),
    new THREE.MeshBasicMaterial({ color: 0xe6dcff, transparent: true, opacity: 0.72, fog: false })
  );
  moon.position.set(-9, 12.5, -55);
  scene.add(moon);

  const moonRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.5, 0.04, 6, 96),
    new THREE.MeshBasicMaterial({
      color: 0xd9bb83, transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    })
  );
  moonRing.position.set(-9, 12.5, -55.5);
  moonRing.rotation.set(1.28, 0.3, 0);
  scene.add(moonRing);

  /* ---------- islands ---------- */
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const islandSpecs = [
    { x: -5.0, y: 0.2, z: -16.5, r: 2.8, seed: 3, crystal: 0xD9BB83 },
    { x: 6.4, y: 1.4, z: -22, r: 2.2, seed: 8, crystal: 0xB9A8F0 },
    { x: -9.6, y: -3.0, z: -30, r: 2.0, seed: 15, crystal: 0xD9BB83 },
    { x: 10.2, y: -4.4, z: -36, r: 2.2, seed: 22, crystal: 0x9fb4ff },
    { x: 1.6, y: 6.6, z: -50, r: 2.6, seed: 31, crystal: 0xB9A8F0 }
  ];
  const islands = [];
  islandSpecs.forEach((spec, i) => {
    const isl = makeIsland(spec);
    isl.position.set(spec.x, spec.y, spec.z);
    isl.userData = { baseY: spec.y, phase: i * 1.7, drift: 0.1 + i * 0.03 };
    worldGroup.add(isl);
    islands.push(isl);
  });

  /* ---------- dust ---------- */
  const dCount = low ? 320 : 900;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(dCount * 3);
  const dSpeed = new Float32Array(dCount);
  for (let i = 0; i < dCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 30;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    dPos[i * 3 + 2] = -20 + Math.random() * 22;
    dSpeed[i] = 0.08 + Math.random() * 0.22;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({
    size: 0.13,
    map: glowTex,
    color: 0xd8ccff,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false
  }));
  scene.add(dust);

  /* ---------- clouds ---------- */
  const clouds = [];
  for (let i = 0; i < (low ? 3 : 6); i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7d68c4,
      transparent: true,
      opacity: 0.11 + Math.random() * 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const s = 16 + Math.random() * 16;
    sprite.scale.set(s, s * 0.32, 1);
    sprite.position.set((Math.random() - 0.5) * 40, -4.2 + Math.random() * 1.6, -14 - Math.random() * 26);
    sprite.userData.speed = 0.06 + Math.random() * 0.1;
    scene.add(sprite);
    clouds.push(sprite);
  }


  /* ---------- themed worlds (05 city / 06 paper / 07 dawn) ---------- */
  const themeGroup = new THREE.Group();
  scene.add(themeGroup);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const TEX_ASPECT = 2;

  function themedPlane(tex) {
    const m = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false
    }));
    m.position.set(0, 0.5, -58);
    m.visible = false;
    m.renderOrder = -1;
    themeGroup.add(m);
    return m;
  }
  const cityMesh = themedPlane(cityTexture());
  const paperMesh = themedPlane(paperTexture());
  const dawnMesh = themedPlane(dawnTexture());

  function fitPlanes() {
    const dist = camera.position.z - (-58);
    const vh = 2 * Math.tan((camera.fov * Math.PI / 180) / 2) * dist;
    const vw = vh * camera.aspect;
    let ph = vh * 1.16, pw = ph * TEX_ASPECT;
    if (pw < vw * 1.16) { pw = vw * 1.16; ph = pw / TEX_ASPECT; }
    [cityMesh, paperMesh, dawnMesh].forEach((m) => m.scale.set(pw, ph, 1));
  }

  /* motes rising at dawn */
  const moteCount = low ? 90 : 170;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  const moteSpd = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 34;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 22;
    motePos[i * 3 + 2] = -34 + Math.random() * 22;
    moteSpd[i] = 0.25 + Math.random() * 0.65;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    size: 0.22, map: glowTex, color: 0xFFD9B0, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false
  }));
  motes.visible = false;
  scene.add(motes);

  /* ---------- lights ---------- */
  scene.add(new THREE.AmbientLight(0x6a5aa8, 1.05));
  const key = new THREE.DirectionalLight(0xc9b8ff, 1.15);
  key.position.set(-6, 9, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9bb83, 0.55);
  rim.position.set(7, 3, -8);
  scene.add(rim);
  const core = new THREE.PointLight(0xb9a8f0, 2.4, 40, 2);
  core.position.set(0, 0.4, 1);
  scene.add(core);


  /* ---------- themes ---------- */
  const THEMES = {
    night: {
      top: 0x050616, mid: 0x241a52, bot: 0x4a3480, glow: 0x9b7ce6,
      stars: 0.85, moon: true, islands: true, ridges: true, set: null,
      fog: 0.0125, fogCol: 0x171136, dust: 0xd8ccff, dustOp: 0.7
    },
    city: {
      top: 0x03030A, mid: 0x0A0B1C, bot: 0x1B1424, glow: 0x6B3018,
      stars: 0.18, moon: false, islands: false, ridges: false, set: 'city',
      fog: 0.011, fogCol: 0x090713, dust: 0xFFC9A0, dustOp: 0.42
    },
    paper: {
      top: 0x2A1A0C, mid: 0x6B4622, bot: 0xC08A4E, glow: 0xFFCF8F,
      stars: 0, moon: false, islands: false, ridges: false, set: 'paper',
      fog: 0.008, fogCol: 0x3A2512, dust: 0xFFE0B0, dustOp: 0.4
    },
    dawn: {
      top: 0x4A3363, mid: 0xC97F86, bot: 0xF8D2A0, glow: 0xFFC98A,
      stars: 0.08, moon: false, islands: false, ridges: false, set: 'dawn',
      fog: 0.007, fogCol: 0x8A5560, dust: 0xFFD2A8, dustOp: 0.5
    }
  };

  function setTheme(name) {
    const t = THEMES[name] || THEMES.night;
    skyUniforms.uTop.value.setHex(t.top);
    skyUniforms.uMid.value.setHex(t.mid);
    skyUniforms.uBot.value.setHex(t.bot);
    skyUniforms.uGlow.value.setHex(t.glow);

    stars.material.opacity = t.stars;
    stars.visible = t.stars > 0.01;
    moon.visible = t.moon;
    moonGlow.visible = t.moon;
    moonRing.visible = t.moon;
    islands.forEach((o) => { o.visible = t.islands; });
    ridges.visible = t.ridges;
    cityMesh.visible = t.set === 'city';
    paperMesh.visible = t.set === 'paper';
    dawnMesh.visible = t.set === 'dawn';
    motes.visible = t.set === 'dawn';
    clouds.forEach((c) => { c.visible = !t.set; });

    dust.material.color.setHex(t.dust);
    dust.material.opacity = t.dustOp;

    scene.fog.density = t.fog;
    scene.fog.color.setHex(t.fogCol);
    renderer.setClearColor(t.bot, 1);
    fitPlanes();
  }

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let raf = null;
  let visible = false;
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const spread = Math.max(0.62, Math.min(1.1, camera.aspect / 1.35));
    islands.forEach((isl, i) => {
      const spec = islandSpecs[i];
      isl.position.x = spec.x * spread;
    });
    fitPlanes();
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!visible) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    skyUniforms.uTime.value = t;

    smoothX += (pointerX - smoothX) * 0.045;
    smoothY += (pointerY - smoothY) * 0.045;

    const bob = reduceMotion ? 0 : Math.sin(t * 0.32) * 0.12;
    camera.position.x = camTarget.x + smoothX * 1.0;
    camera.position.y = camTarget.y + bob + smoothY * 0.55;
    camera.position.z = camTarget.z;
    camera.lookAt(0, 0.1, -6);

    if (!reduceMotion) {
      islands.forEach((isl) => {
        isl.position.y = isl.userData.baseY + Math.sin(t * 0.42 + isl.userData.phase) * isl.userData.drift * 1.6;
        isl.rotation.y = Math.sin(t * 0.12 + isl.userData.phase) * 0.12;
      });

      const arr = dGeo.attributes.position.array;
      for (let i = 0; i < dCount; i++) {
        arr[i * 3 + 1] += dSpeed[i] * dt;
        if (arr[i * 3 + 1] > 7) arr[i * 3 + 1] = -7;
        arr[i * 3] += Math.sin(t * 0.4 + i) * dt * 0.05;
      }
      dGeo.attributes.position.needsUpdate = true;

      clouds.forEach((c) => {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 24) c.position.x = -24;
      });

      stars.rotation.y += dt * 0.004;
      core.intensity = 2.2 + Math.sin(t * 0.9) * 0.35;

      if (motes.visible) {
        const mp = moteGeo.attributes.position.array;
        for (let i = 0; i < moteCount; i++) {
          mp[i * 3 + 1] += moteSpd[i] * dt * 1.5;
          if (mp[i * 3 + 1] > 12) mp[i * 3 + 1] = -12;
          mp[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.08;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
    }

    renderer.render(scene, camera);
  }

  function onPointer(e) {
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    pointerX = (x / window.innerWidth - 0.5) * 2;
    pointerY = (y / window.innerHeight - 0.5) * 2;
  }

  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('touchmove', onPointer, { passive: true });
  window.addEventListener('resize', resize);

  resize();
  frame();

  return {
    resize,
    setTheme,
    setVisible(v) {
      visible = v;
      if (v) clock.getDelta();
    },
    // انتقال الفصل: كاميرا بتتراجع وبعدين تدخل، فيبقى الفصل الجديد جاي من عمق
    pushTransition(dir) {
      if (reduceMotion) return;
      const g = window.gsap;
      if (!g) return;
      g.killTweensOf(camTarget);
      const back = camTarget.z + 3.4 * (dir >= 0 ? 1 : -1);
      g.timeline()
        .to(camTarget, { z: back, duration: 0.55, ease: 'power2.in' })
        .to(camTarget, { z: camTarget.z - 3.4 * (dir >= 0 ? 1 : -1), duration: 1.0, ease: 'power3.out' });
    },
    setChapter(i) {
      if (reduceMotion) return;
      const g = window.gsap;
      const targetX = (i % 2 === 0 ? 1 : -1) * 0.35;
      const targetY = 0.5 + (i % 3) * 0.14;
      if (!g) { camTarget.x = targetX; camTarget.y = targetY; return; }
      g.to(camTarget, { x: targetX, y: targetY, duration: 2.2, ease: 'power2.out' });
      g.to(worldGroup.rotation, { y: (i - 2) * 0.03, duration: 2.4, ease: 'power2.out' });
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('touchmove', onPointer);
      window.removeEventListener('resize', resize);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    }
  };
}
