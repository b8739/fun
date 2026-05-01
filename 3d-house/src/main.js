import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createSignTexture, getRandomSign, FRANCHISE,
  createWindowTexture, createRoadTexture, createSidewalkTexture,
  createExitSignTexture, createLine2LogoTexture, createBannerTexture,
  getTerrainHeight,
} from './map-utils.js';
import { createPostProcessing, createSky } from './postprocessing.js';

// ─── Constants ───
const PLAYER_HEIGHT = 1.6;
const MOVE_SPEED = 4.5;
const MOUSE_SENSITIVITY = 0.002;
const KEY_LOOK_SPEED = 2.2;
const GRAVITY = 15;
const JUMP_FORCE = 5.5;
const roadW = 14;

// ─── Scene ───
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xccddee, 0.005);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
document.body.appendChild(renderer.domElement);

// ─── Sky + PostProcessing ───
createSky(scene);
const pp = createPostProcessing(renderer, scene, camera);

// ─── Lighting (낮) ───
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
scene.add(new THREE.HemisphereLight(0x88bbff, 0x445522, 0.5));

const sun = new THREE.DirectionalLight(0xffeedd, 1.0);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
scene.add(sun);

// ─── Colors ───
const C = {
  road: 0x3a3a3a,
  sidewalk: 0xbbbbaa,
  crosswalk: 0xeeeeee,
  building: [0xeeeeee, 0xddccbb, 0xccbbaa, 0xd5c8b8, 0xe8e0d0, 0xbbb8b0],
  shopFront: [0xe85d3a, 0x3a8ed5, 0x4caf50, 0xff9800, 0x9c27b0],
  window: 0x6699bb,
  windowLit: 0x6699bb,
  door: 0x8b6e4e,
  stationSign: 0x2e7d32,
  neon: [0xff4488, 0x44ffaa, 0xffaa00, 0x44aaff, 0xaa44ff],
  npc: 0xffcc88,
};

// ─── Helpers ───
const colliders = [];

function box(w, h, d, color, x, y, z, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0.05,
    transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (opts.castShadow !== false) mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (opts.collider) colliders.push(mesh);
  if (opts.name) mesh.name = opts.name;
  return mesh;
}

function randEl(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(a, b) { return a + Math.random() * (b - a); }

// ─── Ground (잔디 텍스처) ───
const groundGeo = new THREE.PlaneGeometry(200, 200, 40, 40);
// 지형 경사 적용
const posAttr = groundGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const y = posAttr.getY(i); // plane에서 y가 z
  posAttr.setZ(i, getTerrainHeight(x, y));
}
groundGeo.computeVertexNormals();
const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a8a3a, roughness: 1 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ─── Roads (텍스처) ───
const roadTex = createRoadTexture();
const sidewalkTex = createSidewalkTexture();
const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.8 });

// 관악로
const road1 = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.06, 200), roadMat);
road1.position.set(0, 0.02, 0); road1.receiveShadow = true; scene.add(road1);
box(0.15, 0.03, 200, 0xffff00, 0, 0.06, 0);
// 관악로 인도
const sw1 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.13, 200), swMat);
sw1.position.set(roadW / 2 + 1.5, 0.07, 0); sw1.receiveShadow = true; scene.add(sw1);
const sw2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.13, 200), swMat);
sw2.position.set(-roadW / 2 - 1.5, 0.07, 0); sw2.receiveShadow = true; scene.add(sw2);

// 남부순환로
const road2 = new THREE.Mesh(new THREE.BoxGeometry(200, 0.06, roadW), roadMat);
road2.position.set(0, 0.02, 0); road2.receiveShadow = true; scene.add(road2);
box(200, 0.03, 0.15, 0xffff00, 0, 0.06, 0);
const sw3 = new THREE.Mesh(new THREE.BoxGeometry(200, 0.13, 3), swMat);
sw3.position.set(0, 0.07, roadW / 2 + 1.5); sw3.receiveShadow = true; scene.add(sw3);
const sw4 = new THREE.Mesh(new THREE.BoxGeometry(200, 0.13, 3), swMat);
sw4.position.set(0, 0.07, -roadW / 2 - 1.5); sw4.receiveShadow = true; scene.add(sw4);

// 횡단보도
for (let i = -3; i <= 3; i++) {
  box(0.4, 0.02, roadW - 2, C.crosswalk, roadW / 2 + 1 + i * 0.8, 0.03, 0);
  box(0.4, 0.02, roadW - 2, C.crosswalk, -roadW / 2 - 1 + i * 0.8, 0.03, 0);
  box(roadW - 2, 0.02, 0.4, C.crosswalk, 0, 0.03, roadW / 2 + 1 + i * 0.8);
  box(roadW - 2, 0.02, 0.4, C.crosswalk, 0, 0.03, -roadW / 2 - 1 + i * 0.8);
}

// 샤로수길
const sharoX = 14, sharoZ = -12;
box(3.5, 0.05, 50, C.road, sharoX, 0.015, sharoZ - 20);
box(1.5, 0.12, 50, C.sidewalk, sharoX + 2.5, 0.06, sharoZ - 20);
box(1.5, 0.12, 50, C.sidewalk, sharoX - 2.5, 0.06, sharoZ - 20);

// 봉천동 골목
box(3, 0.05, 50, C.road, -15, 0.015, 30);
box(1.2, 0.12, 50, C.sidewalk, -12.9, 0.06, 30);
box(1.2, 0.12, 50, C.sidewalk, -17.1, 0.06, 30);

// ─── Station exits (디테일) ───
function createStationExit(x, z, num) {
  // 구조물 본체
  box(3, 3.2, 2, 0x777777, x, 1.6, z, { collider: true, metalness: 0.3 });
  // 유리 지붕
  box(3.2, 0.08, 2.2, 0x88bbcc, x, 3.25, z, { collider: false, transparent: true, opacity: 0.4 });
  // 역명 간판 (서울대입구)
  const logoTex = createLine2LogoTexture();
  const logoMat = new THREE.MeshStandardMaterial({ map: logoTex, emissive: 0x44ff66, emissiveIntensity: 0.3 });
  const logoMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.6, 0.08), logoMat);
  logoMesh.position.set(x, 3.5, z - 1.02);
  scene.add(logoMesh);
  // 출구 번호
  const exitTex = createExitSignTexture(num);
  const exitMat = new THREE.MeshStandardMaterial({ map: exitTex, emissive: 0x44ff66, emissiveIntensity: 0.3 });
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), exitMat);
  exitSign.position.set(x + 1.2, 3.5, z - 1.02);
  scene.add(exitSign);
  // 계단 입구 (어두운 구멍)
  box(2, 0.1, 1.2, 0x222222, x, 0.06, z, { collider: false });
  // 난간
  box(0.05, 1, 1.5, 0x888888, x - 1, 0.5, z, { collider: false, metalness: 0.6 });
  box(0.05, 1, 1.5, 0x888888, x + 1, 0.5, z, { collider: false, metalness: 0.6 });
}
createStationExit(10, -5, 2);
createStationExit(-10, -5, 3);
createStationExit(-10, 5, 6);
createStationExit(10, 5, 1);

// ─── Buildings (한글 간판 + 창문 텍스처) ───
function createBuilding(x, z, w, d, floors, opts = {}) {
  const h = floors * 3;
  const color = opts.color ?? randEl(C.building);

  // 건물 본체 (앞면에 창문 텍스처)
  const winTex = createWindowTexture(floors, Math.max(2, Math.floor(w / 2)));
  const materials = [
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), // right
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), // left
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), // top
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), // bottom
    new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.7 }),  // front
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), // back
  ];
  const bldGeo = new THREE.BoxGeometry(w, h, d);
  const bld = new THREE.Mesh(bldGeo, materials);
  bld.position.set(x, h / 2, z);
  bld.castShadow = true; bld.receiveShadow = true;
  scene.add(bld);
  colliders.push(bld);

  // 1층 상가 + 한글 간판
  if (opts.shop) {
    const sign = opts.franchise ? opts.franchise : getRandomSign();
    const signTex = createSignTexture(sign.text, sign.bg, sign.tc || '#ffffff');
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex, emissive: new THREE.Color(sign.bg), emissiveIntensity: 0.3,
    });
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.5, 0.08), signMat);
    signMesh.position.set(x, 3.5, z - d / 2 - 0.05);
    scene.add(signMesh);

    // 차양 (어닝)
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.05, 0.8),
      new THREE.MeshStandardMaterial({ color: parseInt(sign.bg.replace('#', '0x')), roughness: 0.6 })
    );
    awning.position.set(x, 3.1, z - d / 2 - 0.4);
    scene.add(awning);
  }

  // 문
  box(1, 2.2, 0.08, C.door, x, 1.1, z - d / 2 - 0.05, { collider: false });

  return bld;
}

// ─── 프랜차이즈 건물 ───
createBuilding(11, -10, 6, 6, 2, { shop: true, franchise: FRANCHISE.starbucks });
createBuilding(9, 10, 5, 5, 1, { shop: true, franchise: FRANCHISE.cu });
createBuilding(-11, -10, 5, 5, 1, { shop: true, franchise: FRANCHISE.gs25 });
createBuilding(18, -15, 5, 5, 2, { shop: true, franchise: FRANCHISE.mcdonald });
createBuilding(-11, 12, 5, 5, 2, { shop: true, franchise: FRANCHISE.olive });
createBuilding(15, 10, 5, 5, 1, { shop: true, franchise: FRANCHISE.daiso });

// ─── 일반 건물 ───
for (let i = 0; i < 8; i++) {
  createBuilding(13, -15 - i * 12, 8, 8, Math.floor(rand(3, 7)), { shop: true });
  createBuilding(-13, -15 - i * 12, 8, 7, Math.floor(rand(3, 6)), { shop: true });
}
for (let i = 0; i < 5; i++) {
  createBuilding(13, 15 + i * 12, 7, 7, Math.floor(rand(3, 5)), { shop: true });
  createBuilding(-13, 15 + i * 12, 7, 8, Math.floor(rand(2, 5)), { shop: true });
}
for (let i = 0; i < 5; i++) {
  createBuilding(25 + i * 14, -13, 8, 7, Math.floor(rand(4, 8)), { shop: true });
  createBuilding(25 + i * 14, 13, 7, 8, Math.floor(rand(3, 6)), { shop: true });
  createBuilding(-25 - i * 14, -13, 7, 8, Math.floor(rand(3, 7)), { shop: true });
  createBuilding(-25 - i * 14, 13, 8, 7, Math.floor(rand(2, 5)), { shop: true });
}
// 샤로수길 (좁고 밀집)
for (let i = 0; i < 10; i++) {
  createBuilding(sharoX + 4, sharoZ - 4 - i * 5, 4, 4, Math.floor(rand(2, 4)), { shop: true });
  createBuilding(sharoX - 4, sharoZ - 4 - i * 5, 4, 4, Math.floor(rand(2, 4)), { shop: true });
}
// 봉천동 (좁고 저층 밀집)
for (let i = 0; i < 10; i++) {
  createBuilding(-11, 15 + i * 5, 3.5, 4, Math.floor(rand(2, 4)), { shop: i < 4 });
  createBuilding(-19, 15 + i * 5, 3.5, 4, Math.floor(rand(2, 4)), { shop: i < 4 });
}

// ─── 거리 소품 ───

// 전봇대 + 전선
function createUtilityPole(x, z) {
  box(0.12, 7, 0.12, 0x664433, x, 3.5, z, { collider: false });
  // 가로 팔
  box(1.5, 0.06, 0.06, 0x664433, x, 6.5, z, { collider: false });
  box(1.2, 0.06, 0.06, 0x664433, x, 6.0, z, { collider: false });
}
for (let i = -4; i <= 4; i++) {
  if (Math.abs(i) < 1) continue;
  createUtilityPole(roadW / 2 + 3, i * 15);
  createUtilityPole(-roadW / 2 - 3, i * 15);
}

// 버스 정류장
function createBusStop(x, z) {
  // 기둥
  box(0.08, 2.8, 0.08, 0x888888, x, 1.4, z, { collider: false, metalness: 0.5 });
  // 지붕
  box(2, 0.08, 1.2, 0x445566, x + 0.5, 2.8, z, { collider: false });
  // 벤치
  box(1.5, 0.06, 0.35, 0xaa8855, x + 0.5, 0.45, z + 0.3, { collider: false });
  // 번호판
  const busTex = createSignTexture('5513', '#0d47a1', '#ffffff', 40);
  const busMat = new THREE.MeshStandardMaterial({ map: busTex });
  const busSign = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.04), busMat);
  busSign.position.set(x, 2.5, z - 0.08);
  scene.add(busSign);
}
createBusStop(roadW / 2 + 1.5, 8);
createBusStop(-roadW / 2 - 1.5, -8);

// 분리수거함
function createRecyclingBins(x, z) {
  const colors = [0x2196f3, 0x4caf50, 0xffeb3b, 0x795548];
  const labels = ['플라스틱', '유리', '캔', '일반'];
  colors.forEach((c, i) => {
    box(0.35, 0.5, 0.3, c, x + i * 0.4 - 0.6, 0.3, z, { collider: false });
  });
}
createRecyclingBins(12, 3);
createRecyclingBins(-12, -3);

// 현수막
function createBanner(x, y, z, text, bg) {
  const tex = createBannerTexture(text, bg);
  const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.6), mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
}
createBanner(0, 5, -roadW / 2 - 1, '관악구 주민 한마음 축제', '#1565c0');
createBanner(sharoX, 4, sharoZ - 2, '샤로수길 맛집 탐방', '#c62828');
createBanner(-15, 4, 12, '봉천동 재개발 안내', '#2e7d32');

// ─── 가로수 ───
function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x6b4226 })
  );
  trunk.position.set(x, 1.25, z);
  trunk.castShadow = true;
  scene.add(trunk);
  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x2d6b1e + Math.floor(Math.random() * 0x1a2a0a) })
  );
  leaves.position.set(x, 3.2, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

// 가로등
function createStreetLight(x, z) {
  box(0.1, 5, 0.1, 0x777777, x, 2.5, z, { collider: false, metalness: 0.5 });
  box(0.5, 0.1, 0.3, 0x888888, x, 5, z, { collider: false });
}
for (let i = -5; i <= 5; i++) {
  if (Math.abs(i) < 1) continue;
  createTree(roadW / 2 + 1.5, i * 10);
  createTree(-roadW / 2 - 1.5, i * 10);
  createStreetLight(roadW / 2 + 1.5, i * 10 + 5);
  createStreetLight(-roadW / 2 - 1.5, i * 10 + 5);
}
// 샤로수길 가로수
for (let i = 0; i < 6; i++) {
  createTree(sharoX + 2.5, sharoZ - 8 - i * 8);
}

// ─── Player stats ───
const playerStats = { hp: 100, maxHp: 100, mp: 100, maxMp: 100, kills: 0 };

const hpFill = document.querySelector('#hp-bar .fill');
const hpLabel = document.querySelector('#hp-bar .label');
const manaFill = document.querySelector('#mana-bar .fill');
const manaLabel = document.querySelector('#mana-bar .label');
const killCountEl = document.getElementById('kill-count');

function updateHUD() {
  hpFill.style.width = (playerStats.hp / playerStats.maxHp * 100) + '%';
  hpLabel.textContent = `HP ${Math.ceil(playerStats.hp)}/${playerStats.maxHp}`;
  hpFill.style.background = playerStats.hp > 50 ? '#44cc66' : playerStats.hp > 25 ? '#ccaa44' : '#cc4444';
  manaFill.style.width = (playerStats.mp / playerStats.maxMp * 100) + '%';
  manaLabel.textContent = `MP ${Math.ceil(playerStats.mp)}/${playerStats.maxMp}`;
  killCountEl.textContent = `Kills: ${playerStats.kills}`;
}

// ─── Spell system (자유 영창) ───
// 원소
const ELEMENTS = {
  fire:      { color: 0xff4422, color2: 0xff8800, name: '화염' },
  flame:     { color: 0xff6600, color2: 0xffaa00, name: '화염' },
  blaze:     { color: 0xff3300, color2: 0xff6600, name: '맹화' },
  inferno:   { color: 0xcc1100, color2: 0xff4400, name: '지옥불' },
  ice:       { color: 0x44ddff, color2: 0xaaeeff, name: '얼음' },
  frost:     { color: 0x66eeff, color2: 0xccffff, name: '서리' },
  freeze:    { color: 0x44ddff, color2: 0x88eeff, name: '빙결' },
  blizzard:  { color: 0x44ccff, color2: 0xaaddff, name: '눈보라' },
  lightning: { color: 0xffff44, color2: 0xffffaa, name: '번개' },
  thunder:   { color: 0xffee22, color2: 0xffff88, name: '뇌전' },
  bolt:      { color: 0xffff66, color2: 0xffffcc, name: '전격' },
  spark:     { color: 0xffdd44, color2: 0xffeeaa, name: '전기' },
  dark:      { color: 0x6622aa, color2: 0x9944dd, name: '암흑' },
  shadow:    { color: 0x442266, color2: 0x7744aa, name: '그림자' },
  void:      { color: 0x220044, color2: 0x5500aa, name: '허공' },
  holy:      { color: 0xffffcc, color2: 0xffffff, name: '신성' },
  light:     { color: 0xffeebb, color2: 0xffffdd, name: '빛' },
  divine:    { color: 0xffddaa, color2: 0xffffff, name: '천벌' },
  wind:      { color: 0xaaffaa, color2: 0xddffdd, name: '바람' },
  tornado:   { color: 0x88cc88, color2: 0xbbffbb, name: '폭풍' },
  earth:     { color: 0x886633, color2: 0xaa8844, name: '대지' },
  rock:      { color: 0x776644, color2: 0x998866, name: '암석' },
  poison:    { color: 0x88cc00, color2: 0xaaee22, name: '독' },
  acid:      { color: 0x66aa00, color2: 0x88cc22, name: '산' },
  water:     { color: 0x2288cc, color2: 0x44aaee, name: '물' },
  heal:      { color: 0x44ff66, color2: 0x88ffaa, name: '회복' },
  cure:      { color: 0x44ff66, color2: 0x88ffaa, name: '치유' },
  restore:   { color: 0x44ff66, color2: 0x88ffaa, name: '복원' },
};

// 크기 수식어
const SIZE_MODS = {
  tiny: 0.3, small: 0.5, little: 0.5, mini: 0.4,
  big: 1.8, large: 2.0, huge: 2.5, massive: 3.0, giant: 3.5,
  mega: 4.0, ultra: 5.0, colossal: 6.0, enormous: 4.5,
  super: 3.0, hyper: 4.0, giga: 5.0,
};

// 속도 수식어
const SPEED_MODS = {
  slow: 0.4, fast: 2.0, rapid: 2.5, swift: 2.0, quick: 1.8,
  instant: 5.0, sonic: 4.0, flash: 3.5, turbo: 3.0,
};

// 타입 수식어
const TYPE_MODS = {
  bolt: 'projectile', arrow: 'projectile', shot: 'projectile', missile: 'projectile',
  ball: 'projectile', bullet: 'projectile', beam: 'projectile', ray: 'projectile',
  storm: 'aoe', rain: 'aoe', nova: 'aoe', explosion: 'aoe', burst: 'aoe',
  wave: 'aoe', blast: 'aoe', field: 'aoe', zone: 'aoe',
  meteor: 'meteor', comet: 'meteor', star: 'meteor',
  wall: 'wall', barrier: 'wall', shield: 'wall',
  heal: 'heal', cure: 'heal', restore: 'heal', mend: 'heal',
};

// 수량 수식어
const COUNT_MODS = {
  double: 2, triple: 3, quad: 4, multi: 3, barrage: 5, salvo: 4,
  twin: 2, thousand: 8, hundred: 6, rain: 7,
};

// 강도 수식어
const POWER_MODS = {
  weak: 0.5, strong: 1.8, powerful: 2.0, ultimate: 3.0,
  legendary: 4.0, godly: 5.0, supreme: 3.5, extreme: 3.0,
  max: 4.0, full: 2.5, death: 3.0, hell: 3.5, chaos: 4.0,
  apocalypse: 5.0, omega: 5.0, alpha: 3.0, eternal: 4.0,
};

function parseSpell(input) {
  const words = input.toLowerCase().split(/\s+/);

  // 원소 찾기
  let element = null;
  for (const w of words) {
    if (ELEMENTS[w]) { element = ELEMENTS[w]; break; }
  }
  if (!element) {
    // 기본 원소 없으면 첫 글자로 추측
    for (const w of words) {
      for (const [key, val] of Object.entries(ELEMENTS)) {
        if (w.includes(key) || key.includes(w)) { element = val; break; }
      }
      if (element) break;
    }
  }
  if (!element) element = ELEMENTS.fire; // 기본값

  // 수식어 파싱
  let sizeMult = 1, speedMult = 1, powerMult = 1, count = 1;
  let type = 'projectile';
  let isHeal = element.name === '회복' || element.name === '치유' || element.name === '복원';

  for (const w of words) {
    if (SIZE_MODS[w]) sizeMult *= SIZE_MODS[w];
    if (SPEED_MODS[w]) speedMult *= SPEED_MODS[w];
    if (POWER_MODS[w]) powerMult *= POWER_MODS[w];
    if (TYPE_MODS[w]) type = TYPE_MODS[w];
    if (COUNT_MODS[w]) count = Math.max(count, COUNT_MODS[w]);
    if (w === 'heal' || w === 'cure' || w === 'restore' || w === 'mend') isHeal = true;
  }

  // 스펠 파라미터 생성
  const baseDamage = 20;
  const baseRadius = 0.3;
  const baseSpeed = 28;
  const baseManaCost = 10;
  const baseParticles = 8;

  const spell = {
    color: element.color,
    color2: element.color2,
    name: element.name,
    damage: Math.round(baseDamage * powerMult * sizeMult),
    radius: baseRadius * sizeMult,
    speed: baseSpeed * speedMult,
    manaCost: Math.round(baseManaCost * sizeMult * powerMult * Math.max(1, count * 0.5)),
    particleCount: Math.round(baseParticles * sizeMult * powerMult),
    life: 2 * Math.max(0.3, 1 / speedMult),
    count,
    type: isHeal ? 'heal' : type,
    heal: isHeal ? Math.round(25 * powerMult * sizeMult) : 0,
  };

  // 타입별 조정
  if (spell.type === 'aoe') {
    spell.radius = Math.max(5, 8 * sizeMult);
    spell.speed = 0;
    spell.manaCost = Math.round(spell.manaCost * 1.5);
  } else if (spell.type === 'meteor') {
    spell.radius = Math.max(6, 10 * sizeMult);
    spell.speed = 0;
    spell.manaCost = Math.round(spell.manaCost * 2);
    spell.damage = Math.round(spell.damage * 1.5);
  } else if (spell.type === 'wall') {
    spell.radius = 3 * sizeMult;
    spell.speed = 0;
    spell.life = 5;
  }

  // 마나 최소/최대
  spell.manaCost = Math.max(5, Math.min(95, spell.manaCost));
  spell.particleCount = Math.max(3, Math.min(50, spell.particleCount));

  return spell;
}

const activeProjectiles = [];
const activeParticles = [];

function castSpell(input) {
  const spell = parseSpell(input);

  if (playerStats.mp < spell.manaCost) {
    showSpellLog('마나가 부족합니다!');
    return;
  }

  playerStats.mp -= spell.manaCost;
  updateHUD();

  const sizeTxt = spell.radius > 1 ? ' (거대)' : spell.radius < 0.2 ? ' (소형)' : '';
  showSpellLog(`"${input}" → ${spell.name}${sizeTxt} | DMG:${spell.damage} MP:${spell.manaCost}`);

  // Heal
  if (spell.type === 'heal') {
    playerStats.hp = Math.min(playerStats.maxHp, playerStats.hp + spell.heal);
    updateHUD();
    spawnParticles(player.position.clone(), spell.color, spell.particleCount, 2, 1.5);
    screenFlash(spell.color);
    return;
  }

  // Meteor
  if (spell.type === 'meteor') {
    for (let i = 0; i < Math.min(spell.count, 5); i++) {
      setTimeout(() => {
        const dir = camera.getWorldDirection(new THREE.Vector3());
        const offset = new THREE.Vector3(rand(-3, 3) * i, 0, rand(-3, 3) * i);
        const target = player.position.clone().add(dir.multiplyScalar(15)).add(offset);
        target.y = 30 + i * 5;
        const proj = createProjectile(target, new THREE.Vector3(0, -1, 0), spell);
        proj.userData.meteor = true;
        proj.userData.groundTarget = player.position.clone()
          .add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(15)).add(offset);
        proj.userData.groundTarget.y = 0.5;
      }, i * 300);
    }
    return;
  }

  // AOE
  if (spell.type === 'aoe') {
    const center = player.position.clone();
    spawnParticles(center, spell.color, spell.particleCount, spell.radius, spell.life);
    spawnParticles(center, spell.color2, Math.round(spell.particleCount * 0.5), spell.radius * 0.6, spell.life * 0.8);
    for (const m of monsters) {
      if (!m.alive) continue;
      if (m.mesh.position.distanceTo(player.position) < spell.radius) {
        damageMonster(m, spell.damage);
      }
    }
    screenFlash(spell.color);
    return;
  }

  // Wall
  if (spell.type === 'wall') {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const wallPos = player.position.clone().add(dir.multiplyScalar(3));
    wallPos.y = spell.radius;
    const wallMesh = box(spell.radius * 2, spell.radius * 2, 0.3, spell.color,
      wallPos.x, wallPos.y, wallPos.z,
      { transparent: true, opacity: 0.5, emissive: spell.color, emissiveIntensity: 0.5, collider: false });
    wallMesh.rotation.y = player.yaw;
    // 시간 후 제거
    setTimeout(() => scene.remove(wallMesh), spell.life * 1000);
    spawnParticles(wallPos, spell.color2, spell.particleCount, spell.radius, 1);
    return;
  }

  // Projectile (단발 or 다발)
  for (let i = 0; i < Math.min(spell.count, 8); i++) {
    setTimeout(() => {
      const dir = camera.getWorldDirection(new THREE.Vector3());
      // 다발일 때 약간 퍼짐
      if (spell.count > 1) {
        dir.x += rand(-0.1, 0.1) * (spell.count * 0.1);
        dir.y += rand(-0.05, 0.05);
        dir.z += rand(-0.1, 0.1) * (spell.count * 0.1);
        dir.normalize();
      }
      const origin = player.position.clone().add(dir.clone().multiplyScalar(1));
      createProjectile(origin, dir, spell);
    }, i * 80);
  }
}

function createProjectile(origin, dir, spell) {
  const group = new THREE.Group();
  group.position.copy(origin);
  scene.add(group);

  // 코어 구
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(spell.radius, 8, 6),
    new THREE.MeshStandardMaterial({
      color: spell.color, emissive: spell.color, emissiveIntensity: 2,
      transparent: true, opacity: 0.95,
    })
  );
  group.add(core);

  // 외곽 글로우
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(spell.radius * 2, 8, 6),
    new THREE.MeshBasicMaterial({
      color: spell.color, transparent: true, opacity: 0.2,
    })
  );
  group.add(glow);

  // 빛
  const light = new THREE.PointLight(spell.color, 3, 12);
  group.add(light);

  const proj = {
    mesh: group, core, glow, dir: dir.clone(), speed: spell.speed, life: spell.life,
    damage: spell.damage, color: spell.color, radius: spell.radius,
    particleCount: spell.particleCount, trailTimer: 0,
  };
  activeProjectiles.push(proj);
  return group;
}

function updateProjectiles(dt) {
  for (let i = activeProjectiles.length - 1; i >= 0; i--) {
    const p = activeProjectiles[i];
    p.life -= dt;
    p.trailTimer += dt;

    // 코어 회전 + 글로우 펄스
    if (p.core) p.core.rotation.y += dt * 10;
    if (p.glow) {
      p.glow.scale.setScalar(1 + Math.sin(Date.now() * 0.01) * 0.3);
    }

    // 트레일 파티클 (0.03초마다)
    if (p.trailTimer > 0.03) {
      p.trailTimer = 0;
      spawnParticles(p.mesh.position.clone(), p.color, 3, 0.5, 0.4);
    }

    if (p.mesh.userData.meteor) {
      const target = p.mesh.userData.groundTarget;
      const toTarget = new THREE.Vector3().subVectors(target, p.mesh.position);
      if (toTarget.length() < 1.5 || p.life <= 0) {
        // 폭발 — 큰 파티클 + 충격파 링
        spawnExplosion(target, p.color, 12);
        screenFlash(p.color);
        for (const m of monsters) {
          if (!m.alive) continue;
          if (m.mesh.position.distanceTo(target) < 12) damageMonster(m, p.damage);
        }
        scene.remove(p.mesh);
        activeProjectiles.splice(i, 1);
        continue;
      }
      toTarget.normalize();
      p.mesh.position.add(toTarget.multiplyScalar(40 * dt));
      // 메테오 트레일 더 많이
      spawnParticles(p.mesh.position.clone(), 0xff4400, 5, 1.5, 0.6);
    } else {
      p.mesh.position.add(p.dir.clone().multiplyScalar(p.speed * dt));
    }

    // 몬스터 히트
    let hit = false;
    for (const m of monsters) {
      if (!m.alive) continue;
      if (p.mesh.position.distanceTo(m.mesh.position) < 1.5) {
        damageMonster(m, p.damage);
        spawnExplosion(p.mesh.position.clone(), p.color, 3);
        scene.remove(p.mesh);
        activeProjectiles.splice(i, 1);
        hit = true;
        break;
      }
    }
    if (hit) continue;

    if (p.life <= 0) {
      scene.remove(p.mesh);
      activeProjectiles.splice(i, 1);
    }
  }
}

// 폭발 이펙트 (파티클 + 충격파 링)
function spawnExplosion(pos, color, radius) {
  // 파티클
  spawnParticles(pos, color, 25, radius * 0.8, 1.5);
  spawnParticles(pos, 0xffcc44, 15, radius * 0.5, 1);

  // 충격파 링
  const ringGeo = new THREE.RingGeometry(0.5, 1, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.8, side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.copy(pos);
  ring.position.y += 0.3;
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);

  // 링 확장 애니메이션
  const startTime = Date.now();
  const expandRing = () => {
    const elapsed = (Date.now() - startTime) / 1000;
    if (elapsed > 1) { scene.remove(ring); return; }
    const scale = 1 + elapsed * radius * 2;
    ring.scale.set(scale, scale, 1);
    ring.material.opacity = 0.8 * (1 - elapsed);
    requestAnimationFrame(expandRing);
  };
  expandRing();

  // 빛 플래시
  const flash = new THREE.PointLight(color, 5, radius * 2);
  flash.position.copy(pos);
  scene.add(flash);
  const fadeFlash = () => {
    flash.intensity -= 0.3;
    if (flash.intensity <= 0) { scene.remove(flash); return; }
    requestAnimationFrame(fadeFlash);
  };
  setTimeout(fadeFlash, 50);
}

// ─── Particles ───
const MAX_PARTICLES = 200;

function spawnParticles(pos, color, count, spread, life) {
  // 상한 초과 시 오래된 것 제거
  while (activeParticles.length + count > MAX_PARTICLES && activeParticles.length > 0) {
    const old = activeParticles.shift();
    scene.remove(old.mesh);
    old.mesh.geometry.dispose();
    old.mesh.material.dispose();
  }
  for (let i = 0; i < count; i++) {
    const geo = new THREE.SphereGeometry(rand(0.03, 0.12), 4, 3);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    scene.add(mesh);
    activeParticles.push({
      mesh, life: life * rand(0.3, 1),
      vel: new THREE.Vector3(rand(-1, 1), rand(0.2, 2), rand(-1, 1)).multiplyScalar(spread),
      maxLife: life,
    });
  }
}

function updateParticles(dt) {
  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.life -= dt;
    p.mesh.position.add(p.vel.clone().multiplyScalar(dt));
    p.vel.y -= 3 * dt;
    p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
    p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife));
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      activeParticles.splice(i, 1);
    }
  }
}

function screenFlash(color) {
  const flash = document.createElement('div');
  flash.style.cssText = `
    position:fixed;top:0;left:0;width:100%;height:100%;
    background:#${color.toString(16).padStart(6, '0')};opacity:0.3;
    pointer-events:none;z-index:6;transition:opacity 0.5s;
  `;
  document.body.appendChild(flash);
  requestAnimationFrame(() => { flash.style.opacity = '0'; });
  setTimeout(() => flash.remove(), 600);
}

// ─── Monsters ───
const monsters = [];
const MONSTER_TYPES = [
  { name: '슬라임', hp: 50, damage: 5, speed: 2, size: 0.6, color: 0x66cc44, shape: 'slime' },
  { name: '고블린', hp: 80, damage: 8, speed: 2.5, size: 0.7, color: 0x44aa55, shape: 'goblin' },
  { name: '불정령', hp: 120, damage: 12, speed: 1.8, size: 0.9, color: 0xff6633, shape: 'elemental' },
  { name: '얼음 골렘', hp: 200, damage: 15, speed: 1.2, size: 1.2, color: 0x55bbee, shape: 'golem' },
  { name: '다크 나이트', hp: 300, damage: 20, speed: 2.0, size: 1.0, color: 0x554466, shape: 'knight' },
];

function spawnMonster(x, z) {
  const type = randEl(MONSTER_TYPES);
  const group = new THREE.Group();
  const s = type.size;
  const bodyMat = new THREE.MeshStandardMaterial({ color: type.color, roughness: 0.6 });
  let body;

  if (type.shape === 'slime') {
    // 동그란 슬라임
    body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.6, 8, 6), bodyMat);
    body.position.y = s * 0.5;
    body.scale.y = 0.7;
    group.add(body);
  } else if (type.shape === 'goblin') {
    // 몸통 + 머리
    body = new THREE.Mesh(new THREE.BoxGeometry(s * 0.7, s, s * 0.5), bodyMat);
    body.position.y = s * 0.7;
    group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(s * 0.5, s * 0.5, s * 0.5), bodyMat);
    head.position.y = s * 1.4;
    group.add(head);
    // 뾰족 귀
    const earMat = new THREE.MeshStandardMaterial({ color: 0x55bb66 });
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), earMat);
    earL.position.set(-s * 0.3, s * 1.7, 0);
    group.add(earL);
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), earMat);
    earR.position.set(s * 0.3, s * 1.7, 0);
    group.add(earR);
  } else if (type.shape === 'elemental') {
    // 불꽃 정령 (여러 구 조합)
    body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.5, 8, 6), bodyMat);
    body.position.y = s * 0.8;
    group.add(body);
    for (let i = 0; i < 5; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(s * 0.25, s * 0.5, 5),
        new THREE.MeshStandardMaterial({ color: 0xffaa22, emissive: 0xff6600, emissiveIntensity: 0.5 })
      );
      flame.position.set(rand(-0.3, 0.3), s * 1.2 + rand(0, 0.3), rand(-0.3, 0.3));
      group.add(flame);
    }
  } else if (type.shape === 'golem') {
    // 각진 큰 골렘
    body = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.4, s * 0.8), bodyMat);
    body.position.y = s * 0.8;
    group.add(body);
    // 어깨
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(s * 1.5, s * 0.4, s * 0.6), bodyMat);
    shoulder.position.y = s * 1.5;
    group.add(shoulder);
    // 머리
    const headG = new THREE.Mesh(new THREE.BoxGeometry(s * 0.5, s * 0.4, s * 0.5), bodyMat);
    headG.position.y = s * 1.9;
    group.add(headG);
  } else {
    // 나이트 (갑옷 느낌)
    body = new THREE.Mesh(new THREE.BoxGeometry(s * 0.7, s * 1.2, s * 0.5), bodyMat);
    body.position.y = s * 0.8;
    group.add(body);
    const headK = new THREE.Mesh(new THREE.BoxGeometry(s * 0.4, s * 0.5, s * 0.4),
      new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.6 }));
    headK.position.y = s * 1.55;
    group.add(headK);
    // 검
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, s * 1.2, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.8 }));
    sword.position.set(s * 0.5, s * 0.8, 0);
    sword.rotation.z = 0.2;
    group.add(sword);
  }

  body.castShadow = true;

  // 눈
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const eyeY = type.shape === 'slime' ? s * 0.5 : s * (type.shape === 'golem' ? 1.9 : 1.35);
  const eyeZ = -(type.shape === 'slime' ? s * 0.4 : s * 0.25);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06), eyeMat);
  eyeL.position.set(-s * 0.15, eyeY, eyeZ);
  group.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06), eyeMat);
  eyeR.position.set(s * 0.15, eyeY, eyeZ);
  group.add(eyeR);

  group.position.set(x, 0, z);
  scene.add(group);

  // HP 바 (3D)
  const hpBg = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.1, 0.05),
    new THREE.MeshBasicMaterial({ color: 0x333333 })
  );
  hpBg.position.y = type.size * 1.6;
  group.add(hpBg);
  const hpBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.08, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xcc3333 })
  );
  hpBar.position.y = type.size * 1.6;
  group.add(hpBar);

  const monster = {
    mesh: group, body, type, alive: true,
    hp: type.hp, maxHp: type.hp,
    hpBar, state: 'patrol',
    target: new THREE.Vector3(x + rand(-15, 15), 0, z + rand(-15, 15)),
    stateTimer: rand(3, 8),
    attackCooldown: 0,
  };
  monsters.push(monster);
  return monster;
}

// 몬스터 스폰 (동네 곳곳)
const spawnPoints = [
  [20, -20], [-20, -20], [20, 20], [-20, 20],
  [30, -30], [-30, 30], [0, -30], [0, 30],
  [sharoX, sharoZ - 20], [-15, 30],
  [40, 0], [-40, 0], [15, -40], [-15, -40],
  [50, -20], [-50, 20], [30, 40], [-30, -40],
];
spawnPoints.forEach(([x, z]) => spawnMonster(x, z));

function damageMonster(m, dmg) {
  m.hp -= dmg;
  // HP 바 업데이트
  const ratio = Math.max(0, m.hp / m.maxHp);
  m.hpBar.scale.x = ratio;
  m.hpBar.position.x = -(1 - ratio) * 0.6;

  // 히트 이펙트
  m.body.material.emissiveIntensity = 1;
  setTimeout(() => { if (m.alive) m.body.material.emissiveIntensity = 0.2; }, 150);

  if (m.hp <= 0) {
    m.alive = false;
    // 죽는 이펙트
    spawnParticles(m.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)),
      m.type.color, 40, 3, 1.5);
    scene.remove(m.mesh);
    playerStats.kills++;
    updateHUD();

    // 리스폰 (5초 후 랜덤 위치)
    setTimeout(() => {
      const angle = Math.random() * Math.PI * 2;
      const dist = rand(25, 50);
      spawnMonster(
        player.position.x + Math.cos(angle) * dist,
        player.position.z + Math.sin(angle) * dist
      );
    }, 5000);
  }
}

function updateMonsters(dt) {
  for (const m of monsters) {
    if (!m.alive) continue;

    m.stateTimer -= dt;
    m.attackCooldown -= dt;

    const distToPlayer = m.mesh.position.distanceTo(player.position);

    // HP 바가 카메라를 바라보게
    m.hpBar.parent.lookAt(camera.position);

    // 어그로 범위
    if (distToPlayer < 15) {
      m.state = 'chase';
    } else if (m.state === 'chase' && distToPlayer > 25) {
      m.state = 'patrol';
      m.stateTimer = rand(3, 6);
    }

    switch (m.state) {
      case 'patrol': {
        const dir = new THREE.Vector3().subVectors(m.target, m.mesh.position);
        dir.y = 0;
        if (dir.length() < 2 || m.stateTimer <= 0) {
          m.target.set(
            m.mesh.position.x + rand(-15, 15), 0,
            m.mesh.position.z + rand(-15, 15)
          );
          m.stateTimer = rand(3, 8);
        }
        dir.normalize();
        m.mesh.position.x += dir.x * m.type.speed * 0.5 * dt;
        m.mesh.position.z += dir.z * m.type.speed * 0.5 * dt;
        m.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        break;
      }
      case 'chase': {
        const dir = new THREE.Vector3().subVectors(player.position, m.mesh.position);
        dir.y = 0;
        if (dir.length() > 1.5) {
          dir.normalize();
          m.mesh.position.x += dir.x * m.type.speed * dt;
          m.mesh.position.z += dir.z * m.type.speed * dt;
        } else if (m.attackCooldown <= 0) {
          // 공격
          playerStats.hp -= m.type.damage;
          if (playerStats.hp < 0) playerStats.hp = 0;
          updateHUD();
          screenFlash(0xff0000);
          m.attackCooldown = 1.5;
        }
        m.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        break;
      }
    }

    // 살짝 위아래 흔들림 (생동감)
    m.body.position.y = m.type.size * 0.7 + Math.sin(Date.now() * 0.003 + m.mesh.id) * 0.08;
  }
}

// ─── NPC ───
const npc = { mesh: null, state: 'idle', stateTimer: 0, target: new THREE.Vector3(5, 0, 5),
  speed: 2, speechTimer: 0, dialogueIndex: 0,
  dialogue: [
    "야 오늘 몬스터 많다..",
    "fire bolt 한번 쏴봐!",
    "저기 슬라임 있다!",
    "meteor 쓰면 한방인데",
    "마나 아껴서 써",
    "뒤에 있어!! 조심해!",
    "heal로 회복해~",
    "ice storm 쓰면 주변 다 얼려",
    "대박 잘한다 ㅋㅋ",
    "PC방 갈까? 아 몬스터부터..",
  ],
};

let npcMixer = null;

function createNPC() {
  // 임시 placeholder (GLB 로딩 전)
  const g = new THREE.Group();
  g.position.set(5, 0, 3);
  scene.add(g);
  npc.mesh = g;
  npc.legL = { rotation: { x: 0 } };
  npc.legR = { rotation: { x: 0 } };
  npc.armL = { rotation: { x: 0 } };
  npc.armR = { rotation: { x: 0 } };

  // GLB 로드
  const loader = new GLTFLoader();
  loader.load('/character.glb', (gltf) => {
    const model = gltf.scene;
    model.scale.set(1.2, 1.2, 1.2);
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    g.add(model);

    // 말풍선 위치용
    const headRef = new THREE.Object3D();
    headRef.position.set(0, 2, 0);
    g.add(headRef);
    npc.head = headRef;
    npc.model = model;

    // 애니메이션
    if (gltf.animations.length > 0) {
      npcMixer = new THREE.AnimationMixer(model);
      const clip = gltf.animations[0];
      const action = npcMixer.clipAction(clip);
      action.play();
      action.paused = true; // 걸을 때만 재생
      npc.walkAction = action;
    }

    console.log('NPC character loaded!');
  });
}
createNPC();

const bubble = document.createElement('div');
bubble.style.cssText = `position:fixed;padding:8px 14px;background:rgba(255,255,255,0.95);
  border-radius:12px;font-family:-apple-system,sans-serif;font-size:14px;
  color:#222;pointer-events:none;opacity:0;transition:opacity 0.3s;
  max-width:200px;text-align:center;z-index:5;box-shadow:0 2px 8px rgba(0,0,0,0.15);`;
document.body.appendChild(bubble);

let npcWalkPhase = 0;
function updateNPC(dt) {
  npc.stateTimer -= dt;
  npc.speechTimer -= dt;
  if (npc.speechTimer <= 0) bubble.style.opacity = '0';

  const dist = npc.mesh.position.distanceTo(player.position);

  // 항상 플레이어 근처 따라다님
  if (dist > 4) {
    const dir = new THREE.Vector3().subVectors(player.position, npc.mesh.position);
    dir.y = 0; dir.normalize();
    npc.mesh.position.x += dir.x * npc.speed * 1.2 * dt;
    npc.mesh.position.z += dir.z * npc.speed * 1.2 * dt;
    npc.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    npcWalkPhase += dt * 10;
    // 통통 튀는 느낌
    npc.mesh.position.y = Math.abs(Math.sin(npcWalkPhase)) * 0.08;
    // GLB 애니메이션 재생
    if (npc.walkAction) npc.walkAction.paused = false;
    if (npcMixer) npcMixer.update(dt);
  } else {
    const dir = new THREE.Vector3().subVectors(player.position, npc.mesh.position);
    npc.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    npc.mesh.position.y = 0;
    // GLB 애니메이션 멈춤
    if (npc.walkAction) npc.walkAction.paused = true;
  }

  // 몬스터 근처면 경고
  if (npc.stateTimer <= 0) {
    for (const m of monsters) {
      if (!m.alive) continue;
      if (m.mesh.position.distanceTo(player.position) < 10) {
        npcSpeak("조심해! " + m.type.name + "이다!");
        npc.stateTimer = 5;
        break;
      }
    }
  }

  // 말풍선 위치
  if (npc.speechTimer > 0 && npc.head) {
    const sp = npc.head.getWorldPosition(new THREE.Vector3());
    sp.y += 0.5; sp.project(camera);
    if (sp.z < 1) {
      bubble.style.left = (sp.x * 0.5 + 0.5) * innerWidth + 'px';
      bubble.style.top = (-sp.y * 0.5 + 0.5) * innerHeight - 40 + 'px';
      bubble.style.transform = 'translate(-50%, -100%)';
      bubble.style.opacity = '1';
    } else bubble.style.opacity = '0';
  }
}

function npcSpeak(text) {
  if (!text) {
    text = npc.dialogue[npc.dialogueIndex % npc.dialogue.length];
    npc.dialogueIndex++;
  }
  bubble.textContent = text;
  npc.speechTimer = 3;
}

// ─── Spell input ───
const spellInput = document.querySelector('#spell-input input');
const spellInputWrap = document.getElementById('spell-input');
const spellLog = document.getElementById('spell-log');
let spellMode = false;

function showSpellLog(text) {
  spellLog.textContent = text;
  spellLog.style.opacity = '1';
  setTimeout(() => { spellLog.style.opacity = '0'; }, 2000);
}

function openSpellInput() {
  spellMode = true;
  spellInputWrap.style.display = 'block';
  spellInput.value = '';
  spellInput.focus();
  document.exitPointerLock();
}

function closeSpellInput() {
  spellMode = false;
  spellInputWrap.style.display = 'none';
  renderer.domElement.requestPointerLock();
}

spellInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.code === 'Enter') {
    const text = spellInput.value.trim();
    if (text) castSpell(text);
    closeSpellInput();
  } else if (e.code === 'Escape') {
    closeSpellInput();
  }
});

// ─── Magic Sword (마검) ───
const swordGroup = new THREE.Group();

// 칼날
const bladeMat = new THREE.MeshStandardMaterial({
  color: 0xccccdd, metalness: 0.9, roughness: 0.15,
  emissive: 0x4422aa, emissiveIntensity: 0.3,
});
const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.18), bladeMat);
blade.position.y = 0.55;
swordGroup.add(blade);

// 칼날 끝 (뾰족)
const bladeTip = new THREE.Mesh(
  new THREE.ConeGeometry(0.09, 0.25, 4),
  bladeMat
);
bladeTip.position.y = 1.22;
swordGroup.add(bladeTip);

// 칼날 엣지 글로우
const edgeGlow = new THREE.Mesh(
  new THREE.BoxGeometry(0.02, 1.0, 0.2),
  new THREE.MeshBasicMaterial({ color: 0x8855ff, transparent: true, opacity: 0.4 })
);
edgeGlow.position.y = 0.55;
swordGroup.add(edgeGlow);

// 가드 (크로스 가드)
const guardMat = new THREE.MeshStandardMaterial({ color: 0x6633aa, metalness: 0.7, roughness: 0.3 });
const guard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.1), guardMat);
guard.position.y = 0.0;
swordGroup.add(guard);

// 손잡이
const grip = new THREE.Mesh(
  new THREE.CylinderGeometry(0.03, 0.035, 0.25, 8),
  new THREE.MeshStandardMaterial({ color: 0x331155, roughness: 0.6 })
);
grip.position.y = -0.15;
swordGroup.add(grip);

// 포멜 (보석)
const pommel = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.05),
  new THREE.MeshStandardMaterial({ color: 0xaa44ff, emissive: 0x8833ee, emissiveIntensity: 0.8 })
);
pommel.position.y = -0.3;
swordGroup.add(pommel);

// 칼날 룬 이펙트 (중간에 빛나는 보석)
const runeGem = new THREE.Mesh(
  new THREE.SphereGeometry(0.03, 6, 4),
  new THREE.MeshBasicMaterial({ color: 0xcc66ff })
);
runeGem.position.set(0, 0.4, 0.1);
swordGroup.add(runeGem);

// 검 빛
const swordLight = new THREE.PointLight(0x7744cc, 0.5, 4);
swordLight.position.y = 0.5;
swordGroup.add(swordLight);

// 검 위치 (1인칭 뷰 오른쪽 하단)
swordGroup.position.set(0.35, -0.3, -0.5);
swordGroup.rotation.set(0, 0, -0.15);
camera.add(swordGroup);
scene.add(camera);

// ─── Sword swing system ───
const swing = {
  active: false,
  phase: 0,       // 0=idle, 1=slash1, 2=slash2
  timer: 0,
  comboWindow: 0,  // 콤보 입력 대기
  cooldown: 0,
  damage1: 30,
  damage2: 55,
  range: 3.0,
};

const SWING_DURATION = 0.25;
const COMBO_WINDOW = 0.4;

function startSwing() {
  if (swing.cooldown > 0) return;

  if (swing.phase === 0 || (swing.phase === 1 && swing.comboWindow > 0)) {
    swing.phase = swing.phase === 0 ? 1 : 2;
    swing.active = true;
    swing.timer = SWING_DURATION;
    swing.comboWindow = 0;

    // 검 트레일 이펙트
    const trailColor = swing.phase === 1 ? 0x8855ff : 0xff4488;
    spawnSwordTrail(trailColor);

    // 범위 내 몬스터 히트
    setTimeout(() => swordHitCheck(), 100);
  }
}

function swordHitCheck() {
  const dir = camera.getWorldDirection(new THREE.Vector3());
  const dmg = swing.phase === 1 ? swing.damage1 : swing.damage2;
  let hitAny = false;

  for (const m of monsters) {
    if (!m.alive) continue;
    const toMonster = new THREE.Vector3().subVectors(m.mesh.position, player.position);
    toMonster.y = 0;
    const dist = toMonster.length();
    if (dist > swing.range) continue;

    // 시야각 체크 (전방 90도)
    toMonster.normalize();
    const dot = dir.x * toMonster.x + dir.z * toMonster.z;
    if (dot < 0.4) continue;

    damageMonster(m, dmg);
    hitAny = true;

    // 히트 이펙트
    const hitPos = m.mesh.position.clone();
    hitPos.y += m.type.size * 0.7;
    spawnParticles(hitPos, swing.phase === 1 ? 0x8855ff : 0xff4488, 8, 1.5, 0.5);
  }

  // 2단 히트 시 넉백 느낌 (화면 흔들기)
  if (hitAny && swing.phase === 2) {
    screenShake(0.15);
  }
}

function spawnSwordTrail(color) {
  // 반원 트레일 (검 궤적)
  const trailGeo = swing.phase === 1
    ? new THREE.RingGeometry(0.3, 1.8, 12, 1, 0, Math.PI * 0.7)
    : new THREE.RingGeometry(0.3, 2.2, 12, 1, Math.PI * 0.3, Math.PI * 0.8);

  const trailMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.6, side: THREE.DoubleSide,
  });
  const trail = new THREE.Mesh(trailGeo, trailMat);
  const dir = camera.getWorldDirection(new THREE.Vector3());
  trail.position.copy(player.position);
  trail.position.y += 0.2;
  trail.lookAt(trail.position.clone().add(dir));
  if (swing.phase === 2) trail.rotation.z += 0.5;
  scene.add(trail);

  // 페이드 아웃
  const start = Date.now();
  const fadeTrail = () => {
    const t = (Date.now() - start) / 300;
    if (t > 1) { scene.remove(trail); trail.geometry.dispose(); trail.material.dispose(); return; }
    trail.material.opacity = 0.6 * (1 - t);
    trail.scale.setScalar(1 + t * 0.5);
    requestAnimationFrame(fadeTrail);
  };
  fadeTrail();
}

function screenShake(intensity) {
  const orig = { x: player.position.x, z: player.position.z };
  let t = 0;
  const shake = () => {
    t += 0.05;
    if (t > 0.3) return;
    camera.position.x += (Math.random() - 0.5) * intensity;
    camera.position.z += (Math.random() - 0.5) * intensity;
    requestAnimationFrame(shake);
  };
  shake();
}

function updateSword(dt) {
  // 글로우 펄스
  const pulse = Math.sin(Date.now() * 0.003) * 0.15 + 0.3;
  bladeMat.emissiveIntensity = pulse;
  edgeGlow.material.opacity = pulse + 0.1;
  runeGem.material.color.setHex(Date.now() % 2000 > 1000 ? 0xcc66ff : 0xff66cc);
  swordLight.intensity = pulse + 0.2;

  if (swing.cooldown > 0) swing.cooldown -= dt;
  if (swing.comboWindow > 0) swing.comboWindow -= dt;

  if (swing.active) {
    swing.timer -= dt;
    const progress = 1 - swing.timer / SWING_DURATION;

    if (swing.phase === 1) {
      // 1단: 오른쪽에서 왼쪽 가로 베기
      const angle = -1.2 + progress * 2.4;
      swordGroup.rotation.set(0.3, angle, -0.15 + progress * 0.3);
      swordGroup.position.set(0.35 - progress * 0.3, -0.3 + Math.sin(progress * Math.PI) * 0.15, -0.5);
    } else {
      // 2단: 위에서 아래 세로 내려치기
      const angle = 1.5 - progress * 3.0;
      swordGroup.rotation.set(angle, 0.2, -0.1);
      swordGroup.position.set(0.3, -0.1 - progress * 0.4, -0.5 + progress * 0.1);
    }

    if (swing.timer <= 0) {
      swing.active = false;
      if (swing.phase === 1) {
        swing.comboWindow = COMBO_WINDOW;
      } else {
        swing.phase = 0;
        swing.cooldown = 0.3;
      }
    }
  } else {
    // 아이들 상태 (살짝 흔들림)
    if (swing.comboWindow <= 0 && swing.phase !== 0) {
      swing.phase = 0;
    }
    const idle = Math.sin(Date.now() * 0.002) * 0.02;
    swordGroup.position.set(0.35, -0.3 + idle, -0.5);
    swordGroup.rotation.set(idle * 0.5, 0, -0.15);
  }
}

// ─── Player ───
const player = {
  position: new THREE.Vector3(3, PLAYER_HEIGHT, 0),
  velocity: new THREE.Vector3(),
  yaw: 0, pitch: 0, onGround: true,
};
camera.position.copy(player.position);

// ─── Controls ───
const keys = {};
let isLocked = false;

document.addEventListener('keydown', (e) => {
  if (spellMode) return;
  keys[e.code] = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Enter' && isLocked) openSpellInput();
  if (e.code === 'KeyE' && isLocked) {
    if (npc.mesh.position.distanceTo(player.position) < 4) {
      npcSpeak();
      npc.stateTimer = 5;
    }
  }
});
document.addEventListener('keyup', (e) => { if (!spellMode) keys[e.code] = false; });

document.addEventListener('mousemove', (e) => {
  if (!isLocked) return;
  player.yaw -= e.movementX * MOUSE_SENSITIVITY;
  player.pitch -= e.movementY * MOUSE_SENSITIVITY;
  player.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, player.pitch));
});

const overlay = document.getElementById('overlay');
const crosshair = document.getElementById('crosshair');
const hud = document.getElementById('hud');
const interactHint = document.getElementById('interact-hint');
const hpBarEl = document.getElementById('hp-bar');
const manaBarEl = document.getElementById('mana-bar');

overlay.addEventListener('click', () => renderer.domElement.requestPointerLock());

// 마우스 클릭 → 검 휘두르기
document.addEventListener('mousedown', (e) => {
  if (!isLocked || e.button !== 0 || spellMode) return;
  startSwing();
});
document.addEventListener('pointerlockchange', () => {
  isLocked = document.pointerLockElement === renderer.domElement;
  overlay.style.display = isLocked ? 'none' : (spellMode ? 'none' : 'flex');
  crosshair.style.display = isLocked ? 'block' : 'none';
  hud.style.display = isLocked || spellMode ? 'block' : 'none';
  hpBarEl.style.display = isLocked || spellMode ? 'block' : 'none';
  manaBarEl.style.display = isLocked || spellMode ? 'block' : 'none';
  killCountEl.style.display = isLocked || spellMode ? 'block' : 'none';
});

// ─── Collision (캐시 + 거리 필터) ───
let colliderBoxes = null;

function buildColliderCache() {
  colliderBoxes = [];
  for (const obj of colliders) {
    obj.updateMatrixWorld(true);
    obj.geometry.computeBoundingBox();
    const b = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
    colliderBoxes.push(b);
  }
}

function checkCollision(pos) {
  if (!colliderBoxes) return false;
  const r = 0.3;
  const pb = new THREE.Box3(
    new THREE.Vector3(pos.x - r, pos.y - PLAYER_HEIGHT + 0.1, pos.z - r),
    new THREE.Vector3(pos.x + r, pos.y + 0.1, pos.z + r)
  );
  for (const ob of colliderBoxes) {
    const cx = (ob.min.x + ob.max.x) * 0.5;
    const cz = (ob.min.z + ob.max.z) * 0.5;
    if (Math.abs(pos.x - cx) > 15 || Math.abs(pos.z - cz) > 15) continue;
    if (pb.intersectsBox(ob)) return true;
  }
  return false;
}

// ─── Mana regen ───
let manaRegenTimer = 0;

// ─── Game loop ───
const clock = new THREE.Clock();

function update() {
  const dt = Math.min(clock.getDelta(), 0.05);

  // Mana regen
  manaRegenTimer += dt;
  if (manaRegenTimer > 0.5) {
    manaRegenTimer = 0;
    if (playerStats.mp < playerStats.maxMp) {
      playerStats.mp = Math.min(playerStats.maxMp, playerStats.mp + 2);
      updateHUD();
    }
  }

  if (!isLocked) return;

  // Look
  if (keys['ArrowLeft']) player.yaw += KEY_LOOK_SPEED * dt;
  if (keys['ArrowRight']) player.yaw -= KEY_LOOK_SPEED * dt;
  if (keys['ArrowUp']) player.pitch = Math.min(player.pitch + KEY_LOOK_SPEED * dt, Math.PI / 2.5);
  if (keys['ArrowDown']) player.pitch = Math.max(player.pitch - KEY_LOOK_SPEED * dt, -Math.PI / 2.5);

  // Move
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const moveDir = new THREE.Vector3();
  if (keys['KeyW']) moveDir.add(forward);
  if (keys['KeyS']) moveDir.sub(forward);
  if (keys['KeyA']) moveDir.sub(right);
  if (keys['KeyD']) moveDir.add(right);
  if (keys['Space'] && player.onGround) { player.velocity.y = JUMP_FORCE; player.onGround = false; }
  if (moveDir.length() > 0) moveDir.normalize();

  const newPos = player.position.clone();
  newPos.x += moveDir.x * MOVE_SPEED * dt;
  if (checkCollision(newPos)) newPos.x = player.position.x;
  newPos.z += moveDir.z * MOVE_SPEED * dt;
  if (checkCollision(newPos)) newPos.z = player.position.z;

  player.velocity.y -= GRAVITY * dt;
  newPos.y = player.position.y + player.velocity.y * dt;
  const floorY = 0.12 + PLAYER_HEIGHT;
  if (newPos.y <= floorY) { newPos.y = floorY; player.velocity.y = 0; player.onGround = true; }
  else player.onGround = false;

  player.position.copy(newPos);
  camera.position.copy(player.position);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // Updates
  updateSword(dt);
  updateProjectiles(dt);
  updateParticles(dt);
  updateMonsters(dt);
  updateNPC(dt);

  // HUD
  const npcDist = npc.mesh.position.distanceTo(player.position);
  if (npcDist < 4) {
    interactHint.textContent = '[E] 말 걸기';
    interactHint.style.opacity = '1';
  } else {
    interactHint.style.opacity = '0';
  }

  // 죽음
  if (playerStats.hp <= 0) {
    playerStats.hp = playerStats.maxHp;
    playerStats.mp = playerStats.maxMp;
    player.position.set(3, PLAYER_HEIGHT, 0);
    updateHUD();
    showSpellLog('부활했습니다!');
    npcSpeak("괜찮아?! 조심해..!");
  }
}

let firstFrame = true;
function animate() {
  requestAnimationFrame(animate);
  if (firstFrame) {
    buildColliderCache();
    firstFrame = false;
  }
  update();
  pp.composer.render();
}

updateHUD();
animate();

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  pp.onResize();
});
