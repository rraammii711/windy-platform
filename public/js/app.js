const map = new maplibregl.Map({
    container: 'map',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    center: [45, 15], 
    zoom: 4,
    antialias: true
});

const LAYER_CONFIG = {
    'wind': { basemap: 'dark-matter', icon: '💨' },
    'temp': { basemap: 'dark-matter', icon: '🌡️' },
    'rain': { basemap: 'dark-matter', icon: '🌧️' },
    'clouds': { basemap: 'dark-matter', icon: '☁️' },
    'live': { basemap: 'satellite', icon: '🛰️' },
    'pressure': { basemap: 'dark-matter', icon: '🌀' }
};

let weatherMeta = null;
let windLayer = null;

async function initWeather() {
    try {
        const resp = await fetch('weather-data/meta.json');
        if (!resp.ok) throw new Error('Meta not found');
        weatherMeta = await resp.json();
        windLayer = new WindLayer(map, 'weather-data/wind_temp_press.png', weatherMeta);
    } catch (err) {
        console.warn('Weather data not yet available. Waiting for GitHub Action.');
    }
    
    setupUI();
}

function setupUI() {
    document.querySelectorAll('.layer-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelector('.layer-item.active').classList.remove('active');
            item.classList.add('active');
            switchLayer(item.dataset.layer);
        });
    });
}

function switchLayer(layerId) {
    console.log('Switching to:', layerId);
    
    // Switch Basemap / NASA GIBS
    if (layerId === 'live') {
        if (!map.getSource('nasa-gibs')) {
            map.addSource('nasa-gibs', {
                type: 'raster',
                tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg'],
                tileSize: 256
            });
            map.addLayer({
                id: 'nasa-layer',
                type: 'raster',
                source: 'nasa-gibs',
                paint: { 'raster-opacity': 1.0 }
            }, 'radar-layer');
        }
        map.setLayoutProperty('nasa-layer', 'visibility', 'visible');
    } else {
        if (map.getLayer('nasa-layer')) {
            map.setLayoutProperty('nasa-layer', 'visibility', 'none');
        }
    }
    
    // Toggle Wind Particles
    if (layerId === 'wind') {
        if (windLayer) windLayer.canvas.style.opacity = '1';
    } else {
        if (windLayer) windLayer.canvas.style.opacity = '0';
    }
}

async function showDataCard(lng, lat) {
    const card = document.getElementById('data-card');
    card.style.display = 'block';
    
    // Live update from Open-Meteo for the point
    try {
        const resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,surface_pressure&timezone=GMT`);
        const data = await resp.json();
        const curr = data.current;
        
        document.getElementById('val-temp').innerText = `${curr.temperature_2m}°م`;
        document.getElementById('val-wind').innerText = `${curr.wind_speed_10m} كم/س (${curr.wind_direction_10m}°)`;
        document.getElementById('val-press').innerText = `${curr.surface_pressure} هكتوباسكال`;
        document.getElementById('val-rain').innerText = `${curr.precipitation} ملم`;
        
        // Reverse Geocoding for name
        const geoResp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`);
        const geoData = await geoResp.json();
        document.getElementById('location-name').innerText = geoData.display_name.split(',')[0] || 'موقع مختار';
        
    } catch (err) {
        console.error('Failed to fetch point data:', err);
    }
}

// Timeline Logic
const timeline = document.getElementById('timeline');
const handle = document.getElementById('timeline-handle');
const progress = document.getElementById('timeline-progress');

timeline.addEventListener('mousedown', (e) => {
    const move = (e) => {
        let rect = timeline.getBoundingClientRect();
        let x = (e.clientX - rect.left) / rect.width;
        x = Math.max(0, Math.min(1, x));
        handle.style.left = `${x * 100}%`;
        progress.style.width = `${x * 100}%`;
        // TODO: Update forecast step
    };
    move(e);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', () => window.removeEventListener('mousemove', move), { once: true });
});

// RainViewer API for Live Radar
async function loadRadar() {
    const resp = await fetch('https://api.rainviewer.com/public/weather-maps.json');
    const data = await resp.json();
    const latest = data.radar.past[data.radar.past.length - 1];
    
    if (map.getSource('radar')) {
        map.removeLayer('radar-layer');
        map.removeSource('radar');
    }
    
    map.addSource('radar', {
        type: 'raster',
        tiles: [`${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`],
        tileSize: 256
    });
    
    map.addLayer({
        id: 'radar-layer',
        type: 'raster',
        source: 'radar',
        paint: { 'raster-opacity': 0.6 }
    });
}

map.on('load', () => {
    initWeather();
    loadRadar();
    setInterval(loadRadar, 10 * 60 * 1000); // Update every 10 mins
});
