/* Google Places API (New) – Text Search 호출 */
const PLACES_URL = "https://places.googleapis.com/v1/places:searchText";
const PLACES_FIELDS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.rating",
  "places.userRatingCount", "places.priceLevel", "places.googleMapsUri",
  "places.primaryTypeDisplayName", "places.photos", "places.location", "nextPageToken",
].join(",");

function placesKey() {
  const k = window.APP_CONFIG && window.APP_CONFIG.GOOGLE_API_KEY;
  return k && k !== "YOUR_GOOGLE_API_KEY" ? k : "";
}

/** textQuery로 가게 검색. pageToken이 있으면 다음 페이지. */
async function searchPlaces(textQuery, pageToken) {
  const key = placesKey();
  if (!key) throw new Error("NO_KEY");
  const body = { textQuery, languageCode: "ko", regionCode: "KR", pageSize: 20 };
  if (pageToken) body.pageToken = pageToken;

  const res = await fetch(PLACES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": PLACES_FIELDS,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `요청 실패 (${res.status})`);
  return { places: data.places || [], nextPageToken: data.nextPageToken || "" };
}

function placePhotoUrl(photo, width = 240) {
  return photo ? `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=${width}&key=${placesKey()}` : "";
}

/** 검색 조건 → 구글에 보낼 검색어 */
function buildQueryText({ area = "", sub = "", genre = "", q = "" }) {
  const parts = [area, sub.replace(/·/g, " "), genre.replace(/·/g, " "), q].filter(Boolean);
  if (!parts.length) return "";
  return parts.join(" ") + (genre || q ? "" : " 맛집");
}

/** 결과 페이지로 이동 (query는 "area=서울&sub=..." 형태) */
function navigateResults(query) { location.href = "results.html?" + query; }
