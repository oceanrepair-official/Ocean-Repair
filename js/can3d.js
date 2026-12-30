/* 立体の缶と透明な液体（three.js） */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - (1 - t) ** 3;

/* round: 丸い缶（100g・90g）、それ以外は四角い500g缶 */
const CANS = { repair: { id: 'repair', round: true }, bonder: { id: 'bonder' }, rain: { id: 'rain' }, defender: { id: 'defender', round: true }, wood: { id: 'wood' } };

/* ---------- 缶の形（寸法は実物の写真から測った比率） ---------- */
const loader = new THREE.TextureLoader();
const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const PI = Math.PI;

// 金属の細かい横すじ
const brushed = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  for (let y = 0; y < 512; y++) for (let x = 0; x < 64; x += 16) { const v = 175 + Math.random() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 16, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
})();

function buildCan(p, aniso) {
  const can = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ccce, metalness: 1, roughness: .33, roughnessMap: brushed, bumpMap: brushed, bumpScale: .25 });
  const dull = new THREE.MeshStandardMaterial({ color: 0xb4b8bb, metalness: 1, roughness: .4 });
  const groove = new THREE.MeshStandardMaterial({ color: 0x3d4246, metalness: 1, roughness: .5 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); can.add(m); return m; };
  const lathe = (pts, mat, y = 0) => add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 96), mat, 0, y);
  let surface;                                        // 表面の位置：s は正面中央から右回りの長さ

  if (p.round) {
    const R = .5, H = 1.66;
    lathe([[R, .05], [R, H - .04]], metal);
    lathe([[0, .035], [R - .05, .035], [R - .03, 0], [R + .006, 0], [R + .022, .014], [R + .022, .034], [R + .008, .05], [R, .055]], dull);
    // 上のふちと、くぼみから立ち上がる肩
    lathe([[R, H - .055], [R + .02, H - .04], [R + .03, H - .015], [R + .024, H + .012], [R + .004, H + .02], [R - .018, H + .008], [R - .035, H - .012], [R - .06, H - .008],
      [.4, H + .045], [.355, H + .1], [.315, H + .15], [.29, H + .175], [.282, H + .2]], dull);
    // ふた：下の輪、ねじの山、ギザギザ、くぼんだ天面
    const y = H + .2, bump = (r, c, w) => Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + PI * i / 8; return [r + Math.cos(a) * w, c + Math.sin(a) * w]; });
    lathe([[.27, -.01], ...bump(.283, .014, .016), [.262, .034], ...bump(.258, .062, .02), [.25, .086], ...bump(.256, .11, .02), [.25, .134]], dull, y);
    const g = new THREE.Shape();
    for (let i = 0; i <= 288; i++) { const a = i / 288 * PI * 2, r = .262 + .007 * Math.sin(a * 48); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    add(new THREE.ExtrudeGeometry(g, { depth: .085, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }).rotateX(-PI / 2), dull, 0, y + .14);
    lathe([[.262, .225], [.262, .245], [.25, .262], [.236, .264], [.226, .252], [.2, .249], [.19, .254], [.18, .249], [0, .247]], dull, y);
    surface = s => { const a = s / R; return [Math.sin(a) * R, Math.cos(a) * R, Math.sin(a), Math.cos(a)]; };
    const deg = PI / 180 * R;
    // 缶の合わせ目（正面ラベルの左どなり）
    const a = 287 * PI / 180, sx = Math.sin(a), cz = Math.cos(a);
    for (const [w, o, m] of [[.05, .001, dull], [.012, .004, groove]]) { const b = add(new THREE.BoxGeometry(w, H - .1, .008), m, sx * (R + o - .003), H / 2, cz * (R + o - .003)); b.rotation.y = a; }
    paste('sticker', -35.5 * deg, 35.5 * deg, .925, 1.565);
    paste('label', -62.5 * deg, 62.5 * deg, .085, .885);
    paste('back', 71.5 * deg, 276.5 * deg, .27, .27 + 205 * deg * (p.id === 'repair' ? .459 : .476));
  } else {
    const W = .8, D = .395, r = .148, H = 1.45;
    const box = (g, depth, bevel) => {
      const w = W + g, d = D + g, c = r + g, s = new THREE.Shape();
      s.moveTo(-w + c, -d).lineTo(w - c, -d); s.absarc(w - c, -d + c, c, -PI / 2, 0); s.lineTo(w, d - c); s.absarc(w - c, d - c, c, 0, PI / 2);
      s.lineTo(-w + c, d); s.absarc(-w + c, d - c, c, PI / 2, PI); s.lineTo(-w, -d + c); s.absarc(-w + c, -d + c, c, PI, PI * 1.5);
      return new THREE.ExtrudeGeometry(s, { depth, curveSegments: 24, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }).rotateX(-PI / 2);
    };
    add(box(0, H - .03, 0), metal, 0, .01);
    add(box(.004, .022, .014), dull, 0, .014);
    add(box(.004, .022, .014), dull, 0, H - .036);
    add(box(-.03, .004, 0), dull, 0, H + .0005);
    // 白いキャップ
    lathe([[.275, 0], [.285, .012], [.285, .05], [.272, .066], [.27, .098], [.255, .116], [.23, .12], [.215, .112], [0, .112]], white, H).position.x = -.3;
    // 右側面の合わせ目
    add(new THREE.BoxGeometry(.006, H - .06, .13), dull, W, H / 2, 0);
    add(new THREE.BoxGeometry(.009, H - .06, .05), metal, W, H / 2, 0);
    add(new THREE.BoxGeometry(.011, H - .06, .013), groove, W, H / 2, 0);
    const f = W - r, q = r * PI / 2, e = 2 * (D - r);
    surface = s => {
      if (s < f) return [s, D, 0, 1];
      s -= f; if (s < q) { const a = s / r; return [f + Math.sin(a) * r, D - r + Math.cos(a) * r, Math.sin(a), Math.cos(a)]; }
      s -= q; if (s < e) return [W, D - r - s, 1, 0];
      s -= e; const a = Math.min(s / r, PI / 2); return [f + Math.cos(a) * r, -(D - r) - Math.sin(a) * r, Math.cos(a), -Math.sin(a)];
    };
    paste('sticker', -.11, .37, .875, 1.385);
    paste('wrap', -.593, 1.627, .146, .84);            // 正面から右側面まで1枚で続くラベル
  }

  // 写真から切り出したラベルを、缶の表面に沿わせて貼る
  function paste(part, s0, s1, y0, y1) {
    const N = 150, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, z, nx, nz] = surface(s0 + (s1 - s0) * t);
      for (const [y, v] of [[y0, 0], [y1, 1]]) { pos.push(x + nx * .008, y, z + nz * .008); nor.push(nx, 0, nz); uv.push(t, v); }
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const map = loader.load(new URL(`../png/cans/${p.id}-${part}.webp`, import.meta.url).href);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
    add(g, new THREE.MeshStandardMaterial({ map, roughness: .65, envMapIntensity: .55 }));
  }
  can.traverse(m => { if (m.material) m.material.clippingPlanes = [clip]; });
  return can;
}

/* 缶に映り込むスタジオの照明 */
function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x98a3ab);
  const lamp = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(5, 9, -8, 2, 4, 5); lamp(2, 9, 7, 2, 5, 6); lamp(9, 9, 0, 9, 0, 3.2); lamp(3, 8, 4, 1, -8, 3);
  lamp(1.6, 9, 3.4, 0, 9, .08); lamp(3, 9, -9, 0, -3, .05); lamp(20, 20, 0, -8, 0, .35);
  const gen = new THREE.PMREMGenerator(renderer);
  return gen.fromScene(room, .025).texture;
}

/* ---------- 透明な液体：水たまりと、上から落ちる流れ ---------- */
const clear = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: .55, ior: 1.36, specularIntensity: 1, envMapIntensity: .9, attenuationColor: 0xd8efff, attenuationDistance: 6, toneMapped: false });
function buildLiquid(stream) {
  const g = new THREE.Group();
  const mat = clear(), wave = { value: 0 }; mat.envMapIntensity = .45;
  // 水底にゆらめく光の網目
  mat.onBeforeCompile = s => {
    s.uniforms.wave = wave;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float wave;
      float net(vec2 p){ vec2 i = p; float c = 1.; for (int n = 0; n < 4; n++) { float t = wave * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005))); }
        c = 1.17 - pow(c / 4., 1.4); return min(pow(abs(c), 8.), 1.); }
      void main() {`).replace('#include <opaque_fragment>', `
        float low = 1. - smoothstep(.12, .5, vWorldPosition.y);
        outgoingLight = outgoingLight * mix(vec3(1.), vec3(.84, .93, .985), low) + vec3(.13, .2, .26) * net(mod(vWorldPosition.xz * vec2(3.4, 4.2), 6.2831853) - 250.) * low;
        #include <opaque_fragment>`);
  };
  const RN = 54, TN = 120, pool = new THREE.PlaneGeometry(1, 1, TN, RN);
  g.add(new THREE.Mesh(pool, mat));
  // 缶の足もとの影
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'), sf = sg.createRadialGradient(64, 64, 20, 64, 64, 64); sf.addColorStop(0, 'rgba(0,18,45,.6)'); sf.addColorStop(.55, 'rgba(0,18,45,.22)'); sf.addColorStop(1, 'rgba(0,18,45,0)'); sg.fillStyle = sf; sg.fillRect(0, 0, 128, 128);
  g.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }));
  g.shadow.position.y = .11; g.add(g.shadow);
  const SN = 70, SR = 28, flow = stream && new THREE.PlaneGeometry(1, 1, SR, SN);
  if (flow) g.add(new THREE.Mesh(flow, mat));

  g.update = (t, grow, fall, hit) => {
    wave.value = t % 1000 * .45; g.children[0].visible = grow > .03;
    const a = pool.attributes.position;
    for (let j = 0, n = 0; j <= RN; j++) {
      const u = j / RN;
      for (let i = 0; i <= TN; i++, n++) {
        const th = -i / TN * Math.PI * 2;
        const lobe = 1 + .13 * Math.sin(th * 3 + .6 + t * .11) + .09 * Math.sin(th * 5 - t * .16) + .05 * Math.sin(th * 8 + 2);
        const r = u * grow * lobe, x = Math.cos(th) * r, z = Math.sin(th) * r * .72;
        let y = .07 * Math.sqrt(Math.max(0, 1 - u ** 7));
        if (stream) { const d = Math.hypot(x - stream.x, z - stream.z); y += Math.sin(d * 11 - t * 5.5) * .017 * Math.exp(-d * 1.5) * fall + .1 * Math.exp(-d * d * 22) * fall; }
        const c = Math.hypot(x, z); y += Math.sin(c * 9 - hit * 9) * .11 * Math.exp(-hit * 1.7) * Math.exp(-((c - hit * 1.2) ** 2) * 2) * (1 - u ** 4);
        y += (Math.sin(x * 5.3 + z * 2.1 + t * .9) + Math.sin(z * 8.7 - x * 3.4 - t * .7) * .8 + Math.sin(x * 11 + z * 6 + t * 1.3) * .35) * .009 * (1 - u ** 6);
        a.setXYZ(n, x, y * Math.min(1, grow), z);
      }
    }
    a.needsUpdate = true; pool.computeVertexNormals();
    if (flow) {
      const b = flow.attributes.position, top = 5.4;
      for (let j = 0, n = 0; j <= SN; j++) {
        const v = (j / SN) ** 1.9, y = Math.max(.04 + v * (top - .04), top - fall * top);
        for (let i = 0; i <= SR; i++, n++) {
          const th = i / SR * Math.PI * 2;
          const r = .075 + .035 * y / top + .2 * Math.exp(-(y - .04) * 9) + .012 * Math.sin(y * 5 + t * 7) + .01 * Math.sin(y * 9 + t * 10 + th * 2);
          b.setXYZ(n, stream.x + Math.cos(th) * r + .025 * Math.sin(y * 2.2 + t * 2.4), y, stream.z + Math.sin(th) * r);
        }
      }
      b.needsUpdate = true; flow.computeVertexNormals();
    }
  };
  return g;
}

/* ---------- 画面ひとつ分の3D ---------- */
function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 4); scene.add(key);
  const camera = new THREE.PerspectiveCamera(27, 1, .1, 60);
  const spin = { angle: -.5, extra: 0, drag: false };
  let px = 0;
  canvas.addEventListener('pointerdown', e => { spin.drag = true; px = e.clientX; spin.extra = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (spin.drag) { spin.extra = (e.clientX - px) * .012; spin.angle += spin.extra; px = e.clientX; view.draw?.(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { spin.drag = false; });
  // 正面ではゆっくり、裏側では少し速く回る
  spin.step = dt => { if (!spin.drag) { spin.angle += spin.extra + (calm ? 0 : dt * .75 * (1 - .68 * Math.cos(spin.angle))); spin.extra *= .94; } };
  const view = { renderer, scene, camera, spin, visible: false, narrow: false };
  view.resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    view.narrow = w < 700;
    renderer.setPixelRatio(Math.min(devicePixelRatio, view.narrow ? 1.75 : 2));
    renderer.transmissionResolutionScale = view.narrow ? .6 : .8;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; view.frame?.(); camera.updateProjectionMatrix(); view.draw?.();
  };
  view.size = new ResizeObserver(() => view.resize());
  view.seen = new IntersectionObserver(e => { view.visible = e[0].isIntersecting; });
  view.watch = () => { view.size.observe(canvas); view.seen.observe(canvas); };
  return view;
}

/* ---------- 最初の見せ場：透明な液体が画面いっぱいに流れ落ちる ---------- */
function buildSheet(backdrop) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { t: { value: 0 }, aspect: { value: 1 }, backdrop: { value: backdrop } },
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      varying vec2 p; uniform float t, aspect; uniform sampler2D backdrop;
      float hash(float n){ return fract(sin(n * 127.1) * 43758.5); }
      float noise(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f);
        float a = hash(i.x + i.y*57.), b = hash(i.x+1. + i.y*57.), c = hash(i.x + i.y*57.+57.), d = hash(i.x + i.y*57.+58.);
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      float edge(float x, float s){                 // しずくの先端の高さ（画面の上が0、下が1）
        float k = clamp(s / 1.5, 0., 1.), a = 0.;
        for (int i = -1; i < 24; i++) { float n = float(i);
          float c = (n + .5) * .135 + (hash(n) - .5) * .06, w = .034 + .03 * hash(n + 9.), l = .06 + .5 * hash(n + 31.);
          a += pow(l / (1. + pow(abs(x - c) / w, 3.2)), 3.); }
        return -.45 + k*(.5 + 1.8*k - .3*k*k) * 1.0 + pow(a, 1./3.) * (.35 + .65*k); }
      float depth(vec2 q){                          // 液体の厚み
        float x = q.x * aspect, y = 1. - q.y, a = edge(x, t) - y, b = edge(x + .07, t - .62) - y;
        float h = smoothstep(0., .045, a) * (.5 + .9 * exp(-a * 10.));
        h += .3 * noise(vec2(x * 7. + noise(vec2(x*2., y*2. - t)) * 2., y * 1.5 - t * 2.4)) * smoothstep(0., .1, a);
        return h * (1. - smoothstep(-.02, .1, b)); }
      void main(){
        float e = .007, h = depth(p); if (h < .01) discard;
        vec2 g = vec2(depth(p + vec2(e / aspect, 0.)) - depth(p - vec2(e / aspect, 0.)), depth(p + vec2(0., e)) - depth(p - vec2(0., e))) / (2. * e);
        vec3 n = normalize(vec3(-g * .085, 1.));
        vec3 c = texture2D(backdrop, clamp(p + n.xy * .22, 0., 1.)).rgb;
        float rim = max(0., 1. - n.z);
        c *= 1.08 - .3 * smoothstep(.1, .8, rim) * (1. - smoothstep(-.1, .3, n.y));
        c += vec3(.55, .78, 1.) * .5 * pow(rim, 1.5) * smoothstep(-.3, .8, n.y);
        c += smoothstep(.12, .45, h) * pow(max(dot(n, normalize(vec3(-.45, .55, .72))), 0.), 45.) * .8 + smoothstep(.12, .45, h) * pow(max(dot(n, normalize(vec3(.6, .3, .75))), 0.), 40.) * .3;
        gl_FragColor = vec4(c, smoothstep(.01, .12, h));
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.frustumCulled = false; m.renderOrder = 10;
  return m;
}

/* 背景の青（style.css の .hero と同じグラデーション） */
function blueBackdrop() {
  const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.paint = (w, h) => {
    c.width = 1024; c.height = Math.round(1024 * h / w); t.dispose();
    const g = c.getContext('2d'), y = c.height * .46, f = g.createRadialGradient(512, y, 0, 512, y, Math.hypot(512, c.height - y));
    f.addColorStop(0, '#2f86dd'); f.addColorStop(.44, '#0056b3'); f.addColorStop(1, '#003a7c'); g.fillStyle = f; g.fillRect(0, 0, 1024, c.height); t.needsUpdate = true;
  };
  return t;
}

/* ---------- 動かす ---------- */
const views = [];
let start = 0, last = 0;
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (views.intro) document.body.classList.toggle('opening', now - start < 1500);
  for (const v of views) if (v.visible) { v.spin.step(dt); v.draw(v.time(now)); }
  requestAnimationFrame(tick);
}
/* 使う画面を用意し終えたら一度だけ呼ぶ */
export function run() {
  views.forEach(v => v.watch());
  if (calm) THREE.DefaultLoadingManager.onLoad = () => views.forEach(v => v.draw());
  else { start = last = performance.now(); requestAnimationFrame(tick); }
}

/* ---------- トップの最初の画面 ---------- */
export function mountHero(canvas) {
  // トップ
  const hero = createView(canvas);
  const can = buildCan(CANS.repair, hero.renderer.capabilities.getMaxAnisotropy());
  const pivot = new THREE.Group(); pivot.add(can); hero.scene.add(pivot);
  const stream = { x: .98, z: -.5 };
  const paint = buildLiquid(stream); hero.scene.add(paint);
  const backdrop = blueBackdrop(); hero.scene.background = backdrop;
  const sheet = buildSheet(backdrop); if (!calm) hero.scene.add(sheet);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), clear(), 46);
  drops.frustumCulled = false; hero.scene.add(drops);
  const seeds = Array.from({ length: 46 }, (_, i) => { const a = i * 2.4, s = Math.abs(Math.sin(i * 12.9)); return { x: Math.cos(a) * (.7 + s * 1.5), z: Math.sin(a) * (.5 + s), v: 2.6 + 3.4 * Math.abs(Math.sin(i * 4.1)), r: .02 + .045 * Math.abs(Math.sin(i * 8.7)) }; });
  const m4 = new THREE.Matrix4();
  hero.frame = () => {
    const c = hero.camera, el = hero.renderer.domElement;
    backdrop.paint(el.clientWidth, el.clientHeight); sheet.material.uniforms.aspect.value = c.aspect;
    stream.x = hero.narrow ? .5 : .98; stream.z = hero.narrow ? -.75 : -.5;
    c.position.set(0, 1.95, hero.narrow ? 9.6 : 7.4); c.lookAt(0, hero.narrow ? 1.02 : 1.06, 0);
  };
  const LAND = 2.2, DROP = 1.15;
  hero.draw = (t = 99) => {
    const fall = clamp((t - DROP) / (LAND - DROP)), hit = Math.max(0, t - LAND), roll = clamp(scrollY / innerHeight);
    pivot.position.y = (1 - fall * fall) * 5.2 + (hit < 1 ? Math.abs(Math.sin(hit * 8)) * .13 * Math.exp(-hit * 5) : 0) + .03;
    pivot.rotation.z = (1 - fall) * .5 + Math.sin(hit * 9) * .05 * Math.exp(-hit * 2.5);
    can.rotation.y = hero.spin.angle + (1 - ease(clamp((t - DROP) / 2.4))) * -11 + roll * 2.2;
    paint.update(t, .02 + (hero.narrow ? 1.7 : 1.42) * ease(clamp((t - LAND + .08) / 1.8)), clamp((t - 1.5) / .8), t < LAND ? 99 : hit);
    seeds.forEach((s, i) => { const y = s.v * hit - 5.6 * hit * hit, on = hit > 0 && y > -.1 ? s.r : 0; m4.makeScale(on, on, on).setPosition(s.x * (.35 + hit * 1.3), Math.max(0, y), s.z * (.35 + hit)); drops.setMatrixAt(i, m4); });
    paint.shadow.scale.set(1.75, 1, 1.5); paint.shadow.material.opacity = fall ** 3;
    drops.instanceMatrix.needsUpdate = true;
    sheet.visible = t < 2.4; sheet.material.uniforms.t.value = t;
    hero.renderer.render(hero.scene, hero.camera);
  };
  hero.time = now => (now - start) / 1000;
  views.push(hero);
  views.intro = true;
}

/* ---------- トップの商品紹介。list: 商品名とid、onSwap: 切り替わる瞬間に呼ばれる。商品を選ぶ関数を返す ---------- */
export function mountStage(canvas, names, onSwap) {
  const list = names.map(n => ({ ...CANS[n.id], name: n.name })), box = canvas.closest('section');
  let current = 0;
  const stage = createView(canvas);
  const holder = new THREE.Group(); stage.scene.add(holder);
  const an = stage.renderer.capabilities.getMaxAnisotropy(), cans = [];
  const pool = buildLiquid(null); stage.scene.add(pool);
  stage.scene.background = new THREE.Color(0xf5f7fa);
  // 後ろの大きな商品名。液体ごしに見えるよう、3Dの中に置く
  const ink = document.createElement('canvas'); ink.width = 2048; ink.height = 340;
  const inkMap = new THREE.CanvasTexture(ink); inkMap.colorSpace = THREE.SRGBColorSpace; inkMap.anisotropy = 8;
  const ghost = new THREE.Mesh(new THREE.PlaneGeometry(1, 340 / 2048), new THREE.MeshBasicMaterial({ map: inkMap, toneMapped: false })); stage.scene.add(ghost);
  const write = i => {
    const g = ink.getContext('2d'), n = list[i].name; g.fillStyle = '#f5f7fa'; g.fillRect(0, 0, 2048, 340);
    g.font = '900 100px "Zen Kaku Gothic New", sans-serif'; const size = Math.min(260, 100 * 1980 / g.measureText(n).width);
    g.font = `900 ${size}px "Zen Kaku Gothic New", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#cfdff0'; g.fillText(n, 1024, 176); inkMap.needsUpdate = true;
  };
  write(0); document.fonts?.load('900 100px "Zen Kaku Gothic New"', list.map(p => p.name).join('')).then(() => { write(current); if (calm) stage.draw(); });
  let shown = 0;
  const put = i => { shown = i; holder.clear(); holder.add(cans[i] ??= buildCan(list[i], an)); write(i); };
  put(0);
  let swapAt = -9, next = null;
  stage.frame = () => {
    const c = stage.camera, n = stage.narrow;
    c.position.set(0, 1.9, n ? 9.4 : 7.6); c.lookAt(0, n ? .62 : .95, 0);
    const far = 1.5, d = c.position.z + far, w = 2 * d * Math.tan(c.fov * PI / 360) * c.aspect; ghost.scale.setScalar(w * .96); ghost.position.set(0, n ? 2.15 : 1.75, -far);
  };
  const choose = i => {
    if (i === current) return;
    current = i;
    if (calm) { onSwap(i); put(i); stage.draw(); return; }
    if (next === null) swapAt = performance.now() / 1000;
    next = i; box.classList.add('swap');
  };
  stage.draw = (t = 0) => {
    const s = t - swapAt;
    if (next !== null && s > .62) { put(next); onSwap(next); next = null; swapAt = t - .62; stage.spin.angle = -.35; box.classList.remove('swap'); }
    const down = s < .62 ? clamp(s / .62) ** 2 : 1 - ease(clamp((s - .62) / 1.1));
    const on = t ? down : 0;
    holder.position.y = -2.7 * on + .03;
    holder.rotation.y = stage.spin.angle + on * 5;
    ghost.position.x = on * -12;
    const round = list[shown].round; pool.shadow.scale.set(round ? 1.75 : 2.6, 1, round ? 1.5 : 1.65); pool.shadow.rotation.y = round ? 0 : holder.rotation.y; pool.shadow.material.opacity = .75 * (1 - on);
    pool.update(t, 1.85 + .35 * on, 0, t ? Math.max(0, s - .5) : 99);
    stage.renderer.render(stage.scene, stage.camera);
  };
  stage.time = now => now / 1000;
  views.push(stage);
  return choose;
}

/* ---------- 商品ページの最初の画面 ---------- */
export function mountCan(canvas, id) {
  const p = CANS[id], v = createView(canvas);
  const can = buildCan(p, v.renderer.capabilities.getMaxAnisotropy()); can.position.y = .03; v.scene.add(can);
  if (!p.round) v.spin.angle = -.3;
  const stream = { x: p.round ? .98 : 1.25, z: -.5 }, water = buildLiquid(stream); v.scene.add(water);
  const backdrop = blueBackdrop(); v.scene.background = backdrop;
  v.frame = () => {
    const c = v.camera, w = canvas.clientWidth, h = canvas.clientHeight, n = v.narrow;
    backdrop.paint(w, h);
    stream.x = n ? (p.round ? .5 : .6) : p.round ? .98 : 1.25; stream.z = n ? -.75 : -.6;
    c.position.set(0, 1.95, n ? 10.4 : 7.6); c.lookAt(0, p.round ? 1.04 : .8, 0);
    c.setViewOffset(w, h, n ? 0 : -w * .2, n ? h * .14 : 0, w, h);           // パソコンでは右、スマホでは上に寄せる
  };
  v.draw = (t = 99) => {
    can.rotation.y = v.spin.angle + clamp(scrollY / innerHeight) * 1.6;
    water.shadow.scale.set(p.round ? 1.75 : 2.6, 1, p.round ? 1.5 : 1.65); water.shadow.rotation.y = p.round ? 0 : can.rotation.y;
    water.update(t, v.narrow ? 1.75 : 1.6, 1, 99);
    v.renderer.render(v.scene, v.camera);
  };
  v.time = now => now / 1000;
  views.push(v);
}
