(function() {
  // Анхдагч төв (энэ нь Монгол Улсын Улаанбаатар орчим санамсаргүй координатууд)
  var initialLatLng = [47.92, 106.92];
  var initialZoom = 16;

  // Simple sample data: roads (polyline) болон buildings (polygon)
  var sampleRoads = [
    // зам 1 (polyline)
    [
      [47.9235, 106.9170],
      [47.9242, 106.9200],
      [47.9250, 106.9250]
    ],
    // зам 2
    [
      [47.9190, 106.9150],
      [47.9205, 106.9180],
      [47.9220, 106.9195]
    ]
  ];

  var sampleBuildings = [
    // барилга 1 (polygon)
    [
      [47.9210, 106.9210],
      [47.9218, 106.9222],
      [47.9212, 106.9231],
      [47.9205, 106.9220]
    ],
    // барилга 2
    [
      [47.9240, 106.9185],
      [47.9246, 106.9196],
      [47.9237, 106.9202],
      [47.9232, 106.9190]
    ]
  ];

  // Инициализаци: map
  var map = null; // will be set in DOMContentLoaded/init

  function initMap() {
    var m = L.map('map', {
      center: initialLatLng,
      zoom: initialZoom,
      zoomControl: true
    });

    // OSM tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(m);

    // өгөгдсөн цэгийн координат (зам 1-ийн дээд орой)
    const userPoint = [106.9195, 47.9220];
    // Overpass API query
    const query = `
      [out:json];
      node["highway"="bus_stop"](47.9190,106.9150,47.9250,106.9250);
      out;
    `;

    fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query
    })
    .then(res => res.json())
    .then(data => {
      const stops = data.elements.map(el => turf.point([el.lon, el.lat], el.tags));
      const fc = turf.featureCollection(stops);
      const nearest = turf.nearestPoint(turf.point(userPoint), fc);

      L.marker([nearest.geometry.coordinates[1], nearest.geometry.coordinates[0]])
        .addTo(m)
        .bindPopup("Хамгийн ойр автобусны буудал")
        .openPopup();
    });

    return m;
  }

  // Create layer groups from sample data
  function createSampleLayers() {
    var roadsLayer = L.layerGroup();
    sampleRoads.forEach(function(path) {
      L.polyline(path, { color: '#1f78b4', weight: 4 }).addTo(roadsLayer);
    });

    var buildingsLayer = L.layerGroup();
    sampleBuildings.forEach(function(poly) {
      L.polygon(poly, { color: '#b21f1f', fillColor: '#ff8f5a', fillOpacity: 0.5 }).addTo(buildingsLayer);
    });

    return {
      roadsLayer: roadsLayer,
      buildingsLayer: buildingsLayer
    };
  }

  // ШУТИС-ийн байрнуудын ойролцоо координат (ойролцоо утга)
  var campusEntrances = {
    b1: { name: 'ШУТИС - Хичээлийн 1-р байр', coords: [47.9212, 106.9178] },
    b2: { name: 'ШУТИС - Хичээлийн 2-р байр', coords: [47.9218, 106.9198] },
    b3: { name: 'ШУТИС - Хичээлийн 3-р байр', coords: [47.9205, 106.9186] },
    b4: { name: 'ШУТИС - Хичээлийн 4-р байр', coords: [47.9196, 106.9174] },
    b5: { name: 'ШУТИС - Хичээлийн 5-р байр', coords: [47.9198, 106.9202] },
    b6: { name: 'ШУТИС - Хичээлийн 6-р байр', coords: [47.9226, 106.9208] }
  };

  // Main: hookup events
  document.addEventListener('DOMContentLoaded', function() {
    map = initMap();

    var loadBtn = document.getElementById('loadBtn');
    var layerSelect = document.getElementById('layerSelect');

    // Улаан эхлэх цэг ба хайх тэгш өнцөгтийг хадгалах давхарга
    var startLayer = L.layerGroup().addTo(map);
    var boundsLayer = L.layerGroup().addTo(map);
    var stopsLayer = L.layerGroup().addTo(map);

    function renderForSelection(key) {
      var item = campusEntrances[key];
      if (!item) { return; }

      var startLatLng = [item.coords[0], item.coords[1]];
      startLayer.clearLayers();
      boundsLayer.clearLayers();
      stopsLayer.clearLayers();

      // Улаан эхлэх цэг
      L.circleMarker(startLatLng, {
        radius: 8,
        color: '#d83434',
        fillColor: '#e84f4f',
        fillOpacity: 0.9,
        weight: 2
      }).addTo(startLayer).bindPopup(item.name).openPopup();

      // 1км buffer -> bbox
      var bbox = turf.bbox(turf.buffer(turf.point([item.coords[1], item.coords[0]]), 1, { units: 'kilometers' }));
      var south = bbox[1], west = bbox[0], north = bbox[3], east = bbox[2];

      // Хайх талбайг зураг дээр тэгш өнцөгтөөр харуулна
      var rect = L.rectangle([[south, west], [north, east]], {
        color: '#2b9ed4',
        weight: 1,
        fillOpacity: 0.05
      }).addTo(boundsLayer);

      // Төвлөрүүлэх
      map.setView(startLatLng, 16);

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
        // Хамгийн ойр буудлыг олох
        var stops = data.elements.map(function(el) { return turf.point([el.lon, el.lat], el.tags); });
        var fc = turf.featureCollection(stops);
        var nearest = turf.nearestPoint(turf.point([item.coords[1], item.coords[0]]), fc);

        data.elements.forEach(function(el) {
          var marker = L.marker([el.lat, el.lon], { title: el.tags && el.tags.name ? el.tags.name : 'Bus stop' });
          marker.addTo(stopsLayer);
        });

        // Хамгийн ойрыг онцгойлох (өөр icon ашиглалгүй popup)
        L.circleMarker([nearest.geometry.coordinates[1], nearest.geometry.coordinates[0]], {
          radius: 10,
          color: '#1f78b4',
          fillColor: '#1f78b4',
          fillOpacity: 0.7,
          weight: 2
        }).addTo(stopsLayer).bindPopup('Хамгийн ойр автобусны буудал').openPopup();

        // Зурагт талбайг бага зэрэг багтаах
        map.fitBounds(rect.getBounds().pad(0.05));
      });
    }

    function handleSelect() {
      renderForSelection(layerSelect.value);
    }

    loadBtn.addEventListener('click', handleSelect);
    layerSelect.addEventListener('change', handleSelect);

    // Анхдагч сонголт
    handleSelect();
  });
})();
