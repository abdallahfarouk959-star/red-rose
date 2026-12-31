import * as THREE from 'three';

// A rose built petal by petal. Every surface has its own curl, veins and colour.
export function initRose(container, { onReady, onInteraction, reducedMotion = false } = {}) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  const root = new THREE.Group();
  root.rotation.z = -0.12;
  scene.add(root);
  const blossom = new THREE.Group();
  blossom.position.set(0, 1.07, 0);
  blossom.rotation.set(0.61, 0.15, -0.07);
  blossom.scale.setScalar(0.85);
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
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.normalBias = 0.018;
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
      color: new THREE.Color().setHSL(0.985 + seeded(index + 6) * 0.008, 0.92, 0.28 + seeded(index + 3) * 0.018),
      roughness: 0.86, metalness: 0, side: THREE.DoubleSide,
      sheen: 0.35, sheenColor: new THREE.Color('#b6293c'), sheenRoughness: 1,
      emissive: new THREE.Color('#39000a'), emissiveIntensity: 0.38,
      clearcoat: 0, vertexColors: true,
    }));
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetalUV;');
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPetalUV = uv;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetalUV;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float veins = sin(vPetalUV.x * 111.0 + sin(vPetalUV.y * 7.0) * 2.0 + sin(vPetalUV.x * 33.0) * 0.7);
        float fine = sin(vPetalUV.x * 430.0 + vPetalUV.y * 14.0) * sin(vPetalUV.y * 360.0);
        diffuseColor.rgb *= 0.97 + veins * 0.017 + fine * 0.012;
      `);
    };
    return material;
  }

  // Layer dimensions follow the overlapping spiral of a garden rose.
  const layers = [
    { count: 6, radius: 1.08, height: 0.85, base: -0.49, half: 0.72, curl: 0.23 },
    { count: 6, radius: 0.91, height: 1.04, base: -0.43, half: 0.76, curl: 0.14 },
    { count: 6, radius: 0.69, height: 1.12, base: -0.35, half: 0.79, curl: 0.10 },
    { count: 5, radius: 0.48, height: 1.16, base: -0.29, half: 0.87, curl: 0.07 },
    { count: 4, radius: 0.31, height: 1.15, base: -0.23, half: 1.03, curl: 0.045 },
    { count: 3, radius: 0.17, height: 1.08, base: -0.16, half: 1.28, curl: 0.025 },
  ];
  const across = 28;
  const along = 28;
  let petalIndex = 0;
  function petalPoint(p, u, t, open, target = new THREE.Vector3()) {
    // The petal closes into a round oval at its tip, without angular corners.
    const width = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.49) * (0.6 + t * 0.62);
    const lip = smooth(0.78, 1, t);
    const growth = Math.pow(Math.sin(t * Math.PI * 0.5), 1.22);
    const opened = 0.68 + open * 0.32;
    let radius = 0.065 + (p.radius * opened - 0.065) * growth;
    radius += p.curl * lip * lip * (0.35 + open * 0.22);
    radius += Math.pow(Math.abs(u), 3) * 0.025 * Math.pow(t, 3);
    radius -= 0.07 * (1 - u * u) * Math.sin(t * Math.PI);
    const angle = p.angle + u * p.half * width + 0.07 * Math.sin(t * Math.PI) + p.twist * u * t;
    let y = p.base + p.height * t;
    y -= 0.045 * Math.pow(Math.abs(u), 1.85) * Math.pow(t, 1.4) * width;
    y -= p.curl * 0.36 * lip * lip * open;
    y += p.wave * Math.sin(u * 4.7 + p.phase) * Math.pow(t, 5);
    y += p.skew * u * t * t;
    target.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    return target;
  }
  layers.forEach((layer, row) => {
    for (let j = 0; j < layer.count; j++) {
      const index = petalIndex++;
      const petal = { ...layer,
        angle: j / layer.count * Math.PI * 2 + row * 2.399963 + seeded(index) * 0.12,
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
          const light = 0.71 + 0.24 * t + 0.045 * Math.pow(Math.abs(u), 5);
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
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      blossom.add(mesh);
      petals.push({ ...petal, mesh, geometry });
    }
  });

  const green = tracked(new THREE.MeshPhysicalMaterial({ color: '#34543a', roughness: 0.48, sheen: 0.35, sheenColor: new THREE.Color('#698f47'), side: THREE.DoubleSide, vertexColors: true }));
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

  const dropletMaterial = tracked(new THREE.MeshPhysicalMaterial({ color: '#ffe1df', roughness: 0.025, metalness: 0.08, transparent: true, opacity: 0.65, transmission: 0.55, thickness: 0.08, ior: 1.33, clearcoat: 1 }));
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

  function updatePetals() {
    const point = new THREE.Vector3();
    for (const petal of petals) {
      const positions = petal.geometry.attributes.position;
      for (let y = 0; y <= along; y++) {
        for (let x = 0; x <= across; x++) {
          petalPoint(petal, x / across * 2 - 1, y / along, state.openness, point);
          positions.setXYZ(y * (across + 1) + x, point.x, point.y, point.z);
        }
      }
      positions.needsUpdate = true;
      petal.geometry.computeVertexNormals();
    }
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
    const fitHeight = 4.5 / (2 * Math.tan(vFov / 2));
    const fitWidth = 2.85 / (2 * Math.tan(vFov / 2) * camera.aspect);
    const distance = Math.max(fitHeight, fitWidth) * 1.035;
    camera.position.set(0, 0.17 + distance * 0.04, distance);
    camera.lookAt(0, 0.03, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  let dragging = false, moved = false, startX = 0, startY = 0, startYaw = 0;
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'pan-y';
  const onDown = (event) => {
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
  const onUp = () => {
    if (!dragging) return;
    dragging = false; state.targetTilt = 0;
    if (!moved) bloom();
    onInteraction?.({ type: moved ? 'rotate' : 'bloom' });
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const visibility = () => { state.visible = !document.hidden; };
  document.addEventListener('visibilitychange', visibility);

  function bloom() {
    state.targetOpen = state.targetOpen > 1 ? 0.88 : 1.17;
    state.celebration = 1;
    if (reducedMotion) { state.openness = state.targetOpen; updatePetals(); }
  }
  function reset() { state.targetYaw = -0.18; state.targetOpen = 0.88; state.targetTilt = 0; }
  function animate() {
    if (disposed) return;
    frame = requestAnimationFrame(animate);
    const time = clock.getElapsedTime();
    if (!state.visible || time - lastTime < 1 / 40) return;
    const dt = Math.min(time - lastTime, 0.08);
    lastTime = time;
    state.yaw = THREE.MathUtils.damp(state.yaw, state.targetYaw, 5, dt);
    state.tilt = THREE.MathUtils.damp(state.tilt, state.targetTilt, 5, dt);
    root.rotation.y = state.yaw + (reducedMotion || dragging ? 0 : Math.sin(time * 0.36) * 0.075);
    root.rotation.z = -0.12 + (reducedMotion ? 0 : Math.sin(time * 0.55) * 0.012);
    root.rotation.x = state.tilt;
    if (!reducedMotion) {
      leftLeaf.rotation.x = 0.15 + Math.sin(time * 0.9) * 0.017;
      rightLeaf.rotation.x = -0.24 + Math.sin(time * 0.8 + 1) * 0.014;
    }
    if (Math.abs(state.openness - state.targetOpen) > 0.001) {
      state.openness = THREE.MathUtils.damp(state.openness, state.targetOpen, 2.2, dt);
      updatePetals();
    }
    if (state.celebration > 0.001 && !reducedMotion) {
      state.celebration *= Math.exp(-dt * 0.6);
      const age = -Math.log(Math.max(state.celebration, 0.001)) / 0.6;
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
  animate();
  requestAnimationFrame(() => onReady?.());
  return {
    bloom, reset, renderer, scene, camera,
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
