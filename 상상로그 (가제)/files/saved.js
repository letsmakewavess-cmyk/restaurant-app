/* 저장 목록 페이지 – 저장한 가게 중에서 검색·분류 (데이터: store.js). 검색 페이지와 같은 왼쪽 필터 */
const $s = (s) => document.querySelector(s);
const sv = { list: $s("#sv-list"), empty: $s("#sv-empty"), count: $s("#sv-count"), summary: $s("#sv-summary"), q: $s("#sv-q"),
  form: $s("#sv-filter"), mapPanel: $s("#sv-map-panel"), mapMsg: $s("#sv-map-msg"), mapToggle: $s("#sv-map-toggle") };
let svSort = "saved", svShown = [], svTimer = null;
const svFly = makeFlyouts({ areaBtn: "#sv-area-now", areaFly: "#sv-area-fly", genreBtn: "#sv-genre-now", genreFly: "#sv-genre-fly", onChange: () => svRender() });

/* 가게별 내 기록 요약 (평균 별점, 기록 수) */
function svStats(id) {
  const mine = recLoad().filter((r) => r.placeId === id);
  return { n: mine.length, avg: mine.length ? mine.reduce((s, r) => s + r.rating, 0) / mine.length : null };
}
const svVisited = (id, st) => st.n > 0 || visitedHas(id);
const svVal = (sel) => sv.form.querySelector(sel);

function svApply(all) {
  const q = sv.q.value.trim().toLowerCase(), visit = svVal('input[name="visit"]:checked').value, min = $s("#sv-min").value;
  const open = svVal('input[name="open"]:checked').value, day = $s("#sv-day").value, time = $s("#sv-time").value;
  const prices = [...sv.form.querySelectorAll('input[name="price"]:checked')].map((c) => c.value);
  const rows = all.map((s) => ({ s, st: svStats(s.id) })).filter(({ s, st }) => {
    if (q && !`${s.name} ${s.address} ${s.area} ${s.sub} ${s.genre}`.toLowerCase().includes(q)) return false;
    if (!matchArea(s, svFly.st.area, svFly.st.sub) || !matchGenre(s, svFly.st.genre)) return false;
    const v = svVisited(s.id, st);
    if (visit === "yes" && !v) return false;
    if (visit === "no" && v) return false;
    if (min === "none" && st.n) return false;
    if (min && min !== "none" && !(st.avg !== null && st.avg >= Number(min))) return false;
    if (prices.length && !prices.includes(s.priceLevel)) return false;
    return openMatch(s, open, day, time);
  });
  const by = { saved: (a, b) => b.s.savedAt.localeCompare(a.s.savedAt), mine: (a, b) => (b.st.avg ?? -1) - (a.st.avg ?? -1),
               google: (a, b) => b.s.rating - a.s.rating, name: (a, b) => a.s.name.localeCompare(b.s.name, "ko") };
  return rows.sort(by[svSort]);
}
function svHref(s) {
  const q = new URLSearchParams({ id: s.id });
  [["area", s.area === "기타" ? "" : s.area], ["sub", s.sub], ["genre", s.genre]].forEach(([k, v]) => v && q.set(k, v));
  return "place.html?" + q.toString();
}
function svHoursLine(s) {
  const d = s.hours?.weekdayDescriptions;
  return d && d.length ? `<p class="hours">${esc(d[(new Date().getDay() + 6) % 7])}</p>` : "";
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
      ${svHoursLine(s)}
    </div>
    <div class="sv-actions"><a class="btn" href="${esc(svHref(s))}">${st.n ? "상세 보기" : "기록 남기기"}</a>
      <button type="button" class="linklike" data-unsave="${esc(s.id)}">저장 해제</button></div>
  </li>`;
}

function svRender() {
  const all = savedLoad();
  svShown = svApply(all);
  sv.list.innerHTML = svShown.map((r, i) => svCard(r, i + 1)).join("");
  sv.count.textContent = `${svShown.length} 건 표시 / 전 ${all.length} 건`;
  sv.empty.hidden = all.length > 0; sv.count.hidden = all.length === 0;
  const open = svVal('input[name="open"]:checked').value;
  const parts = [sv.q.value.trim() && `“${sv.q.value.trim()}”`, svFly.st.area, svFly.st.sub, svFly.st.genre,
    open === "now" ? "지금 영업 중" : open === "at" ? `${["일","월","화","수","목","금","토"][$s("#sv-day").value]}요일 ${$s("#sv-time").value} 영업` : ""].filter(Boolean);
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
function svToggleMap() {
  svFly.close();
  sv.mapPanel.hidden = !sv.mapPanel.hidden;
  sv.mapToggle.setAttribute("aria-expanded", !sv.mapPanel.hidden); sv.mapToggle.textContent = sv.mapPanel.hidden ? "지도 표시" : "지도 닫기";
  svRefreshMap();
}
sv.mapToggle.addEventListener("click", svToggleMap);
$s("#sv-area-map").addEventListener("click", svToggleMap);

/* 이벤트 */
function svToggleAt() {
  const on = svVal('input[name="open"]:checked').value === "at";
  $s("#sv-at-row").classList.toggle("off", !on); $s("#sv-day").disabled = $s("#sv-time").disabled = !on;
}
sv.form.addEventListener("change", () => { svToggleAt(); svRender(); });
sv.form.addEventListener("input", svRender);
sv.form.addEventListener("submit", (e) => e.preventDefault());
sv.q.addEventListener("input", svRender);
$s("#sv-reset").addEventListener("click", () => { sv.form.reset(); sv.q.value = ""; svFly.reset(); svToggleAt(); svRender(); });
$s("#saved-main .sv-sort").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sort]"); if (!b) return;
  svSort = b.dataset.sort;
  document.querySelectorAll("#saved-main .sv-sort button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  svRender();
});
sv.list.addEventListener("click", (e) => {                 // 저장 해제: 두 번 눌러야 실행
  const b = e.target.closest("[data-unsave]"); if (!b) return;
  if (b.dataset.armed) { clearTimeout(svTimer); savedStore(savedLoad().filter((s) => s.id !== b.dataset.unsave)); svRender(); return; }
  b.dataset.armed = "1"; b.textContent = "정말 해제할까요?";
  svTimer = setTimeout(() => { delete b.dataset.armed; b.textContent = "저장 해제"; }, 3000);
});
if (document.body.dataset.page === "saved") svRender();
