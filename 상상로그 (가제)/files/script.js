/* 상상로그 메인 – 지역 선택 / 검색 조건 연동 */


const $ = (s) => document.querySelector(s);
const fmt = (n) => n.toLocaleString("ko-KR");
const state = { region: null, sub: "", genre: "" };

const el = {
  tiles: $("#area-tiles"), def: $("#area-default"), detail: $("#area-detail"),
  form: $("#search-form"), fArea: $("#f-area"), fQ: $("#f-q"), fGenre: $("#f-genre"),
  picked: $("#picked"), pickedText: $("#picked-text"), result: $("#result"),
};
const byId = (id) => REGIONS.find((r) => r.id === id);

/* ---------- 렌더링 ---------- */
function renderStatic() {
  el.tiles.innerHTML = REGIONS.map((r) =>
    `<button type="button" data-region="${r.id}" aria-pressed="false">${r.name} <em>${fmt(r.count)}곳</em></button>`).join("");

  el.def.innerHTML = REGIONS.map((r) =>
    `<div><dt>${r.name}</dt><dd>${r.spots.slice(0, 8).map((s) =>
      `<a href="#" data-region="${r.id}" data-sub="${s}">${s}</a>`).join("")}</dd></div>`).join("");

  REGIONS.forEach((r) => el.fArea.add(new Option(r.name, r.name)));
}

function renderDetail(r) {
  const links = (list) => list.map((s) =>
    `<a href="#" data-region="${r.id}" data-sub="${s}">${s}</a>`).join("");
  el.detail.innerHTML = `
    <a class="back" href="#" data-act="back">‹ 시·도 목록으로 돌아가기</a>
    <div class="area-head"><h3>${r.name}</h3><span>${fmt(r.count)} 건</span></div>
    <nav class="spot-grid" aria-label="${r.name} 대표 지역">${links(r.spots)}</nav>
    <nav class="sub-list" aria-label="${r.name} 세부 지역">${links(r.subs)}</nav>`;
}

/* ---------- 상태 변경 ---------- */
function openRegion(id) {
  const r = byId(id);
  state.region = r || null;
  el.tiles.querySelectorAll("button").forEach((b) => {
    const on = !!r && b.dataset.region === r.id;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
  el.def.hidden = !!r;
  el.detail.hidden = !r;
  if (r) renderDetail(r);
  el.fArea.value = r ? r.name : "";
  updatePicked();
}

function updatePicked() {
  const parts = [];
  if (state.region) parts.push(state.region.name);
  if (state.sub) parts.push(state.sub);
  if (state.genre) parts.push(state.genre);
  el.picked.hidden = parts.length === 0;
  el.pickedText.textContent = parts.join(" › ");
}

function setGenre(g) {
  state.genre = g;
  if (g && ![...el.fGenre.options].some((o) => o.value === g)) el.fGenre.add(new Option(g, g));
  el.fGenre.value = g;
  updatePicked();
}

/* ---------- 이벤트 ---------- */
$("#area-app").addEventListener("click", (e) => {
  const t = e.target.closest("[data-region], [data-act]");
  if (!t) return;
  e.preventDefault();
  if (t.dataset.act === "back") { state.sub = ""; openRegion(null); return; }
  const same = state.region && state.region.id === t.dataset.region;
  if (t.matches("button") && same) { state.sub = ""; openRegion(null); return; } // 같은 타일 다시 누르면 닫기
  state.sub = t.dataset.sub || "";
  openRegion(t.dataset.region);
  if (state.sub) goToResults();
});

document.querySelectorAll("[data-genre]").forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); const g = a.dataset.genre === state.genre ? "" : a.dataset.genre; setGenre(g); if (g) goToResults(); }));

el.fArea.addEventListener("change", () => {
  state.sub = "";
  const r = REGIONS.find((x) => x.name === el.fArea.value);
  openRegion(r ? r.id : null);
});
el.fGenre.addEventListener("change", () => setGenre(el.fGenre.value));

$("#picked-clear").addEventListener("click", () => {
  state.sub = ""; state.genre = ""; el.fGenre.value = ""; el.result.textContent = ""; openRegion(null);
});

/* ---------- 검색 실행: 결과 페이지로 이동 ---------- */
function goToResults() {
  const p = new URLSearchParams();
  const vals = { area: state.region?.name, sub: state.sub, genre: state.genre, q: el.fQ.value.trim() };
  Object.entries(vals).forEach(([k, v]) => v && p.set(k, v));
  if (![...p.keys()].length) { el.result.textContent = "지역, 장르, 키워드 중 하나 이상을 입력해 주세요."; return; }
  el.result.textContent = "";
  navigateResults(p.toString());
}

el.form.addEventListener("submit", (e) => { e.preventDefault(); goToResults(); });

renderStatic();
openRegion(null);
