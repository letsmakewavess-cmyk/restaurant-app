/* 내 기록 페이지: 간 가게 / 작성한 기록 / 초안 – 가게 검색(지역·장르·키워드·별점·금액)이 있는 왼쪽 필터 */
const $m = (s) => document.querySelector(s);
const MY_TABS = ["visited", "records", "drafts"];
const mySort = { visited: "recent", records: "new" };
let myTimer = null, myShown = [];
const myFly = makeFlyouts({ areaBtn: "#my-area-now", areaFly: "#my-area-fly", genreBtn: "#my-genre-now", genreFly: "#my-genre-fly", onChange: () => myRender() });

function myTwoStep(btn, idle, armed, action) {            // confirm() 없이 두 번 눌러야 실행
  if (btn.dataset.armed) { clearTimeout(myTimer); action(); return; }
  btn.dataset.armed = "1"; btn.textContent = armed;
  myTimer = setTimeout(() => { delete btn.dataset.armed; btn.textContent = idle; }, 3000);
}
const myExcerpt = (t, n) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
function myHref(s, extra) {
  const q = new URLSearchParams({ id: s.id });
  [["area", s.area === "기타" ? "" : s.area], ["sub", s.sub], ["genre", s.genre]].forEach(([k, v]) => v && q.set(k, v));
  return "place.html?" + q.toString() + (extra || "");
}

/* 간 가게 = 갔다 왔어요 + 기록을 남긴 가게. 가게 정보는 저장해 둔 스냅샷을 사용 */
function myStores() {
  const recs = recLoad(), map = new Map(), saved = savedLoad();
  visitedLoad().forEach((v) => map.set(v.id, { ...v }));
  recs.forEach((r) => {
    if (map.has(r.placeId)) return;
    const sv = saved.find((x) => x.id === r.placeId);
    map.set(r.placeId, sv ? { ...sv, visitedAt: r.visit } : { id: r.placeId, name: r.placeName || "가게", address: "", area: "기타", sub: "", genre: r.category || "", rating: 0, priceLevel: "", location: null, photoName: "", googleMapsUri: "", hours: null, visitedAt: r.visit });
  });
  return [...map.values()].map((s) => {
    const rs = recs.filter((r) => r.placeId === s.id), prices = rs.filter((r) => r.price != null).map((r) => r.price);
    return { s, n: rs.length, avg: rs.length ? rs.reduce((t, r) => t + r.rating, 0) / rs.length : null,
      avgPrice: prices.length ? prices.reduce((t, x) => t + x, 0) / prices.length : null,
      last: rs.map((r) => r.visit).sort().pop() || String(s.visitedAt || "").slice(0, 10) };
  });
}
const myOpts = () => ({ q: $m("#my-q").value.trim().toLowerCase(), min: $m("#my-min").value, pmin: $m("#my-pmin").value, pmax: $m("#my-pmax").value,
  vis: $m('#my-filter input[name="vis"]:checked').value });
const myPriceOk = (price, o) => (o.pmin === "" && o.pmax === "") || (price !== null && price !== undefined && !(o.pmin !== "" && price < Number(o.pmin)) && !(o.pmax !== "" && price > Number(o.pmax)));
const myGeoOk = (s) => matchArea(s, myFly.st.area, myFly.st.sub) && matchGenre(s, myFly.st.genre);

function storeRows() {
  const o = myOpts();
  const by = { recent: (a, b) => b.last.localeCompare(a.last), mine: (a, b) => (b.avg ?? -1) - (a.avg ?? -1), google: (a, b) => b.s.rating - a.s.rating, count: (a, b) => b.n - a.n };
  return myStores().filter((r) => {
    if (o.q && !`${r.s.name} ${r.s.address} ${r.s.genre}`.toLowerCase().includes(o.q)) return false;
    if (!myGeoOk(r.s)) return false;
    if (o.min && !(r.avg !== null && r.avg >= Number(o.min))) return false;
    return myPriceOk(r.avgPrice, o);
  }).sort(by[mySort.visited]);
}
function recordRows() {
  const o = myOpts(), snap = new Map(myStores().map((r) => [r.s.id, r.s]));
  const by = { new: (a, b) => b.createdAt.localeCompare(a.createdAt), rating: (a, b) => b.rating - a.rating };
  return recLoad().filter((r) => {
    const s = snap.get(r.placeId) || { area: "기타", sub: "", address: "", genre: r.category || "" };
    if (o.q && !`${r.placeName} ${s.address} ${r.headline} ${r.body}`.toLowerCase().includes(o.q)) return false;
    if (!myGeoOk({ ...s, genre: s.genre || r.category })) return false;
    if (o.vis && r.visibility !== o.vis) return false;
    if (o.min && r.rating < Number(o.min)) return false;
    return myPriceOk(r.price, o);
  }).sort(by[mySort.records]);
}

function storeCard(r, n) {
  const s = r.s, photo = s.photoName ? placePhotoUrl({ name: s.photoName }, 240) : "";
  const meta = [s.genre, s.rating ? `구글 ★ ${s.rating.toFixed(1)}` : "", PRICE[s.priceLevel]].filter(Boolean).map(esc).join(" · ");
  const mine = r.n ? `<b>내 별점 ★ ${r.avg.toFixed(1)}</b> (기록 ${r.n}건${r.avgPrice !== null ? ` · 인당 평균 ₩${fmtN(Math.round(r.avgPrice))}` : ""})` : "아직 기록 없음";
  return `<li class="place">
    ${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : `<div class="noimg">사진 없음</div>`}
    <div class="info">
      <h3><span class="no">${n}</span><a href="${esc(myHref(s))}">${esc(s.name)}</a>${savedHas(s.id) ? ' <span class="tag">저장됨</span>' : ""}</h3>
      <p class="addr">${esc(s.address)}</p>
      <p class="meta">${meta}</p>
      <p class="meta">${mine} · 최근 방문 ${esc(r.last || "-")}</p>
    </div>
    <div class="sv-actions"><a class="btn" href="${esc(myHref(s, "&write=1"))}">기록 남기기</a></div>
  </li>`;
}
function recordCard(r) {
  return `<li>
    <b>★ ${r.rating.toFixed(1)}</b> · <a href="${esc("place.html?id=" + encodeURIComponent(r.placeId))}">${esc(r.placeName || "가게")}</a>
    · ${esc(r.visit)} 방문${r.price != null ? ` · 인당 ₩${fmtN(r.price)}` : ""}${r.category ? ` · ${esc(r.category)}` : ""}
    <span class="tag">${r.visibility === "private" ? "비공개" : "공개"}</span>
    ${r.headline ? `<h3>${esc(r.headline)}</h3>` : ""}
    <p class="body">${esc(myExcerpt(r.body, 160))}</p>
    <button type="button" class="linklike" data-rdel="${esc(r.id)}">삭제</button></li>`;
}
function renderDrafts() {
  const rows = draftList();
  $m("#dr-count").textContent = `${rows.length} 건`; $m("#dr-count").hidden = !rows.length; $m("#dr-empty").hidden = rows.length > 0;
  $m("#dr-list").innerHTML = rows.map((d) => `<li>
      <b>${esc(d.placeName || "가게")}</b>${d.rating ? ` · ★ ${esc(d.rating)}` : ""} · 저장 ${esc((d.savedAt || "").slice(0, 16).replace("T", " "))}
      ${d.headline ? `<h3>${esc(d.headline)}</h3>` : ""}
      <p class="body">${esc(myExcerpt(d.body, 120) || "(본문 없음)")}</p>
      <a class="btn" href="${esc("place.html?id=" + encodeURIComponent(d.placeId) + "&write=1")}">이어 쓰기</a>
      <button type="button" class="linklike" data-ddel="${esc(d.placeId)}">삭제</button></li>`).join("");
}

function myCounts() {
  const rec = recLoad(), vis = myStores().length;
  $m("#mt-visited").textContent = `(${vis})`; $m("#mt-records").textContent = `(${rec.length})`; $m("#mt-drafts").textContent = `(${draftList().length})`;
  $m("#mt-following").textContent = `(${followingLoad().length})`; $m("#mt-followers").textContent = `(${followersList().length})`;
  $m("#my-nick").textContent = myNick();
  const avg = rec.length ? (rec.reduce((s, r) => s + r.rating, 0) / rec.length).toFixed(2) : "-.--";
  $m("#my-summary").innerHTML = `기록 ${rec.length}건 · 내 평균 별점 ★ ${avg} · 간 가게 ${vis}곳 · <a href="saved.html">저장 목록 ${savedLoad().length}곳</a>`;
}
function myRender() {
  const tab = $m("#my-main").dataset.tab;
  const conds = [$m("#my-q").value.trim() && `“${$m("#my-q").value.trim()}”`, myFly.st.area, myFly.st.sub, myFly.st.genre].filter(Boolean);
  $m("#my-cond").textContent = conds.length ? `검색 조건: ${conds.join(" › ")}` : "검색 조건이 지정되지 않았습니다.";
  if (tab === "visited") {
    const rows = storeRows(), total = myStores().length; myShown = rows;
    $m("#vs-list").innerHTML = rows.map((r, i) => storeCard(r, i + 1)).join("");
    $m("#vs-count").textContent = `${rows.length} 건 표시 / 전 ${total} 건`; $m("#vs-count").hidden = !total; $m("#vs-empty").hidden = total > 0;
    if (total && !rows.length) $m("#vs-list").innerHTML = `<li class="pl-empty">조건에 맞는 가게가 없어요. 조건을 바꿔 보세요.</li>`;
    myRefreshMap();
  } else if (tab === "records") {
    const rows = recordRows(), total = recLoad().length;
    $m("#rc-list").innerHTML = rows.map(recordCard).join("");
    $m("#rc-count").textContent = `${rows.length} 건 표시 / 전 ${total} 건`; $m("#rc-count").hidden = !total; $m("#rc-empty").hidden = total > 0;
    if (total && !rows.length) $m("#rc-list").innerHTML = `<li class="pl-empty">조건에 맞는 기록이 없어요. 조건을 바꿔 보세요.</li>`;
  } else renderDrafts();
  myCounts();
}
function myTab(name) {
  if (!MY_TABS.includes(name)) name = "visited";
  $m("#my-main").dataset.tab = name;
  document.querySelectorAll("[data-mtab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.mtab === name));
  MY_TABS.forEach((t) => { $m(`#pn-${t}`).hidden = t !== name; });
  $m("#my-qrow").hidden = name === "drafts"; $m("#my-cond").hidden = name === "drafts";
  myFly.close(); myRender();
  if (!window.__preview) history.replaceState(null, "", "#" + name);
}

/* 지도 (간 가게 탭) */
function myRefreshMap() {
  const panel = $m("#my-map-panel"); if (panel.hidden) return;
  $m("#my-map-msg").textContent = "";
  renderMap(myShown.map(({ s }) => ({ id: s.id, displayName: { text: s.name }, location: s.location, googleMapsUri: s.googleMapsUri })), "my-map").catch((err) => {
    $m("#my-map-msg").textContent = err.message === "NO_KEY" ? "config.js에 Google API 키를 먼저 입력해 주세요." : "지도를 불러오지 못했어요. Maps JavaScript API 사용 설정과 키 제한(리퍼러)을 확인해 주세요.";
  });
}
function myToggleMap() {
  myFly.close();
  const panel = $m("#my-map-panel"); panel.hidden = !panel.hidden;
  $m("#my-map-toggle").setAttribute("aria-expanded", !panel.hidden); $m("#my-map-toggle").textContent = panel.hidden ? "지도 표시" : "지도 닫기";
  myRefreshMap();
}
$m("#my-map-toggle").addEventListener("click", myToggleMap);
$m("#my-area-map").addEventListener("click", myToggleMap);

/* 이벤트 */
document.querySelector('[aria-label="내 기록 탭"]').addEventListener("click", (e) => { const b = e.target.closest("[data-mtab]"); if (b) myTab(b.dataset.mtab); });
$m("#my-filter").addEventListener("input", myRender);
$m("#my-filter").addEventListener("change", myRender);
$m("#my-filter").addEventListener("submit", (e) => e.preventDefault());
$m("#my-q").addEventListener("input", myRender);
$m("#my-reset").addEventListener("click", () => { $m("#my-filter").reset(); $m("#my-q").value = ""; myFly.reset(); myRender(); });
["visited", "records"].forEach((t) => $m(`#pn-${t} .sv-sort`).addEventListener("click", (e) => {
  const b = e.target.closest("[data-msort]"); if (!b) return;
  mySort[t] = b.dataset.msort;
  $m(`#pn-${t} .sv-sort`).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  myRender();
}));
$m("#rc-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rdel]"); if (!b) return;
  myTwoStep(b, "삭제", "정말 삭제할까요?", () => { recStore(recLoad().filter((r) => r.id !== b.dataset.rdel)); myRender(); });
});
$m("#dr-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ddel]"); if (!b) return;
  myTwoStep(b, "삭제", "정말 삭제할까요?", () => { draftSet(b.dataset.ddel, null); myRender(); });
});
if (document.body.dataset.page === "my") myTab(location.hash.slice(1));
