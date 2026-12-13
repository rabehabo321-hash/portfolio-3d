/* The hero scene: a hovering robot built from primitives in three.js.
   Nothing here blocks the page: main.js imports this after load, and the
   static poster stays visible until the first frame is actually drawn. */

export async function init(canvas, panel) {
  if (!canvas || !panel) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Bail out quietly if the device has no WebGL: the poster is the fallback.
  var probe = document.createElement("canvas");
  var gl = null;
  try {
    gl = probe.getContext("webgl2") || probe.getContext("webgl");
  } catch (e) { gl = null; }
  if (!gl) return;

  var THREE = await import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js");

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: window.devicePixelRatio < 2,
      powerPreference: "high-performance"
    });
  } catch (e) {
    return;
  }
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 0.72, 8.2);

  /* ---------------- materials ---------------- */
  var shell = new THREE.MeshStandardMaterial({ color: 0x11181a, metalness: 0.92, roughness: 0.16 });
  var shellSoft = new THREE.MeshStandardMaterial({ color: 0x1a2326, metalness: 0.85, roughness: 0.28 });
  var chrome = new THREE.MeshStandardMaterial({ color: 0xc4d6d2, metalness: 1.0, roughness: 0.18 });
  var visor = new THREE.MeshStandardMaterial({ color: 0x08110f, metalness: 0.75, roughness: 0.08 });
  var mint = new THREE.MeshStandardMaterial({
    color: 0x2fe3ab, emissive: 0x35b98b, emissiveIntensity: 2.0, roughness: 0.3, metalness: 0.1
  });
  var mintLine = new THREE.MeshBasicMaterial({ color: 0x35b98b, transparent: true, opacity: 0.55 });

  /* A tiny procedural environment, so metal reflects something.
     Without it, polished chrome renders black. */
  function environmentTexture() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    var ctx = c.getContext("2d");
    var g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#f4fffb");
    g.addColorStop(0.42, "#7c9c93");
    g.addColorStop(0.58, "#15241f");
    g.addColorStop(1, "#040908");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    var cool = ctx.createRadialGradient(150, 64, 0, 150, 64, 130);
    cool.addColorStop(0, "rgba(196,255,235,1)");
    cool.addColorStop(1, "rgba(196,255,235,0)");
    ctx.fillStyle = cool;
    ctx.fillRect(0, 0, 512, 256);
    var warm = ctx.createRadialGradient(392, 112, 0, 392, 112, 150);
    warm.addColorStop(0, "rgba(53,185,139,0.95)");
    warm.addColorStop(1, "rgba(53,185,139,0)");
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, 512, 256);
    var tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  scene.environment = environmentTexture();
  if ("environmentIntensity" in scene) scene.environmentIntensity = 1.0;

  /* ---------------- lights ---------------- */
  scene.add(new THREE.HemisphereLight(0xd3f7ea, 0x07100e, 0.85));

  var key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(3.4, 5.2, 4.6);
  scene.add(key);

  var rim = new THREE.DirectionalLight(0x35b98b, 2.6);
  rim.position.set(-4.4, 2.0, -3.2);
  scene.add(rim);

  var edge = new THREE.DirectionalLight(0xbfe8dc, 0.9);
  edge.position.set(-2.2, 1.4, 4.4);
  scene.add(edge);

  var fill = new THREE.PointLight(0x35b98b, 12, 10, 2);
  fill.position.set(0, -0.8, 1.7);
  scene.add(fill);

  /* ---------------- robot ----------------
     A sleek hovering figure, close in spirit to the glossy black robot on his
     progress page: egg head, slim torso, no cartoon face, one mint visor line. */
  var robot = new THREE.Group();
  scene.add(robot);

  // head
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 40), shell);
  head.scale.set(0.88, 1.1, 0.9);
  head.position.y = 1.16;
  robot.add(head);

  // visor line across the face
  var visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.022, 0.02), mint);
  visorBar.position.set(0, 1.2, 0.545);
  robot.add(visorBar);

  var visorBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.015), mintLine.clone());
  visorBar2.material.opacity = 0.5;
  visorBar2.position.set(0, 1.13, 0.55);
  robot.add(visorBar2);

  // neck
  var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.18, 20), chrome);
  neck.position.set(0, 0.68, 0);
  robot.add(neck);

  // torso
  var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.44, 14, 32), shell);
  body.position.set(0, 0.24, 0);
  robot.add(body);

  // chest light line
  var chest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.016, 0.02), mintLine);
  chest.position.set(0, 0.4, 0.265);
  robot.add(chest);

  // shoulders, arms, hands
  var shoulderGeo = new THREE.SphereGeometry(0.125, 24, 18);
  var armGeo = new THREE.CapsuleGeometry(0.072, 0.4, 10, 20);
  var handGeo = new THREE.SphereGeometry(0.085, 20, 16);
  [-1, 1].forEach(function (side) {
    var shoulder = new THREE.Mesh(shoulderGeo, chrome);
    shoulder.position.set(side * 0.29, 0.5, 0);
    robot.add(shoulder);

    var arm = new THREE.Mesh(armGeo, shellSoft);
    arm.position.set(side * 0.34, 0.16, 0.01);
    arm.rotation.z = side * 0.1;
    robot.add(arm);

    var hand = new THREE.Mesh(handGeo, chrome);
    hand.position.set(side * 0.37, -0.12, 0.02);
    robot.add(hand);
  });

  // tapered base under the torso
  var base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.09, 0.34, 32, 1, true), shellSoft);
  base.position.set(0, -0.36, 0);
  robot.add(base);
  var baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 60), mintLine);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -0.54;
  robot.add(baseRing);

  // hover rings
  var ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.013, 10, 80), mintLine);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.86;
  robot.add(ring);

  var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.006, 8, 90), mintLine.clone());
  ring2.material.opacity = 0.18;
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = -0.9;
  robot.add(ring2);

  /* two wide orbit rings, so the scene reads as a stage rather than a mascot */
  var orbits = new THREE.Group();
  scene.add(orbits);
  var orbitMat = new THREE.MeshBasicMaterial({ color: 0x35b98b, transparent: true, opacity: 0.16 });
  var orbitA = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.006, 6, 120), orbitMat);
  orbitA.rotation.set(Math.PI / 2.25, 0, 0.2);
  orbits.add(orbitA);
  var orbitB = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.005, 6, 120), orbitMat.clone());
  orbitB.material.opacity = 0.1;
  orbitB.rotation.set(Math.PI / 1.85, 0.4, -0.3);
  orbits.add(orbitB);

  /* soft glow + shadow, drawn on canvases so there are no extra files */
  function radialTexture(inner, mid, outer) {
    var size = 128;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // a soft mint halo behind the robot, to lift it off the dark panel
  var halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture("rgba(53,185,139,0.5)", "rgba(53,185,139,0.16)", "rgba(53,185,139,0)"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85
  }));
  halo.scale.set(4.6, 4.6, 1);
  halo.position.set(0, 0.45, -1.2);
  robot.add(halo);

  var glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture("rgba(53,185,139,0.85)", "rgba(53,185,139,0.26)", "rgba(53,185,139,0)"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9
  }));
  glow.scale.set(2.8, 2.8, 1);
  glow.position.set(0, -0.72, 0);
  robot.add(glow);

  var shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 3.0),
    new THREE.MeshBasicMaterial({
      map: radialTexture("rgba(0,0,0,0.5)", "rgba(0,0,0,0.14)", "rgba(0,0,0,0)"),
      transparent: true, depthWrite: false, opacity: 0.85
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.95;
  scene.add(shadow);

  /* ---------------- drifting motes ---------------- */
  var COUNT = window.innerWidth < 700 ? 40 : 70;
  var positions = new Float32Array(COUNT * 3);
  var speeds = new Float32Array(COUNT);
  for (var i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 5.4;
    positions[i * 3 + 1] = Math.random() * 3.4 - 1.1;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2.4 - 0.4;
    speeds[i] = 0.06 + Math.random() * 0.16;
  }
  var moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  var motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0x6fe3bb, size: 0.05, transparent: true, opacity: 0.7,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  scene.add(motes);

  /* ---------------- layout ---------------- */
  var ROBOT_HEIGHT = 2.72; // head top to the hover ring, in world units
  var baseX = 0;
  var baseY = 0;
  var baseScale = 1;
  var baseZ = 8.2;
  var dirSign = 1;

  function relayout() {
    var w = canvas.clientWidth || panel.clientWidth;
    var h = canvas.clientHeight || panel.clientHeight;
    if (!w || !h) return;

    var dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);

    camera.aspect = w / h;

    var wide = w >= 700 && w / h > 1.15;
    var fraction; // how much of the panel height the robot takes

    if (wide) {
      camera.fov = 36;
      baseZ = 8.2;
      camera.position.set(0, 0.72, baseZ);
      fraction = 0.62;
      dirSign = document.documentElement.getAttribute("dir") === "rtl" ? -1 : 1;
      var visH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      baseX = dirSign * visH * (w / h) * 0.235;
      baseY = 0.05;
    } else {
      camera.fov = 40;
      baseZ = 6.9;
      camera.position.set(0, 0.7, baseZ);
      fraction = 0.7;
      baseX = 0;
      baseY = 0.02;
    }

    camera.updateProjectionMatrix();
    camera.lookAt(0, 0.18, 0);

    var visibleHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    baseScale = (fraction * visibleHeight) / ROBOT_HEIGHT;

    robot.position.set(baseX, baseY, 0);
    robot.scale.setScalar(baseScale);
    orbits.position.set(baseX, 0.1, 0);
    orbits.scale.setScalar(baseScale * 0.9);
    shadow.position.x = baseX;
    shadow.scale.setScalar(baseScale);
    if (!running) render();
  }

  /* ---------------- interaction ---------------- */
  var pointer = { x: 0, y: 0 };
  var target = { x: 0, y: 0 };

  function onPointer(e) {
    var rect = panel.getBoundingClientRect();
    target.x = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    target.y = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
  }
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", onPointer, { passive: true });
  }

  /* ---------------- render loop ---------------- */
  var clock = new THREE.Clock();
  var running = false;
  var rafId = 0;
  var firstFrameDone = false;

  function render() {
    renderer.render(scene, camera);
    if (!firstFrameDone) {
      firstFrameDone = true;
      panel.classList.add("is-3d");
    }
  }

  var scrollProgress = 0;

  function tick() {
    var t = clock.getElapsedTime();

    pointer.x += (target.x - pointer.x) * 0.06;
    pointer.y += (target.y - pointer.y) * 0.06;

    /* the page scroll drives the shot: as the hero leaves, the camera eases
       back and up and the figure settles, so the first scroll already moves */
    var targetProgress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, panel.offsetHeight)));
    scrollProgress += (targetProgress - scrollProgress) * 0.08;
    var p = scrollProgress;

    robot.rotation.y = pointer.x * 0.3 + Math.sin(t * 0.5) * 0.05;
    robot.rotation.x = pointer.y * 0.09 - p * 0.18;
    robot.position.y = baseY + Math.sin(t * 1.15) * 0.05 - p * 0.3;

    camera.position.z = baseZ + p * 1.5;
    camera.position.y = 0.72 + p * 0.45;
    camera.lookAt(0, 0.18 + p * 0.1, 0);

    orbitA.rotation.z = 0.2 + t * 0.06 + p * 0.9;
    orbitB.rotation.z = -0.3 - t * 0.045 - p * 0.6;
    ring.rotation.z = t * 0.4;
    ring2.rotation.z = -t * 0.26;
    ring.material.opacity = 0.4 + Math.sin(t * 1.6) * 0.14;
    glow.material.opacity = 0.72 + Math.sin(t * 1.6) * 0.16;
    halo.material.opacity = 0.72 + Math.sin(t * 0.9) * 0.1;

    var p = moteGeo.attributes.position.array;
    for (var i = 0; i < COUNT; i++) {
      p[i * 3 + 1] += speeds[i] * 0.012;
      if (p[i * 3 + 1] > 2.4) p[i * 3 + 1] = -1.2;
    }
    moteGeo.attributes.position.needsUpdate = true;
    motes.rotation.y = Math.sin(t * 0.12) * 0.12;

    render();
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    clock.start();
    tick();
  }
  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // Only animate while the hero is on screen and the tab is visible.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (!reduceMotion) start();
          else relayout();
        } else {
          stop();
        }
      });
    }, { threshold: 0.05 }).observe(panel);
  } else if (!reduceMotion) {
    start();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else if (!reduceMotion) start();
  });

  var resizeTimer = null;
  function scheduleRelayout() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(relayout, 120);
  }
  window.addEventListener("resize", scheduleRelayout, { passive: true });
  window.addEventListener("orientationchange", scheduleRelayout);
  if ("ResizeObserver" in window) new ResizeObserver(scheduleRelayout).observe(panel);

  window.__rmScene = { relayout: relayout };

  relayout();
  render();
}
