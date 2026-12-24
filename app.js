import * as THREE from 'three';

/* =========================================================
   1. Personalization from URL (?para=Nombre & ?de=Remitente)
   ========================================================= */
function sanitizeName(raw, fallback = '') {
  if (!raw) return fallback;
  const cleaned = raw.replace(/[<>]/g, '').trim().slice(0, 32);
  return cleaned || fallback;
}

const params = new URLSearchParams(window.location.search);
let rawPara = params.get('para') || params.get('to') || params.get('n');
if (!rawPara && window.location.hash.length > 1) {
  const h = decodeURIComponent(window.location.hash.slice(1));
  rawPara = h.startsWith('para=') ? h.slice(5) : h;
}

const recipientName = sanitizeName(rawPara, '');
const senderName = sanitizeName(params.get('de') || params.get('from'), 'Dra. Katiuska Terán');
const clinicName = 'Smile Studio';

// DOM references
const canvas3d = document.getElementById('scene');
const fxCanvas = document.getElementById('fx');
const fxCtx = fxCanvas.getContext('2d');
const introEl = document.getElementById('intro');
const introTitleEl = document.getElementById('intro-title');
const introSubEl = document.getElementById('intro-sub');
const msgEl = document.getElementById('msg');
const msgTitleEl = document.getElementById('msg-title');
const msgSignEl = document.getElementById('msg-sign');
const ringEl = document.getElementById('ring');
const hintEl = document.getElementById('hint');
const hintTextEl = document.getElementById('hint-text');
const shareEl = document.getElementById('share');
const btnSound = document.getElementById('btn-sound');
const soundIcon = document.getElementById('sound-icon');
const btnReplay = document.getElementById('btn-replay');
const btnOpenCard = document.getElementById('btn-open-card');
const btnCloseCard = document.getElementById('btn-close-card');
const cardModal = document.getElementById('card-modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const recipientInput = document.getElementById('recipient-input');
const btnWhatsapp = document.getElementById('btn-whatsapp');
const btnCopy = document.getElementById('btn-copy');
const copyToast = document.getElementById('copy-toast');

if (recipientName) {
  introTitleEl.textContent = `Para ${recipientName} ✨`;
  introSubEl.innerHTML = `${senderName} y ${clinicName} tienen una sorpresa de Navidad <span class="nowrap">para ti 🎄</span>`;
  msgTitleEl.textContent = `¡Feliz Navidad, ${recipientName}!`;
  document.title = `Una sorpresa de Navidad para ${recipientName} 🎄 | Smile Studio`;
} else {
  introTitleEl.textContent = senderName;
  introSubEl.innerHTML = `y ${clinicName} tienen una sorpresa de Navidad <span class="nowrap">para ti 🎄</span>`;
  msgTitleEl.textContent = '¡Feliz Navidad!';
}
msgSignEl.innerHTML = `Con cariño, <strong>${senderName}</strong> · ${clinicName} 🦷✨`;

/* =========================================================
   2. Gentle Web Audio Christmas Music-Box Synth (no MP3 needed)
   ========================================================= */
let audioCtx = null;
let soundEnabled = true;
let melodyTimer = null;

function ensureAudio() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playBellNote(freq, delay = 0, duration = 1.1, gainVal = 0.08) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(0.22, now);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}

function playStarChime() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  notes.forEach((f, idx) => playBellNote(f, idx * 0.09, 1.35, 0.075));
}

function playGiftRevealMelody() {
  // Soft music-box phrase ("We Wish You a Merry Christmas" motif)
  const seq = [
    [392.0, 0.0],
    [523.25, 0.28],
    [523.25, 0.56],
    [587.33, 0.74],
    [523.25, 0.92],
    [493.88, 1.1],
    [440.0, 1.32],
    [440.0, 1.62],
    [587.33, 1.9],
    [587.33, 2.18],
    [659.25, 2.36],
    [587.33, 2.54],
    [523.25, 2.72],
    [493.88, 2.94],
    [392.0, 3.24],
    [659.25, 3.55],
    [783.99, 3.9],
    [1046.5, 4.3],
  ];
  seq.forEach(([f, t]) => playBellNote(f, t, 1.25, 0.055));
}

btnSound.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
  if (soundEnabled) {
    ensureAudio();
    playBellNote(880, 0, 0.6, 0.05);
  }
});

/* =========================================================
   3. Three.js 3D Winter Scene Setup
   ========================================================= */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas3d,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x130a1e);
scene.fog = new THREE.FogExp2(0x1d1026, 0.015);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 3.8, 13.5);

// Warm Golden Bethlehem Night Lighting
const ambientLight = new THREE.AmbientLight(0xc99c7a, 0.68);
scene.add(ambientLight);

const moonLight = new THREE.DirectionalLight(0xffe2b3, 1.05);
moonLight.position.set(-10, 16, -8);
scene.add(moonLight);

const rimPlumLight = new THREE.PointLight(0xe58a54, 1.8, 30);
rimPlumLight.position.set(7, 5.5, -5);
scene.add(rimPlumLight);

const warmHorizonLight = new THREE.PointLight(0xffa952, 1.4, 28);
warmHorizonLight.position.set(-5, 3.2, -7);
scene.add(warmHorizonLight);

const treeWarmLight = new THREE.PointLight(0xffcb70, 0.0, 14);
treeWarmLight.position.set(0, 3.2, 1.2);
scene.add(treeWarmLight);

const giftGlowLight = new THREE.PointLight(0xffc966, 0.0, 8);
giftGlowLight.position.set(1.15, 0.9, 2.25);
scene.add(giftGlowLight);

// Helper: radial glow sprite texture
function createGlowTexture(innerColor, midColor, outerColor = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, outerColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/* --- Warm Golden Hills of Bethlehem (Dry, Cozy Desert Terrain) --- */
const groundGeo = new THREE.PlaneGeometry(110, 110, 72, 72);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const z = gPos.getZ(i);
  const distCenter = Math.hypot(x, z);
  let y =
    Math.sin(x * 0.11 + 0.5) * Math.cos(z * 0.11) * 0.65 +
    Math.sin(x * 0.06 - z * 0.05) * 0.55;
  // Keep central clearing flat for tree, gifts, and manger
  if (distCenter < 6.5) {
    y *= Math.max(0, (distCenter - 3.2) / 3.3);
  }
  // Gentle rolling Bethlehem hills in the background
  if (z < -7) {
    y += Math.min(4.2, (-7 - z) * 0.14);
  }
  gPos.setY(i, y);
}
groundGeo.computeVertexNormals();
const groundMat = new THREE.MeshStandardMaterial({
  color: 0xc99c68,
  roughness: 0.92,
  metalness: 0.04,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
scene.add(ground);

// Helper to sample approximate ground height for placing figures cleanly
function hillHeightAt(x, z) {
  const distCenter = Math.hypot(x, z);
  let y =
    Math.sin(x * 0.11 + 0.5) * Math.cos(z * 0.11) * 0.65 +
    Math.sin(x * 0.06 - z * 0.05) * 0.55;
  if (distCenter < 6.5) {
    y *= Math.max(0, (distCenter - 3.2) / 3.3);
  }
  if (z < -7) {
    y += Math.min(4.2, (-7 - z) * 0.14);
  }
  return y;
}

/* --- Night Sky Starfield --- */
const starCount = 650;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.18 + Math.random() * 0.82);
  const r = 46 + Math.random() * 14;
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starsGeo = new THREE.BufferGeometry();
starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starsMat = new THREE.PointsMaterial({
  color: 0xfff3d6,
  size: 0.24,
  transparent: true,
  opacity: 0.9,
});
scene.add(new THREE.Points(starsGeo, starsMat));

/* --- Full Moon --- */
const moonGroup = new THREE.Group();
moonGroup.position.set(-11, 13.5, -24);
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(2.05, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xfff6dc })
);
moonGroup.add(moonMesh);
const moonHalo = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,248,220,0.85)', 'rgba(180,210,255,0.28)'),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
moonHalo.scale.set(11, 11, 1);
moonGroup.add(moonHalo);
scene.add(moonGroup);

/* --- Warm Golden-Amber Bethlehem Horizon Glow --- */
const auroraUniforms = { uTime: { value: 0 } };
const auroraMat = new THREE.ShaderMaterial({
  uniforms: auroraUniforms,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform float uTime;
    void main() {
      float pulse = sin(vUv.x * 5.0 + uTime * 0.35) * 0.5 + 0.5;
      float vert = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
      float horiz = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
      vec3 warmAmber = vec3(0.95, 0.56, 0.22);
      vec3 royalPlum = vec3(0.62, 0.22, 0.45);
      vec3 col = mix(warmAmber, royalPlum, smoothstep(0.18, 0.85, vUv.y + pulse * 0.12));
      gl_FragColor = vec4(col, vert * horiz * 0.42);
    }
  `,
});
const auroraMesh = new THREE.Mesh(new THREE.PlaneGeometry(62, 16, 16, 8), auroraMat);
auroraMesh.position.set(0, 8.2, -30);
scene.add(auroraMesh);

/* --- Pesebre / Portal de Belén (Holy Family + Glowing Manger + Sheep) --- */
function createNativityManger() {
  const manger = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.92 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xb68646, roughness: 0.95 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.7 });

  // Four wooden stable posts
  [[-1.45, -1.0], [1.45, -1.0], [-1.45, 0.95], [1.45, 0.95]].forEach(([px, pz], idx) => {
    const h = idx < 2 ? 1.85 : 2.35;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, h, 8), woodMat);
    post.position.set(px, h / 2, pz);
    manger.add(post);
  });

  // Back rustic plank wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.75, 0.12), woodMat);
  backWall.position.set(0, 0.9, -1.0);
  manger.add(backWall);

  // Slanted thatched wooden roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.22, 2.55), thatchMat);
  roof.position.set(0, 2.22, -0.02);
  roof.rotation.x = -0.24;
  manger.add(roof);

  // Helper to build a gentle stylized figure
  function makePerson(robeColor, cloakColor, height, x, z) {
    const p = new THREE.Group();
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, height, 12),
      new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.85 })
    );
    robe.position.y = height / 2;
    p.add(robe);

    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(0.31, height * 0.65, 12, 1, true, 0, Math.PI * 1.4),
      new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.85, side: THREE.DoubleSide })
    );
    cloak.position.y = height * 0.6;
    cloak.rotation.y = Math.PI * 0.8;
    p.add(cloak);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
    head.position.y = height + 0.11;
    p.add(head);

    p.position.set(x, 0, z);
    return p;
  }

  // San José (left) with wooden staff
  const joseph = makePerson(0x7c5335, 0x4f3320, 1.15, -0.68, -0.2);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), woodMat);
  staff.position.set(-0.28, 0.78, 0.1);
  staff.rotation.z = 0.08;
  joseph.add(staff);
  manger.add(joseph);

  // Virgen María (right) in serene blue & cream
  const mary = makePerson(0xf5efe6, 0x2b5998, 1.0, 0.66, -0.15);
  manger.add(mary);

  // Niño Jesús en el pesebre de madera con cálido resplandor dorado
  const crib = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.38), woodMat);
  crib.position.set(0, 0.18, 0.18);
  manger.add(crib);

  const hay = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.9 })
  );
  hay.position.set(0, 0.31, 0.18);
  manger.add(hay);

  const baby = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.085, 0.16, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff8eb, emissive: 0xffd27a, emissiveIntensity: 0.45 })
  );
  baby.rotation.z = Math.PI / 2;
  baby.position.set(0, 0.4, 0.18);
  manger.add(baby);

  const babyHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(255,244,196,0.95)', 'rgba(255,188,78,0.42)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  babyHalo.position.set(0, 0.52, 0.22);
  babyHalo.scale.set(2.3, 2.3, 1);
  manger.add(babyHalo);

  const mangerLight = new THREE.PointLight(0xffbe5c, 3.2, 11);
  mangerLight.position.set(0, 1.15, 0.45);
  manger.add(mangerLight);

  // Two little white sheep near the manger
  function makeSheep(sx, sz, rotY) {
    const sh = new THREE.Group();
    const woolMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.95 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), woolMat);
    body.scale.set(1.25, 0.95, 0.9);
    body.position.y = 0.28;
    sh.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), faceMat);
    head.position.set(0.28, 0.34, 0);
    sh.add(head);
    sh.position.set(sx, 0, sz);
    sh.rotation.y = rotY;
    return sh;
  }
  manger.add(makeSheep(-1.55, 1.05, 0.6));
  manger.add(makeSheep(1.45, 0.95, -2.3));

  const mx = -5.6;
  const mz = -2.4;
  manger.position.set(mx, hillHeightAt(mx, mz) - 0.02, mz);
  manger.rotation.y = 0.48;
  return manger;
}
scene.add(createNativityManger());

/* --- Los Tres Reyes Magos en Camellos (Guiados por la Estrella) --- */
const wiseMenGroup = new THREE.Group();
const wiseMenCamels = [];

function createWiseManOnCamel(robeColor, crownColor, offsetX, offsetZ, scale = 1) {
  const g = new THREE.Group();
  const camelMat = new THREE.MeshStandardMaterial({ color: 0xb5814b, roughness: 0.88 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x8f1d45, roughness: 0.7 });
  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.75 });
  const crownMat = new THREE.MeshStandardMaterial({
    color: crownColor,
    roughness: 0.25,
    metalness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 });

  // Camel body & hump
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), camelMat);
  torso.scale.set(1.45, 0.88, 0.75);
  torso.position.y = 0.92;
  g.add(torso);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), camelMat);
  hump.position.set(-0.04, 1.24, 0);
  g.add(hump);

  // Camel neck & head (facing -X toward the manger & star)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.68, 8), camelMat);
  neck.position.set(-0.56, 1.22, 0);
  neck.rotation.z = 0.52;
  g.add(neck);

  const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.17), camelMat);
  cHead.position.set(-0.82, 1.48, 0);
  g.add(cHead);

  // 4 camel legs
  const legPositions = [[-0.36, 0.18], [-0.36, -0.18], [0.36, 0.18], [0.36, -0.18]];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.88, 6), camelMat);
    leg.position.set(lx, 0.44, lz);
    g.add(leg);
  });

  // Saddle cloth
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.56), saddleMat);
  saddle.position.set(-0.02, 1.36, 0);
  g.add(saddle);

  // Wise Man seated on camel
  const rider = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 10), robeMat);
  rider.position.set(-0.02, 1.72, 0);
  g.add(rider);

  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), skinMat);
  rHead.position.set(-0.02, 2.16, 0);
  g.add(rHead);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.1, 8), crownMat);
  crown.position.set(-0.02, 2.28, 0);
  g.add(crown);

  g.scale.setScalar(scale);
  g.position.set(offsetX, hillHeightAt(offsetX, offsetZ), offsetZ);
  g.rotation.y = -0.28; // Walking toward the manger & star
  wiseMenCamels.push({ group: g, baseX: offsetX, baseZ: offsetZ, phase: offsetX * 0.7 });
  return g;
}

// Melchor (oro/vino), Gaspar (azul real), Baltasar (esmeralda)
wiseMenGroup.add(createWiseManOnCamel(0x8f1d45, 0xffd66b, 4.6, -2.5, 0.92));
wiseMenGroup.add(createWiseManOnCamel(0x1d4ed8, 0xffe28c, 6.4, -3.5, 0.88));
wiseMenGroup.add(createWiseManOnCamel(0x15803d, 0xf7c95c, 8.2, -4.4, 0.84));
scene.add(wiseMenGroup);

/* --- Date Palm Trees of Bethlehem --- */
const palmGroups = [];
function createPalmTree(x, z, scale = 1, lean = 0.22, rotY = 0) {
  const palm = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.92 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x265934,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const segments = 8;
  let topX = 0;
  let topY = 0;
  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const segH = 0.58 * scale;
    const rBottom = (0.20 - t * 0.08) * scale;
    const rTop = (0.18 - t * 0.08) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, segH, 8), trunkMat);
    const curX = Math.pow(t, 1.5) * lean * 2.0 * scale;
    const curY = i * segH * 0.92 + segH * 0.5;
    seg.position.set(curX, curY, 0);
    seg.rotation.z = -lean * (0.35 + t * 0.7);
    palm.add(seg);
    topX = curX;
    topY = curY + segH * 0.45;
  }

  const crown = new THREE.Group();
  crown.position.set(topX, topY, 0);
  const frondCount = 7;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;
    const bladeGeo = new THREE.ConeGeometry(0.32 * scale, 2.3 * scale, 4);
    bladeGeo.scale(1.0, 1.0, 0.18);
    bladeGeo.translate(0, 1.15 * scale, 0);
    const blade = new THREE.Mesh(bladeGeo, frondMat);
    blade.rotation.z = -1.18 - (i % 2) * 0.16;
    frondPivot.add(blade);
    crown.add(frondPivot);
  }
  palm.add(crown);
  palmGroups.push({ crown, phase: Math.random() * Math.PI * 2 });

  palm.position.set(x, hillHeightAt(x, z) - 0.05, z);
  palm.rotation.y = rotY;
  return palm;
}

const palmSpecs = [
  [-8.6, -4.5, 1.0, 0.24, 0.4],
  [-3.8, -6.5, 0.95, -0.2, -0.4],
  [5.4, -6.8, 1.05, -0.25, 0.5],
  [9.8, -6.2, 0.95, 0.22, -0.6],
];
palmSpecs.forEach(([x, z, s, l, r]) => scene.add(createPalmTree(x, z, s, l, r)));

/* --- Centerpiece Christmas Tree --- */
const treeGroup = new THREE.Group();
scene.add(treeGroup);

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.28, 0.38, 1.1, 12),
  new THREE.MeshStandardMaterial({ color: 0x45281c, roughness: 0.95 })
);
trunk.position.y = 0.55;
treeGroup.add(trunk);

const pineMat = new THREE.MeshStandardMaterial({ color: 0x145c38, roughness: 0.72 });

const tiers = [
  { r: 2.05, h: 1.85, y: 1.65 },
  { r: 1.72, h: 1.68, y: 2.55 },
  { r: 1.38, h: 1.52, y: 3.38 },
  { r: 1.04, h: 1.35, y: 4.15 },
  { r: 0.72, h: 1.15, y: 4.82 },
  { r: 0.44, h: 0.92, y: 5.38 },
];

tiers.forEach((t) => {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 16), pineMat);
  cone.position.y = t.y;
  treeGroup.add(cone);
});

// Helper: radius of tree silhouette at height y
function treeRadiusAt(y) {
  const t = THREE.MathUtils.clamp((y - 0.85) / 4.95, 0, 1);
  return THREE.MathUtils.lerp(1.92, 0.16, t);
}

// Glossy Ornaments (crimson, champagne gold, Smile Studio plum-rose, pearl)
const ornamentColors = [0xd62839, 0xffd166, 0xb84b85, 0xf8f4ec, 0x8f2d61, 0xf4a261];
const ornGeo = new THREE.SphereGeometry(0.115, 16, 16);
for (let i = 0; i < 40; i++) {
  const y = 1.15 + (i / 40) * 4.25;
  const angle = i * 2.39996;
  const r = treeRadiusAt(y) * 0.92;
  const mat = new THREE.MeshStandardMaterial({
    color: ornamentColors[i % ornamentColors.length],
    roughness: 0.22,
    metalness: 0.75,
  });
  const orb = new THREE.Mesh(ornGeo, mat);
  orb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  treeGroup.add(orb);
}

// Twinkling Fairy Lights (start off, ignite in Stage 2)
const fairyLights = [];
const lightPalette = [0xffe484, 0xff6b8b, 0x72efdd, 0xffbe0b, 0xffffff, 0xe07be0];
const bulbGeo = new THREE.SphereGeometry(0.055, 10, 10);
const lightGlowTex = createGlowTexture('rgba(255,255,255,0.95)', 'rgba(255,220,130,0.35)');

for (let i = 0; i < 82; i++) {
  const t = i / 82;
  const y = 1.0 + t * 4.55;
  const angle = t * Math.PI * 13.5;
  const r = treeRadiusAt(y) * 0.98;
  const col = new THREE.Color(lightPalette[i % lightPalette.length]);
  const mat = new THREE.MeshBasicMaterial({ color: 0x263238 });
  const bulb = new THREE.Mesh(bulbGeo, mat);
  bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  treeGroup.add(bulb);

  const spriteMat = new THREE.SpriteMaterial({
    map: lightGlowTex,
    color: col,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glow = new THREE.Sprite(spriteMat);
  glow.scale.set(0.42, 0.42, 1);
  bulb.add(glow);

  fairyLights.push({
    mat,
    spriteMat,
    baseColor: col,
    phase: Math.random() * Math.PI * 2,
    speed: 2.2 + Math.random() * 2.5,
  });
}

/* --- 3D Golden Star (Interactive Target #1) --- */
function createStarGeometry(outerR = 0.44, innerR = 0.2, depth = 0.14) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

const starGroup = new THREE.Group();
const starStartPos = new THREE.Vector3(-0.95, 0.46, 2.55);
const starTopPos = new THREE.Vector3(0, 6.08, 0);
starGroup.position.copy(starStartPos);

const starMesh = new THREE.Mesh(
  createStarGeometry(),
  new THREE.MeshStandardMaterial({
    color: 0xffd75e,
    emissive: 0xffa822,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.85,
  })
);
starGroup.add(starMesh);

const starHalo = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,244,190,0.95)', 'rgba(255,190,65,0.4)'),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
starHalo.scale.set(2.1, 2.1, 1);
starGroup.add(starHalo);

const starPointLight = new THREE.PointLight(0xffcf5c, 2.0, 6.5);
starGroup.add(starPointLight);
scene.add(starGroup);

/* --- Gift Boxes + Hero Smile Studio Gift Box (Interactive Target #2) --- */
function createGiftTagTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');

  // Cream parchment card
  g.fillStyle = '#fff7e8';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#d49a3a';
  g.lineWidth = 10;
  g.strokeRect(12, 12, 488, 232);

  g.fillStyle = '#6e244c';
  g.font = 'bold 42px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('De: Dra. Katiuska', 256, 108);

  g.fillStyle = '#a33b6f';
  g.font = '600 32px sans-serif';
  g.fillText('SMILE STUDIO 🦷✨', 256, 168);

  if (recipientName) {
    g.fillStyle = '#5a3d2b';
    g.font = 'italic 28px Georgia, serif';
    g.fillText(`Para: ${recipientName}`, 256, 218);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSimpleGift(w, h, d, boxColor, ribbonColor, x, z, rotY) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.45, metalness: 0.15 })
  );
  box.position.y = h / 2;
  g.add(box);

  const rMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.3, metalness: 0.5 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.12), rMat);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.03, d + 0.03), rMat);
  r2.position.y = h / 2;
  g.add(r2);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

scene.add(createSimpleGift(0.88, 0.72, 0.88, 0x14532d, 0xf6c453, -1.65, 1.35, 0.35));
scene.add(createSimpleGift(0.68, 0.52, 0.68, 0xf2e4d0, 0xb91c2e, -0.35, 1.72, -0.22));
scene.add(createSimpleGift(0.82, 0.66, 0.82, 0x1e3a5f, 0xe2e8f0, 1.85, 1.15, -0.45));

// Hero Smile Studio Burgundy-Crimson Gift Box
const heroGift = new THREE.Group();
heroGift.position.set(1.12, 0, 2.22);
heroGift.rotation.y = -0.32;
scene.add(heroGift);

const giftBaseMat = new THREE.MeshStandardMaterial({
  color: 0x8f1d45, // Rich festive burgundy-crimson echoing Dra. Katiuska's uniform
  roughness: 0.38,
  metalness: 0.22,
});
const giftGoldMat = new THREE.MeshStandardMaterial({
  color: 0xf7c95c,
  roughness: 0.24,
  metalness: 0.78,
});

const giftBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.86, 1.12), giftBaseMat);
giftBase.position.y = 0.43;
heroGift.add(giftBase);

// Vertical ribbons on base
const gbRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.87, 0.16), giftGoldMat);
gbRib1.position.y = 0.43;
heroGift.add(gbRib1);
const gbRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.87, 1.15), giftGoldMat);
gbRib2.position.y = 0.43;
heroGift.add(gbRib2);

// Glowing seam strip (illuminates in Stage 2)
const seamMat = new THREE.MeshBasicMaterial({
  color: 0xffe48f,
  transparent: true,
  opacity: 0.0,
});
const seamRing = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.055, 1.17), seamMat);
seamRing.position.y = 0.86;
heroGift.add(seamRing);

// Gift tag on front
const tagMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.76, 0.38),
  new THREE.MeshBasicMaterial({ map: createGiftTagTexture() })
);
tagMesh.position.set(0, 0.44, 0.585);
heroGift.add(tagMesh);

// Hinged Lid Pivot (opens backwards in Stage 3)
const lidPivot = new THREE.Group();
lidPivot.position.set(0, 0.87, -0.58);
heroGift.add(lidPivot);

const lidBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.2), giftBaseMat);
lidBox.position.set(0, 0.11, 0.58);
lidPivot.add(lidBox);

const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.23, 0.24, 0.17), giftGoldMat);
lidRib1.position.set(0, 0.11, 0.58);
lidPivot.add(lidRib1);
const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 1.23), giftGoldMat);
lidRib2.position.set(0, 0.11, 0.58);
lidPivot.add(lidRib2);

// Bow loops on top of lid
[-1, 1].forEach((dir) => {
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 20), giftGoldMat);
  loop.position.set(dir * 0.15, 0.3, 0.58);
  loop.rotation.z = dir * -0.45;
  lidPivot.add(loop);
});

// Inner warm glow inside open gift
const giftInnerGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,248,200,0.98)', 'rgba(255,180,75,0.45)'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
giftInnerGlow.position.set(0, 1.05, 0);
giftInnerGlow.scale.set(2.8, 2.8, 1);
heroGift.add(giftInnerGlow);

/* --- Warm Golden Fireflies & Tropical Holiday Sparkles --- */
const fireflyCount = 420;
const fireflyPos = new Float32Array(fireflyCount * 3);
const fireflySpeed = new Float32Array(fireflyCount);
for (let i = 0; i < fireflyCount; i++) {
  fireflyPos[i * 3] = (Math.random() - 0.5) * 28;
  fireflyPos[i * 3 + 1] = 0.4 + Math.random() * 11.5;
  fireflyPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
  fireflySpeed[i] = 0.25 + Math.random() * 0.45;
}
const fireflyGeo = new THREE.BufferGeometry();
fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
const fireflyMat = new THREE.PointsMaterial({
  map: createGlowTexture('rgba(255,244,184,0.98)', 'rgba(255,190,72,0.45)'),
  size: 0.24,
  transparent: true,
  opacity: 0.88,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
scene.add(fireflyPoints);

/* =========================================================
   4. 2D Overlay FX: Fireworks, Sparkles & Glittering Brand Name
   ========================================================= */
let fxW = window.innerWidth;
let fxH = window.innerHeight;
function resizeFx() {
  const dpr = Math.min(window.devicePixelRatio, 2);
  fxW = window.innerWidth;
  fxH = window.innerHeight;
  fxCanvas.width = Math.floor(fxW * dpr);
  fxCanvas.height = Math.floor(fxH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeFx();

const particles2d = [];
const fwColors = ['#ffd66b', '#ff85b3', '#72efdd', '#ffffff', '#f4a261', '#d883ff'];

function spawnBurst(x, y, count = 42, speedScale = 1, palette = fwColors) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (1.2 + Math.random() * 4.2) * speedScale;
    particles2d.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5,
      size: 1.5 + Math.random() * 2.6,
      alpha: 1,
      decay: 0.012 + Math.random() * 0.014,
      gravity: 0.045,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  }
}

function spawnSparkleStream(x, y, count = 5) {
  for (let i = 0; i < count; i++) {
    particles2d.push({
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 1.1,
      vy: -(1.2 + Math.random() * 2.4),
      size: 1.4 + Math.random() * 2.2,
      alpha: 1,
      decay: 0.018 + Math.random() * 0.012,
      gravity: -0.01,
      color: Math.random() > 0.35 ? '#ffe28c' : '#ff99c8',
    });
  }
}

function project3DToScreen(vec3) {
  const v = vec3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * fxW,
    y: (-v.y * 0.5 + 0.5) * fxH,
    visible: v.z < 1,
  };
}

/* =========================================================
   5. Interactive State Machine (Stage 1 -> Stage 2 -> Stage 3)
   ========================================================= */
let stage = 1; // 1: tap star, 2: tap gift, 3: grand reveal
let starFlight = 0; // 0..1
let treeLit = 0; // 0..1
let giftOpen = 0; // 0..1
let stage3Time = 0;
let lastFireworkTime = 0;

// Camera target states
const camPos = new THREE.Vector3(0, 3.6, 12.2);
const camLook = new THREE.Vector3(0, 2.5, 0);
const desiredCamPos = new THREE.Vector3(0, 2.55, 7.6);
const desiredCamLook = new THREE.Vector3(0, 2.2, 0.6);

function setResponsiveCameraTargets() {
  const isMobile = window.innerWidth < 640;
  if (stage === 1) {
    desiredCamPos.set(0, isMobile ? 3.2 : 3.0, isMobile ? 12.6 : 10.2);
    desiredCamLook.set(0, isMobile ? 3.7 : 3.4, 0.2);
  } else if (stage === 2) {
    desiredCamPos.set(isMobile ? 0.35 : 0.45, isMobile ? 3.2 : 3.05, isMobile ? 12.2 : 10.1);
    desiredCamLook.set(0.25, isMobile ? 3.55 : 3.25, 0.35);
  } else {
    desiredCamPos.set(0, isMobile ? 4.1 : 3.9, isMobile ? 16.8 : 13.8);
    desiredCamLook.set(0, isMobile ? 4.45 : 4.2, 0);
  }
}
setResponsiveCameraTargets();

function advanceToStage2() {
  if (stage !== 1) return;
  stage = 2;
  setResponsiveCameraTargets();
  introEl.classList.add('off');
  ringEl.classList.remove('on');
  hintEl.classList.remove('on');
  playStarChime();

  const p = project3DToScreen(starGroup.position);
  spawnBurst(p.x, p.y, 38, 1.0, ['#ffe28c', '#ffffff', '#ff99c8']);

  setTimeout(() => {
    if (stage === 2) {
      hintTextEl.textContent = 'Toca el regalo 🎁';
      ringEl.classList.add('on');
      hintEl.classList.add('on');
    }
  }, 1150);
}

function advanceToStage3() {
  if (stage !== 2) return;
  stage = 3;
  stage3Time = 0;
  setResponsiveCameraTargets();
  ringEl.classList.remove('on');
  hintEl.classList.remove('on');
  playGiftRevealMelody();

  const gp = project3DToScreen(new THREE.Vector3(1.12, 1.0, 2.22));
  spawnBurst(gp.x, gp.y, 65, 1.35);

  setTimeout(() => {
    if (stage === 3) {
      msgEl.classList.add('on');
      btnReplay.classList.remove('hidden');
    }
  }, 550);

  setTimeout(() => {
    if (stage === 3) {
      shareEl.classList.add('on');
    }
  }, 1350);
}

function resetExperience() {
  stage = 1;
  starFlight = 0;
  treeLit = 0;
  giftOpen = 0;
  stage3Time = 0;
  starGroup.position.copy(starStartPos);
  lidPivot.rotation.x = 0;
  giftInnerGlow.material.opacity = 0;
  seamMat.opacity = 0;
  treeWarmLight.intensity = 0;
  giftGlowLight.intensity = 0;
  fairyLights.forEach((l) => {
    l.mat.color.setHex(0x263238);
    l.spriteMat.opacity = 0;
  });

  introEl.classList.remove('off');
  msgEl.classList.remove('on');
  shareEl.classList.remove('on');
  btnReplay.classList.add('hidden');
  hintTextEl.textContent = 'Toca la estrella ✨';
  ringEl.classList.add('on');
  hintEl.classList.add('on');
  setResponsiveCameraTargets();
}

// Click / Tap handling on ring, hint, and 3D raycast
function handlePrimaryTap() {
  if (stage === 1) advanceToStage2();
  else if (stage === 2) advanceToStage3();
}

ringEl.addEventListener('click', handlePrimaryTap);
hintEl.addEventListener('click', handlePrimaryTap);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

canvas3d.addEventListener('pointerdown', (e) => {
  if (stage === 3) {
    // Allow playful firework bursts wherever the user taps in Stage 3!
    spawnBurst(e.clientX, e.clientY, 34, 1.05);
    playBellNote(587.33 + Math.random() * 520, 0, 0.75, 0.04);
    return;
  }

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (stage === 1) {
    const hits = raycaster.intersectObject(starGroup, true);
    if (hits.length > 0) {
      advanceToStage2();
      return;
    }
    // Generous proximity fallback on mobile
    const sp = project3DToScreen(starGroup.position);
    if (Math.hypot(e.clientX - sp.x, e.clientY - sp.y) < 95) {
      advanceToStage2();
    }
  } else if (stage === 2) {
    const hits = raycaster.intersectObject(heroGift, true);
    if (hits.length > 0) {
      advanceToStage3();
      return;
    }
    const gp = project3DToScreen(new THREE.Vector3(1.12, 0.7, 2.22));
    if (Math.hypot(e.clientX - gp.x, e.clientY - gp.y) < 110) {
      advanceToStage3();
    }
  }
});

btnReplay.addEventListener('click', resetExperience);

/* =========================================================
   6. Modal & Sharing Helpers (GitHub Pages Static URLs)
   ========================================================= */
function openCardModal() {
  cardModal.hidden = false;
}
function closeCardModal() {
  cardModal.hidden = true;
}

btnOpenCard.addEventListener('click', openCardModal);
btnCloseCard.addEventListener('click', closeCardModal);
modalBackdrop.addEventListener('click', closeCardModal);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !cardModal.hidden) closeCardModal();
});

function buildShareUrl() {
  const url = new URL(window.location.href.split('#')[0]);
  const typed = sanitizeName(recipientInput.value, '');
  url.searchParams.delete('para');
  url.searchParams.delete('to');
  url.searchParams.delete('n');
  if (typed) {
    url.searchParams.set('para', typed);
  }
  return { href: url.toString(), typed };
}

recipientInput.addEventListener('input', () => {
  const rect = recipientInput.getBoundingClientRect();
  spawnSparkleStream(rect.left + Math.random() * rect.width, rect.top, 3);
});

btnWhatsapp.addEventListener('click', () => {
  const { href, typed } = buildShareUrl();
  const greeting = typed
    ? `¡Hola ${typed}! Tengo una sorpresa de Navidad para ti 🎄\nToca la estrella 👇`
    : `Tengo una sorpresa de Navidad para ti 🎄\nToca la estrella 👇`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${greeting}\n${href}`)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
});

btnCopy.addEventListener('click', async () => {
  const { href, typed } = buildShareUrl();
  try {
    await navigator.clipboard.writeText(href);
    copyToast.textContent = typed
      ? `✅ Enlace copiado para ${typed}`
      : '✅ Enlace navideño copiado al portapapeles';
  } catch {
    copyToast.textContent = `Copia este enlace: ${href}`;
  }
  setTimeout(() => {
    copyToast.textContent = '';
  }, 3200);
});

/* =========================================================
   7. Main Animation Loop
   ========================================================= */
const clock = new THREE.Clock();

function drawSparklingFloatingName(elapsed) {
  const anchor = project3DToScreen(new THREE.Vector3(0, 6.85, 0));
  if (!anchor.visible) return;
  const alpha = Math.min(1, stage3Time / 1.4);
  const label = clinicName;

  fxCtx.save();
  fxCtx.globalAlpha = alpha;
  fxCtx.font = `italic 700 ${Math.min(40, Math.max(24, fxW * 0.055))}px "Cormorant Garamond", Georgia, serif`;
  fxCtx.textAlign = 'center';
  fxCtx.textBaseline = 'middle';
  fxCtx.shadowColor = 'rgba(255, 195, 77, 0.9)';
  fxCtx.shadowBlur = 18;
  fxCtx.fillStyle = '#fff0b8';
  const bob = Math.sin(elapsed * 2.2) * 4;
  fxCtx.fillText(label, anchor.x, anchor.y + bob);

  // Twinkling micro-stars around floating label
  for (let i = 0; i < 6; i++) {
    const tw = Math.sin(elapsed * 4.5 + i * 1.7) * 0.5 + 0.5;
    const sx = anchor.x + Math.cos(i * 1.15 + elapsed * 0.6) * 78;
    const sy = anchor.y + bob + Math.sin(i * 1.7 + elapsed * 0.8) * 18;
    fxCtx.globalAlpha = alpha * tw * 0.9;
    fxCtx.fillStyle = i % 2 === 0 ? '#ffe28c' : '#ffb3d9';
    fxCtx.beginPath();
    fxCtx.arc(sx, sy, 1.5 + tw * 1.4, 0, Math.PI * 2);
    fxCtx.fill();
  }
  fxCtx.restore();
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  auroraUniforms.uTime.value = elapsed;

  // Gentle breeze swaying date palm crowns
  palmGroups.forEach((p) => {
    p.crown.rotation.z = Math.sin(elapsed * 1.0 + p.phase) * 0.055;
    p.crown.rotation.x = Math.cos(elapsed * 0.8 + p.phase) * 0.035;
  });

  // Gentle walking bob & slow pilgrimage of the Three Wise Men toward the manger
  const journeyProgress = stage >= 2 ? Math.min(1, (starFlight + stage3Time * 0.12)) : 0;
  wiseMenCamels.forEach((c) => {
    const walkX = c.baseX - journeyProgress * 1.15;
    const bob = Math.abs(Math.sin(elapsed * 2.1 + c.phase)) * 0.045;
    c.group.position.x = walkX;
    c.group.position.y = hillHeightAt(walkX, c.baseZ) + bob;
  });

  // Gentle camera glide & subtle horizontal sway
  const swayX = Math.sin(elapsed * 0.38) * (stage === 3 ? 0.85 : 0.45);
  const targetPos = desiredCamPos.clone();
  targetPos.x += swayX;
  camPos.lerp(targetPos, Math.min(1, dt * 2.2));
  camLook.lerp(desiredCamLook, Math.min(1, dt * 2.4));
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // Floating tropical fireflies / golden breeze sparkles
  const fArr = fireflyGeo.attributes.position.array;
  for (let i = 0; i < fireflyCount; i++) {
    fArr[i * 3 + 1] += fireflySpeed[i] * dt;
    fArr[i * 3] += Math.sin(elapsed * 0.85 + i) * 0.22 * dt;
    if (fArr[i * 3 + 1] > 12.2) {
      fArr[i * 3 + 1] = 0.3;
      fArr[i * 3] = (Math.random() - 0.5) * 28;
    }
  }
  fireflyGeo.attributes.position.needsUpdate = true;

  // Star spin & Stage 2 flight to treetop
  starMesh.rotation.y = elapsed * 1.3;
  if (stage === 1) {
    starGroup.position.y = starStartPos.y + Math.sin(elapsed * 2.6) * 0.06;
  } else if (starFlight < 1) {
    starFlight = Math.min(1, starFlight + dt * 0.95);
    const ease = 1 - Math.pow(1 - starFlight, 3);
    starGroup.position.lerpVectors(starStartPos, starTopPos, ease);
    starGroup.position.y += Math.sin(starFlight * Math.PI) * 1.35;
    starGroup.position.x += Math.sin(starFlight * Math.PI) * 0.65;

    const sp = project3DToScreen(starGroup.position);
    spawnSparkleStream(sp.x, sp.y, 2);

    if (starFlight >= 1) {
      const topScreen = project3DToScreen(starTopPos);
      spawnBurst(topScreen.x, topScreen.y, 46, 1.05, ['#ffe28c', '#ffffff', '#ffd66b']);
    }
  } else {
    starGroup.position.copy(starTopPos);
  }

  // Tree fairy lights ignition
  if (stage >= 2 && starFlight > 0.65) {
    treeLit = Math.min(1, treeLit + dt * 1.4);
    treeWarmLight.intensity = treeLit * 2.4;
    fairyLights.forEach((l) => {
      const tw = 0.55 + 0.45 * Math.sin(elapsed * l.speed + l.phase);
      l.mat.color.copy(l.baseColor).multiplyScalar(0.5 + tw * 0.7);
      l.spriteMat.opacity = treeLit * tw * 0.9;
    });
  }

  // Stage 2 gift box seam pulse
  if (stage === 2) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
    seamMat.opacity = 0.35 + pulse * 0.65;
    giftGlowLight.intensity = 1.0 + pulse * 1.4;
  }

  // Stage 3 gift lid opening + rising sparkles + fireworks
  if (stage === 3) {
    stage3Time += dt;
    giftOpen = Math.min(1, giftOpen + dt * 1.6);
    const easeLid = 1 - Math.pow(1 - giftOpen, 3);
    lidPivot.rotation.x = -easeLid * 1.85;
    seamMat.opacity = Math.max(0, 1 - giftOpen * 1.5);
    giftInnerGlow.material.opacity = easeLid * (0.75 + 0.25 * Math.sin(elapsed * 5));
    giftGlowLight.intensity = 2.6 + Math.sin(elapsed * 4) * 0.5;

    if (Math.random() < 0.35) {
      const gp = project3DToScreen(new THREE.Vector3(1.12, 1.05, 2.22));
      spawnSparkleStream(gp.x, gp.y, 2);
    }

    if (elapsed - lastFireworkTime > 1.25) {
      lastFireworkTime = elapsed;
      const fxX = fxW * (0.16 + Math.random() * 0.68);
      const fxY = fxH * (0.14 + Math.random() * 0.34);
      spawnBurst(fxX, fxY, 44, 1.05);
    }
  }

  // Position pulsing 2D reticle & hint over active 3D target (clamped inside viewport)
  if (stage === 1 || stage === 2) {
    const target3d =
      stage === 1
        ? starGroup.position
        : new THREE.Vector3(heroGift.position.x, 0.72, heroGift.position.z);
    const pt = project3DToScreen(target3d);
    if (pt.visible) {
      ringEl.style.left = `${pt.x}px`;
      ringEl.style.top = `${pt.y}px`;
      const halfHint = Math.max(85, (hintEl.offsetWidth || 170) / 2);
      const clampedX = Math.min(Math.max(pt.x, halfHint + 12), fxW - halfHint - 12);
      const clampedY = Math.min(pt.y + 46, fxH - 54);
      hintEl.style.left = `${clampedX}px`;
      hintEl.style.top = `${clampedY}px`;
    }
  }

  // Render 3D scene
  renderer.render(scene, camera);

  // Render 2D FX overlay
  fxCtx.clearRect(0, 0, fxW, fxH);
  for (let i = particles2d.length - 1; i >= 0; i--) {
    const p = particles2d[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.alpha -= p.decay;
    if (p.alpha <= 0) {
      particles2d.splice(i, 1);
      continue;
    }
    fxCtx.save();
    fxCtx.globalAlpha = p.alpha;
    fxCtx.fillStyle = p.color;
    fxCtx.shadowColor = p.color;
    fxCtx.shadowBlur = 8;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.restore();
  }

  if (stage === 3) {
    drawSparklingFloatingName(elapsed);
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeFx();
  setResponsiveCameraTargets();
});

// Reveal scene smoothly
requestAnimationFrame(() => {
  canvas3d.classList.add('ready');
  setTimeout(() => {
    if (stage === 1) {
      ringEl.classList.add('on');
      hintEl.classList.add('on');
    }
  }, 600);
});

animate();
