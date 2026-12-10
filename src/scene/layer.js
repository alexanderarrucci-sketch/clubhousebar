// One WebGL layer of drifting props with amber light trails.
// The hero uses two: a sharp one behind the headline and a soft,
// out-of-focus one in front of it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeMaterials, PROPS } from './objects.js';

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Trail buffer: a single "heat" channel. Each frame it takes the props'
// silhouettes, keeps a decayed, slightly diffused copy of last frame,
// and lets the heat rise a touch like warm air off a lamp.
const TRAIL_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tPrev;
  uniform float decay;
  uniform vec2 texel;
  uniform vec2 drift;
  varying vec2 vUv;
  void main() {
    float a = texture2D(tScene, vUv).a;
    vec2 p = vUv - drift;
    float prev = 0.25 * (
      texture2D(tPrev, p + vec2(texel.x, 0.0)).r +
      texture2D(tPrev, p - vec2(texel.x, 0.0)).r +
      texture2D(tPrev, p + vec2(0.0, texel.y)).r +
      texture2D(tPrev, p - vec2(0.0, texel.y)).r);
    float heat = max(a * 0.6, prev * decay);
    gl_FragColor = vec4(heat, 0.0, 0.0, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tTrail;
  uniform float strength;
  uniform float opacity;
  varying vec2 vUv;
  vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  void main() {
    vec4 s = texture2D(tScene, vUv);           // premultiplied, linear
    float h = texture2D(tTrail, vUv).r * strength;
    // amber that cools to ember red as it fades
    vec3 trail = mix(vec3(0.55, 0.12, 0.02), vec3(1.0, 0.5, 0.12), clamp(h * 1.6, 0.0, 1.0)) * h;
    float cover = 1.0 - s.a;
    vec3 col = s.rgb + trail * cover;
    float a = clamp(s.a + h * 0.85 * cover, 0.0, 1.0);
    vec3 c = col / max(a, 1e-4);
    c = pow(aces(c * 1.1), vec3(1.0 / 2.2));
    a *= opacity;
    gl_FragColor = vec4(c * a, a);
  }
`;

const rand = (a, b) => a + Math.random() * (b - a);

export class PropLayer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} opts
   * @param {string[]} opts.props   keys from PROPS
   * @param {[number, number]} opts.depth  z range (camera sits at z=10)
   * @param {number} opts.scale
   * @param {number} opts.speed     drift speed, world units / second
   * @param {number} opts.dpr       max device pixel ratio
   * @param {number} opts.msaa
   * @param {boolean} opts.still    reduced motion: no drift, no trails
   */
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(0, 0, 10);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // lamp light: warm key from above-left, cool-ish rim from behind-right
    const key = new THREE.PointLight(0xffb060, 90, 0, 2);
    key.position.set(-4, 5, 6);
    const fill = new THREE.PointLight(0xff8a3a, 25, 0, 2);
    fill.position.set(5, -2, 4);
    const rim = new THREE.DirectionalLight(0xffe2b8, 1.6);
    rim.position.set(3, 4, -6);
    this.scene.add(key, fill, rim, new THREE.AmbientLight(0x3a2416, 1.2));

    const mats = makeMaterials();
    this.items = opts.props.map((name, i) => {
      const obj = PROPS[name](mats);
      obj.scale.multiplyScalar(opts.scale);
      this.scene.add(obj);
      const n = opts.props.length;
      return {
        obj,
        z: rand(opts.depth[0], opts.depth[1]),
        lane: ((i + 0.5) / n) * 2 - 1, // spread lanes top to bottom
        dir: i % 2 ? -1 : 1,
        speed: opts.speed * rand(0.7, 1.3),
        // foreground props start at the edges so the headline is clear on load
        x0: opts.startAtEdges ? (Math.random() < 0.5 ? rand(0, 0.08) : rand(0.92, 1)) : rand(0, 1),
        bob: rand(0.15, 0.35),
        bobF: rand(0.25, 0.5),
        phase: rand(0, Math.PI * 2),
        spin: new THREE.Vector3(rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.3, 0.3)),
        rot0: new THREE.Euler(rand(-0.6, 0.6), rand(0, 6), rand(-0.5, 0.5)),
      };
    });
    // shuffle lanes so neighbours in the list are not neighbours on screen
    const lanes = this.items.map((it) => it.lane).sort(() => Math.random() - 0.5);
    this.items.forEach((it, i) => (it.lane = lanes[i]));

    // post: scene -> trail heat (ping-pong) -> composite
    this.sceneRT = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: opts.msaa ?? 0,
    });
    const trailOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.trailA = new THREE.WebGLRenderTarget(1, 1, trailOpts);
    this.trailB = new THREE.WebGLRenderTarget(1, 1, trailOpts);

    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.trailMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: TRAIL_FRAG,
      uniforms: {
        tScene: { value: null },
        tPrev: { value: null },
        decay: { value: 0.95 },
        texel: { value: new THREE.Vector2() },
        drift: { value: new THREE.Vector2(0, 0.0007) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tTrail: { value: null },
        strength: { value: opts.still ? 0 : (opts.trail ?? 1.1) },
        opacity: { value: 1 },
      },
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    });
    this.trailScene = new THREE.Scene();
    this.trailScene.add(new THREE.Mesh(quadGeo, this.trailMat));
    this.compScene = new THREE.Scene();
    this.compScene.add(new THREE.Mesh(quadGeo, this.compMat));

    this.time = rand(0, 20);
    this.scroll = 0; // 0..1, how far the hero has scrolled away
    this.boost = 0; // extra drift from scroll velocity
    this.pointer = new THREE.Vector2();
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const pw = Math.max(1, Math.floor(w * dpr));
    const ph = Math.max(1, Math.floor(h * dpr));
    this.sceneRT.setSize(pw, ph);
    const tw = Math.max(1, pw >> 1);
    const th = Math.max(1, ph >> 1);
    this.trailA.setSize(tw, th);
    this.trailB.setSize(tw, th);
    this.trailMat.uniforms.texel.value.set(1 / tw, 1 / th);
    this.narrow = w < 720;
  }

  // half-extent of the visible area at depth z
  viewAt(z) {
    const d = this.camera.position.z - z;
    const hh = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * d;
    return { hw: hh * this.camera.aspect, hh };
  }

  step(dt) {
    const still = this.opts.still;
    if (!still) this.time += dt * (1 + this.boost);
    const t = this.time;

    // camera leans toward the pointer a little
    this.camera.position.x += (this.pointer.x * 0.35 - this.camera.position.x) * 0.04;
    this.camera.position.y += (this.pointer.y * 0.25 - this.camera.position.y) * 0.04;
    this.camera.lookAt(0, 0, 0);

    for (const it of this.items) {
      const { hw, hh } = this.viewAt(it.z);
      const margin = 1.4 * this.opts.scale;
      const span = 2 * (hw + margin);
      let u = (it.x0 + (it.dir * it.speed * t) / span) % 1;
      if (u < 0) u += 1;
      const x = -hw - margin + u * span;
      // near layers rise faster as you scroll (parallax)
      const depthK = 1 + (it.z + 6) * 0.18;
      const y =
        it.lane * hh * (this.narrow ? 0.82 : 0.72) +
        Math.sin(t * it.bobF + it.phase) * it.bob +
        this.scroll * hh * 1.2 * depthK;
      it.obj.position.set(x, y, it.z);
      it.obj.rotation.set(
        it.rot0.x + it.spin.x * t,
        it.rot0.y + it.spin.y * t,
        it.rot0.z + it.spin.z * t,
      );
    }
  }

  render() {
    const r = this.renderer;
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(this.scene, this.camera);

    this.trailMat.uniforms.tScene.value = this.sceneRT.texture;
    this.trailMat.uniforms.tPrev.value = this.trailA.texture;
    r.setRenderTarget(this.trailB);
    r.render(this.trailScene, this.quadCam);
    [this.trailA, this.trailB] = [this.trailB, this.trailA];

    this.compMat.uniforms.tScene.value = this.sceneRT.texture;
    this.compMat.uniforms.tTrail.value = this.trailA.texture;
    r.setRenderTarget(null);
    r.render(this.compScene, this.quadCam);
  }

  frame(dt) {
    // keep trail length steady regardless of frame rate
    this.trailMat.uniforms.decay.value = Math.pow(Math.min(0.975, 0.955 + Math.min(this.boost, 2) * 0.008), dt * 60);
    this.step(dt);
    this.boost *= Math.pow(0.93, dt * 60);
    this.render();
  }
}
