/* 저장소 공용 모듈 (시안 단계: 브라우저 localStorage, 이 컴퓨터에서만 유지)
   나중에 서버/DB로 바꿀 때 이 파일의 함수들만 교체하면 됩니다. */
const SAVED_KEY = "ssl:saved", REC_KEY = "ssl:records";

/* 갔다 왔어요 같은 단순 표시 */
const flagKey = (kind, id) => `ssl:${kind}:${id}`;
function flagGet(kind, id) { try { return localStorage.getItem(flagKey(kind, id)) === "1"; } catch (e) { return false; } }
function flagSet(kind, id, on) { try { on ? localStorage.setItem(flagKey(kind, id), "1") : localStorage.removeItem(flagKey(kind, id)); } catch (e) { /* 저장소 사용 불가 */ } }

/* 내 기록 */
function recLoad() { try { return JSON.parse(localStorage.getItem(REC_KEY) || "[]"); } catch (e) { return []; } }
function recStore(list) { try { localStorage.setItem(REC_KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }

/* 저장 목록: 저장한 순간의 가게 정보(스냅샷)를 함께 보관해서 구글을 다시 부르지 않고도 목록을 그림 */
function savedLoad() { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); } catch (e) { return []; } }
function savedStore(list) { try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
const savedHas = (id) => savedLoad().some((s) => s.id === id);
function areaOf(address) {
  const r = (typeof REGIONS !== "undefined" ? REGIONS : []).find((x) => (address || "").includes(x.name));
  return r ? r.name : "기타";
}
/** 저장/방문 목록에 보관하는 가게 정보 (구글을 다시 부르지 않고 목록·필터를 그리기 위함) */
function snapshotOf(place, ctx = {}) {
  const h = place.regularOpeningHours;
  return {
    id: place.id, name: place.displayName?.text || "", address: place.formattedAddress || "",
    area: ctx.area || areaOf(place.formattedAddress), sub: ctx.sub || "",
    genre: ctx.genre || place.primaryTypeDisplayName?.text || "",
    rating: place.rating || 0, ratingCount: place.userRatingCount || 0, priceLevel: place.priceLevel || "",
    location: place.location || null, googleMapsUri: place.googleMapsUri || "", photoName: place.photos?.[0]?.name || "",
    hours: h ? { periods: h.periods || [], weekdayDescriptions: h.weekdayDescriptions || [] } : null,
  };
}
function savedSet(place, ctx, on) {
  const all = savedLoad(), old = all.find((s) => s.id === place.id), list = all.filter((s) => s.id !== place.id);
  if (on) list.unshift({ ...snapshotOf(place, ctx), savedAt: old?.savedAt || new Date().toISOString() });
  return savedStore(list);
}

/* 간 가게 (갔다 왔어요 / 기록을 남긴 가게) */
const VISIT_KEY = "ssl:visited";
function visitedLoad() { try { return JSON.parse(localStorage.getItem(VISIT_KEY) || "[]"); } catch (e) { return []; } }
const visitedHas = (id) => visitedLoad().some((v) => v.id === id);
function visitSet(place, ctx, on) {
  const all = visitedLoad(), old = all.find((v) => v.id === place.id), list = all.filter((v) => v.id !== place.id);
  if (on) list.unshift({ ...snapshotOf(place, ctx), visitedAt: old?.visitedAt || new Date().toISOString() });
  try { localStorage.setItem(VISIT_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
}

/* 지역·장르·영업시간 조건 맞는지 (저장 목록, 내 기록의 필터에서 공통 사용) */
function matchArea(s, area, sub) {
  if (!area) return true;
  if (s.area !== area) return false;
  return !sub || s.sub === sub || sub.split("·").some((t) => t && (s.address || "").includes(t));
}
function matchGenre(s, g) {
  if (!g) return true;
  const a = s.genre || "";
  return a === g || g.split("·").some((t) => t && a.includes(t)) || a.split("·").some((t) => t && g.includes(t));
}
function openMatch(s, mode, day, time) {
  if (!mode) return true;
  const per = s.hours?.periods;
  if (!per || !per.length) return false;
  const d = new Date();
  return isOpenAt({ regularOpeningHours: { periods: per } }, mode === "now" ? d.getDay() : Number(day), mode === "now" ? `${d.getHours()}:${d.getMinutes()}` : time);
}

/* 초안 (가게별 1개) */
const DRAFT_PREFIX = "ssl:draft:";
const recDraftKey = (id) => DRAFT_PREFIX + id;
function draftGet(id) { try { return JSON.parse(localStorage.getItem(recDraftKey(id)) || "null"); } catch (e) { return null; } }
function draftSet(id, d) { try { d ? localStorage.setItem(recDraftKey(id), JSON.stringify(d)) : localStorage.removeItem(recDraftKey(id)); return true; } catch (e) { return false; } }
function draftList() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DRAFT_PREFIX)) { const d = JSON.parse(localStorage.getItem(k) || "null"); if (d) out.push({ ...d, placeId: k.slice(DRAFT_PREFIX.length) }); }
    }
  } catch (e) { /* 저장소 사용 불가 */ }
  return out.sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
}

/* 팔로우 (사용자 id 목록). 팔로워는 시안에서는 USERS의 followsMe 값으로 대신함 */
const FOLLOW_KEY = "ssl:following", ME_KEY = "ssl:me";
function followingLoad() { try { return JSON.parse(localStorage.getItem(FOLLOW_KEY) || "[]"); } catch (e) { return []; } }
const isFollowing = (id) => followingLoad().includes(id);
function followSet(id, on) {
  const list = followingLoad().filter((x) => x !== id);
  if (on) list.unshift(id);
  try { localStorage.setItem(FOLLOW_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
}
const followersList = () => (typeof USERS !== "undefined" ? USERS.filter((u) => u.followsMe) : []);
function myNick() { try { return localStorage.getItem(ME_KEY) || "게스트"; } catch (e) { return "게스트"; } }
