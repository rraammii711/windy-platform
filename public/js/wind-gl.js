class WindLayer {
    constructor(map, windTempUrl, meta, rainCloudUrl = 'weather-data/rain_cloud_cape.png') {
        this.map = map;
        this.windTempUrl = windTempUrl;
        this.rainCloudUrl = rainCloudUrl;
        this.meta = meta;
        this.activeLayer = 'wind';

        const container = map.getCanvasContainer();

        this.heatCanvas = document.createElement('canvas');
        this.heatCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;mix-blend-mode:screen;opacity:0.78;';
        container.appendChild(this.heatCanvas);
        this.hCtx = this.heatCanvas.getContext('2d');

        this.canvas = document.createElement('canvas');
        this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;';
        container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');

        this.particles = [];
        this.numParticles = 2400;
        this.wtData = null;
        this.rcData = null;
        this.imgWidth = meta.size[1];
        this.imgHeight = meta.size[0];
        this.cssWidth = 0;
        this.cssHeight = 0;

        this.palettes = {
            wind: [[0, [79, 70, 165]], [0.2, [43, 122, 155]], [0.45, [46, 160, 98]], [0.7, [197, 155, 39]], [0.88, [201, 59, 91]], [1, [157, 40, 176]]],
            temp: [[0, [147, 51, 234]], [0.2, [103, 232, 249]], [0.42, [34, 197, 94]], [0.65, [202, 138, 4]], [0.85, [234, 88, 12]], [1, [220, 38, 38]]],
            rain: [[0, [14, 116, 144]], [0.2, [56, 189, 248]], [0.45, [34, 197, 94]], [0.7, [234, 179, 8]], [0.9, [239, 68, 68]], [1, [217, 70, 239]]],
            rain_forecast: [[0, [56, 189, 248]], [0.4, [59, 130, 246]], [0.75, [129, 140, 248]], [1, [217, 70, 239]]],
            rain_accum: [[0, [67, 56, 202]], [0.25, [37, 99, 235]], [0.5, [34, 211, 238]], [0.75, [132, 204, 22]], [0.9, [249, 115, 22]], [1, [220, 38, 38]]],
            clouds: [[0, [148, 163, 184]], [0.5, [226, 232, 240]], [1, [255, 255, 255]]],
            lightning: [[0, [88, 28, 135]], [0.5, [168, 85, 247]], [1, [250, 204, 21]]],
            pressure: [[0, [168, 85, 247]], [0.4, [59, 130, 246]], [0.7, [16, 185, 129]], [1, [245, 158, 11]]],
            waves: [[0, [12, 74, 110]], [0.5, [6, 182, 212]], [1, [244, 63, 94]]],
            dust: [[0, [120, 53, 15]], [0.5, [245, 158, 11]], [1, [239, 68, 68]]],
            floods: [[0, [14, 165, 233]], [0.5, [245, 158, 11]], [1, [239, 68, 68]]],
            sst: [[0, [37, 99, 235]], [0.5, [20, 184, 166]], [1, [249, 115, 22]]]
        };

        this.init();
    }

    async loadPixels(url) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = url;
        await img.decode();
        const off = document.createElement('canvas');
        off.width = this.imgWidth;
        off.height = this.imgHeight;
        const oCtx = off.getContext('2d');
        oCtx.drawImage(img, 0, 0, this.imgWidth, this.imgHeight);
        return oCtx.getImageData(0, 0, this.imgWidth, this.imgHeight).data;
    }

    async init() {
        try {
            this.wtData = await this.loadPixels(this.windTempUrl);
        } catch (e) {
            console.warn('Wind texture load failed:', e);
        }
        try {
            this.rcData = await this.loadPixels(this.rainCloudUrl);
        } catch {
            this.rcData = null;
        }

        this.resize();
        for (let i = 0; i < this.numParticles; i++) {
            this.particles.push(this.randomParticle());
        }

        this.map.on('movestart', () => {
            this.hCtx.clearRect(0, 0, this.cssWidth, this.cssHeight);
            this.particles.forEach(p => { p.trail = []; });
        });
        this.map.on('moveend', () => this.renderHeatmap());
        this.map.on('resize', () => { this.resize(); this.renderHeatmap(); });

        this.renderHeatmap();
        this.animate();
    }

    setLayer(layerId) {
        this.activeLayer = layerId;
        this.heatCanvas.style.opacity = layerId === 'live' ? '0.25' : '0.78';
        this.canvas.style.opacity = (layerId === 'wind' || layerId === 'pressure' || layerId === 'waves' || layerId === 'rain') ? '1' : '0.25';
        this.renderHeatmap();
    }

    randomParticle() {
        return {
            x: Math.random() * (this.cssWidth || 800),
            y: Math.random() * (this.cssHeight || 600),
            age: Math.floor(Math.random() * 60),
            life: 55 + Math.random() * 55,
            trail: []
        };
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.cssWidth = rect.width || window.innerWidth;
        this.cssHeight = rect.height || window.innerHeight;
        this.canvas.width = this.heatCanvas.width = Math.round(this.cssWidth * dpr);
        this.canvas.height = this.heatCanvas.height = Math.round(this.cssHeight * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.hCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    sampleData(lng, lat) {
        if (!this.wtData) return null;
        const b = this.meta.bounds; // [minLat, minLon, maxLat, maxLon]
        let normLon = lng;
        while (normLon < b[1]) normLon += 360;
        while (normLon > b[3]) normLon -= 360;

        const fx = ((normLon - b[1]) / (b[3] - b[1])) * (this.imgWidth - 1);
        const fy = ((b[2] - lat) / (b[2] - b[0])) * (this.imgHeight - 1);
        if (fx < 0 || fx > this.imgWidth - 1 || fy < 0 || fy > this.imgHeight - 1) return null;

        const x0 = Math.floor(fx), x1 = Math.min(this.imgWidth - 1, x0 + 1);
        const y0 = Math.floor(fy), y1 = Math.min(this.imgHeight - 1, y0 + 1);
        const dx = fx - x0, dy = fy - y0;

        const read = (arr, x, y, ch) => arr ? arr[(y * this.imgWidth + x) * 4 + ch] : 0;
        const bilerp = (arr, ch) => {
            const v00 = read(arr, x0, y0, ch), v10 = read(arr, x1, y0, ch);
            const v01 = read(arr, x0, y1, ch), v11 = read(arr, x1, y1, ch);
            return (v00 * (1 - dx) + v10 * dx) * (1 - dy) + (v01 * (1 - dx) + v11 * dx) * dy;
        };

        const stats = this.meta.stats || {};
        const uMin = stats.u?.[0] ?? -25, uMax = stats.u?.[1] ?? 25;
        const vMin = stats.v?.[0] ?? -25, vMax = stats.v?.[1] ?? 25;
        const tMin = stats.temp?.[0] ?? -10, tMax = stats.temp?.[1] ?? 48;
        const pMin = stats.press?.[0] ?? 990, pMax = stats.press?.[1] ?? 1035;

        const r = bilerp(this.wtData, 0);
        const g = bilerp(this.wtData, 1);
        const bCh = bilerp(this.wtData, 2);
        const aCh = bilerp(this.wtData, 3);

        const u = (r / 255) * (uMax - uMin) + uMin;
        const v = (g / 255) * (vMax - vMin) + vMin;
        const speed = Math.sqrt(u * u + v * v);
        const temp = (bCh / 255) * (tMax - tMin) + tMin;
        const press = (aCh / 255) * (pMax - pMin) + pMin;

        const rain = this.rcData ? (bilerp(this.rcData, 0) / 255) * 30 : 0;
        const accum = this.rcData ? (bilerp(this.rcData, 1) / 255) * 150 : 0;
        const clouds = this.rcData ? (bilerp(this.rcData, 2) / 255) * 100 : 0;
        const cape = this.rcData ? (bilerp(this.rcData, 3) / 255) * 3500 : 0;

        return { u, v, speed, temp, press, rain, accum, clouds, cape };
    }

    getWindAt(lng, lat) {
        return this.sampleData(lng, lat) || { u: 0, v: 0, speed: 0 };
    }

    colorFromStops(t, stops) {
        t = Math.max(0, Math.min(1, t));
        for (let i = 0; i < stops.length - 1; i++) {
            const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
            if (t >= t0 && t <= t1) {
                const f = (t - t0) / (t1 - t0);
                return [
                    Math.round(c0[0] + (c1[0] - c0[0]) * f),
                    Math.round(c0[1] + (c1[1] - c0[1]) * f),
                    Math.round(c0[2] + (c1[2] - c0[2]) * f)
                ];
            }
        }
        return stops[stops.length - 1][1];
    }

    renderHeatmap() {
        if (!this.wtData || !this.cssWidth || !this.cssHeight) return;
        this.hCtx.clearRect(0, 0, this.cssWidth, this.cssHeight);
        if (this.activeLayer === 'live') return;

        const scale = 5;
        const sw = Math.max(1, Math.floor(this.cssWidth / scale));
        const sh = Math.max(1, Math.floor(this.cssHeight / scale));
        const off = document.createElement('canvas');
        off.width = sw;
        off.height = sh;
        const oCtx = off.getContext('2d');
        const img = oCtx.createImageData(sw, sh);
        const data = img.data;

        const rowLats = new Float32Array(sh);
        const colLngs = new Float32Array(sw);
        for (let y = 0; y < sh; y++) rowLats[y] = this.map.unproject([0, y * scale]).lat;
        for (let x = 0; x < sw; x++) colLngs[x] = this.map.unproject([x * scale, 0]).lng;

        const stops = this.palettes[this.activeLayer] || this.palettes.wind;

        for (let y = 0; y < sh; y++) {
            const lat = rowLats[y];
            for (let x = 0; x < sw; x++) {
                const s = this.sampleData(colLngs[x], lat);
                const idx = (y * sw + x) * 4;
                if (!s) { data[idx + 3] = 0; continue; }

                let t = 0, hideZero = false;
                switch (this.activeLayer) {
                    case 'temp': case 'sst': t = (s.temp + 5) / 50; break;
                    case 'pressure': t = (s.press - 990) / 45; break;
                    case 'rain': case 'floods': t = s.rain / 25; hideZero = true; break;
                    case 'rain_forecast': t = Math.min(1, s.rain / 12 + s.clouds / 200); hideZero = true; break;
                    case 'rain_accum': t = Math.pow(Math.min(1, s.accum / 150), 0.6); hideZero = true; break;
                    case 'clouds': t = s.clouds / 100; hideZero = true; break;
                    case 'lightning': t = s.cape / 3000; hideZero = true; break;
                    case 'waves': t = (s.speed * 0.08) / 5; break;
                    case 'dust': t = (s.speed * 4) / 250; break;
                    default: t = s.speed / 35; break;
                }

                const alphaF = hideZero ? Math.min(1, Math.max(0, (t - 0.02) / 0.18)) : 1;
                if (alphaF <= 0.01) { data[idx + 3] = 0; continue; }

                const [r, g, b] = this.colorFromStops(t, stops);
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = Math.round(alphaF * 205);
            }
        }

        oCtx.putImageData(img, 0, 0);
        this.hCtx.save();
        this.hCtx.imageSmoothingEnabled = true;
        this.hCtx.imageSmoothingQuality = 'high';
        this.hCtx.filter = 'blur(5px)';
        this.hCtx.drawImage(off, -6, -6, this.cssWidth + 12, this.cssHeight + 12);
        this.hCtx.restore();
    }

    animate() {
        this.ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
        if (this.wtData && this.cssWidth > 0) {
            this.ctx.lineCap = 'round';
            const zoom = this.map.getZoom();
            const speedMul = 0.22 * Math.max(0.6, Math.min(2.2, zoom / 4));

            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                p.age++;
                if (p.age > p.life || p.x < 0 || p.x > this.cssWidth || p.y < 0 || p.y > this.cssHeight) {
                    Object.assign(p, this.randomParticle());
                    continue;
                }

                const lngLat = this.map.unproject([p.x, p.y]);
                const wind = this.getWindAt(lngLat.lng, lngLat.lat);
                p.trail.push([p.x, p.y]);
                if (p.trail.length > 9) p.trail.shift();

                p.x += wind.u * speedMul;
                p.y -= wind.v * speedMul;

                if (p.trail.length > 1) {
                    const spNorm = Math.min(1, (wind.speed || 0) / 30);
                    for (let j = 1; j < p.trail.length; j++) {
                        const frac = j / p.trail.length;
                        this.ctx.strokeStyle = `rgba(255,255,255,${(frac * (0.35 + 0.6 * spNorm)).toFixed(2)})`;
                        this.ctx.lineWidth = 0.6 + frac * 1.15;
                        this.ctx.beginPath();
                        this.ctx.moveTo(p.trail[j - 1][0], p.trail[j - 1][1]);
                        this.ctx.lineTo(p.trail[j][0], p.trail[j][1]);
                        this.ctx.stroke();
                    }
                }
            }
        }
        requestAnimationFrame(() => this.animate());
    }
}