import { Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, WebGLRenderer } from 'three'
import { SWEEP_TIME } from '../Preloader/windSweep'
import { getGust, introPending } from '../../lib/intro'

// Mist over the opening picture, drawn by one shader on a full-screen quad.
//
// At rest it lies in the valleys: the picture comes with a small "bed" image, baked from
// its depth map, that says where mist settles. Red is just behind each ridge, where valley
// fog sits; green is the haze of the far ridges; blue is the faces of the mountains, below
// each crest. Slowly drifting noise breaks it into wisps, so it seems to flow along the
// valleys. The billows on the faces are the same ones the gust brings in (below), still
// drifting on the last of the wind.
//
// As the picture scrolls away the mist rises over it from below, into the next section.
//
// When the preloader's wind sweeps the green away, there is mist behind it. Its front trails
// the leaves and clears from right to left, so the landscape comes out of the mist.

const RESOLUTION = 0.5 // of the screen's pixels; mist is soft, so this is plenty
const LAG = 0.55 // the mist is slower than the leaves: its front moves at this share of their pace
const CLEAR_TIME = 2.2 // seconds after the gust for what's left of the bank to clear
const EDGE_ROWS = 17 // samples of the gust's edge, top to bottom
const WIND = (25 * Math.PI) / 180 // the same angle the preloader's wind blows at

// How much mist there is at rest. 1 is as the bed was baked.
const VALLEY = 0.85
const HAZE = 0.45
const FACES = 0.85
const RISE = 0.85 // how high the mist gets as the picture scrolls away, as a share of its height
const DRIFT = 0.035 // how fast the billows on the faces drift left once the gust is over

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uBed;
  uniform vec2 uSize;        // canvas, in CSS pixels
  uniform float uImageAspect;
  uniform float uTime;
  uniform float uValley;
  uniform float uHaze;
  uniform float uFaces;
  uniform float uGust;       // 0 to 1, how much of the gust's bank is left
  uniform float uReach;      // how far behind its front the bank thins out, in screen widths
  uniform float uRise;       // height of the bank that rises from the foot of the picture
  uniform vec2 uFlow;        // how far the wind has carried the billows
  uniform float uEdge[${EDGE_ROWS}];
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 5; k++) { s += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; }
    return s / 0.96875;
  }

  // Where this point of the screen is on the picture, which covers the screen like
  // object-fit: cover.
  vec2 onPicture(vec2 uv) {
    float screenAspect = uSize.x / uSize.y;
    if (screenAspect > uImageAspect) uv.y = (uv.y - 0.5) * uImageAspect / screenAspect + 0.5;
    else uv.x = (uv.x - 0.5) * screenAspect / uImageAspect + 0.5;
    return uv;
  }

  float edgeAt(float fromTop) {
    float f = clamp(fromTop, 0.0, 1.0) * float(${EDGE_ROWS - 1});
    int i = int(min(floor(f), float(${EDGE_ROWS - 2})));
    return mix(uEdge[i], uEdge[i + 1], f - float(i));
  }

  void main() {
    vec2 picture = onPicture(vUv);
    vec4 bed = texture2D(uBed, picture);

    // Wisps, stretched sideways and finer towards the far ridges, so they keep perspective.
    // The far ones drift more slowly on screen for the same reason.
    float far = smoothstep(0.25, 0.85, picture.y);
    vec2 p = vec2(picture.x * uImageAspect, picture.y) * vec2(1.5, 5.0) * mix(1.0, 2.3, far);
    float t = uTime;
    vec2 warp = vec2(fbm(p * 0.55 + vec2(t * 0.013, 0.0)), fbm(p * 0.55 + vec2(5.2, 1.3) - vec2(t * 0.01, 0.0)));
    float wisps = fbm(p + vec2(t * 0.045, 0.0) + (warp - 0.5) * 1.6);
    float valley = smoothstep(0.18, 0.85, bed.r * (0.3 + 1.15 * wisps)) * uValley;
    float haze = bed.g * (0.25 + 0.6 * fbm(p * 0.4 + vec2(t * 0.02, 3.0))) * uHaze;

    // Billows, carried by the wind
    vec2 g = vec2(vUv.x * uSize.x / uSize.y, vUv.y) * 1.7 - uFlow;
    float billow = fbm(g + (vec2(fbm(g * 0.5 + 3.0), fbm(g * 0.5 + 7.0)) - 0.5) * 1.8);
    float thin = smoothstep(0.3, 0.7, fbm(g * 2.3 + 11.0));
    float faces = bed.b * smoothstep(0.36, 0.72, billow) * (0.6 + 0.4 * thin) * uFaces;

    float mist = 1.0 - (1.0 - valley) * (1.0 - haze) * (1.0 - faces);

    if (uGust > 0.001) {
      // A ragged front, and it lingers longest over the far ridges.
      float behind = max(vUv.x - edgeAt(1.0 - vUv.y) + (billow - 0.5) * 0.35, 0.0);
      float bank = exp(-behind / (uReach * (1.0 + 1.5 * bed.g)));
      float gust = uGust * smoothstep(0.2, 0.62, bank * (0.3 + billow)) * (0.7 + 0.3 * thin);
      mist = 1.0 - (1.0 - mist) * (1.0 - gust);
    }

    // The paper colour, so the mist reads as part of the drawing. Premultiplied.
    float a = min(mist, 0.94);

    // Solid at the very foot, where the page's own paper goes on from it
    if (uRise > 0.001) {
      float up = vUv.y / uRise;
      up += (0.5 - billow) * 1.3 * smoothstep(0.0, 0.4, up);
      a = 1.0 - (1.0 - a) * smoothstep(0.1, 1.0, up);
    }
    gl_FragColor = vec4(vec3(0.918, 0.875, 0.784) * a, a);
  }
`

export async function createMist(canvas, { bed, imageAspect }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  let texture
  try {
    texture = await new TextureLoader().loadAsync(bed)
  } catch (error) {
    renderer.dispose()
    throw error
  }

  const uniforms = {
    uBed: { value: texture },
    uSize: { value: [1, 1] },
    uImageAspect: { value: imageAspect },
    uTime: { value: 0 },
    uValley: { value: VALLEY },
    uHaze: { value: HAZE },
    uFaces: { value: FACES },
    uGust: { value: 0 },
    uReach: { value: 0.3 },
    uRise: { value: 0 },
    uFlow: { value: [0, 0] },
    uEdge: { value: new Float32Array(EDGE_ROWS) },
  }
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, blending: NoBlending })
  const geometry = new PlaneGeometry(2, 2)
  const scene = new Scene()
  scene.add(new Mesh(geometry, material))
  const camera = new OrthographicCamera()

  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * RESOLUTION)
    renderer.setSize(width, height, false)
    uniforms.uSize.value = [width, height]
  }

  // The bank of mist behind the preloader's gust, `t` seconds after the wind began.
  // Returns how far the gust has carried the billows.
  function blow(t, edgeX) {
    const after = Math.max(0, t - SWEEP_TIME) / CLEAR_TIME
    const left = after >= 1 ? 0 : 1 - after * after * (3 - 2 * after)
    // Carried with the wind, fast in the gust and slowing as it dies down.
    const carried = 1.3 * Math.min(t, SWEEP_TIME) + 1.3 * 0.9 * (1 - Math.exp(-Math.max(0, t - SWEEP_TIME) / 0.9))
    uniforms.uGust.value = left
    if (!left) return carried
    uniforms.uReach.value = 0.12 + 0.12 * Math.min(t, SWEEP_TIME)
    const edge = uniforms.uEdge.value
    for (let i = 0; i < EDGE_ROWS; i++) edge[i] = edgeX ? edgeX(t * LAG, i / (EDGE_ROWS - 1)) : 2
    return carried
  }

  // `time` is in seconds, on GSAP's clock. `scrolled` is how much of the picture has gone off
  // the top of the screen, from 0 to 1: the mist rises over the rest of it.
  function render(time, scrolled) {
    uniforms.uTime.value = time
    uniforms.uRise.value = RISE * Math.min(1, scrolled / 0.7)
    const gust = getGust()
    let carried = 0
    if (gust) carried = blow(time - gust.startedAt, gust.edgeX)
    else if (introPending()) blow(0, null) // still behind the green: all mist, ready for the gust
    else uniforms.uGust.value = 0
    // Along the gust, then on drifting left
    uniforms.uFlow.value = [-Math.cos(WIND) * carried - DRIFT * time, -Math.sin(WIND) * carried]
    renderer.render(scene, camera)
  }

  function dispose() {
    texture.dispose()
    material.dispose()
    geometry.dispose()
    renderer.dispose()
  }

  resize()
  return { render, resize, dispose }
}
