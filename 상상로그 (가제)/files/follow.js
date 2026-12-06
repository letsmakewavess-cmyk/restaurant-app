/* 팔로우 중 / 팔로워 / 사용자 찾기 (시안: 샘플 사용자 + 브라우저 저장) */
const $f = (s) => document.querySelector(s);
const FTABS = ["following", "followers", "find"];
let fTabNow = "following";

function userCard(u) {
  const on = isFollowing(u.id), label = on ? "✓ 팔로우 중" : fTabNow === "followers" ? "맞팔로우" : "팔로우";
  return `<li class="fl-user">
    <span class="avatar big" aria-hidden="true">${esc(u.nick.slice(0, 1))}</span>
    <div class="fl-info">
      <h3>${esc(u.nick)} <span class="tag">${esc(u.title)}</span>${u.followsMe ? ' <span class="tag">나를 팔로우</span>' : ""}</h3>
      <p class="meta">기록 ${fmtN(u.records)}건 · 평균 별점 ★ ${u.avg.toFixed(2)}</p>
      <p class="chips">${u.tastes.map((t) => `<span class="tag">${esc(t)}</span>`).join(" ")}</p>
    </div>
    <button type="button" class="fl-btn" data-follow="${esc(u.id)}" aria-pressed="${on}">${label}</button>
  </li>`;
}
function fRender() {
  const q = $f("#fl-q").value.trim().toLowerCase();
  const rows = (fTabNow === "following" ? USERS.filter((u) => isFollowing(u.id))
    : fTabNow === "followers" ? followersList()
    : USERS.filter((u) => !q || `${u.nick} ${u.title} ${u.tastes.join(" ")}`.toLowerCase().includes(q)));
  $f("#fl-list").innerHTML = rows.map(userCard).join("");
  $f("#fl-count").textContent = `${rows.length} 명`; $f("#fl-count").hidden = !rows.length;
  const empty = $f("#fl-empty");
  empty.hidden = rows.length > 0;
  empty.innerHTML = fTabNow === "following"
    ? `<b>아직 팔로우한 사람이 없어요.</b><p>취향이 비슷한 사람을 찾아 팔로우하면 그 사람의 기록을 모아볼 수 있어요.</p><button type="button" class="btn" data-ftab="find">사용자 찾기</button>`
    : `<b>${fTabNow === "followers" ? "아직 팔로워가 없어요." : "조건에 맞는 사용자가 없어요."}</b>`;
  $f("#ft-following").textContent = `(${followingLoad().length})`; $f("#ft-followers").textContent = `(${followersList().length})`;
}
function fTab(name) {
  if (!FTABS.includes(name)) name = "following";
  fTabNow = name;
  document.querySelectorAll("[data-ftab]").forEach((b) => { if (b.closest(".pl-tabs")) b.setAttribute("aria-selected", b.dataset.ftab === name); });
  $f("#fl-find-bar").hidden = name !== "find";
  fRender();
  if (!window.__preview) history.replaceState(null, "", "#" + name);
}
$f("#follow-main").addEventListener("click", (e) => {
  const t = e.target.closest("[data-ftab]"); if (t) { fTab(t.dataset.ftab); return; }
  const b = e.target.closest("[data-follow]"); if (!b) return;
  followSet(b.dataset.follow, !isFollowing(b.dataset.follow));
  fRender();
});
$f("#fl-q").addEventListener("input", fRender);
if (document.body.dataset.page === "follow") fTab(location.hash.slice(1));
