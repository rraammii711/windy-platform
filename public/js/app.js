const map = new maplibregl.Map({
    container: 'map',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    center: [45, 15],
    zoom: 3.5,
    antialias: true
});

const ARCGIS_BASEMAPS = {
    dark: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    sat: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    shaded: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
    topo: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    terrain: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',
    ocean: 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}'
};

const LAYER_BASEMAP = {
    live: 'sat',
    clouds: 'sat',
    lightning: 'sat',
    wind: 'shaded',
    temp: 'topo',
    floods: 'topo',
    dust: 'terrain',
    waves: 'ocean',
    sst: 'ocean',
    pressure: 'ocean',
    rain: 'dark',
    rain_forecast: 'dark',
    rain_accum: 'dark'
};

let weatherMeta = null;
let windLayer = null;
let activeBasemapKey = null;

async function initWeather() {
    try {
        const resp = await fetch('weather-data/meta.json');
        if (!resp.ok) throw new Error('Meta not found');
        weatherMeta = await resp.json();
        windLayer = new WindLayer(map, 'weather-data/wind_temp_press.png', weatherMeta);
    } catch (err) {
        console.warn('Weather data not yet available:', err);
    }
    setupUI();
}

function setupUI() {
    document.querySelectorAll('.layer-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelector('.layer-item.active')?.classList.remove('active');
            item.classList.add('active');
            switchLayer(item.dataset.layer);
        });
    });
}

function setCustomBasemap(bmKey) {
    if (activeBasemapKey === bmKey) return;
    activeBasemapKey = bmKey;
    const beforeId = map.getLayer('nasa-layer') ? 'nasa-layer' : (map.getLayer('radar-layer') ? 'radar-layer' : undefined);
    if (map.getLayer('custom-basemap-layer')) map.removeLayer('custom-basemap-layer');
    if (map.getSource('custom-basemap')) map.removeSource('custom-basemap');

    map.addSource('custom-basemap', {
        type: 'raster',
        tiles: [ARCGIS_BASEMAPS[bmKey] || ARCGIS_BASEMAPS.dark],
        tileSize: 256,
        maxzoom: bmKey === 'sat' ? 18 : 14
    });
    map.addLayer({
        id: 'custom-basemap-layer',
        type: 'raster',
        source: 'custom-basemap',
        paint: { 'raster-opacity': bmKey === 'sat' ? 1.0 : 0.72 }
    }, beforeId);
}

function switchLayer(layerId) {
    const bmKey = LAYER_BASEMAP[layerId] || 'dark';
    setCustomBasemap(bmKey);

    if (layerId === 'live') {
        if (!map.getSource('nasa-gibs')) {
            map.addSource('nasa-gibs', {
                type: 'raster',
                tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg'],
                tileSize: 256,
                maxzoom: 9
            });
            const beforeId = map.getLayer('radar-layer') ? 'radar-layer' : undefined;
            map.addLayer({
                id: 'nasa-layer',
                type: 'raster',
                source: 'nasa-gibs',
                paint: { 'raster-opacity': 0.9 }
            }, beforeId);
        }
        map.setLayoutProperty('nasa-layer', 'visibility', 'visible');
    } else if (map.getLayer('nasa-layer')) {
        map.setLayoutProperty('nasa-layer', 'visibility', 'none');
    }

    if (map.getLayer('radar-layer')) {
        const showRadar = (layerId === 'rain' || layerId === 'live');
        map.setLayoutProperty('radar-layer', 'visibility', showRadar ? 'visible' : 'none');
    }

    if (windLayer) windLayer.setLayer(layerId);
}

async function showDataCard(lng, lat) {
    const card = document.getElementById('data-card');
    if (!card) return;
    card.style.display = 'block';

    try {
        const resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,surface_pressure&timezone=GMT`);
        const data = await resp.json();
        const curr = data.current;

        document.getElementById('val-temp').innerText = `${curr.temperature_2m}°م`;
        document.getElementById('val-wind').innerText = `${curr.wind_speed_10m} كم/س (${curr.wind_direction_10m}°)`;
        document.getElementById('val-press').innerText = `${curr.surface_pressure} هكتوباسكال`;
        document.getElementById('val-rain').innerText = `${curr.precipitation} ملم`;

        const geoResp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`);
        const geoData = await geoResp.json();
        document.getElementById('location-name').innerText = geoData.display_name?.split(',')[0] || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
    } catch (err) {
        console.error('Failed to fetch point data:', err);
    }
}

const timeline = document.getElementById('timeline');
const handle = document.getElementById('timeline-handle');
const progress = document.getElementById('timeline-progress');

if (timeline && handle && progress) {
    timeline.addEventListener('mousedown', (e) => {
        const move = (ev) => {
            const rect = timeline.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
            handle.style.left = `${x * 100}%`;
            progress.style.width = `${x * 100}%`;
        };
        move(e);
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', () => window.removeEventListener('mousemove', move), { once: true });
    });
}

async function loadRadar() {
    try {
        const resp = await fetch('https://api.rainviewer.com/public/weather-maps.json');
        const data = await resp.json();
        const latest = data?.radar?.past?.[data.radar.past.length - 1];
        if (!latest) return;

        if (map.getLayer('radar-layer')) map.removeLayer('radar-layer');
        if (map.getSource('radar')) map.removeSource('radar');

        map.addSource('radar', {
            type: 'raster',
            tiles: [`${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`],
            tileSize: 256
        });

        map.addLayer({
            id: 'radar-layer',
            type: 'raster',
            source: 'radar',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.68 }
        });
    } catch (err) {
        console.warn('RainViewer load skipped:', err);
    }
}

map.on('load', () => {
    initWeather();
    loadRadar();
    setInterval(loadRadar, 10 * 60 * 1000);
});

map.on('click', (e) => showDataCard(e.lngLat.lng, e.lngLat.lat));