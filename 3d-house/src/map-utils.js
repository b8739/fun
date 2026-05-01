import * as THREE from 'three';

// ─── 한글 간판 텍스처 생성 ───
const signCache = new Map();

export function createSignTexture(text, bgColor = '#e53935', textColor = '#ffffff', fontSize = 48) {
  const key = `${text}-${bgColor}-${textColor}`;
  if (signCache.has(key)) return signCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // 배경
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 64);

  // 테두리
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 252, 60);

  // 텍스트
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px -apple-system, "Malgun Gothic", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, tex);
  return tex;
}

// 간판 종류
export const SIGN_TYPES = [
  // 음식
  { text: '치킨', bg: '#e53935', chance: 0.12 },
  { text: '김밥천국', bg: '#ff6f00', chance: 0.08 },
  { text: '족발·보쌈', bg: '#8d1c1c', chance: 0.06 },
  { text: '삼겹살', bg: '#c62828', chance: 0.06 },
  { text: '짜장면', bg: '#333333', chance: 0.05 },
  { text: '떡볶이', bg: '#d32f2f', chance: 0.06 },
  { text: '곱창', bg: '#4e342e', chance: 0.04 },
  { text: '칼국수', bg: '#1565c0', chance: 0.04 },
  { text: '마라탕', bg: '#b71c1c', chance: 0.05 },
  // 편의시설
  { text: 'PC방', bg: '#1a237e', chance: 0.08 },
  { text: '노래방', bg: '#6a1b9a', chance: 0.06 },
  { text: '코인세탁', bg: '#00838f', chance: 0.04 },
  { text: '부동산', bg: '#2e7d32', chance: 0.05 },
  { text: '약국', bg: '#1b5e20', tc: '#ffffff', chance: 0.05 },
  { text: '미용실', bg: '#ec407a', chance: 0.04 },
  // 카페/음료
  { text: '카페', bg: '#3e2723', chance: 0.08 },
  { text: '공차', bg: '#4a148c', chance: 0.03 },
  // 학원
  { text: '영어학원', bg: '#0d47a1', chance: 0.04 },
  { text: '수학학원', bg: '#1565c0', chance: 0.03 },
];

export function getRandomSign() {
  const r = Math.random();
  let acc = 0;
  for (const s of SIGN_TYPES) {
    acc += s.chance;
    if (r < acc) return s;
  }
  return SIGN_TYPES[0];
}

// ─── 프랜차이즈 건물 ───
export const FRANCHISE = {
  gs25:      { text: 'GS25',       bg: '#1565c0', building: 0x1565c0, accent: 0xffffff },
  cu:        { text: 'CU',         bg: '#6a1b9a', building: 0x6a1b9a, accent: 0xffd600 },
  starbucks: { text: 'STARBUCKS',  bg: '#1b5e20', building: 0x1b5e20, accent: 0xffffff },
  mcdonald:  { text: "McDonald's", bg: '#c62828', building: 0xc62828, accent: 0xffd600 },
  olive:     { text: '올리브영',    bg: '#2e7d32', building: 0x2e7d32, accent: 0xffffff },
  daiso:     { text: '다이소',      bg: '#e53935', building: 0xe53935, accent: 0xffd600 },
};

// ─── 프로시저럴 창문 텍스처 ───
export function createWindowTexture(floors, cols = 4) {
  const canvas = document.createElement('canvas');
  const w = cols * 64;
  const h = floors * 64;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 건물 벽면
  ctx.fillStyle = '#d5ccc0';
  ctx.fillRect(0, 0, w, h);

  // 창문 그리드
  for (let row = 0; row < floors; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * 64 + 10;
      const y = row * 64 + 15;
      // 창문 프레임
      ctx.fillStyle = '#888888';
      ctx.fillRect(x, y, 44, 34);
      // 창문 유리
      const lit = Math.random() > 0.5;
      ctx.fillStyle = lit ? '#ffcc66' : '#557799';
      ctx.fillRect(x + 2, y + 2, 40, 30);
      // 십자 프레임
      ctx.fillStyle = '#aaaaaa';
      ctx.fillRect(x + 20, y, 4, 34);
      ctx.fillRect(x, y + 15, 44, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ─── 도로 텍스처 ───
export function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(0, 0, 256, 256);

  // 아스팔트 노이즈
  for (let i = 0; i < 800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = Math.floor(40 + Math.random() * 30);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 20);
  return tex;
}

// ─── 인도 텍스처 ───
export function createSidewalkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#bbbbaa';
  ctx.fillRect(0, 0, 128, 128);

  // 보도블록 패턴
  ctx.strokeStyle = '#999988';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 32, 0);
    ctx.lineTo(i * 32, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * 32);
    ctx.lineTo(128, i * 32);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

// ─── 역 출구 번호 텍스처 ───
export function createExitSignTexture(num) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // 초록 배경 원
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.arc(64, 64, 55, 0, Math.PI * 2);
  ctx.fill();

  // 흰 테두리
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 번호
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 60px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── 2호선 로고 텍스처 ───
export function createLine2LogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px -apple-system, "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('서울대입구', 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── 현수막 텍스처 ───
export function createBannerTexture(text, bg = '#1565c0') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px -apple-system, "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── 지형 높이 맵 ───
export function getTerrainHeight(x, z) {
  // 관악산 방향 (남쪽, z가 음수) 경사
  let h = 0;
  if (z < -20) {
    h += (-z - 20) * 0.04; // 완만한 오르막
  }
  // 봉천동 방향 (서쪽+남쪽)
  if (x < -20 && z > 10) {
    h += ((-x - 20) + (z - 10)) * 0.02;
  }
  // 도로는 평평하게 유지
  if (Math.abs(x) < 10 || Math.abs(z) < 10) {
    h *= 0.1;
  }
  return h;
}
