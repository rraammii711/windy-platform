class WindLayer {
    constructor(map) {
        this.map = map;
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'wind-canvas';
        this.canvas.style.position = 'absolute';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '2';

        const container = map.getCanvasContainer();
        container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');

        this.particles = [];
        this.numParticles = 3000;
        this.windData = null;
        this.windCanvas = document.createElement('canvas');
        this.windCtx = this.windCanvas.getContext('2d');
        this.windCanvas.width = 360;
        this.windCanvas.height = 180;

        this.initParticles();
        this.loadTexture();

        this.map.on('resize', () => this.resize());
        this.map.on('move', () => this.draw());
        this.map.on('zoom', () => this.draw());
        this.resize();
        this.animate();
    }

    resize() {
        const rect = this.map.getContainer().getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }

    initParticles() {
        this.particles = [];
        for (let i = 0; i < this.numParticles; i++) {
            this.particles.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                age: Math.random() * 100,
                maxAge: 50 + Math.random() * 50
            });
        }
    }

    async loadTexture() {
        try {
            const resp = await fetch('/api/weather-texture');
            const blob = await resp.blob();
            const img = new Image();
            img.src = URL.createObjectURL(blob);
            await img.decode();
            this.windCtx.drawImage(img, 0, 0);
            this.windData = this.windCtx.getImageData(0, 0, 360, 180).data;
        } catch (err) {
            console.error('Failed to load wind texture:', err);
        }

        setTimeout(() => this.loadTexture(), 10 * 60 * 1000);
    }

    getWindAt(lng, lat) {
        if (!this.windData) return { u: 0, v: 0 };
        const x = Math.floor(((lng + 180) % 360) / 360 * 360);
        const y = Math.floor((90 - lat) / 180 * 180);

        if (x < 0 || x >= 360 || y < 0 || y >= 180) return { u: 0, v: 0 };

        const idx = (y * 360 + x) * 4;
        const r = this.windData[idx];
        const g = this.windData[idx + 1];

        const u = r / 2.55 - 50;
        const v = g / 2.55 - 50;

        return { u, v };
    }

    update() {
        const width = this.map.getContainer().clientWidth;
        const height = this.map.getContainer().clientHeight;

        for (let p of this.particles) {
            p.age++;
            if (p.age > p.maxAge || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
                p.x = Math.random() * width;
                p.y = Math.random() * height;
                p.age = 0;
                p.maxAge = 50 + Math.random() * 50;
            }

            const lngLat = this.map.unproject([p.x, p.y]);
            const wind = this.getWindAt(lngLat.lng, lngLat.lat);

            const scale = 0.4;
            p.x += wind.u * scale;
            p.y -= wind.v * scale;
        }
    }

    draw() {
        const width = this.map.getContainer().clientWidth;
        const height = this.map.getContainer().clientHeight;

        this.ctx.clearRect(0, 0, width, height);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        this.ctx.lineWidth = 1.2;
        this.ctx.beginPath();

        for (let p of this.particles) {
            this.ctx.moveTo(p.x, p.y);
            this.ctx.lineTo(p.x + 1, p.y + 1);
        }
        this.ctx.stroke();
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}
