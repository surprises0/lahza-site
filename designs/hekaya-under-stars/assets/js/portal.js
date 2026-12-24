/* ============================================================
   LAHZA — THE DOOR (Three.js)
   باب حجري مقوّس: إطار له سماكة، غشاء بيلمع، عالم مضاء من وراه،
   نور دافي بيتسرّب على الأرض، وشرايط طاقة بتلف حوالين الإطار.
   ============================================================ */

import { THREE } from '../vendor/three-loader.js';

const MEMBRANE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vLocal;
  void main(){
    vUv = uv;
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MEMBRANE_FRAG = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  varying vec2 vLocal;
  uniform float uTime;
  uniform float uPower;
  uniform vec3 uWarm;
  uniform vec3 uCool;


  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p){
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i), b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main(){
    vec2 uv = vUv;
    float t = uTime;

    // تموّجات رقيقة زي سطح ماء/غشاء
    float n1 = noise(uv * vec2(4.0, 6.0) + vec2(t * 0.12, -t * 0.22));
    float n2 = noise(uv * vec2(9.0, 13.0) - vec2(t * 0.18, t * 0.09));
    float film = mix(n1, n2, 0.45);

    // نبض الموجة وقت الفتح
    float ripple = sin((uv.y * 8.0) - t * 3.0 + uPower * 8.0) * 0.5 + 0.5;
    film = mix(film, ripple, uPower * 0.55);

    // الفتحة نور، مش صورة: مفيش مستطيل ولا أفق مرسوم جوه القوس
    vec2 c = vec2(0.0, -0.02);
    vec2 dv = (vLocal - c) * vec2(0.60, 0.80);
    float r = length(dv);
    float core = smoothstep(1.40, 0.0, r);          // ١ في النص
    float fill = smoothstep(1.58, 0.98, r);         // الفتحة كلها مولّعة

    // حواف ناعمة: النور بيخفّ قبل ما يوصل لخط الإطار، فمفيش حافة مستقيمة جوه القوس
    float sx = smoothstep(1.06, 0.58, abs(vLocal.x));
    float sy = smoothstep(-1.32, -0.88, vLocal.y);
    float st = smoothstep(1.22, 0.90, vLocal.y);
    float shape = sx * sy * st;

    // شعاعات ناعمة جوّه الفتحة
    float ang = atan(dv.y, dv.x);
    float rays = 0.5 + 0.5 * sin(ang * 6.0 + t * 0.30 + film * 2.4);
    rays *= smoothstep(1.35, 0.10, r) * 0.5;

    vec3 col = mix(uCool * 0.30, uWarm * 1.05, fill);
    col += vec3(1.0, 0.90, 0.72) * pow(clamp(core, 0.0, 1.0), 3.2) * (0.34 + uPower * 0.95);
    col += uWarm * rays * (0.12 + uPower * 0.45);
    col += uWarm * smoothstep(1.30, 0.95, r) * 0.28;   // حرف الفتحة مولّع

    // وقت المرور الفتحة بتبقى ضوء ساطع، بس بيفضل دافي
    float burn = clamp(uPower * 0.42, 0.0, 0.80) * smoothstep(0.0, 0.40, core);
    col = mix(col, vec3(1.0, 0.93, 0.80), burn);

    float alpha = clamp((0.90 + uPower * 0.10) * fill * shape, 0.0, 1.0);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

function radialTexture(inner = 'rgba(255,238,205,1)', mid = 'rgba(226,186,130,0.45)', outer = 'rgba(120,90,190,0)') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* العالم اللي ورا الباب: ضوء دافي + ظلال جبال بعيدة */
function behindWorldTexture() {
  const w = 1024, h = 1024;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b1540');
  sky.addColorStop(0.32, '#4a3480');
  sky.addColorStop(0.58, '#a06a9e');
  sky.addColorStop(0.72, '#e8a86a');
  sky.addColorStop(0.8, '#f7d19a');
  sky.addColorStop(1, '#5a3f6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // هالة شمس على الأفق
  const sun = ctx.createRadialGradient(w * 0.5, h * 0.74, 0, w * 0.5, h * 0.74, w * 0.46);
  sun.addColorStop(0, 'rgba(255,244,214,0.95)');
  sun.addColorStop(0.18, 'rgba(255,220,160,0.65)');
  sun.addColorStop(0.55, 'rgba(240,170,120,0.22)');
  sun.addColorStop(1, 'rgba(240,170,120,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // نجوم خفيفة
  ctx.fillStyle = 'rgba(255,245,230,0.75)';
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h * 0.45;
    const r = Math.random() * 1.6 + 0.4;
    ctx.globalAlpha = 0.25 + Math.random() * 0.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // جبال بعيدة
  ctx.fillStyle = 'rgba(64,44,104,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  for (let x = 0; x <= w; x += 12) {
    const y = h * 0.78 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017 + 1.1) * 18 - Math.sin(x * 0.041 + 2.4) * 7;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  // تلال قريبة
  ctx.fillStyle = 'rgba(34,23,62,0.95)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.9);
  for (let x = 0; x <= w; x += 10) {
    const y = h * 0.9 - Math.sin(x * 0.012 + 2.2) * 26 - Math.sin(x * 0.03) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  // أنوار بعيدة
  for (let i = 0; i < 16; i++) {
    const x = Math.random() * w;
    const y = h * (0.84 + Math.random() * 0.08);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
    g.addColorStop(0, 'rgba(255,226,170,0.85)');
    g.addColorStop(1, 'rgba(255,226,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 14, y - 14, 28, 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPortal(canvas, opts = {}) {
  const quality = opts.quality || 'high';
  const low = quality === 'low';
  const reduceMotion = !!opts.reduceMotion;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2));
  renderer.setClearColor(0x05060f, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080f, 0.03);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);
  camera.position.set(0, 0.35, 6.2);

  const doorGroup = new THREE.Group();
  scene.add(doorGroup);

  /* ---------- ثوابت الباب ---------- */
  const OPEN_W = 1.1;      // نصف عرض الفتحة
  const OPEN_BOTTOM = -1.35;
  const SPRING = 0.15;     // بداية القوس
  const FRAME_T = 0.15;    // سماكة الإطار

  /* ---------- الأرض + بركة النور ---------- */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ color: 0x0d0b1e, roughness: 1, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = OPEN_BOTTOM - 0.02;
  scene.add(floor);

  const lightPool = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 3.6),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(255,226,170,0.85)', 'rgba(220,170,110,0.28)', 'rgba(120,90,190,0)'),
      transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    })
  );
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(0, OPEN_BOTTOM + 0.01, 0.75);
  scene.add(lightPool);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.2),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0)'),
      transparent: true, opacity: 0.85, depthWrite: false, fog: false
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, OPEN_BOTTOM + 0.02, -0.35);
  scene.add(shadow);

  /* ---------- العالم اللي ورا ---------- */
  /* ---------- الغشاء ---------- */
  const membraneShape = new THREE.Shape();
  membraneShape.moveTo(-OPEN_W, OPEN_BOTTOM);
  membraneShape.lineTo(-OPEN_W, SPRING);
  membraneShape.absarc(0, SPRING, OPEN_W, Math.PI, 0, true);
  membraneShape.lineTo(OPEN_W, OPEN_BOTTOM);
  membraneShape.closePath();

  const membraneUniforms = {
    uTime: { value: 0 },
    uPower: { value: 0 },
    uWarm: { value: new THREE.Color(0xFFD79A) },
    uCool: { value: new THREE.Color(0x6a52c8) },
  };

  const membrane = new THREE.Mesh(
    new THREE.ShapeGeometry(membraneShape, 48),
    new THREE.ShaderMaterial({
      uniforms: membraneUniforms,
      vertexShader: MEMBRANE_VERT,
      fragmentShader: MEMBRANE_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  membrane.position.z = -0.52;
  doorGroup.add(membrane);

  /* ---------- الحيطة: سماكة حقيقية + نفق ------------- */
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-OPEN_W - FRAME_T * 2.4, OPEN_BOTTOM - 0.08);
  wallShape.lineTo(-OPEN_W - FRAME_T * 2.4, SPRING);
  wallShape.absarc(0, SPRING, OPEN_W + FRAME_T * 2.4, Math.PI, 0, true);
  wallShape.lineTo(OPEN_W + FRAME_T * 2.4, OPEN_BOTTOM - 0.08);
  wallShape.closePath();
  const wallHole = new THREE.Path();
  wallHole.moveTo(-OPEN_W, OPEN_BOTTOM);
  wallHole.lineTo(-OPEN_W, SPRING);
  wallHole.absarc(0, SPRING, OPEN_W, Math.PI, 0, true);
  wallHole.lineTo(OPEN_W, OPEN_BOTTOM);
  wallHole.closePath();
  wallShape.holes.push(wallHole);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x1a1533, roughness: 0.96, metalness: 0.04,
    emissive: 0x0f0b26, emissiveIntensity: 0.55, side: THREE.DoubleSide
  });
  const wall = new THREE.Mesh(
    new THREE.ExtrudeGeometry(wallShape, { depth: 0.95, bevelEnabled: false, curveSegments: low ? 24 : 44 }),
    wallMat
  );
  wall.position.z = 0.3;      // من ٠.٣ لـ -٠.٦٥: النفق جوّه الحيطة
  doorGroup.add(wall);

  // حافة النفق مولّعة (حواف الفتحة الداخلية)
  const revealLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(
      (() => {
        const pts = [];
        const N = low ? 40 : 90;
        for (let i = 0; i <= N; i++) {
          const a = Math.PI - (i / N) * Math.PI;
          pts.push(new THREE.Vector3(Math.cos(a) * OPEN_W, SPRING + Math.sin(a) * OPEN_W, 0.3));
        }
        pts.push(new THREE.Vector3(OPEN_W, OPEN_BOTTOM, 0.3));
        pts.push(new THREE.Vector3(-OPEN_W, OPEN_BOTTOM, 0.3));
        pts.push(new THREE.Vector3(-OPEN_W, SPRING, 0.3));
        return pts;
      })()
    ),
    new THREE.LineBasicMaterial({ color: 0xFFD79A, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  doorGroup.add(revealLine);

  /* ---------- شعاع النور على الأرض ---------- */
  function beamTexture() {
    const w = 64, h = 256;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,226,170,0.95)');
    g.addColorStop(0.35, 'rgba(255,208,150,0.42)');
    g.addColorStop(1, 'rgba(255,190,130,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // أطراف ناعمة
    const side = ctx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)');
    side.addColorStop(0.5, 'rgba(0,0,0,0)');
    side.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = side; ctx.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 7.6),
    new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, OPEN_BOTTOM + 0.04, 3.2);
  doorGroup.add(beam);


  /* ---------- الإطار الحجري ---------- */
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b3163, roughness: 0.86, metalness: 0.08,
    flatShading: true, emissive: 0x241a4f, emissiveIntensity: 0.55
  });
  const stoneDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2a2350, roughness: 0.92, metalness: 0.06,
    flatShading: true, emissive: 0x1a1440, emissiveIntensity: 0.5
  });

  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  const frameBlocks = [];
  function block(w, h, d, x, y, rot, mat) {
    const geo = new THREE.BoxGeometry(w * (0.96 + rnd() * 0.08), h * (0.96 + rnd() * 0.08), d);
    const m = new THREE.Mesh(geo, mat || stoneMat);
    m.position.set(x, y, (rnd() - 0.5) * 0.05);
    m.userData.bx = x;
    frameBlocks.push(m);
    m.rotation.z = rot + (rnd() - 0.5) * 0.03;
    m.rotation.y = (rnd() - 0.5) * 0.06;
    doorGroup.add(m);
    return m;
  }

  // دعامتين
  const pillarBlocks = 5;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < pillarBlocks; i++) {
      const h = (SPRING - OPEN_BOTTOM) / pillarBlocks;
      const y = OPEN_BOTTOM + h * (i + 0.5);
      block(0.34, h, 0.4, side * (OPEN_W + FRAME_T * 0.9), y, 0, i % 2 ? stoneMat : stoneDarkMat);
    }
    // قاعدة
    block(0.56, 0.26, 0.58, side * (OPEN_W + FRAME_T * 0.9), OPEN_BOTTOM + 0.05, 0, stoneDarkMat);
  }

  // قوس
  const archBlocks = 11;
  for (let i = 0; i < archBlocks; i++) {
    const a = Math.PI - (i + 0.5) / archBlocks * Math.PI;
    const r = OPEN_W + FRAME_T * 0.95;
    const x = Math.cos(a) * r;
    const y = SPRING + Math.sin(a) * r;
    const m = block(0.32, 0.3, 0.42, x, y, a - Math.PI / 2, i % 2 ? stoneDarkMat : stoneMat);
    if (i === Math.floor(archBlocks / 2)) {
      m.scale.set(1.25, 1.35, 1.15); // حجر المفتاح
    }
  }

  /* ---------- حواف متوهجة على الإطار ---------- */
  const glowEdgeMat = new THREE.MeshBasicMaterial({
    color: 0xFFD79A, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });

  const edgeShape = new THREE.Shape();
  edgeShape.moveTo(-OPEN_W, OPEN_BOTTOM);
  edgeShape.lineTo(-OPEN_W, SPRING);
  edgeShape.absarc(0, SPRING, OPEN_W, Math.PI, 0, true);
  edgeShape.lineTo(OPEN_W, OPEN_BOTTOM);

  const edgePts = edgeShape.getPoints(120).map((p) => new THREE.Vector3(p.x, p.y, 0.12));
  const edgeLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(edgePts),
    new THREE.LineBasicMaterial({ color: 0xFFE0AE, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  doorGroup.add(edgeLine);

  const outerShape = new THREE.Shape();
  outerShape.moveTo(-OPEN_W - FRAME_T * 1.9, OPEN_BOTTOM - 0.02);
  outerShape.lineTo(-OPEN_W - FRAME_T * 1.9, SPRING);
  outerShape.absarc(0, SPRING, OPEN_W + FRAME_T * 1.9, Math.PI, 0, true);
  outerShape.lineTo(OPEN_W + FRAME_T * 1.9, OPEN_BOTTOM - 0.02);
  const outerPts = outerShape.getPoints(120).map((p) => new THREE.Vector3(p.x, p.y, 0.1));
  const outerLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(outerPts),
    new THREE.LineBasicMaterial({ color: 0xC9A46A, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  doorGroup.add(outerLine);

  // توهج ناعم حوالين الإطار
  const frameGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture('rgba(255,226,170,0.9)', 'rgba(230,180,120,0.25)', 'rgba(120,90,190,0)'),
    transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }));
  frameGlow.scale.set(6.4, 6.6, 1);
  frameGlow.position.set(0, 0.1, -0.4);
  doorGroup.add(frameGlow);

  /* ---------- شرايط الطاقة حوالين الإطار ---------- */
  const ribbons = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.TorusGeometry(1.5 + i * 0.1, 0.01 + i * 0.003, 6, low ? 90 : 200);
    const mat = new THREE.MeshBasicMaterial({
      color: i === 1 ? 0xFFE2B0 : 0xE7C489,
      transparent: true, opacity: 0.5 - i * 0.1,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.scale.set(1.0, 1.16, 1.0);
    ring.position.y = 0.05;
    ring.rotation.x = 0.06;
    ring.rotation.y = 0;
    ring.userData = { base: ring.rotation.z, speed: (i % 2 ? -1 : 1) * (0.16 + i * 0.1), tilt: 0.06 };
    doorGroup.add(ring);
    ribbons.push(ring);
  }

  /* ---------- نجوم ---------- */
  const starTex = radialTexture('rgba(255,255,255,1)', 'rgba(210,200,255,0.35)', 'rgba(120,90,190,0)');
  const sCount = low ? 480 : 1000;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(sCount * 3);
  for (let i = 0; i < sCount; i++) {
    const r = 26 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
    sPos[i * 3 + 2] = r * Math.cos(phi) * 0.5 - 12;
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({
    size: 0.5, color: 0xf2ecff, transparent: true, opacity: 0.85,
    map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  scene.add(stars);

  /* ---------- غبار قدام الباب ---------- */
  const dCount = low ? 200 : 520;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(dCount * 3);
  for (let i = 0; i < dCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 9;
    dPos[i * 3 + 1] = OPEN_BOTTOM + Math.random() * 4;
    dPos[i * 3 + 2] = -1 + Math.random() * 6;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({
    size: 0.06, color: 0xffe6bf, transparent: true, opacity: 0.6,
    map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false
  }));
  scene.add(dust);

  /* ---------- إضاءة ---------- */
  scene.add(new THREE.AmbientLight(0x4a3f7d, 1.1));
  const warm = new THREE.PointLight(0xffcf95, 2.6, 14, 2);
  warm.position.set(0, 0.2, 0.6);
  doorGroup.add(warm);
  const key = new THREE.DirectionalLight(0xbfb0ff, 0.9);
  key.position.set(-4, 6, 5);
  scene.add(key);

  /* ---------- حالة ---------- */
  const state = {
    open: 0,
    power: 0,
    center: 0,        // محاذاة الفتحة على محور الكاميرا وقت المشي
    pitch: 0,         // ٠ = نظرة البداية، ١ = كاميرا أفقية على محور الباب
    beam: 0,          // قوة شعاع النور على الأرض
    camZ: 6.2,
    camY: 0.35,
    fov: 45,
    glow: 0.55,
    ripple: 0,
    baseScale: 1,
    baseY: 0,
    passScale: 3
  };

  // مركز الفتحة في إحداثيات الباب المحلية (نفس مركز القوس)
  const OPEN_CY = (OPEN_BOTTOM + SPRING + OPEN_W) / 2;

  const clock = new THREE.Clock();
  let raf = null;
  let visible = true;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = state.fov;
    camera.updateProjectionMatrix();

    const halfH = Math.tan((camera.fov * Math.PI) / 360) * 6.2;
    const pxPerUnit = h / (2 * halfH);

    // المساحة الفاضية فوق الكلام
    const copyEl = document.querySelector('.portal-line1');
    const copyTop = copyEl ? copyEl.getBoundingClientRect().top : h * 0.42;
    const availPx = Math.max(180, Math.min(h * 0.78, copyTop - 34));

    const doorHeightUnits = 3.15;             // ارتفاع الباب مع الإطار والحجر
    const wantPx = Math.min(availPx * 0.96, w * 0.62);
    const s = Math.max(0.22, wantPx / (doorHeightUnits * pxPerUnit));

    doorGroup.scale.setScalar(s);
    // مركز الباب في نص المساحة المتاحة
    const centerPx = availPx * 0.54;
    state.offsetY = (1 - (2 * centerPx) / h) * halfH;
    state.baseScale = s;
    state.baseY = state.offsetY + (0.1 * s);
    doorGroup.position.y = state.baseY;

    state.doorScale = s;
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!visible) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    membraneUniforms.uTime.value = t;
    membraneUniforms.uPower.value = state.power;

    // الباب بيتفتح: الحجر بينزاح لجنب والفتحة بتوسع
    if (state.open > 0.001) {
      const spread = 1 + state.open * 0.72;
      for (let i = 0; i < frameBlocks.length; i++) {
        const b = frameBlocks[i];
        b.position.x = b.userData.bx * spread;
        b.position.y = (b.userData.by !== undefined ? b.userData.by : (b.userData.by = b.position.y)) + state.open * 0.05 * (b.userData.bx > 0 ? 1 : -1);
      }
      membrane.scale.set(1 + state.open * 0.22, 1 + state.open * 0.14, 1);
    }

    // المشي ناحية الباب: الكاميرا بتتقدم، والفتحة بتتوسّط على محورها
    if (state.center > 0.0001) {
      // مركز الفتحة يقعد على محور الكاميرا بالظبط: الباب في نص الشاشة ومش بيتزحزح
      const targetY = state.camY - OPEN_CY * state.baseScale;
      doorGroup.position.y = state.baseY + (targetY - state.baseY) * state.center;
      doorGroup.position.x = 0;
    }
    // لما الكاميرا تبقى جوّه الإطار، الأرض والظل مبقوش في الكادر
    const inside = state.camZ < 2.6;
    floor.visible = !inside;
    shadow.visible = !inside;
    lightPool.visible = !inside;
    beam.material.opacity = Math.min(1, state.beam * 0.95);
    revealLine.material.opacity = 0.35 + state.power * 0.35;

    // لمعة الغشاء
    if (!reduceMotion) {
      membrane.position.z = -0.52 + Math.sin(t * 1.6) * 0.012;
      ribbons.forEach((r, i) => {
        r.rotation.z = r.userData.base + t * r.userData.speed * (1 + state.power * 5);
        r.rotation.x = r.userData.tilt + Math.sin(t * 0.4 + i) * 0.05;
      });
      stars.rotation.y += dt * 0.008;
      const arr = dGeo.attributes.position.array;
      for (let i = 0; i < dCount; i++) {
        arr[i * 3 + 1] += dt * 0.12;
        if (arr[i * 3 + 1] > OPEN_BOTTOM + 4.2) arr[i * 3 + 1] = OPEN_BOTTOM;
      }
      dGeo.attributes.position.needsUpdate = true;
    }

    frameGlow.material.opacity = state.glow + Math.sin(t * 1.1) * 0.05 + state.power * 0.4;
    edgeLine.material.opacity = 0.75 + Math.sin(t * 1.7) * 0.12 + state.power * 0.25;
    warm.intensity = 2.4 + Math.sin(t * 0.9) * 0.25 + state.power * 3;

    camera.position.z = state.camZ;
    camera.position.y = state.camY;
    camera.lookAt(0, 0.05 + (state.camY - 0.05) * state.pitch, -12);
    if (camera.fov !== state.fov) {
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }

    renderer.render(scene, camera);
  }

  resize();
  frame();

  const onResize = () => resize();
  window.addEventListener('resize', onResize);

  return {
    resize,
    _state: state,
    setVisible(v) { visible = v; if (v) clock.getDelta(); },
    activate() {
      return new Promise((resolve) => {
        if (reduceMotion) { state.power = 1; state.open = 1; setTimeout(resolve, 500); return; }
        const g = window.gsap;
        if (!g) { state.power = 1; setTimeout(resolve, 1200); return; }
        const tl = g.timeline({ onComplete: resolve });
        // ١) ٠.٠ → ٠.٨: الباب مقفول وبيتنفّس
        tl.to(state, { power: 0.14, duration: 0.8, ease: 'sine.inOut' }, 0)
          // الباب يثبت في نص الشاشة من أول لحظة، والكاميرا تبقى أفقية على محوره
          .to(state, { center: 1, duration: 0.45, ease: 'sine.out' }, 0)
          .to(state, { pitch: 1, duration: 0.45, ease: 'sine.out' }, 0)
          // ٢) ٠.٨ → ٢.٠: الحجر بينشق، النور بيتسرّب شعاع على الأرض
          .to(state, { open: 1, duration: 1.2, ease: 'power2.inOut' }, 0.8)
          .to(state, { power: 0.5, duration: 1.2, ease: 'sine.out' }, 0.8)
          .to(state, { glow: 0.95, duration: 1.2, ease: 'sine.out' }, 0.8)
          .to(state, { beam: 1, duration: 1.2, ease: 'sine.out' }, 0.95)
          // ٣) ٢.٠ → ٤.٥: الكاميرا بتمشي قدام، هادية ومستمرة
          .to(state, { camZ: 2.15, duration: 2.5, ease: 'sine.inOut' }, 2.0)
          .to(state, { power: 0.9, duration: 2.3, ease: 'sine.inOut' }, 2.1)
          // ٤) ٤.٥ → ٥.٥: بنعدّي من الإطار والنور بياخد الشاشة
          .to(state, { camZ: -1.15, duration: 1.0, ease: 'power2.in' }, 4.5)
          .to(state, { power: 1.8, duration: 0.95, ease: 'power2.in' }, 4.5)
          .to(state, { beam: 1.5, duration: 0.6, ease: 'sine.in' }, 4.5);
      });
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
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
