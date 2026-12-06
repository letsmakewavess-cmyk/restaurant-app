/* 오른쪽 위 "내 정보" 메뉴: 마우스를 올리면(터치는 눌러서) 펼쳐짐 */
function umHtml() {
  const rec = recLoad().length, vis = visitedLoad().length, sav = savedLoad().length, dr = draftList().length, fing = followingLoad().length, fers = followersList().length;
  return `<div class="um-profile"><span class="avatar big" aria-hidden="true">👤</span>
      <div><b>${esc(myNick())}</b><small>팔로우 ${fing} · 팔로워 ${fers}</small></div></div>
    <p class="um-note">로그인은 준비 중이에요. 지금은 이 브라우저에만 저장돼요.</p>
    <ul>
      <li><span class="um-off">메시지 <small>준비 중</small></span></li>
      <li><span class="um-off">공지 <small>준비 중</small></span></li>
      <li><a href="my.html#visited">내 기록 <small>기록 ${rec} · 간 가게 ${vis}${dr ? ` · 초안 ${dr}` : ""}</small></a></li>
      <li><a href="saved.html">저장 목록 <small>${sav}</small></a></li>
      <li><a href="follow.html#following">팔로우 중 <small>${fing}</small></a></li>
      <li><a href="follow.html#followers">팔로워 <small>${fers}</small></a></li>
      <li><span class="um-off">설정 <small>준비 중</small></span></li>
    </ul>
    <button type="button" class="um-logout" id="um-logout">로그아웃</button>`;
}
(function () {
  const box = document.getElementById("usermenu");
  if (!box) return;
  box.innerHTML = `<button type="button" class="um-btn" aria-haspopup="true" aria-expanded="false" aria-label="내 정보 메뉴"><span class="avatar" aria-hidden="true">👤</span><span aria-hidden="true">▾</span></button><div class="um-panel" id="um-panel"></div>`;
  const btn = box.querySelector(".um-btn"), panel = box.querySelector(".um-panel");
  const fill = () => { panel.innerHTML = umHtml(); };
  const setOpen = (on) => { box.classList.toggle("open", on); btn.setAttribute("aria-expanded", on); };
  fill();
  box.addEventListener("mouseenter", fill);                                   // 올릴 때마다 최신 숫자로
  btn.addEventListener("click", () => { box.classList.remove("closed"); fill(); setOpen(!box.classList.contains("open")); });
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) { setOpen(false); box.classList.add("closed"); } }); // 링크를 누르면 마우스가 올려져 있어도 닫음
  box.addEventListener("mouseleave", () => box.classList.remove("closed"));
  document.addEventListener("click", (e) => { if (!box.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("open")) { setOpen(false); btn.focus(); } });
})();
