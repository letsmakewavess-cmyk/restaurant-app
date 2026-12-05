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
function savedSet(place, ctx, on) {
  const all = savedLoad(), old = all.find((s) => s.id === place.id), list = all.filter((s) => s.id !== place.id);
  if (on) {
    list.unshift({
      id: place.id, name: place.displayName?.text || "", address: place.formattedAddress || "",
      area: ctx.area || areaOf(place.formattedAddress), sub: ctx.sub || "",
      genre: ctx.genre || place.primaryTypeDisplayName?.text || "",
      rating: place.rating || 0, ratingCount: place.userRatingCount || 0, priceLevel: place.priceLevel || "",
      location: place.location || null, googleMapsUri: place.googleMapsUri || "", photoName: place.photos?.[0]?.name || "",
      savedAt: old?.savedAt || new Date().toISOString(),
    });
  }
  return savedStore(list);
}
