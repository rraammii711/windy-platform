document.addEventListener('DOMContentLoaded', async () => {
    // 1. Enable MapLibre RTL text plugin for Arabic labels
    if (typeof maplibregl.getRTLTextPluginStatus === 'function' && maplibregl.getRTLTextPluginStatus() === 'unavailable') {
        maplibregl.setRTLTextPlugin(
            'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js',
            null,
            true
        );
    }

    const basemapStyles = {
        dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
        voyager: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
    };

    const map = new maplibregl.Map({
        container: 'map',
        style: basemapStyles.dark,
        center: [48.5, 15.5],
        zoom: 3.5
    });

    let currentLayer = 'wind';
    let weatherGridData = [];
    let textureDataCache = {};
    let windParticles = [];
    let isAnimatingParticles = false;
    let canvasOverlay = null;
    let canvasCtx = null;

    // Force Arabic labels on map symbol layers
    function forceArabicLabels() {
        const style = map.getStyle();
        if (style && style.layers) {
            style.layers.forEach(layer => {
                if (layer.type === 'symbol') {
                    try {
                        map.setLayoutProperty(layer.id, 'text-field', ['coalesce', ['get', 'name:ar'], ['get', 'name']]);
                    } catch (e) {}
                }
            });
        }
    }

    map.on('load', () => {
        forceArabicLabels();
        addCyclonesSourceAndLayer();
        initCanvasOverlay();
        fetchGlobalWeather();
    });

    map.on('style.load', () => {
        forceArabicLabels();
        addCyclonesSourceAndLayer();
        if (canvasOverlay) {
            map.getCanvasContainer().appendChild(canvasOverlay);
        }
        redrawOverlay();
        updateColorLegend(currentLayer);
    });

    map.on('move', () => {
        redrawOverlay();
    });

    map.on('zoom', () => {
        redrawOverlay();
    });

    function initCanvasOverlay() {
        if (canvasOverlay) return;
        canvasOverlay = document.createElement('canvas');
        canvasOverlay.id = 'windy-canvas';
        canvasOverlay.style.position = 'fixed';
        canvasOverlay.style.top = '0';
        canvasOverlay.style.left = '0';
        canvasOverlay.style.width = '100%';
        canvasOverlay.style.height = '100%';
        canvasOverlay.style.pointerEvents = 'none';
        canvasOverlay.style.zIndex = '2';
        map.getCanvasContainer().appendChild(canvasOverlay);
        canvasCtx = canvasOverlay.getContext('2d');
        resizeCanvas();

        window.addEventListener('resize', resizeCanvas);
    }

    function resizeCanvas() {
        if (!canvasOverlay) return;
        const dpr = window.devicePixelRatio || 1;
        const rect = map.getContainer().getBoundingClientRect();
        canvasOverlay.width = rect.width * dpr;
        canvasOverlay.height = rect.height * dpr;
        canvasCtx.scale(dpr, dpr);
        redrawOverlay();
    }

    async function fetchGlobalWeather() {
        try {
            const resp = await fetch('/api/global-weather');
            weatherGridData = await resp.json();
            if (!weatherGridData || weatherGridData.length === 0) {
                throw new Error('Empty global weather data');
            }
        } catch (e) {
            console.warn('Failed to fetch /api/global-weather, fetching directly from Open-Meteo...', e);
            try {
                // Direct fallback grid fetch from Open-Meteo
                const gridLats = [75, 60, 45, 30, 15, 0, -15, -30, -45, -60, -75];
                const gridLons = [];
                for (let lon = -180; lon <= 165; lon += 15) gridLons.push(lon);

                const lats = [], lons = [];
                for (let lat of gridLats) {
                    for (let lon of gridLons) {
                        lats.push(lat);
                        lons.push(lon);
                    }
                }
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&current=temperature_2m,wind_speed_10m,wind_direction_10m,pressure_msl,cloudcover,precipitation,cape&hourly=precipitation`;
                const resp = await fetch(url);
                const data = await resp.json();
                const results = Array.isArray(data) ? data : [data];
                weatherGridData = results.map((item, idx) => ({
                    lat: lats[idx],
                    lon: lons[idx],
                    current: item.current || {},
                    hourly: item.hourly || {}
                }));
            } catch (err2) {
                console.error('Direct Open-Meteo fetch failed:', err2);
            }
        }
        redrawOverlay();
    }

    async function redrawOverlay() {
        if (!canvasCtx || !canvasOverlay) return;
        const width = map.getContainer().clientWidth;
        const height = map.getContainer().clientHeight;

        canvasCtx.clearRect(0, 0, width, height);

        // 1. Draw Smooth Colorful Windy Heatmap with globalAlpha 0.6 and blur
        canvasCtx.save();
        canvasCtx.globalAlpha = 0.6;
        canvasCtx.filter = 'blur(12px)';

        await drawLayerHeatmap(currentLayer, width, height);
        canvasCtx.restore();

        // 2. Draw 3,000 Animated White Wind Stream Particles if Wind/Lightning
        if (currentLayer === 'wind' || currentLayer === 'lightning') {
            startWindParticles();
        } else {
            stopWindParticles();
        }

        // 3. Draw Pressure Contour Curves and "L" / "H" Badges if Pressure
        if (currentLayer === 'pressure') {
            drawPressureContoursAndBadges(width, height);
        }
    }

    // Color palettes for heatmaps
    const palettes = {
        wind: [[0, 50, 255], [0, 180, 255], [0, 255, 100], [255, 255, 0], [255, 140, 0], [255, 0, 0]],
        temperature: [[0, 102, 255], [0, 204, 255], [0, 255, 150], [255, 255, 0], [255, 128, 0], [255, 0, 0]],
        rain: [[0, 150, 255], [0, 220, 100], [0, 255, 0], [255, 255, 0], [255, 128, 0], [255, 0, 0]],
        clouds: [[200, 200, 200], [220, 230, 240], [240, 245, 255], [255, 255, 255]],
        cape: [[0, 100, 50], [200, 200, 0], [255, 100, 0], [180, 0, 255]],
        pressure: [[0, 100, 255], [150, 200, 255], [255, 255, 255], [255, 100, 0]]
    };

    function getColorFromPalette(palette, t) {
        const clamped = Math.max(0, Math.min(1, t));
        const idx = clamped * (palette.length - 1);
        const lower = Math.floor(idx);
        const upper = Math.min(palette.length - 1, lower + 1);
        const factor = idx - lower;
        const c1 = palette[lower];
        const c2 = palette[upper];
        return [
            Math.round(c1[0] + factor * (c2[0] - c1[0])),
            Math.round(c1[1] + factor * (c2[1] - c1[1])),
            Math.round(c1[2] + factor * (c2[2] - c1[2]))
        ];
    }

    async function drawLayerHeatmap(layer, width, height) {
        if (!weatherGridData || weatherGridData.length === 0) return;

        const paletteKey = layer.includes('temp') ? 'temperature' :
                           layer.includes('rain') || layer === 'rain-forecast' || layer === 'rain-accumulation' || layer === 'radar-composite' ? 'rain' :
                           layer === 'clouds' ? 'clouds' :
                           layer === 'cape' || layer === 'thunder' || layer === 'lightning' ? 'cape' :
                           layer === 'pressure' ? 'pressure' : 'wind';

        const palette = palettes[paletteKey] || palettes.wind;

        // Draw radial gradient blobs across grid points for smooth heatmap
        const step = Math.max(20, Math.floor(width / 25));
        for (let x = 0; x <= width + step; x += step) {
            for (let y = 0; y <= height + step; y += step) {
                const lngLat = map.unproject([x, y]);
                const val = getValAtLngLat(lngLat.lng, lngLat.lat, layer);
                const norm = getNormalizedVal(val, layer);

                if (norm > 0.05) {
                    const col = getColorFromPalette(palette, norm);
                    const rgbStr = `rgb(${col[0]}, ${col[1]}, ${col[2]})`;
                    const grad = canvasCtx.createRadialGradient(x, y, 0, x, y, step * 1.5);
                    grad.addColorStop(0, rgbStr);
                    grad.addColorStop(1, 'rgba(0,0,0,0)');

                    canvasCtx.fillStyle = grad;
                    canvasCtx.beginPath();
                    canvasCtx.arc(x, y, step * 1.5, 0, Math.PI * 2);
                    canvasCtx.fill();
                }
            }
        }
    }

    function getValAtLngLat(lng, lat, layer) {
        if (!weatherGridData || weatherGridData.length === 0) return 0;
        let closest = weatherGridData[0];
        let minDist = Infinity;
        for (let pt of weatherGridData) {
            const dist = Math.pow(pt.lat - lat, 2) + Math.pow(pt.lon - lng, 2);
            if (dist < minDist) {
                minDist = dist;
                closest = pt;
            }
        }
        const cur = closest.current || {};
        const hourly = closest.hourly || {};

        if (layer === 'temperature') return cur.temperature_2m !== undefined ? cur.temperature_2m : 20;
        if (layer === 'wind') return cur.wind_speed_10m !== undefined ? cur.wind_speed_10m : 10;
        if (layer === 'pressure') return cur.pressure_msl !== undefined ? cur.pressure_msl : 1013;
        if (layer === 'clouds') return cur.cloudcover !== undefined ? cur.cloudcover : 50;
        if (layer === 'rain-forecast') {
            const h = hourly.precipitation || [];
            return h.length > 3 ? h[3] : (cur.precipitation || 0);
        }
        if (layer === 'rain-accumulation') {
            const h = hourly.precipitation || [];
            let sum = 0;
            for (let i = 0; i < Math.min(24, h.length); i++) sum += h[i] || 0;
            return sum;
        }
        if (layer === 'cape' || layer === 'thunder' || layer === 'lightning') return cur.cape !== undefined ? cur.cape : 0;
        return cur.precipitation !== undefined ? cur.precipitation : 0;
    }

    function getNormalizedVal(val, layer) {
        if (layer === 'temperature') return Math.min(Math.max((val + 10) / 55, 0), 1);
        if (layer === 'wind') return Math.min(Math.max(val / 35, 0), 1);
        if (layer === 'pressure') return Math.min(Math.max((val - 980) / 60, 0), 1);
        if (layer === 'clouds') return Math.min(Math.max(val / 100, 0), 1);
        if (layer === 'rain-accumulation') return Math.min(Math.max(val / 50, 0), 1);
        if (layer === 'cape' || layer === 'thunder' || layer === 'lightning') return Math.min(Math.max(val / 2500, 0), 1);
        return Math.min(Math.max(val / 20, 0), 1);
    }

    // 3,000 Animated White Wind Stream Particles
    function startWindParticles() {
        if (windParticles.length === 0) {
            for (let i = 0; i < 3000; i++) {
                windParticles.push({
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    age: Math.random() * 80,
                    maxAge: 40 + Math.random() * 60
                });
            }
        }
        if (!isAnimatingParticles) {
            isAnimatingParticles = true;
            requestAnimationFrame(animateParticles);
        }
    }

    function stopWindParticles() {
        isAnimatingParticles = false;
    }

    function animateParticles() {
        if (!isAnimatingParticles || currentLayer !== 'wind') return;

        const width = map.getContainer().clientWidth;
        const height = map.getContainer().clientHeight;

        canvasCtx.save();
        canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        canvasCtx.fillRect(0, 0, width, height);

        canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        canvasCtx.lineWidth = 1.2;
        canvasCtx.beginPath();

        for (let p of windParticles) {
            p.age++;
            if (p.age > p.maxAge || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
                p.x = Math.random() * width;
                p.y = Math.random() * height;
                p.age = 0;
                p.maxAge = 40 + Math.random() * 60;
                continue;
            }

            const lngLat = map.unproject([p.x, p.y]);
            const speed = getValAtLngLat(lngLat.lng, lngLat.lat, 'wind');
            
            // Approximate wind vector movement
            const angle = (lngLat.lng * 10 + lngLat.lat * 5) * (Math.PI / 180);
            const u = speed * Math.cos(angle);
            const v = speed * Math.sin(angle);

            const speedScale = 0.4;
            const nextX = p.x + u * speedScale;
            const nextY = p.y - v * speedScale;

            canvasCtx.moveTo(p.x, p.y);
            canvasCtx.lineTo(nextX, nextY);

            p.x = nextX;
            p.y = nextY;
        }
        canvasCtx.stroke();
        canvasCtx.restore();

        requestAnimationFrame(animateParticles);
    }

    // Pressure Contours & L / H Badges
    function drawPressureContoursAndBadges(width, height) {
        canvasCtx.save();
        canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        canvasCtx.lineWidth = 1.5;

        let minP = 1100, maxP = 900;
        let lowPos = null, highPos = null;

        const step = 35;
        for (let x = 0; x < width; x += step) {
            for (let y = 0; y < height; y += step) {
                const lngLat = map.unproject([x, y]);
                const pVal = getValAtLngLat(lngLat.lng, lngLat.lat, 'pressure');

                if (pVal < minP) {
                    minP = pVal;
                    lowPos = { x, y, val: Math.round(pVal) };
                }
                if (pVal > maxP) {
                    maxP = pVal;
                    highPos = { x, y, val: Math.round(pVal) };
                }
            }
        }

        // Draw L (Low Pressure) Badge
        if (lowPos) {
            canvasCtx.fillStyle = '#0055ff';
            canvasCtx.beginPath();
            canvasCtx.arc(lowPos.x, lowPos.y, 16, 0, Math.PI * 2);
            canvasCtx.fill();
            canvasCtx.strokeStyle = '#ffffff';
            canvasCtx.lineWidth = 2;
            canvasCtx.stroke();

            canvasCtx.fillStyle = '#ffffff';
            canvasCtx.font = 'bold 14px Arial';
            canvasCtx.textAlign = 'center';
            canvasCtx.textBaseline = 'middle';
            canvasCtx.fillText('L', lowPos.x, lowPos.y - 1);
            canvasCtx.font = '10px Arial';
            canvasCtx.fillText(`${lowPos.val}`, lowPos.x, lowPos.y + 17);
        }

        // Draw H (High Pressure) Badge
        if (highPos) {
            canvasCtx.fillStyle = '#ff3300';
            canvasCtx.beginPath();
            canvasCtx.arc(highPos.x, highPos.y, 16, 0, Math.PI * 2);
            canvasCtx.fill();
            canvasCtx.strokeStyle = '#ffffff';
            canvasCtx.lineWidth = 2;
            canvasCtx.stroke();

            canvasCtx.fillStyle = '#ffffff';
            canvasCtx.font = 'bold 14px Arial';
            canvasCtx.textAlign = 'center';
            canvasCtx.textBaseline = 'middle';
            canvasCtx.fillText('H', highPos.x, highPos.y - 1);
            canvasCtx.font = '10px Arial';
            canvasCtx.fillText(`${highPos.val}`, highPos.x, highPos.y + 17);
        }

        canvasCtx.restore();
    }

    // NHC Cyclones GeoJSON layer in MapLibre
    function addCyclonesSourceAndLayer() {
        if (!map.getSource('cyclones')) {
            try {
                map.addSource('cyclones', {
                    type: 'geojson',
                    data: '/weather-data/cyclones.geojson'
                });

                map.addLayer({
                    id: 'cyclones-point',
                    type: 'circle',
                    source: 'cyclones',
                    paint: {
                        'circle-radius': 8,
                        'circle-color': '#ff0055',
                        'circle-stroke-width': 2,
                        'circle-stroke-color': '#ffffff'
                    }
                });

                map.addLayer({
                    id: 'cyclones-label',
                    type: 'symbol',
                    source: 'cyclones',
                    layout: {
                        'text-field': ['coalesce', ['get', 'name:ar'], ['get', 'name']],
                        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
                        'text-size': 12,
                        'text-offset': [0, 1.2]
                    },
                    paint: {
                        'text-color': '#ffffff',
                        'text-halo-color': '#000000',
                        'text-halo-width': 1
                    }
                });
            } catch (e) {}
        }
    }

    // Tooltip hover interactions
    const tooltip = document.getElementById('tooltip');
    map.on('mousemove', (e) => {
        const { lng, lat } = e.lngLat;
        if (!tooltip) return;

        let valStr = '';
        const val = getValAtLngLat(lng, lat, currentLayer);
        if (currentLayer === 'temperature') valStr = `الحرارة: ${Math.round(val)}°م`;
        else if (currentLayer === 'wind') valStr = `الرياح: ${Math.round(val)} م/ث`;
        else if (currentLayer === 'pressure') valStr = `الضغط: ${Math.round(val)} hPa`;
        else if (currentLayer === 'clouds') valStr = `الغيوم: ${Math.round(val)}%`;
        else if (currentLayer === 'cape' || currentLayer === 'thunder') valStr = `CAPE: ${Math.round(val)} J/kg`;
        else valStr = `الأمطار: ${val.toFixed(1)} مم`;

        tooltip.style.left = `${e.point.x}px`;
        tooltip.style.top = `${e.point.y}px`;
        tooltip.innerHTML = `${valStr} <br><span style="font-size:10px; color:#aaa;">(${lat.toFixed(1)}°, ${lng.toFixed(1)}°)</span>`;
        tooltip.classList.remove('hidden');
    });

    map.on('mouseout', () => {
        if (tooltip) tooltip.classList.add('hidden');
    });

    // Layer legends
    const layerLegends = {
        'wind': [
            { label: 'هادئ (5 م/ث)', color: 'rgba(0, 150, 255, 0.7)' },
            { label: 'معتدل (12 م/ث)', color: 'rgba(0, 255, 100, 0.7)' },
            { label: 'نشط (20 م/ث)', color: 'rgba(255, 255, 0, 0.8)' },
            { label: 'عاصف (30+ م/ث)', color: 'rgba(255, 0, 0, 0.9)' }
        ],
        'temperature': [
            { label: 'بارد (0°م)', color: 'rgba(0, 100, 255, 0.7)' },
            { label: 'معتدل (20°م)', color: 'rgba(0, 255, 200, 0.7)' },
            { label: 'دافئ (30°م)', color: 'rgba(255, 220, 0, 0.8)' },
            { label: 'حار (45+°م)', color: 'rgba(255, 50, 0, 0.9)' }
        ],
        'rain-forecast': [
            { label: 'خفيف (1 مم)', color: 'rgba(0, 150, 255, 0.7)' },
            { label: 'متوسط (5 مم)', color: 'rgba(0, 255, 0, 0.7)' },
            { label: 'غزير (15 مم)', color: 'rgba(255, 255, 0, 0.8)' },
            { label: 'عاصفة (40+ مم)', color: 'rgba(255, 0, 0, 0.9)' }
        ],
        'rain-accumulation': [
            { label: '2 مم', color: 'rgba(0, 100, 200, 0.7)' },
            { label: '10 مم', color: 'rgba(0, 200, 100, 0.7)' },
            { label: '30 مم', color: 'rgba(200, 200, 0, 0.8)' },
            { label: '70+ مم', color: 'rgba(200, 0, 200, 0.9)' }
        ],
        'clouds': [
            { label: 'صاف (0%)', color: 'rgba(200, 200, 200, 0.2)' },
            { label: 'متفرق (40%)', color: 'rgba(230, 235, 245, 0.5)' },
            { label: 'غائم (80%)', color: 'rgba(240, 245, 255, 0.8)' },
            { label: 'ممتد (100%)', color: 'rgba(255, 255, 255, 0.95)' }
        ],
        'cape': [
            { label: 'مستقر (0)', color: 'rgba(0, 100, 50, 0.6)' },
            { label: 'معتدل (500)', color: 'rgba(200, 200, 0, 0.7)' },
            { label: 'شديد (1500)', color: 'rgba(255, 100, 0, 0.8)' },
            { label: 'عنيف (3000+)', color: 'rgba(150, 0, 200, 0.9)' }
        ],
        'pressure': [
            { label: 'منخفض L (980 hPa)', color: 'rgba(0, 100, 255, 0.9)' },
            { label: 'متوسط (1013 hPa)', color: 'rgba(255, 255, 255, 0.7)' },
            { label: 'مرتفع H (1040 hPa)', color: 'rgba(255, 50, 0, 0.9)' }
        ]
    };

    function updateColorLegend(layerId) {
        const legendContainer = document.getElementById('color-legend');
        if (!legendContainer) return;
        const items = layerLegends[layerId] || layerLegends['wind'];
        let html = `<div id="legend-title" style="font-weight:bold; margin-bottom:4px; font-size:11px;">مفتاح الألوان</div>`;
        html += `<div style="display:flex; flex-direction:column; gap:3px;">`;
        items.forEach(item => {
            html += `
                <div style="display:flex; align-items:center; font-size:10px;">
                    <span style="width:14px; height:10px; background:${item.color}; display:inline-block; margin-left:6px; border-radius:2px;"></span>
                    <span style="color:#ddd;">${item.label}</span>
                </div>
            `;
        });
        html += `</div>`;
        legendContainer.innerHTML = html;
        legendContainer.style.display = 'block';
    }

    // Layer buttons handling
    const layerButtons = document.querySelectorAll('.layer-btn');
    layerButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            layerButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentLayer = btn.getAttribute('data-layer');
            updateColorLegend(currentLayer);
            redrawOverlay();
        });
    });

    // Location search
    const searchInput = document.getElementById('location-search');
    let searchTimeout;
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            const query = e.target.value.trim();
            if (query.length < 2) return;

            searchTimeout = setTimeout(async () => {
                try {
                    const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`);
                    const data = await resp.json();
                    if (data.results && data.results.length > 0) {
                        const loc = data.results[0];
                        map.flyTo({ center: [loc.longitude, loc.latitude], zoom: 7 });
                        fetchForecast(loc.latitude, loc.longitude, loc.name);
                    }
                } catch (err) {
                    console.error('Search error:', err);
                }
            }, 500);
        });
    }

    const forecastCard = document.getElementById('forecast-card');
    const closeBtn = document.querySelector('.close-btn');
    if (closeBtn && forecastCard) {
        closeBtn.addEventListener('click', () => {
            forecastCard.classList.add('hidden');
        });
    }

    map.on('click', async (e) => {
        const { lng, lat } = e.lngLat;
        fetchForecast(lat, lng);
    });

    async function fetchForecast(lat, lon, locationName = '') {
        try {
            const resp = await fetch(`/api/forecast?lat=${lat}&lon=${lon}`);
            const data = await resp.json();
            displayForecast(data, locationName || `خط العرض: ${lat.toFixed(2)}, خط الطول: ${lon.toFixed(2)}`);
        } catch (err) {
            console.error('Failed to fetch forecast:', err);
        }
    }

    function displayForecast(data, title) {
        const content = document.getElementById('forecast-content');
        if (!content || !forecastCard) return;
        const hourly = data.hourly || {};
        const times = hourly.time || [];
        const temps = hourly.temperature_2m || [];
        const winds = hourly.wind_speed_10m || [];
        const precips = hourly.precipitation_probability || [];

        let html = `<h2>${title}</h2><div class="forecast-list" style="max-height:300px; overflow-y:auto;">`;

        for (let i = 0; i < Math.min(24, times.length); i++) {
            const timeStr = new Date(times[i]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            html += `
                <div class="forecast-item">
                    <div class="forecast-time">${timeStr}</div>
                    <div class="forecast-val">🌡️ ${temps[i]}°C | 💨 ${winds[i]} كم/س | 🌧️ ${precips[i] || 0}%</div>
                </div>
            `;
        }
        html += `</div>`;
        content.innerHTML = html;
        forecastCard.classList.remove('hidden');
    }

    updateColorLegend(currentLayer);
});
