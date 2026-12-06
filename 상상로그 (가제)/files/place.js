/* 가게 상세 페이지 (place.html?id=구글장소ID&area=서울&sub=성수&genre=한식) */
const $p = (s) => document.querySelector(s);
let pgPlace = null, pgCtx = {}, pgPhotoIdx = 0, pgAutoWrite = false;

/* 갔다 왔어요 / 저장 – store.js (브라우저 저장소, 이 컴퓨터에만 저장) */
function paintFlags() {
  [["visit", "#pl-visit", "갔다 왔어요", "✓ 다녀왔어요"], ["save", "#pl-save", "저장", "★ 저장됨"]].forEach(([k, sel, off, on]) => {
    const b = $p(sel), v = k === "save" ? savedHas(pgPlace.id) : visitedHas(pgPlace.id);
    b.setAttribute("aria-pressed", v); b.textContent = v ? on : off;
  });
}

/* ---------- 렌더링 ---------- */
function resultsQuery() {
  const q = new URLSearchParams();
  ["area", "sub", "genre"].forEach((k) => pgCtx[k] && q.set(k, pgCtx[k]));
  return q.toString();
}
function renderCrumbs(name) {
  const parts = [`<a href="index.html">상상로그</a>`];
  if (pgCtx.area) parts.push(`<a href="results.html?${new URLSearchParams({ area: pgCtx.area })}">${esc(pgCtx.area)}</a>`);
  if (pgCtx.sub) parts.push(`<a href="results.html?${new URLSearchParams({ area: pgCtx.area || "", sub: pgCtx.sub })}">${esc(pgCtx.sub)}</a>`);
  if (pgCtx.genre) parts.push(`<a href="results.html?${resultsQuery()}">${esc(pgCtx.genre)}</a>`);
  parts.push(`<b>${esc(name)}</b>`);
  const back = resultsQuery() ? `<a class="back" href="results.html?${resultsQuery()}">‹ 검색 결과로 돌아가기</a>` : `<a class="back" href="index.html">‹ 메인으로 돌아가기</a>`;
  $p("#pl-crumbs").innerHTML = back + `<p>${parts.join(" › ")}</p>`;
}
function budgetText(p) {
  const r = p.priceRange, money = (m) => m ? "₩" + fmtN(m.units || 0) : "";
  const range = r ? `${money(r.startPrice)}${r.endPrice ? "~" + money(r.endPrice) : "~"}` : "";
  const level = PRICE[p.priceLevel] || "";
  return [range, level && `(구글 가격 등급 ${level})`].filter(Boolean).join(" ") || "정보 없음";
}
function renderGallery() {
  const ph = pgPlace.photos || [], box = $p("#pl-gallery");
  if (!ph.length) { box.innerHTML = `<div class="noimg big">사진 없음</div>`; return; }
  const cur = ph[pgPhotoIdx], who = cur.authorAttributions?.[0]?.displayName;
  box.innerHTML = `<div class="pl-stage">
      <button type="button" data-step="-1" aria-label="이전 사진">‹</button>
      <img src="${esc(placePhotoUrl(cur, 900))}" alt="${esc(pgPlace.displayName?.text)} 사진 ${pgPhotoIdx + 1}">
      <button type="button" data-step="1" aria-label="다음 사진">›</button>
    </div>
    <p class="pl-credit">${pgPhotoIdx + 1} / ${ph.length}${who ? ` · 사진: ${esc(who)}` : ""}</p>
    <div class="pl-thumbs">${ph.slice(0, 8).map((x, i) => `<button type="button" data-thumb="${i}" aria-label="사진 ${i + 1}" aria-current="${i === pgPhotoIdx}"><img src="${esc(placePhotoUrl(x, 160))}" alt=""></button>`).join("")}</div>`;
}
function renderPlace(p) {
  pgPlace = p; pgPhotoIdx = 0;
  const name = p.displayName?.text || "이름 없음";
  document.title = `${name} – 상상로그`;
  renderCrumbs(name);
  $p("#pl-name").textContent = name;
  $p("#pl-g").textContent = p.rating ? `${p.rating.toFixed(1)} (${fmtN(p.userRatingCount || 0)})` : "평점 없음";
  $p("#pl-facts").innerHTML = `
    <dt>장르</dt><dd>${esc(p.primaryTypeDisplayName?.text || "정보 없음")}</dd>
    <dt>가격대</dt><dd>${esc(budgetText(p))}</dd>
    <dt>주소</dt><dd>${esc(p.formattedAddress || "정보 없음")}</dd>`;
  $p("#pl-photo-n").textContent = (p.photos || []).length ? `(${p.photos.length})` : "";
  $p("#pl-review-n").textContent = (p.reviews || []).length ? `(${p.reviews.length})` : "";
  $p("#pl-phone").innerHTML = p.nationalPhoneNumber ? `📞 <a href="tel:${esc(p.nationalPhoneNumber)}">${esc(p.nationalPhoneNumber)}</a>` : "전화번호 정보 없음";
  const today = (new Date().getDay() + 6) % 7; // 구글 영업시간 목록은 월요일부터
  const hours = p.regularOpeningHours?.weekdayDescriptions || [];
  $p("#pl-hours").innerHTML = hours.length ? hours.map((h, i) => `<li${i === today ? ' class="today"' : ""}>${esc(h)}</li>`).join("") : "<li>영업시간 정보 없음</li>";
  $p("#pl-links").innerHTML = [p.websiteUri && `<a href="${esc(p.websiteUri)}" target="_blank" rel="noopener">웹사이트</a>`,
    p.googleMapsUri && `<a href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">구글 지도에서 열기</a>`].filter(Boolean).join(" · ");
  $p("#pl-photo-grid").innerHTML = (p.photos || []).map((x, i) => `<img src="${esc(placePhotoUrl(x, 480))}" alt="${esc(name)} 사진 ${i + 1}" loading="lazy">`).join("") || `<p class="pl-empty">사진이 없어요.</p>`;
  $p("#pl-reviews").innerHTML = (p.reviews || []).map((r) => `<li>
      <b>${esc(r.authorAttribution?.displayName || "익명")}</b> · ★ ${esc(r.rating)} · ${esc(r.relativePublishTimeDescription || "")}
      <p>${esc((r.text?.text || "").slice(0, 300))}</p></li>`).join("") || `<li class="pl-empty">표시할 구글 리뷰가 없어요.</li>`;
  renderGallery(); paintFlags(); setTab("top");
  if (typeof renderMyRecords === "function") renderMyRecords(); // record.js
  if (pgAutoWrite) { pgAutoWrite = false; if (typeof openRecord === "function") openRecord(); } // 초안 이어 쓰기
  $p("#pl-status").hidden = true; $p("#pl-body").hidden = false;
}

/* ---------- 탭 · 갤러리 · 버튼 ---------- */
function setTab(name) {
  document.querySelectorAll(".pl-tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
  document.querySelectorAll(".pl-panel").forEach((s) => { s.hidden = s.id !== `tab-${name}`; });
  if (name === "map" && pgPlace) {
    $p("#pl-map-msg").textContent = "";
    renderMap([pgPlace], "pl-map").catch((err) => {
      $p("#pl-map-msg").textContent = err.message === "NO_KEY" ? "config.js에 Google API 키를 먼저 입력해 주세요."
        : "지도를 불러오지 못했어요. Maps JavaScript API 사용 설정과 키 제한(리퍼러)을 확인해 주세요.";
    });
  }
}
$p(".pl-tabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) setTab(b.dataset.tab); });
$p("#pl-gallery").addEventListener("click", (e) => {
  const n = (pgPlace?.photos || []).length, step = e.target.closest("[data-step]"), th = e.target.closest("[data-thumb]");
  if (step) pgPhotoIdx = (pgPhotoIdx + Number(step.dataset.step) + n) % n;
  else if (th) pgPhotoIdx = Number(th.dataset.thumb);
  else return;
  renderGallery();
});
$p("#pl-visit").addEventListener("click", () => {
  const on = !visitedHas(pgPlace.id);
  visitSet(pgPlace, pgCtx, on);
  if (on) { savedSet(pgPlace, pgCtx, true); $p("#pl-note").textContent = "간 가게에 추가하고, 저장 목록에도 담았어요."; } // 갔다왔어요 = 저장도 함께
  else $p("#pl-note").textContent = "간 가게에서 뺐어요. (저장 목록은 그대로예요)";
  paintFlags();
});
$p("#pl-save").addEventListener("click", () => {
  const on = !savedHas(pgPlace.id);
  if (!savedSet(pgPlace, pgCtx, on)) $p("#pl-note").textContent = "저장 공간이 부족해서 저장하지 못했어요.";
  else $p("#pl-note").textContent = on ? "저장 목록에 추가했어요." : "저장 목록에서 뺐어요.";
  paintFlags();
});

/* ---------- 초기화 ---------- */
async function showPlace(params) {
  pgCtx = { area: params.get("area") || "", sub: params.get("sub") || "", genre: params.get("genre") || "" };
  const id = params.get("id"), st = $p("#pl-status");
  pgAutoWrite = params.get("write") === "1";
  $p("#pl-body").hidden = true; st.hidden = false; $p("#pl-note").textContent = "";
  renderCrumbs("");
  if (!id) { st.textContent = "가게 정보를 찾을 수 없어요. 검색 결과에서 가게를 선택해 주세요."; return; }
  st.textContent = "불러오는 중…";
  try { renderPlace(await getPlace(id)); }
  catch (err) { st.textContent = err.message === "NO_KEY" ? "config.js에 Google API 키를 먼저 입력해 주세요." : `가게 정보를 불러오지 못했어요: ${err.message}`; }
}
if (document.body.dataset.page === "place") showPlace(new URLSearchParams(location.search));
