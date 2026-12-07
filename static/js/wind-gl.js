class WindLayer {
    constructor(map, windTempUrl = 'weather-data/wind_temp_press_00.png', meta, rainCloudUrl = 'weather-data/rain_cloud_cape_00.png') {
        this.map = map;
        this.windTempUrl = windTempUrl;
        this.rainCloudUrl = rainCloudUrl;
        this.meta = meta || { size: [720, 1440], bounds: [-90, -180, 90, 180] };
        this.activeLayer = 'wind';

        const container = map.getCanvasContainer();

        this.canvas = document.createElement('canvas');
        this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;';
        container.appendChild(this.canvas);
        
        this.gl = this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
        if (this.gl) {
            this.initWebGL();
        } else {
            console.warn('WebGL not supported, falling back to 2D canvas.');
            this.hCtx = this.canvas.getContext('2d');
        }

        this.particles = [];
        this.numParticles = 2400;
        this.imgWidth = this.meta.size[1] || 1440;
        this.imgHeight = this.meta.size[0] || 720;
        this.cssWidth = 0;
        this.cssHeight = 0;

        this.init();
    }

    initWebGL() {
        const gl = this.gl;
        const vsSource = `
            attribute vec2 a_position;
            varying vec2 v_texCoord;
            void main() {
                v_texCoord = (a_position + 1.0) * 0.5;
                v_texCoord.y = 1.0 - v_texCoord.y;
                gl_Position = vec4(a_position, 0.0, 1.0);
            }
        `;
        const fsSource = `
            precision highp float;
            varying vec2 v_texCoord;
            uniform sampler2D u_tex;
            uniform sampler2D u_color_lut;
            uniform vec2 u_texSize;

            // Bicubic filtering in shader
            vec4 textureBicubic(sampler2D tex, vec2 texCoords, vec2 texSize) {
                vec2 f = fract(texCoords * texSize - 0.5);
                vec2 tc = (floor(texCoords * texSize - 0.5) + 0.5) / texSize;
                vec2 f2 = f * f;
                vec2 f3 = f2 * f;
                vec2 w0 = f2 - 0.5 * (f3 + f);
                vec2 w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
                vec2 w2 = 0.5 * (f + f2) - 1.5 * f3;
                vec2 w3 = 0.5 * (f3 - f2);
                vec4 c00 = texture2D(tex, tc + vec2(-1.0, -1.0) / texSize);
                vec4 c10 = texture2D(tex, tc + vec2( 0.0, -1.0) / texSize);
                vec4 c20 = texture2D(tex, tc + vec2( 1.0, -1.0) / texSize);
                vec4 c30 = texture2D(tex, tc + vec2( 2.0, -1.0) / texSize);
                vec4 c01 = texture2D(tex, tc + vec2(-1.0,  0.0) / texSize);
                vec4 c11 = texture2D(tex, tc + vec2( 0.0,  0.0) / texSize);
                vec4 c21 = texture2D(tex, tc + vec2( 1.0,  0.0) / texSize);
                vec4 c31 = texture2D(tex, tc + vec2( 2.0,  0.0) / texSize);
                vec4 c02 = texture2D(tex, tc + vec2(-1.0,  1.0) / texSize);
                vec4 c12 = texture2D(tex, tc + vec2( 0.0,  1.0) / texSize);
                vec4 c22 = texture2D(tex, tc + vec2( 1.0,  1.0) / texSize);
                vec4 c32 = texture2D(tex, tc + vec2( 2.0,  1.0) / texSize);
                vec4 c03 = texture2D(tex, tc + vec2(-1.0,  2.0) / texSize);
                vec4 c13 = texture2D(tex, tc + vec2( 0.0,  2.0) / texSize);
                vec4 c23 = texture2D(tex, tc + vec2( 1.0,  2.0) / texSize);
                vec4 c33 = texture2D(tex, tc + vec2( 2.0,  2.0) / texSize);
                return (c00 * w0.x + c10 * w1.x + c20 * w2.x + c30 * w3.x) * w0.y +
                       (c01 * w0.x + c11 * w1.x + c21 * w2.x + c31 * w3.x) * w1.y +
                       (c02 * w0.x + c12 * w1.x + c22 * w2.x + c32 * w3.x) * w2.y +
                       (c03 * w0.x + c13 * w1.x + c23 * w2.x + c33 * w3.x) * w3.y;
            }

            void main() {
                vec4 data = textureBicubic(u_tex, v_texCoord, u_texSize);
                float val = data.r;
                vec4 color = texture2D(u_color_lut, vec2(val, 0.5));
                gl_FragColor = color;
            }
        `;

        const createShader = (type, source) => {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            return shader;
        };

        const program = gl.createProgram();
        gl.attachShader(program, createShader(gl.VERTEX_SHADER, vsSource));
        gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fsSource));
        gl.linkProgram(program);
        gl.useProgram(program);
        this.glProgram = program;

        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

        const posAttr = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(posAttr);
        gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);

        // Create 256x1 color LUT texture
        this.lutTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.lutTexture);
        const lutData = new Uint8Array(256 * 4);
        for (let i = 0; i < 256; i++) {
            lutData[i * 4] = i;
            lutData[i * 4 + 1] = Math.floor(i * 0.8);
            lutData[i * 4 + 2] = 255 - i;
            lutData[i * 4 + 3] = 220;
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutData);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        this.dataTexture = gl.createTexture();
    }

    async loadTextures() {
        const gl = this.gl;
        if (!gl) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = this.windTempUrl;
        try {
            await img.decode();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.dataTexture);
            // gl.texImage2D binding for u_tex
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            
            const uTexLoc = gl.getUniformLocation(this.glProgram, 'u_tex');
            gl.uniform1i(uTexLoc, 0);

            const uLutLoc = gl.getUniformLocation(this.glProgram, 'u_color_lut');
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.lutTexture);
            gl.uniform1i(uLutLoc, 1);

            const uSizeLoc = gl.getUniformLocation(this.glProgram, 'u_texSize');
            gl.uniform2f(uSizeLoc, img.width || this.imgWidth, img.height || this.imgHeight);
        } catch (e) {
            console.warn('Failed to load WebGL texture:', e);
        }
    }

    async init() {
        if (this.gl) {
            await this.loadTextures();
        }
        this.resize();
        this.render();
    }

    setLayer(layerId) {
        this.activeLayer = layerId;
        if (layerId === 'rain' || layerId === 'clouds') {
            this.windTempUrl = this.rainCloudUrl;
        } else {
            this.windTempUrl = 'weather-data/wind_temp_press_00.png';
        }
        this.loadTextures();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.cssWidth = rect.width || window.innerWidth;
        this.cssHeight = rect.height || window.innerHeight;
        this.canvas.width = Math.round(this.cssWidth * dpr);
        this.canvas.height = Math.round(this.cssHeight * dpr);
        if (this.gl) {
            this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    render() {
        if (this.gl) {
            const gl = this.gl;
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        requestAnimationFrame(() => this.render());
    }
}
