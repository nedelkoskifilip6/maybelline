import * as THREE from 'three';

type BeautyCategory = 'face' | 'lips' | 'eyes' | 'blush' | 'complexion';
type BeautyUniverseOptions = { reducedMotion?: boolean };

const CATEGORIES: BeautyCategory[] = ['face', 'lips', 'eyes', 'blush', 'complexion'];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smoothstep = (min: number, max: number, value: number) => {
  const t = clamp((value - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
};

// A single seeded geometry survives the complete transition. No second star field
// is crossfaded in: every visible star is the destination of a powder particle.
const vertexShader = /* glsl */ `
  attribute vec3 aPowder;
  attribute vec3 aStar;
  attribute float aSeed;
  attribute float aSize;
  attribute float aGroup;
  uniform float uProgress;
  uniform float uMorphStart;
  uniform float uTime;
  uniform float uFlowTime;
  uniform float uAspect;
  uniform float uDustAspect;
  uniform float uDustDensity;
  uniform float uPixelRatio;
  uniform float uCameraZ;
  uniform float uSelected;
  uniform float uSelection;
  uniform float uMotion;
  uniform vec2 uPointer;
  uniform vec2 uOrigin;
  varying float vMaterial;
  varying float vAlpha;
  varying float vSeed;
  varying float vHighlight;
  varying float vSparkle;
  varying float vDustGlint;

  vec2 categoryCenter(float group) {
    if (group < .5) return vec2(-.58, .08);
    if (group < 1.5) return vec2(-.10, .50);
    if (group < 2.5) return vec2(.48, .12);
    if (group < 3.5) return vec2(.16, -.46);
    return vec2(-.61, -.43);
  }

  void main() {
    // Touch scrolling has no introductory hold: the same grains begin their
    // transformation on the first gesture, before the hero copy leaves.
    float escape = smoothstep(.025 * uMorphStart, .43, uProgress);
    float reveal = smoothstep(.15 * uMorphStart, .94, uProgress);
    float material = smoothstep(.23 * uMorphStart, .72, uProgress);
    float originalHalfHeight = 3.5618;
    vec2 emitter = vec2((uOrigin.x * 2. - 1.) * uAspect, 1. - uOrigin.y * 2.) * originalHalfHeight;
    // Staggered lifetimes form a continuous shower from the lower bristle edge.
    // Fade each grain before it wraps, so no visible grain jumps back upward.
    float age = fract(aSeed + uFlowTime / (3.8 + aSize * 2.4));
    float fall = age * .45 + age * age * 2.25;
    vec3 dust = vec3(emitter + aPowder.xy * vec2(uDustAspect, 1.), aPowder.z);
    dust.y += aPowder.x * .35 - fall;
    dust.x += (aPowder.x * age * .85 + sin(uFlowTime * .48 + aSeed * 26.) * age * .025 * uMotion) * uDustAspect;
    dust.z += age * (aSeed - .5) * .25;
    float lifetime = smoothstep(.0, .06, age) * (1. - smoothstep(.66, 1., age));
    float stream = step(fract(aSeed * 39.73), uDustDensity);
    float dustVisibility = mix(lifetime * stream, 1., smoothstep(.04 * uMorphStart, .43, uProgress));

    // Small powder arcs preserve the physical source before the camera retreats.
    float flight = escape * (1. - reveal);
    dust.x += flight * (-1.6 + aSeed * 2.9) * uAspect;
    dust.y += flight * (1.3 + sin(aSeed * 18.) * .6);
    dust.z += flight * (aSeed * 4. - .6);
    dust.xy += vec2(sin(uTime * .19 + aSeed * 30.), cos(uTime * .17 + aSeed * 23.)) * .018 * uMotion;

    float selected = 1. - smoothstep(.1, .6, abs(aGroup - uSelected));
    selected *= step(-.5, uSelected) * uSelection;
    vec2 destination = mix(aStar.xy, categoryCenter(aGroup) + aStar.xy * .22, selected * .54);
    float starZ = aStar.z + selected * .42;
    float perspective = (uCameraZ - starZ) / 8.;
    vec3 star = vec3(destination * vec2(uAspect, 1.) * originalHalfHeight * perspective, starZ);
    star.xy += uPointer * (.09 + aSeed * .17) * material;
    star.xy += vec2(sin(uTime * .035 + aSeed * 12.), cos(uTime * .029 + aSeed * 17.)) * .028 * uMotion;

    // Slightly different trajectories keep the field organic while retaining
    // exact, deterministic positions when scrolling in either direction.
    float individualReveal = smoothstep(.0, 1., clamp(reveal + (aSeed - .5) * .10 * sin(reveal * 3.14159265), 0., 1.));
    vec3 point = mix(dust, star, individualReveal);
    point.xy += sin(reveal * 3.14159265) * vec2(sin(aSeed * 24.), cos(aSeed * 31.)) * .20;
    vec4 viewPosition = modelViewMatrix * vec4(point, 1.);
    gl_Position = projectionMatrix * viewPosition;

    // A few falling grains catch warm light; they remain part of this geometry.
    float glintGrain = step(.86, fract(aSeed * 71.31));
    float glintWave = pow(.5 + .5 * sin(uTime * (1.2 + aSeed * .7) + aSeed * 45.), 6.);
    float glintPulse = mix(.55, .18 + glintWave * .82, uMotion);
    vDustGlint = glintGrain * glintPulse;
    float powderSize = (1.8 + pow(aSize, 2.) * 4.4 + glintGrain * (2. + glintPulse * 4.)) * (1. + escape * .45);
    float starSize = 2.2 + pow(aSize, 6.) * 9.6;
    gl_PointSize = clamp(mix(powderSize, starSize, material) * uPixelRatio * (8. / -viewPosition.z), .7, 24.);
    vMaterial = material;
    float dustAlpha = (.20 + aSize * .26 + escape * .12 + vDustGlint * .34) * dustVisibility;
    float starAlpha = .54 + aSize * .44;
    float twinkle = 1. - .17 * (sin(uTime * (.38 + aSeed * .5) + aSeed * 50.) * .5 + .5) * uMotion;
    vAlpha = mix(dustAlpha, starAlpha, material) * twinkle;
    vAlpha *= 1. + selected * .35;
    vSeed = aSeed;
    vHighlight = selected;
    vSparkle = smoothstep(.986, 1., aSize);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying float vMaterial;
  varying float vAlpha;
  varying float vSeed;
  varying float vHighlight;
  varying float vSparkle;
  varying float vDustGlint;
  void main() {
    vec2 uv = gl_PointCoord - .5;
    float radius = length(uv) * 2.;
    if (radius > 1.) discard;
    float powder = exp(-radius * radius * 3.9) * (1. - smoothstep(.62, 1., radius));
    float core = exp(-radius * radius * 6.2);
    float halo = exp(-radius * radius * 2.8) * .17 * (1. - smoothstep(.0, 1., radius));
    vec2 axis = abs(uv);
    float rays = exp(-axis.x * 28.) * exp(-axis.y * 7.) + exp(-axis.y * 28.) * exp(-axis.x * 7.);
    powder += vDustGlint * (core * .45 + rays * .35);
    float star = core + halo + rays * vSparkle * .15;
    float shape = mix(powder, star, vMaterial);
    vec3 rose = mix(vec3(.82, .39, .48), vec3(.94, .66, .53), vSeed);
    rose = mix(rose, vec3(1., .91, .74), vDustGlint * .9);
    vec3 champagne = mix(vec3(.89, .75, .67), vec3(.86, .91, 1.), smoothstep(.55, .95, vSeed));
    champagne = mix(champagne, vec3(1., .65, .74), vHighlight * .42);
    vec3 color = mix(rose, champagne, vMaterial);
    gl_FragColor = vec4(color, min(.94, shape * vAlpha));
  }
`;

export class BeautyUniverse {
  private readonly canvas: HTMLCanvasElement;
  private readonly reducedMotion: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(48, 1, .1, 45);
  private geometry: THREE.BufferGeometry | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private points: THREE.Points | null = null;
  private observer: IntersectionObserver | null = null;
  private frame = 0;
  private visible = true;
  private lostContext = false;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private flowElapsed = 0;
  private selectionTarget = 0;
  private pointerTarget = new THREE.Vector2();
  private readonly pointer = new THREE.Vector2();
  private readonly origin = new THREE.Vector2(.648, .570);
  private progress = 0;
  private dustScale = 1;
  private viewportWidth = 0;
  private viewportHeight = 0;

  constructor(canvas: HTMLCanvasElement, options: BeautyUniverseOptions = {}) {
    this.canvas = canvas;
    this.reducedMotion = options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power', depth: false, stencil: false });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.3 : 1.7));
      this.camera.position.z = 8;
      this.createParticles(2800);
      this.resize();
      this.canvas.addEventListener('webglcontextlost', this.onContextLost);
      this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      if ('IntersectionObserver' in window) {
        this.observer = new IntersectionObserver(([entry]) => {
          this.visible = entry?.isIntersecting ?? true;
          this.updateLoop();
        }, { rootMargin: '80px' });
        this.observer.observe(canvas);
      }
      this.updateLoop();
    } catch {
      // The editorial background remains a complete visual fallback when a
      // browser blocks WebGL. Initializing the rest of the site must continue.
      this.geometry?.dispose();
      this.material?.dispose();
      this.renderer?.dispose();
      this.renderer = null;
      this.canvas.hidden = true;
    }
  }

  private createParticles(count: number) {
    let state = 0x6c8e9cf5;
    const random = () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
    const powder = new Float32Array(count * 3);
    const stars = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const groups = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(-2 * Math.log(Math.max(.0001, random()))) * .14;
      powder[i * 3] = Math.cos(angle) * radius * .8 + (random() - .5) * .025;
      powder[i * 3 + 1] = -random() * .025;
      powder[i * 3 + 2] = (random() - .5) * .3;
      let x = (random() * 2 - 1) * 1.3;
      let y = (random() * 2 - 1) * 1.3;
      if (i % 8 === 0) {
        const arm = random() * Math.PI * 4;
        const r = .12 + random() * .8;
        x = Math.cos(arm) * r;
        y = Math.sin(arm) * r * .5 + x * .22;
      }
      stars[i * 3] = x;
      stars[i * 3 + 1] = y;
      stars[i * 3 + 2] = -6 + random() * 9;
      seeds[i] = random();
      sizes[i] = random();
      groups[i] = i % CATEGORIES.length;
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.geometry.setAttribute('aPowder', new THREE.BufferAttribute(powder, 3));
    this.geometry.setAttribute('aStar', new THREE.BufferAttribute(stars, 3));
    this.geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aGroup', new THREE.BufferAttribute(groups, 1));
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uProgress: { value: 0 },
        uMorphStart: { value: 1 },
        uTime: { value: 0 },
        uFlowTime: { value: 0 },
        uAspect: { value: 1 },
        uDustAspect: { value: 1 },
        uDustDensity: { value: .24 },
        uPixelRatio: { value: this.renderer?.getPixelRatio() ?? 1 },
        uCameraZ: { value: 8 },
        uSelected: { value: -1 },
        uSelection: { value: 0 },
        uMotion: { value: this.reducedMotion ? 0 : 1 },
        uPointer: { value: this.pointer },
        uOrigin: { value: this.origin },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  setProgress(value: number): void {
    if (!this.material || this.disposed) return;
    this.progress = Number.isFinite(value) ? clamp(value, 0, 1) : 0;
    this.material.uniforms.uProgress.value = this.progress;
    this.camera.position.z = 8 + smoothstep(.35, .95, this.progress) * 3.8;
    this.material.uniforms.uCameraZ.value = this.camera.position.z;
    if (this.reducedMotion) this.render();
  }

  setPointer(x: number, y: number): void {
    if (this.reducedMotion || this.disposed) return;
    this.pointerTarget.set(Number.isFinite(x) ? clamp(x, -1, 1) : 0, Number.isFinite(y) ? clamp(y, -1, 1) : 0);
  }

  /** Horizontal spread relative to the registered brush in the portrait. */
  setDustScale(scale: number): void {
    if (this.disposed) return;
    this.dustScale = Math.max(.01, scale);
    if (this.material) this.material.uniforms.uDustAspect.value = this.camera.aspect * this.dustScale;
    if (this.reducedMotion) this.render();
  }

  /** Optional registration point, in image/screen coordinates from 0 to 1. */
  setOrigin(x: number, y: number): void {
    if (this.disposed) return;
    this.origin.set(clamp(x, 0, 1), clamp(y, 0, 1));
    if (this.reducedMotion) this.render();
  }

  setCategory(category: BeautyCategory | null): void {
    if (!this.material || this.disposed) return;
    this.selectionTarget = category === null ? 0 : 1;
    if (category !== null) this.material.uniforms.uSelected.value = CATEGORIES.indexOf(category);
    if (this.reducedMotion) {
      this.material.uniforms.uSelection.value = this.selectionTarget;
      this.render();
    }
  }

  resize(): void {
    if (!this.renderer || this.disposed) return;
    const bounds = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(bounds.width || window.innerWidth));
    const height = Math.max(1, Math.round(bounds.height || window.innerHeight));
    // Safari's toolbar can emit resize events while the svh canvas is unchanged.
    // Reassigning its drawing-buffer size would clear it during the gesture.
    if(width!==this.viewportWidth || height!==this.viewportHeight){
      this.viewportWidth=width;
      this.viewportHeight=height;
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    if (this.material) {
      this.material.uniforms.uAspect.value = this.camera.aspect;
      // Preserve desktop choreography; remove the opening hold on mobile only.
      this.material.uniforms.uMorphStart.value = window.matchMedia('(max-width:760px)').matches ? 0 : 1;
      // Share the desktop density and scale horizontal spread to the visible brush.
      this.material.uniforms.uDustDensity.value = .24;
      this.material.uniforms.uDustAspect.value = this.camera.aspect * this.dustScale;
    }
    this.render();
  }

  private render(): void {
    if (this.disposed || this.lostContext || !this.renderer) return;
    this.renderer.render(this.scene, this.camera);
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    if (this.disposed || !this.visible || document.hidden || this.lostContext) return;
    const delta = this.lastTime ? Math.min((now - this.lastTime) / 1000, .05) : 0;
    this.lastTime = now;
    this.elapsed += delta;
    // Slow the live fall into the existing scroll choreography without resetting
    // its phase. Beyond this handoff, reverse scrolling retraces the same grains.
    this.flowElapsed += delta * (1 - smoothstep(.025, .20, this.progress));
    this.pointer.lerp(this.pointerTarget, 1 - Math.exp(-delta * 3.8));
    if (this.material) {
      this.material.uniforms.uTime.value = this.elapsed;
      this.material.uniforms.uFlowTime.value = this.flowElapsed;
      const current = this.material.uniforms.uSelection.value as number;
      this.material.uniforms.uSelection.value = current + (this.selectionTarget - current) * (1 - Math.exp(-delta * 4.5));
    }
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  };

  private updateLoop(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastTime = 0;
    if (this.disposed || this.lostContext || !this.visible || document.hidden || !this.renderer) return;
    if (this.reducedMotion) this.render();
    else this.frame = requestAnimationFrame(this.tick);
  }

  private readonly onVisibilityChange = () => this.updateLoop();
  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.lostContext = true;
    this.updateLoop();
  };
  private readonly onContextRestored = () => {
    this.lostContext = false;
    this.updateLoop();
  };

  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.points) this.scene.remove(this.points);
    this.geometry?.dispose();
    this.material?.dispose();
    this.renderer?.dispose();
    this.geometry = null;
    this.material = null;
    this.renderer = null;
    this.points = null;
  }
}
