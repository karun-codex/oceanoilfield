// The load plan: the Ocean Oilfield logo as a live scene.
// Five containers, five divisions, one hull. Scroll works the crane.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Quaternion, Matrix4, Group, Mesh, InstancedMesh,
  BufferGeometry, Float32BufferAttribute, BoxGeometry, ExtrudeGeometry, Shape, PlaneGeometry, IcosahedronGeometry, CylinderGeometry,
  MeshLambertMaterial, MeshBasicMaterial, ShaderMaterial, HemisphereLight, DirectionalLight,
  CanvasTexture, TextureLoader, SRGBColorSpace, DoubleSide, LinearSRGBColorSpace
} from 'three';

const NAVY = '#2e3660';
const STEPS = 5, LEAD = 0.75, TAIL = 0.7, SPAN = LEAD + STEPS + TAIL;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Scroll fraction at which division i is fully presented. */
export const stepCentre = i => (LEAD + i + 0.5) / SPAN;

function beams(list, material) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, list.length);
  const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), d = new Vector3(), mid = new Vector3();
  list.forEach(([a, b, r], i) => {
    d.subVectors(b, a); const len = d.length();
    q.setFromUnitVectors(up, d.normalize()); mid.addVectors(a, b).multiplyScalar(0.5);
    mesh.setMatrixAt(i, m.compose(mid, q, new Vector3(r, len, r)));
  });
  mesh.frustumCulled = false;
  return mesh;
}
const V = (x, y, z) => new Vector3(x, y, z);

function lattice(list, cx, cz, y0, y1, w0, w1, bays, r) {
  const at = (k, c) => {
    const t = k / bays, w = mix(w0, w1, t) / 2, s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][c];
    return V(cx + s[0] * w, mix(y0, y1, t), cz + s[1] * w);
  };
  for (let c = 0; c < 4; c++) {
    list.push([at(0, c), at(bays, c), r * 1.7]);
    for (let k = 0; k < bays; k++) {
      const n = (c + 1) % 4;
      list.push([at(k, c), at(k + 1, n), r], [at(k + 1, c), at(k, n), r], [at(k + 1, c), at(k + 1, n), r]);
    }
  }
}

function containerShell(W, H, L) {
  // Corrugated long sides and roof, planar UVs so the lettering runs across the ribs.
  const pos = [], uv = [];
  const quad = (a, b, c, d, ua, ub) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
  };
  const ribs = 15, step = L / ribs, dep = 0.035;
  for (const side of [-1, 1]) {
    for (let i = 0; i < ribs; i++) {
      const z = -L / 2 + i * step, k = [[0, 0], [0.18, 1], [0.5, 1], [0.68, 0], [1, 0]];
      for (let j = 0; j < 4; j++) {
        const z0 = z + k[j][0] * step, z1 = z + k[j + 1][0] * step;
        const x0 = side * (W / 2 - k[j][1] * dep), x1 = side * (W / 2 - k[j + 1][1] * dep);
        const u = zz => side > 0 ? 1 - (zz / L + 0.5) : zz / L + 0.5;
        if (side > 0) quad([x1, -H / 2, z1], [x0, -H / 2, z0], [x0, H / 2, z0], [x1, H / 2, z1], u(z1), u(z0));
        else quad([x0, -H / 2, z0], [x1, -H / 2, z1], [x1, H / 2, z1], [x0, H / 2, z0], u(z0), u(z1));
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function lettering(name, bg, ink) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 440;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 440);
  x.fillStyle = ink; x.textBaseline = 'alphabetic';
  let s = 190; x.fontStretch = 'expanded';
  do { x.font = `800 ${s}px Archivo, sans-serif`; s -= 4; } while (x.measureText(name).width > 880);
  x.fillText(name, 70, 290);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export async function mount(root) {
  const stage = root.querySelector('[data-stage]');
  const canvas = root.querySelector('canvas');
  const panels = [...root.querySelectorAll('[data-step]')];
  const hero = root.querySelector('[data-hero]');
  const chips = [...root.querySelectorAll('[data-goto]')];
  const small = matchMedia('(max-width: 860px)');

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  await Promise.race([document.fonts.load('800 100px Archivo'), new Promise(r => setTimeout(r, 1200))]);

  const scene = new Scene();
  const cam = new PerspectiveCamera(30, 1, 0.5, 1200);
  scene.add(new HemisphereLight(0xffffff, 0x8f9bd0, 2.1));
  const sun = new DirectionalLight(0xffffff, 1.9); sun.position.set(18, 26, 30); scene.add(sun);

  const lam = (color, o = {}) => new MeshLambertMaterial({ color, flatShading: true, ...o });
  const mNavy = lam(NAVY), mDeck = lam('#4a548a'), mWhite = lam('#ffffff'), mRed = lam('#e31e24');

  /* ---------- sea ---------- */
  const rows = small.matches ? 90 : 130, cols = small.matches ? 70 : 130, sp = [], si = [];
  for (let j = 0; j <= rows; j++) {
    const d = Math.pow(j / rows, 2.3) * 800, half = 34 + d * 0.95;
    for (let i = 0; i <= cols; i++) sp.push((i / cols * 2 - 1) * half, 0, 78 - d);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, e = c + 1; si.push(a, b, e, a, e, c);
  }
  const seaG = new BufferGeometry(); seaG.setAttribute('position', new Float32BufferAttribute(sp, 3)); seaG.setIndex(si);
  const srgb = h => { const c = new Color(); c.setStyle(h, LinearSRGBColorSpace); return c; };
  const sea = new Mesh(seaG, new ShaderMaterial({
    uniforms: { t: { value: 0 }, sky: { value: srgb('#ffffff') }, navy: { value: srgb(NAVY) }, amt: { value: .5 }, near: { value: 40 } },
    vertexShader: `uniform float t; varying vec3 w;
      void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float f=1./(1.+max(0.,-p.z)*.012);
        p.y+=f*(.26*sin(p.x*.33+t*.9)+.2*sin(p.z*.47-t*.7+p.x*.12)+.13*sin((p.x+p.z)*.83+t*1.3)+.08*sin(p.x*1.7-p.z*1.1+t*1.9));
        w=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec3 sky; uniform vec3 navy; uniform float amt; uniform float near; varying vec3 w;
      void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(n.y<0.) n=-n; vec3 v=normalize(cameraPosition-w);
        float fr=pow(1.-max(dot(n,v),0.),4.); float l=dot(n,normalize(vec3(.5,.75,.35)));
        vec3 c=navy*(.82+.5*smoothstep(.55,1.,l)); c+=vec3(.07,.12,.2)*smoothstep(.86,.98,l);
        c=mix(c,mix(navy*1.25,sky,.72),clamp(fr*.9,0.,amt));
        c=mix(navy,c,smoothstep(near,near-26.,w.z));
        gl_FragColor=vec4(c,1.); }`
  }));
  sea.frustumCulled = false; scene.add(sea);

  /* ---------- rig (left of the logo) ---------- */
  const rNavy = lam(NAVY), rRed = lam('#e31e24'), rWhite = lam('#ffffff'), rDeck = lam('#4a548a'), haze = [rNavy, rRed, rWhite, rDeck].map(m => [m, m.color.clone()]);
  const rig = new Group(); const bl = [], rl = [];
  lattice(bl, 0, 0, 9.6, 29, 6.4, 1.9, 7, 0.13);
  bl.push([V(0, 9.6, 0), V(0, 29, 0), 0.22]);
  for (const [x, z] of [[-6.2, 4.6], [6.2, 4.6], [0, -6]]) lattice(z < 0 ? rl : bl, x, z, -4, z < 0 ? 21 : 13.4, 1.7, 1.7, z < 0 ? 12 : 8, 0.1);
  bl.push([V(7.4, 9.4, 2), V(13.5, 17.5, 3.6), 0.34], [V(7.4, 14, 2), V(13.5, 17.5, 3.6), 0.09], [V(7.4, 9.4, 2), V(7.4, 14, 2), 0.42]);
  rig.add(beams(bl, rNavy), beams(rl, rRed));
  const deckS = new Shape(); deckS.moveTo(-9.6, 9.6); deckS.lineTo(9.6, 9.6); deckS.lineTo(7.8, 6.2); deckS.lineTo(-7.8, 6.2); deckS.closePath();
  const deckG = new ExtrudeGeometry(deckS, { depth: 13, bevelEnabled: false }); deckG.translate(0, 0, -6.8);
  rig.add(new Mesh(deckG, rNavy));
  const box = (w, h, d, x, y, z, m, p) => { const b = new Mesh(new BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  box(4.4, 2.4, 4, -6.4, 10.8, 1, rWhite, rig); box(3, 1.4, 3, 4.9, 10.3, 2.6, rWhite, rig); box(2.6, 1.3, 1.6, -2.2, 10.2, 5, rRed, rig);
  const heli = new Mesh(new CylinderGeometry(3.6, 3.6, 0.3, 8), rDeck); heli.position.set(-11.6, 10.6, 1); rig.add(heli);
  box(4, 1.1, 5, 0, 29.4, 0, rNavy, rig).scale.set(0.6, 0.7, 0.45);
  const flame = new Group(); const fm = new MeshBasicMaterial({ color: '#81bc42' });
  [[0, 1, 1.05, 1.9], [0.45, 0.6, 0.6, 1.1], [-0.5, 0.65, 0.6, 1.2], [0.1, 2.3, 0.5, 1.2]].forEach(([x, y, s, h]) => {
    const f = new Mesh(new IcosahedronGeometry(1, 0), fm); f.position.set(x, y, 0); f.scale.set(s, h, s); flame.add(f);
  });
  flame.position.y = 30; rig.add(flame);
  rig.position.set(-15.5, 0, -9); scene.add(rig);

  /* ---------- vessel ---------- */
  const ship = new Group();
  const hs = new Shape();
  hs.moveTo(-10.4, 1.9); hs.lineTo(7.4, 1.9); hs.lineTo(10.6, 4.6); hs.lineTo(18.6, 4.6); hs.lineTo(17.6, 1.4); hs.lineTo(13.6, -1.8); hs.lineTo(-9.6, -1.8); hs.closePath();
  const hg = new ExtrudeGeometry(hs, { depth: 8, bevelEnabled: false, steps: 1 }); hg.translate(0, 0, -4);
  const hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); if (x > 10) hp.setZ(i, hp.getZ(i) * (1 - 0.86 * Math.pow((x - 10) / 8.6, 1.5))); }
  hg.computeVertexNormals(); ship.add(new Mesh(hg, mNavy));
  box(17.4, 0.12, 7.6, -1.4, 1.95, 0, mDeck, ship);
  box(3, 2.2, 5.2, 11.6, 5.7, 0, mWhite, ship); box(2.3, 1.5, 4.2, 11.7, 7.5, 0, mWhite, ship); box(2.36, 0.62, 4.26, 11.75, 7.6, 0, mNavy, ship);
  ship.add(beams([[V(11.4, 8.2, 0), V(11.4, 11.4, 0), 0.14], [V(10.7, 10.1, 0), V(12.1, 10.1, 0), 0.1], [V(-10.3, 2, 3.8), V(7.2, 2.8, 3.8), 0.001],
    [V(-10.2, 2.8, 3.9), V(7.6, 2.8, 3.9), 0.07], [V(-10.2, 2.8, -3.9), V(7.6, 2.8, -3.9), 0.07],
    ...Array.from({ length: 10 }, (_, i) => [V(-10.2 + i * 1.96, 1.9, 3.9), V(-10.2 + i * 1.96, 2.8, 3.9), 0.07])], mWhite));
  ship.position.set(3, 0, 3); scene.add(ship);

  /* ---------- the five containers ---------- */
  const W = 2.7, H = 2.85, L = 6.2, shell = containerShell(W, H, L), loader = new TextureLoader();
  const ropes = []; const boxes = panels.map((el, i) => {
    const { color, ink, name, photo } = el.dataset;
    const g = new Group(), paint = lam(color, { side: DoubleSide }), dark = lam(new Color(color).multiplyScalar(0.62)), steel = lam('#eef2f8');
    g.add(new Mesh(shell, lam('#ffffff', { map: lettering(name.toUpperCase(), color, ink), side: DoubleSide })));
    box(W, 0.08, L, 0, H / 2, 0, paint, g); box(W, 0.12, L, 0, -H / 2, 0, dark, g); box(W, H, 0.08, 0, 0, -L / 2, paint, g);
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.16, H + 0.06, 0.16, x * (W / 2 - 0.05), 0, z * (L / 2 - 0.02), dark, g);
    for (const y of [-1, 1]) box(W, 0.16, 0.16, 0, y * (H / 2 - 0.04), L / 2 - 0.02, dark, g);
    const tex = loader.load(photo, t => {
      const a = t.image.width / t.image.height, b = (W - 0.2) / (H - 0.2);
      if (a > b) { t.repeat.set(b / a, 1); t.offset.x = (1 - b / a) * (+el.dataset.focus || 0.5); }
    });
    tex.colorSpace = SRGBColorSpace;
    const pic = new Mesh(new PlaneGeometry(W - 0.2, H - 0.2), new MeshBasicMaterial({ map: tex })); pic.position.z = L / 2 - 0.42; g.add(pic);
    const doors = [-1, 1].map(s => {
      const h = new Group(); h.position.set(s * (W / 2 - 0.06), 0, L / 2 + 0.05);
      const w = W / 2 - 0.08; box(w, H - 0.18, 0.09, -s * w / 2, 0, 0, paint, h);
      for (const k of [0.3, 0.72]) box(0.07, H - 0.3, 0.07, -s * w * k, 0, 0.09, steel, h);
      for (const y of [-0.75, 0, 0.75]) box(w * 0.9, 0.05, 0.05, -s * w / 2, y, 0.055, dark, h);
      g.add(h); return h;
    });
    const sling = beams([[V(-W / 2, H / 2, -L / 2), V(0, H / 2 + 2.6, 0), 0.05], [V(W / 2, H / 2, -L / 2), V(0, H / 2 + 2.6, 0), 0.05],
      [V(-W / 2, H / 2, L / 2), V(0, H / 2 + 2.6, 0), 0.05], [V(W / 2, H / 2, L / 2), V(0, H / 2 + 2.6, 0), 0.05], [V(0, H / 2 + 2.6, 0), V(0, 60, 0), 0.07]], ropes[i] = lam(NAVY));
    g.add(sling); scene.add(g);
    return { g, doors, sling, home: V(-8.2 + i * 3.05, 1.9 + H / 2 + 0.1, 0), color: new Color(color), sky: srgb(color) };
  });

  /* ---------- timeline ---------- */
  const white = srgb('#ffffff'), sky = srgb('#ffffff'), hex = new Color();
  const deckPos = V(), hold = V(), f = V(), r = V(), u = V(), look = V();
  let w = 0, h = 0, target = 0, p = 0, active = -2, visible = true, raf = 0, last = 0, clock = 0;
  let mx = 0, my = 0, tx = 0, ty = 0;

  function size() {
    w = stage.clientWidth; h = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small.matches ? 1.5 : 1.75));
    renderer.setSize(w, h, false); cam.aspect = w / h; read(); p = target; 
  }
  let top = 0, range = 1;
  const measure = () => { top = root.getBoundingClientRect().top + scrollY; range = Math.max(1, root.offsetHeight - innerHeight); };
  function read() { target = clamp((scrollY - top) / range) * SPAN; }

  function setActive(i) {
    if (i === active) return; active = i;
    panels.forEach((el, k) => el.classList.toggle('on', k === i));
    chips.forEach((el, k) => { el.classList.toggle('on', k === i); k === i ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'); });
    hero.classList.toggle('off', i !== -1);
    stage.classList.toggle('loading-plan', i >= 0 && i < STEPS);
  }

  function frame(dt) {
    clock += dt; p += (target - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - p) < 0.0004) p = target;
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    const mob = small.matches, q = p - LEAD, idx = Math.floor(q);
    setActive(q < -0.42 ? -1 : q < -0.04 ? -3 : q >= STEPS ? STEPS : clamp(idx, 0, STEPS - 1));

    // camera: wide on the logo, then alongside the deck, then back off as she sails
    const inn = ss(-0.55, 0.15, q), out = ss(STEPS - 0.1, STEPS + 0.7, q), a = inn * (1 - out);
    const portrait = clamp((1.25 - cam.aspect) / 0.75);
    cam.position.set(mix(-7.5 * portrait, mob ? 3 : 5, a) + tx * 1.1, mix(7.5, 6.6, a) + ty * 0.5, mix(mix(90, 158, portrait), mix(54, 64, portrait), a));
    look.set(mix(-7.5 * portrait, mob ? 3 : 4.4, a), mix(mix(13.4, 14, portrait), 8.4, a), 0); cam.lookAt(look);
    const sx = mob ? 0 : mix(0.215, 0.19, a), sy = mob ? mix(0.16, -0.015, a) : 0;
    cam.setViewOffset(w, h, -sx * w, -sy * h, w, h); cam.updateMatrixWorld();

    // sky takes the colour of the container in the air
    let k = 0, c = white; if (q > -0.2 && q < STEPS) { c = boxes[clamp(idx, 0, 4)].sky; }
    sky.copy(white);
    if (q > -0.1 && q < STEPS + 0.2) {
      const i = clamp(idx, 0, 4), loc = q - i; k = 1;
      if (i === 0) k = ss(-0.02, 0.18, loc); if (i === 4) k = 1 - ss(0.86, 1.05, loc);
      const prev = i > 0 ? boxes[i - 1].sky : white; sky.lerpColors(prev, c, i > 0 ? ss(0, 0.16, loc) : k); if (i === 4) sky.lerp(white, 1 - k);
    }
    stage.style.backgroundColor = '#' + hex.copy(sky).getHexString(LinearSRGBColorSpace);
    sea.material.uniforms.sky.value.copy(sky); sea.material.uniforms.amt.value = mix(0.5, 0.3, a); sea.material.uniforms.near.value = cam.position.z - 34 - 44 * portrait * (1 - a); sea.position.z = cam.position.z - 90;
    // distance haze: the rig settles into the sky so the words stay readable
    const hz = 0.84 * ss(-0.12, 0.12, q) * (1 - ss(STEPS - 0.12, STEPS + 0.12, q)); hex.setRGB(sky.r, sky.g, sky.b, SRGBColorSpace);
    haze.forEach(([m, c0]) => { m.color.copy(c0).multiplyScalar(1 - hz); m.emissive.copy(hex).multiplyScalar(hz); }); sea.material.uniforms.t.value = clock;

    // vessel
    const sail = ss(STEPS + 0.02, STEPS + TAIL, q);
    ship.position.set(3 + sail * sail * 38, Math.sin(clock * 0.8) * 0.16 - 0.05, 3);
    ship.rotation.set(Math.sin(clock * 0.6) * 0.012, 0, Math.sin(clock * 0.7) * 0.009 + sail * 0.02);
    ship.updateMatrixWorld();
    flame.children.forEach((m, i) => { m.rotation.y = clock * (0.8 + i * 0.3); m.scale.y = [1.9, 1.1, 1.2, 1.2][i] * (1 + 0.16 * Math.sin(clock * 5 + i * 1.7)); });

    // containers
    cam.getWorldDirection(f); r.crossVectors(f, cam.up).normalize(); u.crossVectors(r, f);
    const dist = mob ? 17.5 : 14.2;
    boxes.forEach((b, i) => {
      const loc = q - i, up = ss(0.0, 0.34, loc) * (1 - ss(0.76, 1.04, loc)), open = ss(0.24, 0.44, loc) * (1 - ss(0.68, 0.82, loc));
      deckPos.copy(b.home).applyMatrix4(ship.matrixWorld);
      hold.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, mob ? -0.15 : 0.35).addScaledVector(u, mob ? 0.1 : -0.05);
      hold.y += Math.sin(clock * 0.9 + i) * 0.05;
      const arc = Math.sin(up * Math.PI) * 5;
      b.g.position.lerpVectors(deckPos, hold, up); b.g.position.y += arc;
      const swing = Math.sin(clock * 0.8 + i) * 0.03 * up;
      b.g.rotation.set(0, mix(0, mob ? -0.42 : -0.52, up) + swing + tx * 0.12 * up, ship.rotation.z * (1 - up) + swing * 0.5);
      b.doors[0].rotation.y = -open * 2.72; b.doors[1].rotation.y = open * 2.05;
      b.sling.visible = up > 0.004;
      if (mob) { ropes[i].color.set(NAVY).multiplyScalar(0.3); ropes[i].emissive.setRGB(b.sky.r, b.sky.g, b.sky.b, SRGBColorSpace).multiplyScalar(0.72); }
    });
    renderer.render(scene, cam);
  }

  function loop(now) { raf = 0; if (!visible || document.hidden) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; frame(dt); raf = requestAnimationFrame(loop); }
  const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }); io.observe(root);
  const ac = new AbortController(), on = (t, e, fn, o = {}) => t.addEventListener(e, fn, { signal: ac.signal, passive: true, ...o });
  on(window, 'scroll', read); on(document, 'visibilitychange', kick);
  on(window, 'pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; } });
  const ro = new ResizeObserver(() => { measure(); size(); kick(); }); ro.observe(stage);
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); destroy(); root.classList.remove('live'); root.classList.add('still'); }, { passive: false });
  chips.forEach((el, i) => on(el, 'click', e => { e.preventDefault(); measure(); scrollTo({ top: top + stepCentre(i) * range, behavior: 'smooth' }); }, { passive: false }));

  function destroy() { cancelAnimationFrame(raf); visible = false; ac.abort(); io.disconnect(); ro.disconnect(); }
  measure(); size(); frame(0.016); canvas.classList.add('ready'); kick();
  // test hook: jump the timeline without waiting for the easing
  root.__voyage = { seek(s) { target = p = s * SPAN; frame(0.016); } , SPAN };
  return () => { destroy(); renderer.dispose(); };
}
