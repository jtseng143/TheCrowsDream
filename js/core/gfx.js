/* HD scene renderer + WebGPU presentation with a safe Canvas2D fallback.
 *
 * The game paints into a high-resolution offscreen scene (logical 960x540 at
 * 2x).  On WebGPU-capable browsers the scene is composited through a real
 * GPU pipeline with bloom, filmic tonemapping, colour grading, grain,
 * chromatic aberration and a soft vignette.  If WebGPU is unavailable the
 * scene is presented directly, so the game always runs.
 */
(function (G) {
  'use strict';

  const LOGICAL_W = 960;
  const LOGICAL_H = 540;
  const SCENE_SCALE = 2;                 // 1920x1080 internal scene
  const MAX_OUTPUT_W = 2560;
  const MAX_OUTPUT_H = 1440;

  const Gfx = {
    canvas: null,          // original #game canvas (2D fallback)
    gpuCanvas: null,       // overlay canvas owned by the WebGPU compositor
    scene: null,           // offscreen HD scene canvas
    sceneCtx: null,
    ctx2d: null,
    mode: 'init',
    ready: false,
    failed: false,
    outputW: LOGICAL_W,
    outputH: LOGICAL_H,
    sceneW: LOGICAL_W * SCENE_SCALE,
    sceneH: LOGICAL_H * SCENE_SCALE,
    scale: SCENE_SCALE,
    renderScale: 1,
    dpr: 1,
    time: 0,
    mood: { color: [0.85, 0.74, 0.56], strength: 0.35, bloom: 0.55, grain: 1 },
    lowFx: false,
    _gpu: null,
    _force: null,
    _perfTime: 0,
    _perfFrames: 0,
    _warmup: 0,

    init(canvas) {
      this.canvas = canvas;
      if (!canvas) return this;
      const params = new URLSearchParams(location.search);
      this._force = params.get('renderer');

      // The scene is always painted at 2x logical resolution (HD 1920x1080).
      this.scene = document.createElement('canvas');
      this._setScale(SCENE_SCALE);
      this.scene.setAttribute('aria-hidden', 'true');
      this.sceneCtx = this.scene.getContext('2d', { alpha: false, desynchronized: false });
      if (this.sceneCtx) {
        this.sceneCtx.imageSmoothingEnabled = true;
        this.sceneCtx.imageSmoothingQuality = 'high';
      }
      this.ctx2d = canvas.getContext('2d', { alpha: false });
      this.resize();

      // Keep the backing store matched to the display, capped for consistency.
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
      if (window.ResizeObserver) {
        try {
          this._ro = new ResizeObserver(() => this.resize());
          this._ro.observe(canvas.parentElement || document.body);
        } catch (e) { /* ignore */ }
      }

      if (this._force === '2d') {
        this.mode = 'canvas';
        this.ready = true;
        return this;
      }
      this._initWebGPU()
        .then((ok) => {
          if (ok) {
            this.mode = 'webgpu';
            this.ready = true;
          } else {
            this.fallback('WebGPU is not available');
          }
        })
        .catch((err) => {
          console.warn('[gfx] WebGPU unavailable:', err && err.message || err);
          this.fallback(err && err.message || 'WebGPU initialisation failed');
        });
      return this;
    },

    resize() {
      const host = this.canvas && (this.canvas.parentElement || this.canvas);
      const rect = host ? host.getBoundingClientRect() : { width: LOGICAL_W, height: LOGICAL_H };
      const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      this.dpr = dpr;
      let w = Math.round((rect.width || LOGICAL_W) * dpr);
      let h = Math.round((rect.height || LOGICAL_H) * dpr);
      if (!w || !h) { w = LOGICAL_W; h = LOGICAL_H; }
      const cap = Math.min(1, MAX_OUTPUT_W / w, MAX_OUTPUT_H / h);
      w = Math.max(640, Math.round(w * cap));
      h = Math.max(360, Math.round(h * cap));
      this.outputW = w;
      this.outputH = h;

      this._applyCanvasSize();
      if (this.gpuCanvas) {
        this.gpuCanvas.width = w;
        this.gpuCanvas.height = h;
        if (this._gpu) this._gpu.resize(w, h);
      }
    },

    _applyCanvasSize() {
      if (!this.canvas) return;
      const s = this.mode === 'webgpu' ? 1 : this.renderScale;
      let cw = Math.max(640, Math.round(this.outputW * s));
      let ch = Math.max(360, Math.round(cw * 9 / 16));
      if (cw > this.outputW) { cw = this.outputW; ch = this.outputH; }
      if (this.canvas.width !== cw || this.canvas.height !== ch) {
        this.canvas.width = cw;
        this.canvas.height = ch;
      }
      if (this.ctx2d) {
        this.ctx2d.imageSmoothingEnabled = true;
        this.ctx2d.imageSmoothingQuality = 'high';
      }
    },

    _setScale(s) {
      this.scale = Math.max(1, Math.min(SCENE_SCALE, s));
      this.sceneW = Math.round(LOGICAL_W * this.scale);
      this.sceneH = Math.round(LOGICAL_H * this.scale);
      if (this.scene && (this.scene.width !== this.sceneW || this.scene.height !== this.sceneH)) {
        this.scene.width = this.sceneW;
        this.scene.height = this.sceneH;
      }
    },

    _adapt(dt) {
      // Keep the painting HD on capable machines, trade a little internal
      // resolution on slow software renderers instead of dropping frames.
      this._warmup += dt;
      if (this._warmup < 2) return;
      this._perfTime += dt;
      this._perfFrames++;
      if (this._perfFrames < 45) return;
      const avg = this._perfTime / this._perfFrames;
      this._perfTime = 0;
      this._perfFrames = 0;
      if (this.mode === 'webgpu') {
        if (avg > 0.022 && this.scale > 1.01) {
          this._setScale(Math.max(1, this.scale - 0.2));
        } else if (avg < 0.0185 && this.scale < SCENE_SCALE) {
          this._setScale(Math.min(SCENE_SCALE, this.scale + 0.1));
        }
      } else {
        let changed = false;
        if (avg > 0.023 && this.renderScale > 0.63) {
          this.renderScale = Math.max(0.63, this.renderScale - 0.12);
          changed = true;
        } else if (avg < 0.0185 && this.renderScale < 1) {
          this.renderScale = Math.min(1, this.renderScale + 0.06);
          changed = true;
        }
        if (changed) this._applyCanvasSize();
      }
      this.lowFx = this.mode === 'webgpu' ? this.scale < 1.3 : this.renderScale < 0.72;
    },

    fallback(reason) {
      if (this.failed) return;
      this.failed = true;
      this.mode = 'canvas';
      this.ready = true;
      if (this.gpuCanvas && this.gpuCanvas.parentNode) this.gpuCanvas.parentNode.removeChild(this.gpuCanvas);
      this.gpuCanvas = null;
      if (this._gpu) {
        try { this._gpu.destroy(); } catch (e) {}
        this._gpu = null;
      }
      if (this.canvas) {
        this.canvas.style.visibility = 'visible';
        this.canvas.removeAttribute('aria-hidden');
      }
      this._applyCanvasSize();
      console.info('[gfx] Canvas2D presentation active (' + reason + ').');
    },

    async _initWebGPU() {
      if (!navigator.gpu) return false;
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) return false;
      const device = await adapter.requestDevice();
      if (!device) return false;

      // Overlay canvas: the fallback canvas stays untouched, so a failure can
      // never leave the game with a poisoned WebGPU context and a black screen.
      const gpu = document.createElement('canvas');
      gpu.id = 'gpu';
      gpu.className = 'gfx-gpu';
      gpu.width = this.outputW;
      gpu.height = this.outputH;
      gpu.setAttribute('aria-hidden', 'true');
      const host = (this.canvas && this.canvas.parentElement) || document.body;
      host.insertBefore(gpu, this.canvas.nextSibling);
      this.gpuCanvas = gpu;

      let compositor;
      try {
        compositor = new GPUCompositor(gpu, device);
      } catch (err) {
        gpu.parentNode && gpu.parentNode.removeChild(gpu);
        this.gpuCanvas = null;
        throw err;
      }
      this._gpu = compositor;
      this.gpuCanvas.style.visibility = 'visible';
      // Hide the 2D canvas only after the first successful GPU frame.
      this._gpuFirstFrame = true;

      device.lost && device.lost.then((info) => {
        if (info && info.reason === 'destroyed') return;
        console.warn('[gfx] GPU device lost:', info && info.message);
        this.fallback('GPU device lost');
      });
      return true;
    },

    beginFrame() {
      if (this.mode === 'webgpu' && this.sceneCtx) {
        const sctx = this.sceneCtx;
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, this.sceneW, this.sceneH);
        sctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        return sctx;
      }
      // Canvas2D presentation draws straight into the visible HD surface:
      // no extra full-screen blit, no extra copy per frame.
      const ctx = this.ctx2d || this.sceneCtx;
      if (!ctx) return null;
      const cw = this.canvas ? this.canvas.width : this.outputW;
      const ch = this.canvas ? this.canvas.height : this.outputH;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const sx = cw / LOGICAL_W;
      const sy = ch / LOGICAL_H;
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      return ctx;
    },

    setMood(theme, opts) {
      if (!theme) return;
      const c = G.U.hexToRgb(theme.accent || '#c9a227');
      this.mood.color[0] = c.r / 255;
      this.mood.color[1] = c.g / 255;
      this.mood.color[2] = c.b / 255;
      this.mood.strength = opts && opts.strength != null ? opts.strength : 0.34;
      this.mood.bloom = opts && opts.bloom != null ? opts.bloom : 0.55;
      this.mood.grain = opts && opts.grain != null ? opts.grain : 1;
    },

    present(dt) {
      this.time += dt || 0;
      this._adapt(dt || 0);
      if (this.mode === 'webgpu' && this._gpu && this.gpuCanvas) {
        try {
          this._gpu.frame(this.scene, this.outputW, this.outputH, this.time, this.mood);
          if (this._gpuFirstFrame) {
            this._gpuFirstFrame = false;
            if (this.canvas) {
              this.canvas.style.visibility = 'hidden';
              this.canvas.setAttribute('aria-hidden', 'true');
            }
          }
          return;
        } catch (err) {
          console.warn('[gfx] WebGPU frame failed; switching to Canvas2D.', err);
          this.fallback(err && err.message || 'WebGPU frame failed');
        }
      }
      // Canvas2D already painted the visible surface in beginFrame().
    },

    /** Convert a client-space point to logical game coordinates. */
    toLogical(clientX, clientY) {
      const el = this.gpuCanvas && this.mode === 'webgpu' ? this.gpuCanvas : this.canvas;
      const r = el ? el.getBoundingClientRect() : { left: 0, top: 0, width: LOGICAL_W, height: LOGICAL_H };
      return {
        x: (clientX - r.left) / (r.width || 1) * LOGICAL_W,
        y: (clientY - r.top) / (r.height || 1) * LOGICAL_H
      };
    }
  };

  /* ---------------------------------------------------------------------- */
  /*  WebGPU compositor                                                      */
  /* ---------------------------------------------------------------------- */

  const WGSL_FULLSCREEN = `
struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vs(@builtin(vertex_index) i: u32) -> VSOut {
  var pts = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o: VSOut;
  o.pos = vec4f(pts[i], 0.0, 1.0);
  o.uv = pts[i] * vec2f(0.5, -0.5) + vec2f(0.5, 0.5);
  return o;
}
`;

  const WGSL_BRIGHT = WGSL_FULLSCREEN + `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let dims = vec2f(textureDimensions(src));
  let t = 1.0 / dims;
  let uv = in.uv;
  var c = textureSample(src, smp, uv).rgb * 0.25;
  c += textureSample(src, smp, uv + vec2f(-t.x, -t.y)).rgb * 0.125;
  c += textureSample(src, smp, uv + vec2f( t.x, -t.y)).rgb * 0.125;
  c += textureSample(src, smp, uv + vec2f(-t.x,  t.y)).rgb * 0.125;
  c += textureSample(src, smp, uv + vec2f( t.x,  t.y)).rgb * 0.125;
  c += textureSample(src, smp, uv + vec2f(-2.0*t.x, -2.0*t.y)).rgb * 0.0625;
  c += textureSample(src, smp, uv + vec2f( 2.0*t.x, -2.0*t.y)).rgb * 0.0625;
  c += textureSample(src, smp, uv + vec2f(-2.0*t.x,  2.0*t.y)).rgb * 0.0625;
  c += textureSample(src, smp, uv + vec2f( 2.0*t.x,  2.0*t.y)).rgb * 0.0625;
  let luma = dot(c, vec3f(0.2126, 0.7152, 0.0722));
  let knee = smoothstep(0.52, 0.86, luma);
  return vec4f(c * knee, 1.0);
}
`;

  const WGSL_COPY = WGSL_FULLSCREEN + `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  return textureSample(src, smp, in.uv);
}
`;

  const WGSL_BLUR = WGSL_FULLSCREEN + `
struct U { dir: vec2f, pad: vec2f };
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var<uniform> u: U;

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let dims = vec2f(textureDimensions(src));
  let texel = u.dir / dims;
  var c = textureSample(src, smp, in.uv).rgb * 0.227027;
  c += textureSample(src, smp, in.uv + texel * 1.384615).rgb * 0.316216;
  c += textureSample(src, smp, in.uv - texel * 1.384615).rgb * 0.316216;
  c += textureSample(src, smp, in.uv + texel * 3.230769).rgb * 0.070270;
  c += textureSample(src, smp, in.uv - texel * 3.230769).rgb * 0.070270;
  return vec4f(c, 1.0);
}
`;

  const WGSL_COMPOSITE = WGSL_FULLSCREEN + `
struct U {
  time: f32,
  bloom: f32,
  grain: f32,
  exposure: f32,
  mood: vec4f,
  res: vec2f,
  pad: vec2f,
};
@group(0) @binding(0) var sceneTex: texture_2d<f32>;
@group(0) @binding(1) var b0: texture_2d<f32>;
@group(0) @binding(2) var b1: texture_2d<f32>;
@group(0) @binding(3) var b2: texture_2d<f32>;
@group(0) @binding(4) var b3: texture_2d<f32>;
@group(0) @binding(5) var smp: sampler;
@group(0) @binding(6) var<uniform> u: U;

fn aces(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}

fn hash(p: vec2f) -> f32 {
  var q = fract(p * vec2f(123.34, 456.21));
  q += dot(q, q + 45.32);
  return fract(q.x * q.y);
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let uv = in.uv;
  let dims = vec2f(textureDimensions(sceneTex));
  let centered = uv - vec2f(0.5);
  let ca = centered * dot(centered, centered) * 0.006;
  let r = textureSample(sceneTex, smp, uv + ca).r;
  let g = textureSample(sceneTex, smp, uv).g;
  let b = textureSample(sceneTex, smp, uv - ca).b;
  var col = vec3f(r, g, b);

  // unsharp mask for a crisp, painted edge at HD
  let t = 1.0 / dims;
  let blur4 = (
    textureSample(sceneTex, smp, uv + vec2f( t.x, 0.0)).rgb +
    textureSample(sceneTex, smp, uv + vec2f(-t.x, 0.0)).rgb +
    textureSample(sceneTex, smp, uv + vec2f(0.0,  t.y)).rgb +
    textureSample(sceneTex, smp, uv + vec2f(0.0, -t.y)).rgb
  ) * 0.25;
  col = mix(col, blur4, 0.06);
  col += (col - blur4) * 0.22;

  let bloom = textureSample(b0, smp, uv).rgb * 0.44 +
              textureSample(b1, smp, uv).rgb * 0.28 +
              textureSample(b2, smp, uv).rgb * 0.18 +
              textureSample(b3, smp, uv).rgb * 0.10;
  col += bloom * u.bloom;

  // filmic response + gentle contrast
  col = aces(col * u.exposure);
  col = pow(col, vec3f(0.92));
  col = mix(col, col * u.mood.rgb * 1.34, u.mood.a * 0.32);
  let luma = dot(col, vec3f(0.2126, 0.7152, 0.0722));
  col = mix(vec3f(luma), col, 1.06);
  col += vec3f(0.010, 0.012, 0.018) * (1.0 - luma);

  // paper mottling: low-frequency pigment variation over the whole painting
  let mott = sin(uv.x * 420.0 + sin(uv.y * 310.0)) * sin(uv.y * 360.0 + uv.x * 90.0);
  col *= 0.985 + (mott * 0.5 + 0.5) * 0.03;

  // vignette
  let vd = length(centered * vec2f(1.0, 1.12));
  col *= 1.0 - smoothstep(0.36, 0.78, vd) * 0.36;

  // fine animated grain + dither (keeps gradients from banding at HD)
  let n = hash(uv * u.res + vec2f(u.time * 37.0, u.time * 19.0)) - 0.5;
  col += n * (0.022 * u.grain);
  col += (hash(uv * u.res * 1.7) - 0.5) / 255.0;

  return vec4f(col, 1.0);
}
`;

  class GPUCompositor {
    constructor(canvas, device) {
      this.canvas = canvas;
      this.device = device;
      this.format = navigator.gpu.getPreferredCanvasFormat();
      this.context = canvas.getContext('webgpu');
      if (!this.context) throw new Error('Unable to create WebGPU canvas context');
      this.context.configure({ device, format: this.format, alphaMode: 'opaque' });

      const d = device;
      this.sampler = d.createSampler({
        magFilter: 'linear', minFilter: 'linear',
        addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge'
      });
      this.blurU = d.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      this.compU = d.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

      this.brightPipe = this._pipeline(WGSL_BRIGHT);
      this.copyPipe = this._pipeline(WGSL_COPY);
      this.blurPipe = this._pipeline(WGSL_BLUR, { uniform: true });
      this.compPipe = this._pipeline(WGSL_COMPOSITE, { composite: true });

      this.brightLayout = this.brightPipe.getBindGroupLayout(0);
      this.copyLayout = this.copyPipe.getBindGroupLayout(0);
      this.blurLayout = this.blurPipe.getBindGroupLayout(0);
      this.compLayout = this.compPipe.getBindGroupLayout(0);

      this._size = { w: 0, h: 0 };
      this._sceneTex = null;
      this._bloom = [];
      this._temp = [];
      this._resize(1, 1, true);
    }

    _pipeline(code, opts) {
      opts = opts || {};
      const d = this.device;
      const module = d.createShaderModule({ code });
      let entries;
      if (opts.composite) {
        entries = [
          { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 5, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
          { binding: 6, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform', minBindingSize: 48 } }
        ];
      } else if (opts.uniform) {
        entries = [
          { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
          { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform', minBindingSize: 16 } }
        ];
      } else {
        entries = [
          { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
          { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } }
        ];
      }
      const layout = d.createBindGroupLayout({ entries });
      return d.createRenderPipeline({
        layout: d.createPipelineLayout({ bindGroupLayouts: [layout] }),
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: 'fs', targets: [{ format: this.format }] },
        primitive: { topology: 'triangle-list' },
        multisample: { count: 1 }
      });
    }

    resize(w, h) {
      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
      this._resize(w, h);
    }

    _resize(w, h, force) {
      if (!force && this._size.w === w && this._size.h === h) return;
      this._size = { w: Math.max(2, w | 0), h: Math.max(2, h | 0) };
      const d = this.device;
      const usages = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT |
                     GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC;
      const mk = (ww, hh) => {
        const t = d.createTexture({
          size: [Math.max(1, ww), Math.max(1, hh)],
          format: 'rgba8unorm',
          usage: usages
        });
        return { tex: t, view: t.createView() };
      };
      if (this._sceneTex) {
        try { this._sceneTex.tex.destroy(); } catch (e) {}
        for (const b of this._bloom) try { b.tex.destroy(); } catch (e) {}
        for (const b of this._temp) try { b.tex.destroy(); } catch (e) {}
      }
      // The scene texture mirrors the 2x game scene, not the display.
      this._sceneTex = mk(Gfx.sceneW, Gfx.sceneH);
      this._bloom = [];
      this._temp = [];
      for (let i = 0; i < 4; i++) {
        const ww = Math.max(2, this._size.w >> (i + 1));
        const hh = Math.max(2, this._size.h >> (i + 1));
        this._bloom.push(mk(ww, hh));
        this._temp.push(mk(ww, hh));
      }
      this._brightBG = null;
      this._copyBG = [];
      this._blurBG = [];
      this._compBG = null;
      this._bgSize = '';
    }

    _writeScene(scene) {
      const d = this.device;
      if (!this._sceneTex || this._sceneTex.tex.width !== scene.width ||
          this._sceneTex.tex.height !== scene.height) {
        if (this._sceneTex) try { this._sceneTex.tex.destroy(); } catch (e) {}
        const t = d.createTexture({
          size: [scene.width, scene.height],
          format: 'rgba8unorm',
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST |
                 GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT
        });
        this._sceneTex = { tex: t, view: t.createView() };
        this._brightBG = null;
        this._compBG = null;
      }
      d.queue.copyExternalImageToTexture(
        { source: scene, flipY: false },
        { texture: this._sceneTex.tex },
        [scene.width, scene.height]
      );
      if (!this._brightBG) {
        this._brightBG = d.createBindGroup({
          layout: this.brightLayout,
          entries: [
            { binding: 0, resource: this._sceneTex.view },
            { binding: 1, resource: this.sampler }
          ]
        });
      }
    }

    _ensureBindGroups() {
      const d = this.device;
      if (!this._copyBG.length) {
        this._copyBG = [];
        for (let i = 0; i < 4; i++) {
          this._copyBG.push(d.createBindGroup({
            layout: this.copyLayout,
            entries: [
              { binding: 0, resource: i === 0 ? this._sceneTex.view : this._bloom[i - 1].view },
              { binding: 1, resource: this.sampler }
            ]
          }));
        }
      }
      if (!this._blurBG.length) {
        this._blurBG = [];
        for (let i = 0; i < 4; i++) {
          this._blurBG.push(d.createBindGroup({
            layout: this.blurLayout,
            entries: [
              { binding: 0, resource: this._bloom[i].view },
              { binding: 1, resource: this.sampler },
              { binding: 2, resource: { buffer: this.blurU } }
            ]
          }));
        }
      }
      if (!this._compBG) {
        this._compBG = d.createBindGroup({
          layout: this.compLayout,
          entries: [
            { binding: 0, resource: this._sceneTex.view },
            { binding: 1, resource: this._bloom[0].view },
            { binding: 2, resource: this._bloom[1].view },
            { binding: 3, resource: this._bloom[2].view },
            { binding: 4, resource: this._bloom[3].view },
            { binding: 5, resource: this.sampler },
            { binding: 6, resource: { buffer: this.compU } }
          ]
        });
      }
    }

    frame(scene, outW, outH, time, mood) {
      const d = this.device;
      this.resize(outW, outH);
      this._writeScene(scene);
      this._ensureBindGroups();
      if (this._bgSize !== this._size.w + 'x' + this._size.h) {
        this._bgSize = this._size.w + 'x' + this._size.h;
        this._copyBG = [];
        this._blurBG = [];
        this._compBG = null;
        this._ensureBindGroups();
      }

      const pass = (view, pipeline, bg, clear) => {
        const enc = d.createCommandEncoder();
        const rp = enc.beginRenderPass({
          colorAttachments: [{
            view,
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
            loadOp: clear ? 'clear' : 'load',
            storeOp: 'store'
          }]
        });
        rp.setPipeline(pipeline);
        rp.setBindGroup(0, bg);
        rp.draw(3, 1, 0, 0);
        rp.end();
        d.queue.submit([enc.finish()]);
      };

      // bright pass -> bloom level 0
      pass(this._bloom[0].view, this.brightPipe, this._brightBG, true);
      // downsample chain
      for (let i = 1; i < 4; i++) {
        pass(this._bloom[i].view, this.copyPipe, this._copyBG[i], true);
      }
      // separable blur at each level
      for (let i = 0; i < 4; i++) {
        d.queue.writeBuffer(this.blurU, 0, new Float32Array([1, 0, 0, 0]));
        pass(this._temp[i].view, this.blurPipe, this._blurBG[i], true);
        const tempBG = d.createBindGroup({
          layout: this.blurLayout,
          entries: [
            { binding: 0, resource: this._temp[i].view },
            { binding: 1, resource: this.sampler },
            { binding: 2, resource: { buffer: this.blurU } }
          ]
        });
        d.queue.writeBuffer(this.blurU, 0, new Float32Array([0, 1, 0, 0]));
        pass(this._bloom[i].view, this.blurPipe, tempBG, true);
      }

      const u = new Float32Array(12);
      u[0] = time;
      u[1] = mood ? mood.bloom : 0.55;
      u[2] = mood ? mood.grain : 1;
      u[3] = 1.04;
      u[4] = mood ? mood.color[0] : 0.85;
      u[5] = mood ? mood.color[1] : 0.74;
      u[6] = mood ? mood.color[2] : 0.56;
      u[7] = mood ? mood.strength : 0.34;
      u[8] = this._size.w;
      u[9] = this._size.h;
      u[10] = 0; u[11] = 0;
      d.queue.writeBuffer(this.compU, 0, u);

      const view = this.context.getCurrentTexture().createView();
      const bg = d.createBindGroup({
        layout: this.compLayout,
        entries: [
          { binding: 0, resource: this._sceneTex.view },
          { binding: 1, resource: this._bloom[0].view },
          { binding: 2, resource: this._bloom[1].view },
          { binding: 3, resource: this._bloom[2].view },
          { binding: 4, resource: this._bloom[3].view },
          { binding: 5, resource: this.sampler },
          { binding: 6, resource: { buffer: this.compU } }
        ]
      });
      pass(view, this.compPipe, bg, true);
    }

    destroy() {
      try { this.context.unconfigure(); } catch (e) {}
      if (this._sceneTex) try { this._sceneTex.tex.destroy(); } catch (e) {}
      for (const b of this._bloom) try { b.tex.destroy(); } catch (e) {}
      for (const b of this._temp) try { b.tex.destroy(); } catch (e) {}
    }
  }

  G.Gfx = Gfx;
})(window.G);
