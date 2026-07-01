/* ============================================================
   HERO THREE.JS SCENE
   Wireframe icosahedron + glowing core + starfield + floating
   red squares, rendered behind the hero text on a transparent
   canvas. Respects prefers-reduced-motion by skipping the
   animation loop (a single static frame is rendered instead).
   ============================================================ */
(function () {
  var canvas = document.getElementById('hero-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- renderer / scene / camera ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 10;
  camera.lookAt(0, 0, 0);

  var CORE_POSITION = new THREE.Vector3(1.5, -0.3, 0);

  /* ---------- 1. wireframe icosahedron ---------- */
  var wireGeometry = new THREE.IcosahedronGeometry(3.8, 3);
  var wireMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.18
  });
  var wireSphere = new THREE.Mesh(wireGeometry, wireMaterial);
  wireSphere.position.copy(CORE_POSITION);
  scene.add(wireSphere);

  /* ---------- 2. glowing inner core + halo layers ---------- */
  var coreMaterial = new THREE.MeshBasicMaterial({ color: 0xff5500, opacity: 0.95, transparent: true });
  var core = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 32), coreMaterial);
  core.position.copy(CORE_POSITION);
  scene.add(core);

  var haloConfigs = [
    { radius: 1.7, opacity: 0.10, color: 0xff4400 },
    { radius: 2.1, opacity: 0.06, color: 0xff3300 },
    { radius: 2.5, opacity: 0.03, color: 0xff2200 }
  ];
  haloConfigs.forEach(function (cfg) {
    var haloMat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      opacity: cfg.opacity,
      transparent: true,
      depthWrite: false
    });
    var halo = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 32, 32), haloMat);
    halo.position.copy(CORE_POSITION);
    scene.add(halo);
  });

  /* ---------- 3. white star particles (denser toward bottom-right) ---------- */
  var STAR_COUNT = 300;
  var starGeometry = new THREE.BufferGeometry();
  var starPositions = new Float32Array(STAR_COUNT * 3);
  var starBaseY = new Float32Array(STAR_COUNT);
  for (var i = 0; i < STAR_COUNT; i++) {
    var bias = Math.random();
    var x = (Math.random() * 2 - 1) * 18 + bias * 6;       // bias toward +x
    var y = (Math.random() * 2 - 1) * 12 - bias * 5;       // bias toward -y
    var z = -5 + Math.random() * 4;                        // -5 .. -1
    starPositions[i * 3] = x;
    starPositions[i * 3 + 1] = y;
    starPositions[i * 3 + 2] = z;
    starBaseY[i] = y;
  }
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  var starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.035 });
  var stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);

  /* ---------- 4. cyan particles ---------- */
  var CYAN_COUNT = 60;
  var cyanGeometry = new THREE.BufferGeometry();
  var cyanPositions = new Float32Array(CYAN_COUNT * 3);
  var cyanBaseY = new Float32Array(CYAN_COUNT);
  for (var c = 0; c < CYAN_COUNT; c++) {
    cyanPositions[c * 3] = (Math.random() * 2 - 1) * 20;
    cyanPositions[c * 3 + 1] = (Math.random() * 2 - 1) * 12;
    cyanPositions[c * 3 + 2] = -4 + Math.random() * 4; // -4 .. 0
    cyanBaseY[c] = cyanPositions[c * 3 + 1];
  }
  cyanGeometry.setAttribute('position', new THREE.BufferAttribute(cyanPositions, 3));
  var cyanMaterial = new THREE.PointsMaterial({ color: 0x00e5ff, size: 0.06 });
  var cyanParticles = new THREE.Points(cyanGeometry, cyanMaterial);
  scene.add(cyanParticles);

  /* ---------- 5. floating red squares ---------- */
  var SQUARE_COUNT = 22;
  var squareGeometry = new THREE.PlaneGeometry(0.10, 0.10);
  var squareMaterial = new THREE.MeshBasicMaterial({ color: 0xe8362a });
  var squares = [];
  var squareBaseY = [];
  for (var s = 0; s < SQUARE_COUNT; s++) {
    var square = new THREE.Mesh(squareGeometry, squareMaterial);
    var bx = (Math.random() * 2 - 1) * 14;
    var by = (Math.random() * 2 - 1) * 7;
    var bz = -1 + Math.random() * 2; // -1 .. 1
    square.position.set(bx, by, bz);
    squareBaseY.push(by);
    scene.add(square);
    squares.push(square);
  }

  /* ---------- resize handling ---------- */
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  /* ---------- render loop ---------- */
  function renderFrame(time) {
    var t = time * 0.001;

    wireSphere.rotation.y -= 0.0025;
    wireSphere.rotation.x -= 0.0006;

    for (var i = 0; i < squares.length; i++) {
      squares[i].position.y = squareBaseY[i] + Math.sin(t * 0.9 + i * 0.55) * 0.28;
      squares[i].rotation.z = Math.sin(t * 0.3 + i) * 0.15;
    }

    // Wave motion: offset each particle's y by a sine wave driven by its x
    // position and time, so the whole field ripples like an ocean surface.
    var starPos = starGeometry.attributes.position.array;
    for (var si = 0; si < STAR_COUNT; si++) {
      starPos[si * 3 + 1] = starBaseY[si] + Math.sin(t * 0.5 + starPos[si * 3] * 0.3) * 0.18;
    }
    starGeometry.attributes.position.needsUpdate = true;

    var cyanPos = cyanGeometry.attributes.position.array;
    for (var ci = 0; ci < CYAN_COUNT; ci++) {
      cyanPos[ci * 3 + 1] = cyanBaseY[ci] + Math.sin(t * 0.5 + cyanPos[ci * 3] * 0.3 + 1.5) * 0.26;
    }
    cyanGeometry.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }

  if (prefersReducedMotion) {
    // Render a single static frame, no animation loop.
    renderFrame(0);
  } else {
    (function animate(time) {
      renderFrame(time || 0);
      requestAnimationFrame(animate);
    })();
  }
})();
