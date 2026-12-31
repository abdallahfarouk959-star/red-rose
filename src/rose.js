import * as THREE from 'three';

// A rose built petal by petal. Every surface has its own curl, veins and colour.
export function initRose(container, { onReady, onInteraction, reducedMotion = false } = {}) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'default' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.89;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  const root = new THREE.Group();
  root.rotation.y = -.18;
  root.rotation.z = -0.17;
  scene.add(root);
  const blossom = new THREE.Group();
  blossom.position.set(0, 1.07, 0);
  blossom.rotation.set(1.00, 0.15, -0.07);
  blossom.scale.setScalar(0.86);
  root.add(blossom);
  const petals = [];
  const disposables = [];
  const tracked = (value) => { disposables.push(value); return value; };
  const clock = new THREE.Clock();
  const state = { openness: 0.88, targetOpen: 0.88, yaw: -0.18, targetYaw: -0.18, tilt: 0, targetTilt: 0, celebration: 0, visible: true };
  let frame = 0;
  let disposed = false;
  let lastTime = 0;
  const seeded = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const smooth = (a, b, v) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  scene.add(new THREE.HemisphereLight(0xfff5e5, 0x958575, 2.3));
  const key = new THREE.DirectionalLight(0xffe8df, 2.1);
  key.position.set(-3.4, 6.5, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.normalBias = 0.007;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 3;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe6e2, 1.7);
  fill.position.set(4, 1, 4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe4d5, 1.4);
  rim.position.set(1, 4, -4);
  scene.add(rim);

  function petalMaterial(index) {
    const material = tracked(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setHSL(0.985 + seeded(index + 6) * 0.008, 0.99, 0.30 + seeded(index + 3) * 0.025),
      roughness: 0.86, metalness: 0, side: THREE.DoubleSide,
      sheen: 0.08, sheenColor: new THREE.Color('#a71629'), sheenRoughness: 1,
      emissive: new THREE.Color('#39000a'), emissiveIntensity: 0.2,
      clearcoat: 0, vertexColors: true,
    }));
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetalUV;');
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPetalUV = uv;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetalUV;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float veins = sin(vPetalUV.x * 111.0 + sin(vPetalUV.y * 7.0) * 2.0 + sin(vPetalUV.x * 33.0) * 0.7);
        float fine = sin(vPetalUV.x * 430.0 + vPetalUV.y * 14.0) * sin(vPetalUV.y * 360.0);
        diffuseColor.rgb *= 0.95 + veins * 0.04 + fine * 0.05;
      `);
    };
    return material;
  }

  // Layer dimensions follow the overlapping spiral of a garden rose.
  const layers = [
    { count: 7, radius: 1.07, height: 1.02, base: -0.49, half: 0.67, curl: 0.18 },
    { count: 6, radius: 0.91, height: 1.055, base: -0.43, half: 0.76, curl: 0.14 },
    { count: 6, radius: 0.69, height: 1.12, base: -0.35, half: 0.79, curl: 0.10 },
    { count: 5, radius: 0.48, height: 1.16, base: -0.29, half: 0.87, curl: 0.07 },
    { count: 4, radius: 0.31, height: 1.15, base: -0.23, half: 1.03, curl: 0.045 },
    { count: 3, radius: 0.17, height: 1.08, base: -0.16, half: 1.28, curl: 0.025 },
  ];
  const across = 36;
  const along = 22;
  let petalIndex = 0;
  function petalPoint(p, u, t, open, target = new THREE.Vector3()) {
    // Spiral overlap, a cupped shoulder and an outward rolling lip.
    const shoulder = Math.sqrt(1 - u * u * .98);
    const growth = Math.sin(t * 1.57);
    const rim = smooth(.64, 1, t);
    const spread = (open - .88) * p.radius;
    const angle = p.angle + u * p.half * (.6 + .8 * growth) + .28 * t + p.twist * u * t;
    const ripple = Math.sin(6*u + p.phase) + .38*Math.cos(11*u - p.phase);
    const roll = p.curl * (.91 + .28*ripple + u*.18) * rim * shoulder;
    const radius = .023 + growth * (p.radius * (.87 + u*.11 + .015*shoulder) + spread*.62)
       + roll + .018 * t * Math.sin(4*u + p.phase);
    let y = p.base + t * (p.height - .32 * (1 - shoulder) - spread * .55);
    y += (p.wave * ripple + p.skew*u - roll*.57) * t*t;
    target.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    return target;
  }
  layers.forEach((layer, row) => {
    for (let j = 0; j < layer.count; j++) {
      const index = petalIndex++;
      const petal = { ...layer,
        angle: 0.15 + j / layer.count * Math.PI * 2 + row * 2.399963 + seeded(index) * 0.12,
        radius: layer.radius * (0.96 + seeded(index + 4) * 0.08),
        height: layer.height * (0.975 + seeded(index + 20) * 0.05),
        twist: (seeded(index + 30) - 0.5) * 0.16,
        wave: 0.018 + seeded(index + 9) * 0.021, phase: seeded(index + 16) * 6.28,
        skew: (seeded(index + 13) - 0.5) * 0.075,
      };
      const geometry = tracked(new THREE.BufferGeometry());
      const positions = new Float32Array((across + 1) * (along + 1) * 3);
      const colors = new Float32Array(positions.length);
      const uvs = new Float32Array((across + 1) * (along + 1) * 2);
      const indices = [];
      const point = new THREE.Vector3();
      for (let y = 0; y <= along; y++) {
        const t = y / along;
        for (let x = 0; x <= across; x++) {
          const u = x / across * 2 - 1;
          const at = y * (across + 1) + x;
          petalPoint(petal, u, t, state.openness, point);
          point.toArray(positions, at * 3);
          const light = 0.16 + 0.65 * t*t + .36 * Math.pow(t, 14);
          colors.set([light, light * (0.89 + t * 0.11), light * (0.91 + t * 0.09)], at * 3);
          uvs.set([x / across, t], at * 2);
          if (y < along && x < across) {
            const a = at, b = at + 1, c = at + across + 1, d = c + 1;
            indices.push(a, c, b, b, c, d);
          }
        }
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, petalMaterial(index));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      blossom.add(mesh);
      petals.push({ ...petal, mesh, geometry });
    }
  });

  // The inner cup fills the gaps between the outer whorl and the calyx.
  const cup = new THREE.Mesh(tracked(new THREE.SphereGeometry(1,32,20)),
    tracked(new THREE.MeshStandardMaterial({ color: '#750018', roughness: .9 })));
  cup.scale.set(.64, .38, .64);
  cup.position.y = -.06;
  cup.receiveShadow = true;
  blossom.add(cup);

  const green = tracked(new THREE.MeshPhysicalMaterial({ color: '#34543a', roughness: 0.67, sheen: 0.15, sheenColor: new THREE.Color('#698f47'), side: THREE.DoubleSide, vertexColors: true }));
  const stemMaterial = tracked(new THREE.MeshStandardMaterial({ color: '#3f6138', roughness: 0.6 }));
  const veinMaterial = tracked(new THREE.MeshStandardMaterial({ color: '#526840', roughness: 0.8 }));
  const stemCurve = new THREE.CubicBezierCurve3(new THREE.Vector3(-0.17, -2.12, 0.025), new THREE.Vector3(-0.08, -1.1, 0.08), new THREE.Vector3(0.13, 0.13, -0.04), new THREE.Vector3(0, 0.9, 0));
  const stem = new THREE.Mesh(tracked(new THREE.TubeGeometry(stemCurve, 48, 0.033, 9, false)), stemMaterial);
  stem.castShadow = stem.receiveShadow = true;
  root.add(stem);

  function addLeaf(parent, { length, width, position, rotation, veins = true }) {
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.set(...rotation);
    const nx = 12, ny = 32;
    const positions = [], colors = [], indices = [];
    function leafPoint(t, u) {
      const shape = Math.pow(Math.sin(Math.PI * t), 0.82);
      const serration = 1 + 0.035 * Math.sin(t * Math.PI * 42);
      return new THREE.Vector3(u * width * shape * serration, length * t, 0.22 * length * Math.sin(t * Math.PI * 0.8) - 0.13 * Math.pow(Math.abs(u), 1.2) * shape);
    }
    for (let y = 0; y <= ny; y++) {
      for (let x = 0; x <= nx; x++) {
        const t = y / ny, u = x / nx * 2 - 1;
        positions.push(...leafPoint(t, u).toArray());
        const tone = 0.7 + 0.28 * Math.abs(u) + 0.10 * Math.sin(t * 12);
        colors.push(tone, tone, tone);
        const a = y * (nx + 1) + x;
        if (x < nx && y < ny) indices.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    }
    const geometry = tracked(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, green);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    if (veins) {
      const spinePoints = Array.from({ length: 17 }, (_, i) => leafPoint(i / 16, 0).add(new THREE.Vector3(0, 0, 0.006)));
      const spine = new THREE.Mesh(tracked(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePoints), 20, 0.006, 4, false)), veinMaterial);
      group.add(spine);
      for (let i = 1; i <= 7; i++) {
        const t = 0.09 + i * 0.095;
        for (const sign of [-1, 1]) {
          const a = leafPoint(t, 0).add(new THREE.Vector3(0, 0, 0.006));
          const b = leafPoint(t + 0.07, sign * 0.48).add(new THREE.Vector3(0, 0, 0.004));
          const c = leafPoint(Math.min(t + 0.15, 0.98), sign * 0.91).add(new THREE.Vector3(0, 0, 0.003));
          group.add(new THREE.Mesh(tracked(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 7, 0.0025, 3, false)), veinMaterial));
        }
      }
    }
    parent.add(group);
    return group;
  }
  const leftLeaf = addLeaf(root, { length: 1.01, width: 0.28, position: new THREE.Vector3(-0.02, -0.87, 0.02), rotation: [0.15, -0.22, 0.99] });
  const rightLeaf = addLeaf(root, { length: 0.91, width: 0.255, position: new THREE.Vector3(0.03, -0.34, 0), rotation: [-0.24, 0.4, -1.12] });
  addLeaf(root, { length: 0.57, width: 0.16, position: new THREE.Vector3(-0.07, -1.35, -0.01), rotation: [0.75, 1.1, -0.9] });
  for (let i = 0; i < 5; i++) {
    const sepal = addLeaf(blossom, { length: 0.62, width: 0.085, position: new THREE.Vector3(0, -0.46, 0), rotation: [0.9, 0, 0], veins: false });
    const angle = i / 5 * Math.PI * 2 + 0.3;
    sepal.rotation.set(Math.cos(angle) * 1.25, 0, Math.sin(angle) * 1.25);
  }
  const calyx = new THREE.Mesh(tracked(new THREE.SphereGeometry(0.145, 16, 16)), stemMaterial);
  calyx.scale.set(0.9, 1.7, 0.9);
  calyx.position.y = -0.49;
  blossom.add(calyx);

  // Small thorns have a curved tip and a broad base where they meet the stem.
  for (let i = 0; i < 4; i++) {
    const t = 0.24 + i * 0.16;
    const p = stemCurve.getPoint(t);
    const side = i % 2 ? 1 : -1;
    const curve = new THREE.QuadraticBezierCurve3(p, p.clone().add(new THREE.Vector3(side * 0.15, -0.035, 0)), p.clone().add(new THREE.Vector3(side * 0.13, 0.10, 0)));
    const thornGeometry = tracked(new THREE.TubeGeometry(curve, 8, 0.018, 5, false));
    const pos = thornGeometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const segment = Math.floor(k / 6);
      const centre = curve.getPoint(segment / 8);
      const taper = Math.max(0.02, 1 - segment / 8);
      pos.setXYZ(k, centre.x + (pos.getX(k) - centre.x) * taper, centre.y + (pos.getY(k) - centre.y) * taper, centre.z + (pos.getZ(k) - centre.z) * taper);
    }
    thornGeometry.computeVertexNormals();
    root.add(new THREE.Mesh(thornGeometry, stemMaterial));
  }

  const dropletMaterial = tracked(new THREE.MeshPhysicalMaterial({ color: '#ffe1df', roughness: 0.025, metalness: 0.08, transparent: true, opacity: 0.38, transmission: 0, thickness: 0.08, ior: 1.33, clearcoat: 1 }));
  const dew = [];
  [0, 2, 5, 7, 10, 14, 18].forEach((index, i) => {
    const size = 0.018 + seeded(i + 90) * 0.014;
    const mesh = new THREE.Mesh(tracked(new THREE.SphereGeometry(size, 10, 8)), dropletMaterial);
    mesh.scale.set(1, 0.65, 1);
    const petal = petals[index];
    const u = (seeded(i + 60) - 0.5) * 1.2;
    const t = 0.76 + seeded(i + 80) * 0.16;
    petalPoint(petal, u, t, state.openness, mesh.position);
    mesh.position.y += size * 0.62;
    blossom.add(mesh);
    dew.push({ mesh, petal, u, t, size });
  });

  // Soft glints remain quiet until the flower is touched.
  const moteCount = 24;
  const moteGeometry = tracked(new THREE.BufferGeometry());
  const motePositions = new Float32Array(moteCount * 3);
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMaterial = tracked(new THREE.PointsMaterial({ color: '#b77953', size: 0.025, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true }));
  const motes = new THREE.Points(moteGeometry, moteMaterial);
  scene.add(motes);

  // Precompute the second pose once. Only the blend weight changes on touch.
  for (const petal of petals) {
    const { geometry } = petal;
    const end = geometry.attributes.position.clone();
    const point = new THREE.Vector3();
    for (let y = 0; y <= along; y++) {
      for (let x = 0; x <= across; x++) {
        petalPoint(petal, x / across * 2 - 1, y / along, 1.26, point);
        end.setXYZ(y * (across+1) + x, point.x, point.y, point.z);
      }
    }
    const pose = new THREE.BufferGeometry();
    pose.setAttribute('position', end);
    pose.setIndex(geometry.index);
    pose.computeVertexNormals();
    geometry.morphAttributes.position = [end];
    geometry.morphAttributes.normal = [pose.attributes.normal];
    petal.mesh.updateMorphTargets();
  }
  function updatePetals() {
    for (const petal of petals) petal.mesh.morphTargetInfluences[0] = (state.openness - .88) / .38;
    for (const drop of dew) {
      petalPoint(drop.petal, drop.u, drop.t, state.openness, drop.mesh.position);
      drop.mesh.position.y += drop.size * 0.62;
    }
  }

  function resize() {
    if (disposed) return;
    const width = Math.max(container.clientWidth, 1), height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const fitHeight = 4.62 / (2 * Math.tan(vFov / 2));
    const fitWidth = 3.1 / (2 * Math.tan(vFov / 2) * camera.aspect);
    const distance = Math.max(fitHeight, fitWidth) * 1.035;
    camera.position.set(0, 0.17 + distance * 0.04, distance);
    camera.lookAt(0, 0.10, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  let dragging = false, moved = false, startX = 0, startY = 0, startYaw = 0;
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'pan-y pinch-zoom';
  const onDown = (event) => {
    wake();
    dragging = true; moved = false;
    startX = event.clientX; startY = event.clientY; startYaw = state.targetYaw;
    canvas.setPointerCapture?.(event.pointerId);
  };
  const onMove = (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX, dy = event.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
    state.targetYaw = startYaw + dx * 0.009;
    state.targetTilt = THREE.MathUtils.clamp(dy * 0.0015, -0.12, 0.12);
  };
  const onUp = (event) => {
    if (!dragging) return;
    wake();
    dragging = false; state.targetTilt = 0;
    if (event.type === 'pointercancel') return;
    if (!moved) bloom();
    onInteraction?.({ type: moved ? 'rotate' : 'bloom' });
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const visibility = () => { state.visible = !document.hidden; if (state.visible) wake(); };
  document.addEventListener('visibilitychange', visibility);

  function bloom() {
    wake();
    state.targetOpen = state.targetOpen > 1 ? 0.88 : 1.26;
    state.celebration = 1;
    if (reducedMotion) { state.openness = state.targetOpen; updatePetals(); }
  }
  let paused = false;
  let until = 0;
  function wake() {
    until = performance.now() + (reducedMotion ? 350 : 5400);
    if (!frame && !disposed && state.visible && !paused) frame = requestAnimationFrame(animate);
  }
  function animate() {
    frame = 0;
    if (disposed || paused || !state.visible) return;
    const moving = Math.abs(state.yaw-state.targetYaw) + Math.abs(state.tilt-state.targetTilt)
        + Math.abs(state.openness-state.targetOpen) > .003;
    if (dragging || moving || performance.now() < until) frame = requestAnimationFrame(animate);
    const time = clock.getElapsedTime();
    if (frame && time - lastTime < 1 / 30) return;
    const dt = Math.min(time - lastTime, 0.08);
    lastTime = time;
    state.yaw = THREE.MathUtils.damp(state.yaw, state.targetYaw, 5, dt);
    state.tilt = THREE.MathUtils.damp(state.tilt, state.targetTilt, 5, dt);
    root.rotation.y = state.yaw + (reducedMotion || dragging ? 0 : Math.sin(time * 0.36) * 0.075);
    root.rotation.z = -0.17 + (reducedMotion ? 0 : Math.sin(time * 0.55) * 0.012);
    root.rotation.x = state.tilt;
    if (!reducedMotion) {
      leftLeaf.rotation.x = 0.15 + Math.sin(time * 0.9) * 0.017;
      rightLeaf.rotation.x = -0.24 + Math.sin(time * 0.8 + 1) * 0.014;
    }
    if (Math.abs(state.openness - state.targetOpen) > 0.001) {
      state.openness = THREE.MathUtils.damp(state.openness, state.targetOpen, 2.2, dt);
      updatePetals();
    }
    if (frame && state.celebration > 0.001 && !reducedMotion) {
      state.celebration *= Math.exp(-dt * 1.45);
      const age = -Math.log(Math.max(state.celebration, 0.001)) / 1.45;
      moteMaterial.opacity = Math.min(state.celebration * 0.55, age * 1.5);
      for (let i = 0; i < moteCount; i++) {
        const angle = seeded(i + 140) * Math.PI * 2;
        const radius = 0.5 + age * (0.08 + seeded(i + 150) * 0.12);
        motePositions[i * 3] = Math.cos(angle) * radius;
        motePositions[i * 3 + 1] = 0.7 + seeded(i + 160) * 1.2 + age * 0.18;
        motePositions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      moteGeometry.attributes.position.needsUpdate = true;
    } else moteMaterial.opacity = 0;
    renderer.render(scene, camera);
  }
  wake();
  requestAnimationFrame(() => onReady?.());
  return {
    pause(value) { paused = value; if (!paused) wake(); },
    bloom, renderer,
    dispose() {
      disposed = true; cancelAnimationFrame(frame); resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      document.removeEventListener('visibilitychange', visibility);
      for (const item of disposables) item.dispose?.();
      renderer.dispose(); canvas.remove();
    },
  };
}
