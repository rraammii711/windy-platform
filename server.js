const express = require('express');
const path = require('path');
const app = express();
const cache = new Map();
const metnoCache = new Map();

// 1. CORS middleware and OPTIONS handling
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// 2. Static file serving including /weather-data
app.use('/weather-data', express.static(path.join(__dirname, 'public/weather-data')));
app.use(express.static(path.join(__dirname, 'web/dist')));
app.use(express.static(path.join(__dirname, 'web/public')));

app.get('/api/grid', async (req, res) => {
  const m = req.query.model || 'ecmwf_ifs025';
  // 3. Corrected .Split to .split
  const b = (req.query.bounds || '10,42,22,56').split(',').map(Number);
  const k = m + ':' + b.map(n => n.toFixed(1)).join(',');
  if (cache.has(k) && Date.now() - cache.get(k).t < 600000) return res.json(cache.get(k).d);
  const [s, w, n, e] = b;
  const lats = [], lons = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 9; c++) {
      lats.push((s + (n - s) * r / 6).toFixed(2));
      lons.push((w + (e - w) * c / 8).toFixed(2));
    }
  }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&hourly=temperature_2m,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,cape&models=${m}&forecast_days=3`;
    const r = await fetch(url);
    const raw = await r.json();
    const pts = (Array.isArray(raw) ? raw : [raw]).map((it, i) => ({ lat: +lats[i], lon: +lons[i], h: it.hourly || {} }));
    const out = { rows: 7, cols: 9, bounds: [s, w, n, e], points: pts };
    cache.set(k, { t: Date.now(), d: out });
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/compare', async (req, res) => {
  const { lat = 15.93, lon = 48.78 } = req.query;
  try {
    const ms = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'];
    const rs = await Promise.all(ms.map(async m => {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation,wind_speed_10m,pressure_msl&models=${m}&forecast_days=2`);
      const j = await r.json();
      return { model: m, hourly: j.hourly || {} };
    }));
    res.json({ lat: +lat, lon: +lon, models: rs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. MET Norway proxy endpoint with User-Agent and caching
app.get('/api/metno', async (req, res) => {
  const { lat = '0', lon = '0' } = req.query;
  const cacheKey = `${lat},${lon}`;
  if (metnoCache.has(cacheKey) && Date.now() - metnoCache.get(cacheKey).t < 600000) {
    return res.json(metnoCache.get(cacheKey).d);
  }
  try {
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WindyPlatformApp/1.0 (https://github.com/windy-platform; contact@windy-platform.local)'
      }
    });
    if (!response.ok) {
      throw new Error(`MET Norway API error: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    metnoCache.set(cacheKey, { t: Date.now(), d: data });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'web/dist/index.html')));
app.listen(8080, '0.0.0.0', () => console.log('Server is running on http://0.0.0.0:8080'));
