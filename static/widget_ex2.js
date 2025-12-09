(function() {
  // Анхдагч төв (УБ орчим)
  var initialLatLng = [47.9220, 106.9195];
  var initialZoom = 16;

  // Нийтлэг давхаргууд
  var map, startLayer, boundsLayer, stopsLayer;

  function initMap() {
    var m = L.map('map', {
      center: initialLatLng,
      zoom: initialZoom,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(m);

    return m;
  }

  // Сонгосон цэгээс 1 км × 1 км bbox тооцож буудлуудыг татан зурна
  function renderForPoint(latlng, label) {
    startLayer.clearLayers();
    boundsLayer.clearLayers();
    stopsLayer.clearLayers();

    // Эхлэх цэг - улаан marker
    L.circleMarker(latlng, {
      radius: 8,
      color: '#d83434',
      fillColor: '#e84f4f',
      fillOpacity: 0.9,
      weight: 2
    }).addTo(startLayer).bindPopup(label || 'Эхлэх цэг').openPopup();

    // 1 км buffer → bbox
    var bbox = turf.bbox(turf.buffer(turf.point([latlng[1], latlng[0]]), 1, { units: 'kilometers' }));
    var south = bbox[1], west = bbox[0], north = bbox[3], east = bbox[2];

    // Хайх талбайг тэгш өнцөгтөөр харуулах
    var rect = L.rectangle([[south, west], [north, east]], {
      color: '#2b9ed4',
      weight: 1,
      fillOpacity: 0.05
    }).addTo(boundsLayer);

    // Төвлөрүүлэх
    map.setView(latlng, 16);

    var query = `
      [out:json];
      node["highway"="bus_stop"](${south},${west},${north},${east});
      out;
    `;

    fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (!data.elements || !data.elements.length) {
        return;
      }

      var stops = data.elements.map(function(el) { return turf.point([el.lon, el.lat], el.tags); });
      var fc = turf.featureCollection(stops);
      var nearest = turf.nearestPoint(turf.point([latlng[1], latlng[0]]), fc);

      data.elements.forEach(function(el) {
        L.marker([el.lat, el.lon]).addTo(stopsLayer);
      });

      // Хамгийн ойрыг арай том дугуйгаар онцлоно
      L.circleMarker([nearest.geometry.coordinates[1], nearest.geometry.coordinates[0]], {
        radius: 10,
        color: '#1f78b4',
        fillColor: '#1f78b4',
        fillOpacity: 0.7,
        weight: 2
      }).addTo(stopsLayer).bindPopup('Хамгийн ойр автобусны буудал').openPopup();

      map.fitBounds(rect.getBounds().pad(0.05));
    });
  }

  document.addEventListener('DOMContentLoaded', function() {
    map = initMap();
    startLayer = L.layerGroup().addTo(map);
    boundsLayer = L.layerGroup().addTo(map);
    stopsLayer = L.layerGroup().addTo(map);

    // Газрын зураг дээр дарж эхлэх цэг сонгоно
    map.on('click', function(e) {
      renderForPoint([e.latlng.lat, e.latlng.lng], 'Сонгосон цэг');
    });

    // Анхны харагдац - анхдагч цэг
    renderForPoint(initialLatLng, 'Анхдагч цэг');
  });
})();
