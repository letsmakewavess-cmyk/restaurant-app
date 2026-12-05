/* 기록 남기기 (가게 상세 페이지 위에 뜨는 작성 창)
   ※ 서버가 없는 시안이라 기록과 초안은 이 브라우저의 localStorage에만 저장됩니다. */
const $c = (s) => document.querySelector(s);
const REC_KEY = "ssl:records";
const recDraftKey = (id) => `ssl:draft:${id}`;
const rec = { dialog: $c("#rec-dialog"), form: $c("#rec-form"), rating: $c("#rec-rating"), stars: $c("#rec-stars"), text: $c("#rec-text"), msg: $c("#rec-msg") };
let rcPhotos = [], rcSkipAutosave = false, rcDeleteTimer = null;

/* ---------- 저장소 ---------- */
function recLoad() { try { return JSON.parse(localStorage.getItem(REC_KEY) || "[]"); } catch (e) { return []; } }
function recStore(list) { try { localStorage.setItem(REC_KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
function draftGet(id) { try { return JSON.parse(localStorage.getItem(recDraftKey(id)) || "null"); } catch (e) { return null; } }
function draftSet(id, d) { try { d ? localStorage.setItem(recDraftKey(id), JSON.stringify(d)) : localStorage.removeItem(recDraftKey(id)); return true; } catch (e) { return false; } }

/* ---------- 폼 읽기 · 채우기 ---------- */
const todayStr = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const detailInputs = () => [...rec.form.querySelectorAll("[data-detail]")];
function readForm() {
  const details = {};
  detailInputs().forEach((i) => { if (i.value !== "") details[i.dataset.detail] = Number(i.value); });
  return {
    rating: rec.rating.value, details, price: $c("#rec-price").value, nonRegular: $c("#rec-nonregular").checked,
    category: $c("#rec-cat").value, headline: $c("#rec-headline").value.trim(), body: rec.text.value,
    visit: $c("#rec-visit").value, visibility: $c("#rec-vis").value, save: $c("#rec-save").checked, photos: [...rcPhotos],
  };
}
function fillForm(d) {
  rec.rating.value = d.rating ?? ""; paintStars();
  detailInputs().forEach((i) => { i.value = d.details?.[i.dataset.detail] ?? ""; });
  $c("#rec-price").value = d.price ?? ""; $c("#rec-nonregular").checked = !!d.nonRegular;
  $c("#rec-cat").value = d.category ?? ""; $c("#rec-headline").value = d.headline ?? ""; rec.text.value = d.body ?? "";
  $c("#rec-visit").value = d.visit || todayStr(); $c("#rec-vis").value = d.visibility || "public";
  $c("#rec-save").checked = d.save ?? true; rcPhotos = d.photos ? [...d.photos] : [];
  $c("#rec-count").textContent = rec.text.value.length; renderThumbs();
}
function isDirty() { const f = readForm(); return !!(f.rating || f.price || f.headline || f.body.trim() || f.photos.length || Object.keys(f.details).length); }

/* ---------- 별점 ---------- */
function paintStars() {
  const v = Math.min(5, Math.max(0, parseFloat(rec.rating.value) || 0));
  rec.stars.firstElementChild.style.width = (v / 5) * 100 + "%";
}
rec.rating.addEventListener("input", paintStars);
rec.stars.addEventListener("click", (e) => {
  const r = rec.stars.getBoundingClientRect();
  rec.rating.value = (Math.max(1, Math.ceil(((e.clientX - r.left) / r.width) * 10)) / 2).toFixed(1); // 별 위치 → 0.5 단위
  paintStars();
});
$c("#rec-rating-clear").addEventListener("click", () => { rec.rating.value = ""; paintStars(); });
$c("#rec-detail-toggle").addEventListener("click", (e) => {
  const open = $c("#rec-details").hidden;
  $c("#rec-details").hidden = !open; e.currentTarget.setAttribute("aria-expanded", open);
});
rec.text.addEventListener("input", () => { $c("#rec-count").textContent = rec.text.value.length; });

/* ---------- 사진 (브라우저에서 줄여서 보관) ---------- */
function shrink(file) {
  return new Promise((resolve) => {
    const img = new Image(), fr = new FileReader();
    fr.onload = () => {
      img.onload = () => {
        const s = Math.min(1, 720 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve("");
      img.src = fr.result;
    };
    fr.onerror = () => resolve("");
    fr.readAsDataURL(file);
  });
}
function renderThumbs() {
  $c("#rec-thumbs").innerHTML = rcPhotos.map((u, i) => `<li><img src="${esc(u)}" alt="첨부 사진 ${i + 1}"><button type="button" data-rm="${i}" aria-label="사진 ${i + 1} 삭제">✕</button></li>`).join("");
}
$c("#rec-files").addEventListener("change", async (e) => {
  for (const f of e.target.files) { if (rcPhotos.length >= 5) { rec.msg.textContent = "사진은 최대 5장까지 첨부할 수 있어요."; break; } const u = await shrink(f); if (u) rcPhotos.push(u); }
  e.target.value = ""; renderThumbs();
});
$c("#rec-thumbs").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) { rcPhotos.splice(Number(b.dataset.rm), 1); renderThumbs(); } });

/* ---------- 열기 · 닫기 ---------- */
function openRecord() {
  if (!pgPlace) return;
  const cat = $c("#rec-cat");
  if (!cat.options.length) cat.innerHTML = `<option value="">선택 안 함</option>` + GENRES.popular.map((g) => `<option>${esc(g)}</option>`).join("") + `<option>기타</option>`;
  $c("#rec-title").textContent = pgPlace.displayName?.text || "기록 남기기";
  const draft = draftGet(pgPlace.id);
  fillForm(draft || { category: pgCtx.genre || "", save: true });
  rec.msg.textContent = draft ? "저장해 둔 초안을 불러왔어요." : "";
  rcSkipAutosave = false;
  rec.dialog.showModal();
  rec.rating.focus();
}
function closeRecord() { rec.dialog.close(); }
$c("#pl-record").addEventListener("click", openRecord);
$c("#rec-close").addEventListener("click", closeRecord);
rec.dialog.addEventListener("click", (e) => { if (e.target === rec.dialog) closeRecord(); }); // 바깥 클릭
rec.dialog.addEventListener("close", () => {            // Esc·✕·바깥 클릭 모두 여기로: 작성 중이면 초안으로 보관
  if (!rcSkipAutosave && pgPlace && isDirty()) { draftSet(pgPlace.id, readForm()); $p("#pl-note").textContent = "작성 중이던 내용은 초안으로 보관했어요."; }
  rec.dialog.classList.remove("wide"); $c("#rec-expand").setAttribute("aria-pressed", "false"); $c("#rec-expand").textContent = "디스플레이 확대";
});
$c("#rec-expand").addEventListener("click", (e) => {
  const on = rec.dialog.classList.toggle("wide");
  e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "디스플레이 축소" : "디스플레이 확대";
});

/* ---------- 삭제(작성 취소) · 초안 · 게시 ---------- */
function twoStep(btn, idle, armed, action) {        // confirm() 없이 두 번 눌러야 실행
  if (btn.dataset.armed) { clearTimeout(rcDeleteTimer); delete btn.dataset.armed; btn.textContent = idle; action(); return; }
  btn.dataset.armed = "1"; btn.textContent = armed;
  rcDeleteTimer = setTimeout(() => { delete btn.dataset.armed; btn.textContent = idle; }, 3000);
}
$c("#rec-delete").addEventListener("click", (e) => twoStep(e.currentTarget, "삭제", "정말 삭제할까요?", () => {
  rcSkipAutosave = true; draftSet(pgPlace.id, null); fillForm({}); closeRecord();
}));
$c("#rec-draft").addEventListener("click", () => {
  const ok = draftSet(pgPlace.id, readForm());
  rec.msg.textContent = ok ? `초안을 저장했어요 (${new Date().toTimeString().slice(0, 5)})` : "저장 공간이 부족해서 초안을 저장하지 못했어요. 사진을 줄여 보세요.";
});
rec.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = readForm(), r = Number(f.rating);
  if (!(r >= 0.1 && r <= 5)) { rec.msg.textContent = "종합 별점을 0.1 ~ 5.0 사이로 입력해 주세요."; rec.rating.focus(); return; }
  if (f.body.trim().length < 10) { rec.msg.textContent = "리뷰 본문을 10자 이상 적어 주세요. 내 경험과 생각을 담아 주세요."; rec.text.focus(); return; }
  if (!f.visit || f.visit > todayStr()) { rec.msg.textContent = "방문일을 오늘 이전 날짜로 선택해 주세요."; $c("#rec-visit").focus(); return; }
  const record = { id: "r" + Date.now(), placeId: pgPlace.id, placeName: pgPlace.displayName?.text || "", ...f, rating: r, price: f.price === "" ? null : Number(f.price), createdAt: new Date().toISOString() };
  if (!recStore([record, ...recLoad()])) { rec.msg.textContent = "저장 공간이 부족해서 게시하지 못했어요. 사진을 줄이거나 지워 보세요."; return; }
  draftSet(pgPlace.id, null);
  if (f.save) flagSet("save", pgPlace.id, true);
  flagSet("visit", pgPlace.id, true); paintFlags();
  rcSkipAutosave = true; closeRecord(); fillForm({});
  $p("#pl-note").textContent = "기록을 게시했어요. (시안 단계라 이 브라우저에만 저장돼요)";
  renderMyRecords(); setTab("reviews");
});

/* ---------- 내 기록 목록 · 상상로그 점수 ---------- */
function renderMyRecords() {
  if (!pgPlace) return;
  const mine = recLoad().filter((r) => r.placeId === pgPlace.id);
  const avg = mine.length ? (mine.reduce((s, r) => s + r.rating, 0) / mine.length).toFixed(2) : "-.--";
  $p("#pl-own").textContent = avg; $p("#pl-own-n").textContent = mine.length;
  const total = mine.length + (pgPlace.reviews || []).length;
  $p("#pl-review-n").textContent = total ? `(${total})` : "";
  const L = { taste: "맛", value: "가성비", mood: "분위기", service: "서비스" };
  $p("#pl-my-records").innerHTML = mine.length ? `<ul class="pl-reviews pl-mine">${mine.map((r) => `<li>
      <b>★ ${r.rating.toFixed(1)}</b> · ${esc(r.visit)} 방문${r.price != null ? ` · 인당 ₩${fmtN(r.price)}` : ""}${r.category ? ` · ${esc(r.category)}` : ""}${r.nonRegular ? " · 통상 이용 외" : ""}${r.visibility === "private" ? " · 비공개" : ""}
      ${r.headline ? `<h3>${esc(r.headline)}</h3>` : ""}
      ${Object.keys(r.details || {}).length ? `<p class="meta">${Object.entries(r.details).map(([k, v]) => `${L[k]} ${v.toFixed(1)}`).join(" · ")}</p>` : ""}
      <p class="body">${esc(r.body)}</p>
      ${(r.photos || []).length ? `<div class="pl-photo-grid small">${r.photos.map((u) => `<img src="${esc(u)}" alt="">`).join("")}</div>` : ""}
      <button type="button" class="linklike" data-del="${esc(r.id)}">삭제</button></li>`).join("")}</ul>`
    : `<p class="pl-empty">아직 남긴 기록이 없어요. "기록 남기기"로 첫 기록을 남겨 보세요.</p>`;
}
$p("#pl-my-records").addEventListener("click", (e) => {
  const b = e.target.closest("[data-del]"); if (!b) return;
  twoStep(b, "삭제", "정말 삭제할까요?", () => { recStore(recLoad().filter((r) => r.id !== b.dataset.del)); renderMyRecords(); });
});
