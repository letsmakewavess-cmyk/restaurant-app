/* 저장 목록 페이지 – 저장한 가게를 분류·정렬해서 보여줌 (데이터: store.js) */
const $s = (s) => document.querySelector(s);
const sv = { list: $s("#sv-list"), empty: $s("#sv-empty"), count: $s("#sv-count"), summary: $s("#sv-summary"), area: $s("#sv-area"), genre: $s("#sv-genre"),
  min: $s("#sv-min"), q: $s("#sv-q"), mapPanel: $s("#sv-map-panel"), mapToggle: $s("#sv-map-toggle"), mapMsg: $s("#sv-map-msg") };
let svSort = "saved", svShown = [], svTimer = null;

/* 가게별 내 기록 요약 (평균 별점, 기록 수) */
function svStats(id) {
  const mine = recLoad().filter((r) => r.placeId === id);
  return { n: mine.length, avg: mine.length ? mine.reduce((s, r) => s + r.rating, 0) / mine.length : null };
}
const svVisited = (id, st) => st.n > 0 || flagGet("visit", id);

/* 필터 + 정렬 */
function svApply(all) {
  const form = $s("#sv-filter");
  const q = sv.q.value.trim().toLowerCase(), visit = form.querySelector('input[name="visit"]:checked').value, min = sv.min.value;
  const prices = [...form.querySelectorAll('input[name="price"]:checked')].map((c) => c.value);
  const rows = all.map((s) => ({ s, st: svStats(s.id) })).filter(({ s, st }) => {
    if (q && !`${s.name} ${s.address} ${s.area} ${s.sub} ${s.genre}`.toLowerCase().includes(q)) return false;
    if (sv.area.value && s.area !== sv.area.value) return false;
    if (sv.genre.value && s.genre !== sv.genre.value) return false;
    const v = svVisited(s.id, st);
    if (visit === "yes" && !v) return false;
    if (visit === "no" && v) return false;
    if (min === "none" && st.n) return false;
    if (min && min !== "none" && !(st.avg !== null && st.avg >= Number(min))) return false;
    if (prices.length && !prices.includes(s.priceLevel)) return false;
    return true;
  });
  const by = { saved: (a, b) => b.s.savedAt.localeCompare(a.s.savedAt), mine: (a, b) => (b.st.avg ?? -1) - (a.st.avg ?? -1),
               google: (a, b) => b.s.rating - a.s.rating, name: (a, b) => a.s.name.localeCompare(b.s.name, "ko") };
  return rows.sort(by[svSort]);
}

/* 필터 옵션(지역·장르)은 실제로 저장된 값에서 만든다 */
function svFillOptions(all) {
  const fill = (sel, vals) => { const cur = sel.value; sel.length = 1; [...new Set(vals)].filter(Boolean).sort((a, b) => a.localeCompare(b, "ko")).forEach((v) => sel.add(new Option(v, v))); sel.value = [...sel.options].some((o) => o.value === cur) ? cur : ""; };
  fill(sv.area, all.map((s) => s.area)); fill(sv.genre, all.map((s) => s.genre));
}
function svHref(s) {
  const q = new URLSearchParams({ id: s.id });
  [["area", s.area === "기타" ? "" : s.area], ["sub", s.sub], ["genre", s.genre]].forEach(([k, v]) => v && q.set(k, v));
  return "place.html?" + q.toString();
}
function svCard(r, n) {
  const { s, st } = r, photo = s.photoName ? placePhotoUrl({ name: s.photoName }, 240) : "";
  const meta = [s.genre, s.rating ? `구글 ★ ${s.rating.toFixed(1)}` : "", PRICE[s.priceLevel]].filter(Boolean).map(esc).join(" · ");
  const mine = st.n ? `<b>내 별점 ★ ${st.avg.toFixed(1)}</b> (기록 ${st.n}건)` : "아직 기록 없음";
  return `<li class="place">
    ${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : `<div class="noimg">사진 없음</div>`}
    <div class="info">
      <h3><span class="no">${n}</span><a href="${esc(svHref(s))}">${esc(s.name)}</a>${svVisited(s.id, st) ? ' <span class="tag">갔다</span>' : ""}</h3>
      <p class="addr">${esc(s.address)}</p>
      <p class="meta">${meta}</p>
      <p class="meta">${mine} · 저장일 ${esc(s.savedAt.slice(0, 10))}</p>
    </div>
    <div class="sv-actions"><a class="btn" href="${esc(svHref(s))}">${st.n ? "상세 보기" : "기록 남기기"}</a>
      <button type="button" class="linklike" data-unsave="${esc(s.id)}">저장 해제</button></div>
  </li>`;
}

function svRender() {
  const all = savedLoad();
  svFillOptions(all);
  svShown = svApply(all);
  sv.list.innerHTML = svShown.map((r, i) => svCard(r, i + 1)).join("");
  sv.count.textContent = `${svShown.length} 건 표시 / 전 ${all.length} 건`;
  sv.empty.hidden = all.length > 0;
  sv.count.hidden = all.length === 0;
  const parts = [sv.q.value.trim() && `“${sv.q.value.trim()}”`, sv.area.value, sv.genre.value].filter(Boolean);
  sv.summary.textContent = parts.length ? `검색 조건: ${parts.join(" › ")}` : "검색 조건이 지정되지 않았습니다.";
  if (all.length && !svShown.length) sv.list.innerHTML = `<li class="pl-empty">조건에 맞는 저장 가게가 없어요. 조건을 바꿔 보세요.</li>`;
  svRefreshMap();
}

/* 지도 표시 */
function svRefreshMap() {
  if (sv.mapPanel.hidden) return;
  sv.mapMsg.textContent = "";
  const pts = svShown.map(({ s }) => ({ id: s.id, displayName: { text: s.name }, location: s.location, googleMapsUri: s.googleMapsUri }));
  renderMap(pts, "sv-map").catch((err) => {
    sv.mapMsg.textContent = err.message === "NO_KEY" ? "config.js에 Google API 키를 먼저 입력해 주세요." : "지도를 불러오지 못했어요. Maps JavaScript API 사용 설정과 키 제한(리퍼러)을 확인해 주세요.";
  });
}
sv.mapToggle.addEventListener("click", () => {
  sv.mapPanel.hidden = !sv.mapPanel.hidden;
  sv.mapToggle.setAttribute("aria-expanded", !sv.mapPanel.hidden); sv.mapToggle.textContent = sv.mapPanel.hidden ? "지도 표시" : "지도 닫기";
  svRefreshMap();
});

/* 이벤트 */
$s("#sv-filter").addEventListener("input", svRender);
$s("#sv-filter").addEventListener("change", svRender);
$s("#sv-filter").addEventListener("submit", (e) => e.preventDefault());
$s("#sv-reset").addEventListener("click", () => { $s("#sv-filter").reset(); svRender(); });
document.querySelector(".sv-sort").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sort]"); if (!b) return;
  svSort = b.dataset.sort;
  document.querySelectorAll(".sv-sort button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  svRender();
});
sv.list.addEventListener("click", (e) => {                 // 저장 해제: 두 번 눌러야 실행
  const b = e.target.closest("[data-unsave]"); if (!b) return;
  if (b.dataset.armed) { clearTimeout(svTimer); savedStore(savedLoad().filter((s) => s.id !== b.dataset.unsave)); svRender(); return; }
  b.dataset.armed = "1"; b.textContent = "정말 해제할까요?";
  svTimer = setTimeout(() => { delete b.dataset.armed; b.textContent = "저장 해제"; }, 3000);
});
if (document.body.dataset.page === "saved") svRender();
