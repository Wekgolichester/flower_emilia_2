// ================================================================
//  인터랙티브 패럴랙스 — script.js
//
//  ── 수치 조정 가이드 ──────────────────────────────────────────
//  LERP_FACTOR     낮을수록(0.05) 묵직하게, 높을수록(0.2) 빠르게 추적
//  MODAL_Z_BASE    모달 z-index 시작값 (씬 레이어보다 높아야 함)
//  MEME_IMAGES     frog 모달 이미지 경로 배열
// ================================================================

'use strict';

// ── 설정 상수 ──────────────────────────────────────────────────
const LERP_FACTOR  = 0.1;
const SCENE_WIDTH  = 1920;
const SCENE_HEIGHT = 1080;
const MODAL_Z_BASE = 1000; // 모달 z-index 시작값

// ── DOM 참조 ───────────────────────────────────────────────────
const scaleWrapper    = document.getElementById('scaleWrapper');
const parallaxLayers  = document.querySelectorAll('.parallax-layer');
const interactiveImgs = document.querySelectorAll('.layer-img.interactive');

// ── 패럴랙스 상태 ─────────────────────────────────────────────
let targetX  = 0;
let targetY  = 0;
let currentX = 0;
let currentY = 0;

// ── 모달 상태 ─────────────────────────────────────────────────
let topZIndex = MODAL_Z_BASE;        // 현재 최상위 z-index (클릭마다 증가)
const openModals = new Set();        // 열려있는 모달 패널 집합

// ── 밈 이미지 (frog 모달) ─────────────────────────────────────
// TODO: 아래 URL을 실제 밈/gif 경로로 교체하세요
//       예: 'images/memes/meme1.gif', 'images/memes/meme2.png', ...
const MEME_IMAGES = [
  'images/logo%20images/Cool%20Text%20-%20hyunjin%20509264823493178.png',
  'images/logo%20images/Cool%20Text%20-%20hyunjin%20509264866556441.png',
  'images/logo%20images/Cool%20Text%20-%20hyunjin%20509265319829469.png',
  'images/logo%20images/cooltext509264772616388.gif',
  'images/logo%20images/cooltext509264786999289.png',
  'images/logo%20images/cooltext509264804421830.png',
  'images/logo%20images/cooltext509264841825294.png',
  'images/logo%20images/cooltext509264894765927.png',
  'images/logo%20images/cooltext509264916421862.gif',
  'images/logo%20images/cooltext509264939726165.png',
  'images/logo%20images/cooltext509264968389326.png',
  'images/logo%20images/cooltext509264997957936.gif',
  'images/logo%20images/cooltext509265030759919.png',
  'images/logo%20images/cooltext509265050177748.png',
  'images/logo%20images/cooltext509265117875402.png',
  'images/logo%20images/cooltext509265136274491.png',
  'images/logo%20images/cooltext509265345774494.png',
];
let memeIndex = 0;

// ── floating idle 파라미터 ────────────────────────────────────
//  각 값을 바꾸면 해당 오브젝트의 떠다니는 느낌이 달라짐
//  ampX/Y  : 진폭 (px) — 클수록 많이 움직임
//  periodX/Y : 한 사이클 시간 (초) — 클수록 느리게 출렁임
//  phaseX/Y  : 시작 위상 — 오브젝트끼리 동기화 방지
const FLOAT_PARAMS = {
  flower: {
    ampX: 8,  periodX: 4.5, phaseX: 0.0,
    ampY: 11, periodY: 3.8, phaseY: 1.2,
  },
  frog: {
    ampX: 7,  periodX: 5.2, phaseX: 2.1,
    ampY: 10, periodY: 4.0, phaseY: 0.5,
  },
  lipstick: {
    ampX: 10, periodX: 5.5, phaseX: 3.4,
    ampY: 13, periodY: 4.3, phaseY: 2.7,
  },
  earphone: {
    ampX: 16, periodX: 6.0, phaseX: 1.8,
    ampY: 22, periodY: 4.7, phaseY: 0.9,
  },
};

// ================================================================
//  뷰포트 스케일 조정
// ================================================================
function updateScale() {
  const scale = Math.min(
    window.innerWidth  / SCENE_WIDTH,
    window.innerHeight / SCENE_HEIGHT,
    1
  );
  scaleWrapper.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

// ================================================================
//  선형 보간 (Lerp)
// ================================================================
function lerp(current, target, factor) {
  return current + (target - current) * factor;
}

// ================================================================
//  패럴랙스 애니메이션 루프
// ================================================================
function updateParallax(timestamp) {
  const t = timestamp / 1000; // ms → 초

  currentX = lerp(currentX, targetX, LERP_FACTOR);
  currentY = lerp(currentY, targetY, LERP_FACTOR);

  parallaxLayers.forEach((layer) => {
    const speed = parseFloat(layer.dataset.speed);

    // 패럴랙스 오프셋
    const px = currentX * speed;
    const py = currentY * speed;

    // floating 오프셋 (FLOAT_PARAMS가 있는 레이어만 적용)
    // 계산식: amp * sin(2π * t / period + phase)
    const layerId = layer.id.replace('layer-', ''); // 예: 'layer-flower' → 'flower'
    const fp = FLOAT_PARAMS[layerId];
    const fx = fp ? fp.ampX * Math.sin(2 * Math.PI * t / fp.periodX + fp.phaseX) : 0;
    const fy = fp ? fp.ampY * Math.sin(2 * Math.PI * t / fp.periodY + fp.phaseY) : 0;

    layer.style.transform =
      `translate3d(${px + fx}px, ${py + fy}px, 0)`;
  });

  requestAnimationFrame(updateParallax);
}

// ================================================================
//  모달을 뷰포트 중앙으로 이동
//  data-modal 설정 후 offsetWidth/Height 접근 → 강제 reflow →
//  CSS [data-modal] 크기가 동기적으로 반영됨
// ================================================================
function centerModal(panel) {
  const panelW = panel.offsetWidth;
  const panelH = panel.offsetHeight;
  panel.style.left = `${Math.max(0, Math.round((window.innerWidth  - panelW) / 2))}px`;
  panel.style.top  = `${Math.max(0, Math.round((window.innerHeight - panelH) / 2))}px`;
}

// ================================================================
//  해당 패널을 최상위 z-index로 올림
//  패널 클릭(mousedown)마다 호출
// ================================================================
function bringToFront(panel) {
  topZIndex++;
  panel.style.zIndex = topZIndex;
}

// ================================================================
//  모달 패널 동적 생성 및 DOM 추가
//  호출마다 새 패널 요소를 만들어 body에 붙임 → 다중 모달 허용
// ================================================================
function openModal(target) {
  // ── 패널 골격 생성 ──────────────────────────────────────────
  const panel = document.createElement('div');
  panel.className  = 'modal-panel';
  panel.dataset.modal = target;

  // 트래픽 라이트 (닫기 버튼)
  const lights   = document.createElement('div');
  lights.className = 'traffic-lights';
  const closeBtn = document.createElement('button');
  closeBtn.className = 'traffic-btn close-btn';
  closeBtn.title     = '닫기';
  lights.appendChild(closeBtn);

  // 콘텐츠 영역
  const content      = document.createElement('div');
  content.className  = 'modal-content';
  const placeholder  = document.createElement('div');
  placeholder.className = 'modal-placeholder';
  content.appendChild(placeholder);

  panel.appendChild(lights);
  panel.appendChild(content);

  // ── 콘텐츠 삽입 ─────────────────────────────────────────────
  const builder = MODAL_BUILDERS[target];
  if (builder) placeholder.appendChild(builder());

  // ── body에 추가 + 위치/z-index 지정 ─────────────────────────
  document.body.appendChild(panel);
  openModals.add(panel);
  bringToFront(panel);
  centerModal(panel);  // offsetWidth/Height로 중앙 계산

  // ── 등장 애니메이션 (다음 프레임에 .active 추가) ─────────────
  // rAF를 한 프레임 지연해야 opacity 0 → 1 transition이 발동됨
  requestAnimationFrame(() => {
    requestAnimationFrame(() => panel.classList.add('active'));
  });

  // ── 이벤트 연결 ─────────────────────────────────────────────
  closeBtn.addEventListener('click', () => closeModal(panel));
  panel.addEventListener('mousedown', () => bringToFront(panel));
  setupModalDrag(panel, closeBtn);
}

// ================================================================
//  모달 닫기
//  .active 제거 → CSS transition 사라짐 → DOM에서 제거
// ================================================================
function closeModal(panel) {
  openModals.delete(panel);
  panel.classList.remove('active');

  // transition 종료 후 DOM 제거 + mousemove/mouseup 핸들러 해제
  setTimeout(() => {
    if (panel._dragCleanup) panel._dragCleanup();
    panel.remove();
  }, 280); // CSS transition 시간(250ms)보다 약간 길게
}

// ================================================================
//  ESC 키 → 가장 위에 있는 모달(최고 z-index) 닫기
// ================================================================
function closeTopmostModal() {
  if (openModals.size === 0) return;
  let topPanel = null;
  let maxZ = -Infinity;
  openModals.forEach((p) => {
    const z = parseInt(p.style.zIndex, 10) || 0;
    if (z > maxZ) { maxZ = z; topPanel = p; }
  });
  if (topPanel) closeModal(topPanel);
}

// ================================================================
//  모달별 드래그 설정
//  각 패널마다 독립적인 클로저로 drag 상태를 관리.
//  document에 추가한 mousemove/mouseup은 패널 제거 시 _dragCleanup()으로 해제.
// ================================================================
function setupModalDrag(panel, closeBtn) {
  let dragging = false;
  let offX = 0, offY = 0;

  function onMouseDown(e) {
    if (e.target === closeBtn) return;
    dragging = true;
    const rect = panel.getBoundingClientRect();
    offX = e.clientX - rect.left;
    offY = e.clientY - rect.top;
    panel.classList.add('dragging');
    e.preventDefault();
  }

  function onMouseMove(e) {
    if (!dragging) return;
    const left = Math.max(0, Math.min(e.clientX - offX, window.innerWidth  - panel.offsetWidth));
    const top  = Math.max(0, Math.min(e.clientY - offY, window.innerHeight - panel.offsetHeight));
    panel.style.left = `${left}px`;
    panel.style.top  = `${top}px`;
  }

  function onMouseUp() {
    if (!dragging) return;
    dragging = false;
    panel.classList.remove('dragging');
  }

  panel.addEventListener('mousedown', onMouseDown);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup',   onMouseUp);

  // 패널 제거 시 document 핸들러 정리
  panel._dragCleanup = () => {
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup',   onMouseUp);
  };
}

// ================================================================
//  ── 모달 콘텐츠 빌더 함수들 ──────────────────────────────────
// ================================================================

// ── earphone: Spotify 플레이리스트 ───────────────────────────
function buildEarphoneContent() {
  const SPOTIFY_URL =
    'https://open.spotify.com/embed/playlist/0b5FnRcU2hBfXtrUCqEpJo?utm_source=generator';

  const wrapper = document.createElement('div');
  wrapper.className = 'embed-container';
  wrapper.innerHTML = `
    <iframe
      src="${SPOTIFY_URL}"
      frameborder="0"
      allowfullscreen
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      style="border-radius:12px; width:100%; flex:1; min-height:0;">
    </iframe>`;
  return wrapper;
}

// ── flower: 로컬 Pinterest 이미지 그리드 ──────────────────────
// images/pinterest images/ 폴더의 파일을 직접 사용 (이미지 추가/삭제 시 배열 수정)
function buildFlowerContent() {
  const PINTEREST_URL = 'https://pin.it/3nAFrYpGi';

  // 폴더 경로에 공백이 있으므로 인코딩 (pinterest%20images)
  const BASE = 'images/pinterest%20images/';

  const IMAGES = [
    '043488e19772fc347a0212023129666a.jpg',
    '44384a09b01e375a3d79865061699d4f.jpg',
    '447b5440f94576beec83c577f9680fbe.jpg',
    '4b762855e9852185518dabe8024effd5.jpg',
    '8d59a05bbd1fe1d4acc46baaabdea0e9.jpg',
    'a5e7cb3581a8985ec256c9ae44e61943.jpg',
    'b888e230fe9f79e08b51a06a28401b69.jpg',
    'bc5a06f7951d1c869c9c7f0fed5e88fd.jpg',
    'bd136fa8b94064b0154593c38596fb10.jpg',
    'bda07bd6f665e14a5c0abfe1c636c718.jpg',
    'd3181df6-8c2f-42fc-8082-a16db13fbb2f.jpeg',
    'fa49f68504620791fa0e73d6b7f75a48.jpg',
  ];

  const wrapper = document.createElement('div');
  wrapper.className = 'embed-container flower-container';

  const grid = document.createElement('div');
  grid.className = 'mood-grid';

  // 매 호출마다 Fisher-Yates 셔플로 순서 무작위화
  for (let i = IMAGES.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [IMAGES[i], IMAGES[j]] = [IMAGES[j], IMAGES[i]];
  }

  IMAGES.forEach((filename, i) => {
    const img = document.createElement('img');
    img.src = BASE + filename;
    img.alt = `핀 ${i + 1}`;
    img.className = 'mood-grid-item';
    // 클릭 시 Pinterest 보드 열기
    img.style.cursor = 'pointer';
    img.addEventListener('click', () => window.open(PINTEREST_URL, '_blank'));
    grid.appendChild(img);
  });

  const link = document.createElement('a');
  link.href = PINTEREST_URL;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'pinterest-link-btn';
  link.textContent = '↗ Pinterest에서 더 보기';

  wrapper.appendChild(grid);
  wrapper.appendChild(link);
  return wrapper;
}

// ── frog: 밈/gif 이미지 순환 팝업 ────────────────────────────
function buildFrogContent() {
  const wrapper = document.createElement('div');
  wrapper.className = 'embed-container';

  const img = document.createElement('img');
  img.className = 'meme-img';
  img.src = MEME_IMAGES[memeIndex];
  img.alt = '밈';

  const container = document.createElement('div');
  container.className = 'meme-container';
  container.appendChild(img);
  wrapper.appendChild(container);

  container.addEventListener('click', () => showNextMeme(img));
  return wrapper;
}

/**
 * 다음 밈 이미지로 순환 표시
 * @param {HTMLImageElement} imgEl - 교체할 img 요소
 */
function showNextMeme(imgEl) {
  // 현재 이미지와 다른 인덱스를 랜덤 선택
  let next;
  do { next = Math.floor(Math.random() * MEME_IMAGES.length); }
  while (next === memeIndex && MEME_IMAGES.length > 1);
  memeIndex = next;
  imgEl.src = MEME_IMAGES[memeIndex];
}

// ── lipstick: Instagram 프로필 헤더 UI ───────────────────────
function buildLipstickContent() {
  // ── 여기서 프로필 정보를 교체하세요 ──────────────────────────
  // TODO: PROFILE_IMG → images/ 폴더에 프로필 사진 저장 후 파일명 교체
  //       예: 'images/profile.jpg'
  const PROFILE_IMG  = 'images/profile.jpg';
  const PROFILE_USER = '@golgol.website';
  const PROFILE_BIO  = '🌿';
  const PROFILE_URL  = 'https://www.instagram.com/golgol.website/';
  // ─────────────────────────────────────────────────────────────

  const wrapper = document.createElement('div');
  wrapper.className = 'embed-container ig-profile-container';
  wrapper.innerHTML = `
    <div class="ig-profile-card">

      <div class="ig-avatar-ring">
        <!-- TODO: 프로필 사진 경로 교체 → PROFILE_IMG 변수 수정 -->
        <img class="ig-avatar" src="${PROFILE_IMG}" alt="프로필 사진">
      </div>

      <p class="ig-username">${PROFILE_USER}</p>

      <p class="ig-bio">${PROFILE_BIO}</p>

      <a class="ig-open-btn"
         href="${PROFILE_URL}"
         target="_blank"
         rel="noopener noreferrer">
        Instagram에서 보기 ↗
      </a>

    </div>`;
  return wrapper;
}

// ── person: 포트폴리오 iframe ─────────────────────────────────
function buildPersonContent() {
  // TODO: 포트폴리오 사이트 URL로 교체하세요
  //       주의: X-Frame-Options: DENY/SAMEORIGIN 설정된 사이트는 iframe 불가
  const PORTFOLIO_URL = 'https://hyunjinemilia98.web.app';

  const wrapper = document.createElement('div');
  wrapper.className = 'embed-container';
  wrapper.innerHTML = `
    <!-- 포트폴리오 iframe: PORTFOLIO_URL을 실제 URL로 교체하세요 -->
    <iframe
      src="${PORTFOLIO_URL}"
      frameborder="0"
      allowfullscreen
      loading="lazy"
      style="border-radius:8px;">
    </iframe>`;
  return wrapper;
}

// ── 모달 빌더 맵 ──────────────────────────────────────────────
const MODAL_BUILDERS = {
  earphone: buildEarphoneContent,
  flower:   buildFlowerContent,
  frog:     buildFrogContent,
  lipstick: buildLipstickContent,
  person:   buildPersonContent,
};

// ================================================================
//  이벤트 바인딩
// ================================================================

// 패럴랙스 마우스 추적 (document 단일 핸들러)
document.addEventListener('mousemove', (e) => {
  targetX = e.clientX - window.innerWidth  / 2;
  targetY = e.clientY - window.innerHeight / 2;
});

// 오브젝트 클릭 → 모달 생성
interactiveImgs.forEach((img) => {
  img.addEventListener('click', (e) => {
    e.stopPropagation();
    if (img.dataset.modal) openModal(img.dataset.modal);
  });
});

// ESC → 최상위 모달 닫기
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeTopmostModal();
});

// 리사이즈 → 스케일 재계산
window.addEventListener('resize', updateScale);

// ================================================================
//  초기화
// ================================================================
updateScale();
requestAnimationFrame(updateParallax);
