/* =======================================================
   Hero 3D — floating glossy tooth + particles (Three.js)
   Loaded as type=module from CDN.
   ======================================================= */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('hero-canvas');
if (canvas && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

  /* ---------- Build a stylised tooth from a lathe profile + roots ---------- */
  const toothGroup = new THREE.Group();

  // crown + body via lathe
  const profile = [];
  const pts = [
    [0.05, 2.0], [0.9, 1.85], [1.25, 1.3], [1.35, 0.4],
    [1.25, -0.4], [1.0, -1.1], [0.7, -1.7], [0.35, -2.2], [0.12, -2.6]
  ];
  pts.forEach(p => profile.push(new THREE.Vector2(p[0], p[1])));
  const bodyGeo = new THREE.LatheGeometry(profile, 64);
  bodyGeo.computeVertexNormals();

  // Robust glossy material — renders reliably on mobile GPUs and software GL.
  // (Avoid MeshPhysicalMaterial `transmission`, which needs float render targets
  //  that many phones / headless renderers don't support → invisible tooth.)
  const enamel = new THREE.MeshStandardMaterial({
    color: 0xeef9f5, roughness: 0.26, metalness: 0.18,
    emissive: new THREE.Color(0x1f9e8f), emissiveIntensity: 0.22
  });
  const tooth = new THREE.Mesh(bodyGeo, enamel);
  toothGroup.add(tooth);

  // two roots (cones) for a molar feel
  const rootMat = enamel.clone();
  const mkRoot = (x) => {
    const g = new THREE.ConeGeometry(0.32, 1.7, 24);
    const m = new THREE.Mesh(g, rootMat);
    m.position.set(x, -2.9, 0);
    m.rotation.x = Math.PI;
    return m;
  };
  toothGroup.add(mkRoot(-0.45));
  toothGroup.add(mkRoot(0.45));

  toothGroup.scale.setScalar(1.05);
  toothGroup.position.x = 1.4;
  scene.add(toothGroup);

  /* ---------- Glow ring behind ---------- */
  const ringGeo = new THREE.TorusGeometry(2.6, 0.04, 16, 120);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2ec4b6, transparent: true, opacity: 0.4 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.x = 1.4; ring.rotation.x = 1.2;
  scene.add(ring);

  /* ---------- Particles ---------- */
  const pCount = 420;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i*3]   = (Math.random() - 0.5) * 22;
    pPos[i*3+1] = (Math.random() - 0.5) * 14;
    pPos[i*3+2] = (Math.random() - 0.5) * 10 - 3;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x7ee0c8, size: 0.05, transparent: true, opacity: 0.7 });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0x88c4c0, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(5, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x2ec4b6, 1.6); rim.position.set(-6, -2, 3); scene.add(rim);
  const fill = new THREE.PointLight(0x7ee0c8, 1.4, 30); fill.position.set(-3, 4, 5); scene.add(fill);

  /* ---------- Interaction (mouse parallax) ---------- */
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / innerWidth - 0.5);
    ty = (e.clientY / innerHeight - 0.5);
  });

  /* ---------- Resize ---------- */
  let baseY = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const mobile = w < 760;
    // on phones: keep the tooth clearly visible, peeking from the right and
    // slightly lower so it reads as a hero visual without hiding the text
    toothGroup.position.x = mobile ? 0.75 : 1.4;
    ring.position.x = toothGroup.position.x;
    toothGroup.scale.setScalar(mobile ? 0.82 : 1.05);
    baseY = mobile ? -0.15 : 0;
  };
  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);
  window.addEventListener('orientationchange', resize);
  // guard against a 0-width layout box on first paint (mobile) — keep sizing in sync
  if (window.ResizeObserver) { new ResizeObserver(resize).observe(canvas); }
  resize();

  /* ---------- Animate ---------- */
  const clock = new THREE.Clock();
  const tick = () => {
    const t = clock.getElapsedTime();
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;

    toothGroup.rotation.y = t * 0.5 + mx * 0.8;
    toothGroup.rotation.x = Math.sin(t * 0.5) * 0.12 + my * 0.4;
    toothGroup.position.y = baseY + Math.sin(t * 0.9) * 0.18;

    ring.rotation.z = t * 0.3;
    ring.position.y = toothGroup.position.y;

    particles.rotation.y = t * 0.04;
    particles.position.y = Math.sin(t * 0.3) * 0.3;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
}
