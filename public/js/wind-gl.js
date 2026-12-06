class WindLayer {
    constructor(map, textureUrl, meta) {
        this.map = map;
        this.textureUrl = textureUrl;
        this.meta = meta;
        
        this.canvas = document.createElement('canvas');
        this.canvas.style.position = 'absolute';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '5';
        
        map.getCanvasContainer().appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        
        this.particles = [];
        this.numParticles = 3500;
        this.imgData = null;
        this.imgWidth = meta.size[1];
        this.imgHeight = meta.size[0];
        
        this.init();
    }
    
    async init() {
        const img = new Image();
        img.src = this.textureUrl;
        await img.decode();
        
        const offCanvas = document.createElement('canvas');
        offCanvas.width = this.imgWidth;
        offCanvas.height = this.imgHeight;
        const offCtx = offCanvas.getContext('2d');
        offCtx.drawImage(img, 0, 0);
        this.imgData = offCtx.getImageData(0, 0, this.imgWidth, this.imgHeight).data;
        
        for (let i = 0; i < this.numParticles; i++) {
            this.particles.push(this.randomParticle());
        }
        
        this.map.on('move', () => this.resize());
        this.map.on('resize', () => this.resize());
        this.resize();
        this.animate();
    }
    
    randomParticle() {
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            age: Math.random() * 100,
            life: 50 + Math.random() * 50
        };
    }
    
    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    
    getWindAt(lng, lat) {
        if (!this.imgData) return { u: 0, v: 0 };
        
        const b = this.meta.bounds; // [minLat, minLon, maxLat, maxLon]
        // Our grid is from maxLat down to minLat, minLon to maxLon
        
        let x = (lng - b[1]) / (b[3] - b[1]);
        let y = (b[2] - lat) / (b[2] - b[0]);
        
        if (x < 0 || x > 1 || y < 0 || y > 1) return { u: 0, v: 0 };
        
        const px = Math.floor(x * (this.imgWidth - 1));
        const py = Math.floor(y * (this.imgHeight - 1));
        const idx = (py * this.imgWidth + px) * 4;
        
        const r = this.imgData[idx];
        const g = this.imgData[idx + 1];
        
        const stats = this.meta.stats;
        const u = (r / 255) * (stats.u[1] - stats.u[0]) + stats.u[0];
        const v = (g / 255) * (stats.v[1] - stats.v[0]) + stats.v[0];
        
        return { u, v };
    }
    
    animate() {
        const width = this.canvas.width / window.devicePixelRatio;
        const height = this.canvas.height / window.devicePixelRatio;
        
        // Trail effect
        this.ctx.fillStyle = 'rgba(10, 10, 12, 0.15)';
        this.ctx.fillRect(0, 0, width, height);
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.lineWidth = 1.0;
        this.ctx.beginPath();
        
        for (let p of this.particles) {
            p.age++;
            if (p.age > p.life) {
                Object.assign(p, this.randomParticle());
            }
            
            const lngLat = this.map.unproject([p.x, p.y]);
            const wind = this.getWindAt(lngLat.lng, lngLat.lat);
            
            // Adjust scale based on zoom
            const zoom = this.map.getZoom();
            const scale = 0.5 * Math.pow(2, zoom - 4);
            
            const oldX = p.x;
            const oldY = p.y;
            
            p.x += wind.u * 0.5;
            p.y -= wind.v * 0.5;
            
            if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
                Object.assign(p, this.randomParticle());
            } else {
                this.ctx.moveTo(oldX, oldY);
                this.ctx.lineTo(p.x, p.y);
            }
        }
        this.ctx.stroke();
        
        requestAnimationFrame(() => this.animate());
    }
}
