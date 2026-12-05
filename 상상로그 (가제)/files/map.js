/* Google Maps JavaScript API – 검색 결과를 지도에 표시 */
let mapsPromise = null;
const gm = {}; // 컨테이너 id → { map, markers, info }

function loadMaps() {
  if (window.google && window.google.maps) return Promise.resolve();
  if (!mapsPromise) {
    mapsPromise = new Promise((resolve, reject) => {
      const key = placesKey();
      if (!key) return reject(new Error("NO_KEY"));
      window.__mapsReady = resolve;
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&callback=__mapsReady&language=ko&region=KR`;
      s.onerror = () => { mapsPromise = null; reject(new Error("MAPS_LOAD")); };
      document.head.appendChild(s);
    });
  }
  return mapsPromise;
}

/** places 배열(location 포함)을 번호 마커로 표시하고 화면을 맞춤 (boxId: 지도를 그릴 요소 id) */
async function renderMap(places, boxId = "map") {
  await loadMaps();
  let st = gm[boxId];
  if (!st) {
    st = gm[boxId] = {
      map: new google.maps.Map(document.getElementById(boxId), { center: { lat: 37.5665, lng: 126.978 }, zoom: 12, mapTypeControl: false, streetViewControl: false }),
      markers: [], info: new google.maps.InfoWindow(),
    };
  }
  st.markers.forEach((mk) => mk.setMap(null));
  st.markers = [];
  const bounds = new google.maps.LatLngBounds();
  places.forEach((p, i) => {
    if (!p.location) return;
    const pos = { lat: p.location.latitude, lng: p.location.longitude };
    const mk = new google.maps.Marker({ position: pos, map: st.map, label: String(i + 1), title: p.displayName?.text });
    mk.addListener("click", () => {
      const div = document.createElement("div");
      const b = document.createElement("b"); b.textContent = `${i + 1}. ${p.displayName?.text || ""}`;
      const a = document.createElement("a"); a.href = "place.html?id=" + encodeURIComponent(p.id); a.textContent = "상세 보기";
      div.append(b, document.createElement("br"), a);
      st.info.setContent(div); st.info.open(st.map, mk);
    });
    st.markers.push(mk); bounds.extend(pos);
  });
  if (st.markers.length) { st.map.fitBounds(bounds, 48); if (st.markers.length === 1) st.map.setZoom(16); }
  google.maps.event.trigger(st.map, "resize");
}
