(function() {
  var initialLatLng = [47.9220, 106.9195];
  var initialZoom = 16;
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

  function drawStart(latlng, label) {
    startLayer.clearLayers();
    L.circleMarker(latlng, {
      radius: 8,
      color: '#d83434',
      fillColor: '#e84f4f',
      fillOpacity: 0.9,
      weight: 2
    }).addTo(startLayer).bindPopup(label || 'Эхлэх цэг').openPopup();
  }

  function renderFromApi(latlng) {
    drawStart(latlng, 'Сонгосон цэг');
    boundsLayer.clearLayers();
    stopsLayer.clearLayers();
    map.setView(latlng, 16);

    var url = `http://localhost:5000/nearest?lat=${latlng[0]}&lon=${latlng[1]}`;
    fetch(url)
      .then(function(res) { return res.json(); })
      .then(function(data) {
        if (data.bbox) {
          var rect = L.rectangle([[data.bbox.south, data.bbox.west], [data.bbox.north, data.bbox.east]], {
            color: '#2b9ed4',
            weight: 1,
            fillOpacity: 0.05
          }).addTo(boundsLayer);
          map.fitBounds(rect.getBounds().pad(0.05));
        } else {
          map.setView(latlng, 16);
        }

        if (!data.stops || !data.stops.length) {
          return;
        }

        data.stops.forEach(function(stop) {
          L.marker([stop.lat, stop.lon], { title: stop.name || 'Bus stop' })
            .addTo(stopsLayer);
        });

        if (data.nearest) {
          L.circleMarker([data.nearest.lat, data.nearest.lon], {
            radius: 10,
            color: '#1f78b4',
            fillColor: '#1f78b4',
            fillOpacity: 0.7,
            weight: 2
          }).addTo(stopsLayer).bindPopup('Хамгийн ойр автобусны буудал').openPopup();
        }
      })
      .catch(function(err) {
        console.error('API алдаа', err);
      });
  }

  document.addEventListener('DOMContentLoaded', function() {
    map = initMap();
    startLayer = L.layerGroup().addTo(map);
    boundsLayer = L.layerGroup().addTo(map);
    stopsLayer = L.layerGroup().addTo(map);

    map.on('click', function(e) {
      renderFromApi([e.latlng.lat, e.latlng.lng]);
    });

    renderFromApi(initialLatLng);
  });
})();
