/* Google Maps JavaScript API – 검색 결과를 지도에 표시 */
let mapsPromise = null, gmap = null, gmarkers = [], ginfo = null;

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

/** places 배열(location 포함)을 번호 마커로 표시하고 화면을 맞춤 */
async function renderMap(places) {
  await loadMaps();
  const box = document.getElementById("map");
  if (!gmap) {
    gmap = new google.maps.Map(box, { center: { lat: 37.5665, lng: 126.978 }, zoom: 12, mapTypeControl: false, streetViewControl: false });
    ginfo = new google.maps.InfoWindow();
  }
  gmarkers.forEach((m) => m.setMap(null));
  gmarkers = [];
  const bounds = new google.maps.LatLngBounds();
  places.forEach((p, i) => {
    if (!p.location) return;
    const pos = { lat: p.location.latitude, lng: p.location.longitude };
    const m = new google.maps.Marker({ position: pos, map: gmap, label: String(i + 1), title: p.displayName?.text });
    m.addListener("click", () => {
      const div = document.createElement("div");
      const b = document.createElement("b"); b.textContent = `${i + 1}. ${p.displayName?.text || ""}`;
      const a = document.createElement("a"); a.href = p.googleMapsUri; a.target = "_blank"; a.rel = "noopener"; a.textContent = "구글 지도에서 보기";
      div.append(b, document.createElement("br"), a);
      ginfo.setContent(div); ginfo.open(gmap, m);
    });
    gmarkers.push(m); bounds.extend(pos);
  });
  if (gmarkers.length) gmap.fitBounds(bounds, 48);
  google.maps.event.trigger(gmap, "resize");
}
