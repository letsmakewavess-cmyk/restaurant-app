/* 검색 결과 페이지 (results.html?area=서울&sub=성수&genre=한식&q=라멘) */
const $r = (s) => document.querySelector(s);
const PRICE = {
  PRICE_LEVEL_FREE: '무료',
  PRICE_LEVEL_INEXPENSIVE: '₩',
  PRICE_LEVEL_MODERATE: '₩₩',
  PRICE_LEVEL_EXPENSIVE: '₩₩₩',
  PRICE_LEVEL_VERY_EXPENSIVE: '₩₩₩₩',
};
const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
const fmtN = (n) => Number(n).toLocaleString('ko-KR');
const regionBy = (k, v) => REGIONS.find((r) => r[k] === v);
const ui = {
  list: $r('#results-list'),
  status: $r('#results-status'),
  more: $r('#results-more'),
  title: $r('#title'),
  areaNow: $r('#area-now'),
  areaFly: $r('#area-flyout'),
  genreNow: $r('#genre-now'),
  genreFly: $r('#genre-flyout'),
  mapOpen: $r('#map-open'),
  mapClose: $r('#map-close'),
  mapPanel: $r('#map-panel'),
  mapMsg: $r('#map-msg'),
};
let cond = { area: '', sub: '', genre: '', q: '' },
  allPlaces = [],
  lastQuery = '',
  nextToken = '',
  seq = 0,
  areaView = null;

/* ---------- 결과 목록 ---------- */
function placeCard(p, n) {
  const photo = placePhotoUrl(p.photos?.[0]);
  const rating = p.rating
    ? `★ ${p.rating.toFixed(1)} (${fmtN(p.userRatingCount || 0)})`
    : '평점 없음';
  const meta = [p.primaryTypeDisplayName?.text, rating, PRICE[p.priceLevel]]
    .filter(Boolean)
    .map(esc)
    .join(' · ');
  return `<li class="place">
    ${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : `<div class="noimg">사진 없음</div>`}
    <div class="info">
      <h3><span class="no">${n}</span><a href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">${esc(p.displayName?.text)}</a></h3>
      <p class="addr">${esc(p.formattedAddress)}</p>
      <p class="meta">${meta}</p>
    </div>
    <a class="btn" href="#" data-record="${esc(p.id)}">기록 남기기</a>
  </li>`;
}

function refreshMap() {
  if (ui.mapPanel.hidden) return;
  ui.mapMsg.textContent = '';
  renderMap(allPlaces).catch((err) => {
    ui.mapMsg.textContent =
      err.message === 'NO_KEY'
        ? 'config.js에 Google API 키를 먼저 입력해 주세요.'
        : '지도를 불러오지 못했어요. 구글 클라우드에서 Maps JavaScript API 사용 설정과 키 제한(리퍼러)을 확인해 주세요.';
  });
}

async function loadResults(more) {
  const my = ++seq;
  if (!more) {
    ui.list.innerHTML = '';
    ui.more.hidden = true;
    allPlaces = [];
  }
  ui.status.textContent = `“${lastQuery}” 검색 중…`;
  try {
    const { places, nextPageToken } = await searchPlaces(
      lastQuery,
      more ? nextToken : '',
    );
    if (my !== seq) return;
    nextToken = nextPageToken;
    const start = allPlaces.length;
    allPlaces.push(...places);
    ui.list.insertAdjacentHTML(
      'beforeend',
      places.map((p, i) => placeCard(p, start + i + 1)).join(''),
    );
    const n = allPlaces.length;
    ui.status.textContent = n
      ? `“${lastQuery}” 검색 결과 ${n}곳`
      : `“${lastQuery}”에 해당하는 가게를 찾지 못했어요. 조건을 줄여 보세요.`;
    ui.more.hidden = !nextToken;
    refreshMap();
  } catch (err) {
    if (my !== seq) return;
    ui.status.textContent =
      err.message === 'NO_KEY'
        ? 'config.js에 Google API 키를 먼저 입력해 주세요.'
        : `검색 중 오류가 발생했어요: ${err.message}`;
  }
}

/* ---------- 조건 변경 → 새 결과 페이지 ---------- */
function goResults(patch) {
  const next = { ...cond, ...patch },
    p = new URLSearchParams();
  Object.entries(next).forEach(([k, v]) => v && p.set(k, v));
  navigateResults(p.toString());
}

/* ---------- 플라이아웃: 지역 / 장르 ---------- */
function closeFly() {
  ui.areaFly.hidden = ui.genreFly.hidden = true;
  ui.areaNow.setAttribute('aria-expanded', 'false');
  ui.genreNow.setAttribute('aria-expanded', 'false');
}
function renderAreaFly() {
  const r = regionBy('id', areaView);
  const crumb = `<a href="#" data-root>전국</a>${r ? ` › <a href="#" data-r="${r.id}">${r.name}</a>` : ''}`;
  const items = r
    ? [
        `<a href="#" data-area="${r.name}" data-sub="">${r.name} 전체</a>`,
        ...r.subs.map(
          (s) => `<a href="#" data-area="${r.name}" data-sub="${s}">${s}</a>`,
        ),
      ]
    : REGIONS.map(
        (x) =>
          `<a href="#" data-r="${x.id}">${x.name} <small>${fmtN(x.count)}곳</small></a>`,
      );
  ui.areaFly.innerHTML = `<h3>지역에서 검색</h3><p class="crumbs">${crumb}</p><div class="fly-list">${items.join('')}</div>`;
}
function renderGenreFly() {
  const chip = (g) => `<a href="#" data-genre="${g}">${g}</a>`;
  ui.genreFly.innerHTML = `<h3>장르에서 검색</h3>
    <div class="fly-group"><b>인기 장르</b><div class="fly-list chips"><a href="#" data-genre="">모두</a>${GENRES.popular.map(chip).join('')}</div></div>
    ${Object.entries(GENRES.groups)
      .map(
        ([k, v]) =>
          `<div class="fly-group"><b>${k}</b><div class="fly-list">${v.map(chip).join('')}</div></div>`,
      )
      .join('')}`;
}
function toggleFly(btn, fly, render, beforeOpen) {
  const open = fly.hidden;
  closeFly();
  if (!open) return;
  if (beforeOpen) beforeOpen();
  render();
  fly.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
}
ui.areaNow.addEventListener('click', () =>
  toggleFly(ui.areaNow, ui.areaFly, renderAreaFly, () => {
    areaView = regionBy('name', cond.area)?.id || null;
  }),
);
ui.genreNow.addEventListener('click', () =>
  toggleFly(ui.genreNow, ui.genreFly, renderGenreFly),
);
ui.areaFly.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  if (a.dataset.area !== undefined)
    goResults({ area: a.dataset.area, sub: a.dataset.sub || '' });
  else if (a.dataset.root !== undefined) {
    areaView = null;
    renderAreaFly();
  } else if (a.dataset.r) {
    areaView = a.dataset.r;
    renderAreaFly();
  }
});
ui.genreFly.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  goResults({ genre: a.dataset.genre || '' });
});
document.addEventListener('click', (e) => {
  if (e.target.isConnected && !e.target.closest('.fbox')) closeFly();
}); // 플라이아웃을 다시 그리면 target이 사라지므로 isConnected 확인
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeFly();
});

/* ---------- 지도 ---------- */
ui.mapOpen.addEventListener('click', () => {
  closeFly();
  ui.mapPanel.hidden = false;
  refreshMap();
  ui.mapPanel.scrollIntoView({ block: 'nearest' });
});
ui.mapClose.addEventListener('click', () => {
  ui.mapPanel.hidden = true;
});

/* ---------- 초기화 ---------- */
function showResults(params) {
  cond = {
    area: params.get('area') || '',
    sub: params.get('sub') || '',
    genre: params.get('genre') || '',
    q: params.get('q') || '',
  };
  ['area', 'sub', 'genre'].forEach((k) => {
    $r(`#r-${k}`).value = cond[k];
  });
  $r('#r-q').value = cond.q;
  ui.areaNow.firstChild.textContent =
    [cond.area, cond.sub].filter(Boolean).join(' › ') || '전국';
  ui.genreNow.firstChild.textContent = cond.genre || '모두';
  const name = [cond.area, cond.sub.replace(/·/g, ' '), cond.genre]
    .filter(Boolean)
    .join(' ');
  ui.title.textContent = name ? `${name} 가게` : '검색 결과';
  closeFly();
  lastQuery = buildQueryText(cond);
  if (!lastQuery) {
    ui.list.innerHTML = '';
    allPlaces = [];
    ui.more.hidden = true;
    ui.status.textContent =
      '검색 조건이 없어요. 왼쪽에서 지역이나 장르를 선택해 주세요.';
    return;
  }
  document.title = `${lastQuery} – 상상로그`;
  loadResults(false);
}

ui.more.addEventListener('click', () => loadResults(true));
ui.list.addEventListener('click', (e) => {
  if (e.target.closest('[data-record]')) e.preventDefault();
}); // TODO: 기록 작성 화면 연결
if (document.body.dataset.page === 'results')
  showResults(new URLSearchParams(location.search));
