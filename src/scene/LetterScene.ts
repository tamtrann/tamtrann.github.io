import * as THREE from 'three';
import { Font, type FontData } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import typeface from './archivo-900.typeface.json';
import { BASE_TINT } from '../content/site';

/*
  Seven solid letters, T A M T R A N, live behind the whole page.
  Each section declares a formation (data-formation); scrolling between two sections moves every letter
  from one formation to the next with a small stagger and arc. The pointer pushes nearby letters through
  springs, and a click spins the letter under it. The page itself is the wall their shadows fall on.
*/

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
type FormationName = 'hero' | 'work' | 'about' | 'contact';

const WORD = ['T', 'A', 'M', 'T', 'R', 'A', 'N'];
const KERN: Record<string, number> = { TA: -0.11, TR: -0.03, RA: -0.06, AM: -0.01, AN: -0.01 };
const TRACK = 0.04;
const WORD_GAP = 0.34;
const PAPER = '#f2efe8';
const CAMERA_Z = 22;
const WALL_Z = -1.6;
const STAGGER = 0.05;

interface Letter {
  char: string;
  mesh: THREE.Mesh<TextGeometry, THREE.MeshPhysicalMaterial>;
  w: number;
  h: number;
  off: THREE.Vector3;
  vel: THREE.Vector3;
  rOff: THREE.Vector3;
  rVel: THREE.Vector3;
  delay: number;
  spin: number;
  phase: number;
}

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Khronos PBR Neutral as three.js applies it, used to find the linear colour that renders as the CSS paper. */
function neutral([r, g, b]: number[]) {
  const start = 0.76;
  const x = Math.min(r, g, b);
  const offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  let c = [r - offset, g - offset, b - offset];
  const peak = Math.max(...c);
  if (peak < start) return c;
  const d = 1 - start;
  const newPeak = 1 - (d * d) / (peak + d - start);
  c = c.map((v) => (v * newPeak) / peak);
  const mix = 1 - 1 / (0.15 * (peak - newPeak) + 1);
  return c.map((v) => v + (newPeak - v) * mix);
}

function compensatedBackground(css: string) {
  const target = new THREE.Color(css);
  const want = [target.r, target.g, target.b];
  let guess = [...want];
  for (let i = 0; i < 40; i++) {
    const got = neutral(guess);
    guess = guess.map((v, k) => Math.max(0, v + (want[k] - got[k])));
  }
  return new THREE.Color(guess[0], guess[1], guess[2]);
}

export class LetterScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 1, 80);
  private key = new THREE.DirectionalLight(0xfff6ec, 1.5);
  private letters: Letter[] = [];
  private formations: Record<FormationName, Pose[]> = { hero: [], work: [], about: [], contact: [] };
  private order: FormationName[] = [];
  private tops: number[] = [];
  private viewW = 1;
  private viewH = 1;
  private capH = 1;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private pointerActive = false;
  private pointerWorld = new THREE.Vector3(1e4, 1e4, 0);
  private pointerPrev = new THREE.Vector3(1e4, 1e4, 0);
  private pointerVel = new THREE.Vector3();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  private tint = new THREE.Color(BASE_TINT);
  private tintFrom: THREE.Color[] = [];
  private tintChangedAt = -10;
  private elapsed = 0;
  private last = performance.now();
  private frame = 0;
  private resizeObserver: ResizeObserver;
  private disposers: (() => void)[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    private sections: HTMLElement[],
    private reduced: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.background = compensatedBackground(PAPER);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.camera.position.set(0, 0, CAMERA_Z);

    // Key light from the upper left, so every letter drops a soft shadow down and right onto the page.
    this.key.position.set(-7, 9, 14);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 60;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 10;
    this.scene.add(this.key, this.key.target);

    const rim = new THREE.DirectionalLight(0xffffff, 1.1);
    rim.position.set(8, 4, -6);
    this.scene.add(rim);

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: 0x2a1a10, opacity: 0.13 }));
    wall.position.z = WALL_Z;
    wall.receiveShadow = true;
    this.scene.add(wall);

    this.buildLetters();
    this.order = this.sections.map((s) => s.dataset.formation as FormationName);

    this.resize = this.resize.bind(this);
    this.measure = this.measure.bind(this);
    this.resize();

    this.resizeObserver = new ResizeObserver(this.measure);
    this.resizeObserver.observe(document.body);
    this.listen(window, 'resize', this.resize);
    this.listen(window, 'pointermove', (e) => this.onPointer(e as PointerEvent));
    this.listen(window, 'pointerdown', (e) => this.onPointerDown(e as PointerEvent));
    this.listen(document.documentElement, 'pointerleave', () => (this.pointerActive = false));
    this.listen(window, 'blur', () => (this.pointerActive = false));

    this.tick = this.tick.bind(this);
    this.frame = requestAnimationFrame(this.tick);
  }

  setTint(css: string) {
    const next = new THREE.Color(css);
    if (next.equals(this.tint)) return;
    this.tintFrom = this.letters.map((l) => l.mesh.material.color.clone());
    this.tint = next;
    this.tintChangedAt = this.elapsed;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.disposers.forEach((d) => d());
    for (const l of this.letters) l.mesh.material.dispose();
    new Set(this.letters.map((l) => l.mesh.geometry)).forEach((g) => g.dispose());
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  private listen(target: EventTarget, type: string, handler: (e: Event) => void) {
    target.addEventListener(type, handler, { passive: true });
    this.disposers.push(() => target.removeEventListener(type, handler));
  }

  private buildLetters() {
    const font = new Font(typeface as unknown as FontData);
    const geometries = new Map<string, TextGeometry>();
    const random = seeded(7);
    WORD.forEach((char, i) => {
      let geometry = geometries.get(char);
      if (!geometry) {
        geometry = new TextGeometry(char, {
          font,
          size: 1,
          depth: 0.34,
          curveSegments: 10,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.024,
          bevelSegments: 6,
        });
        geometry.computeBoundingBox();
        const box = geometry.boundingBox!;
        geometry.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2);
        // Widen the glyphs to echo the expanded width the page's display type uses.
        geometry.scale(1.12, 1, 1);
        geometry.computeBoundingBox();
        geometry.computeVertexNormals();
        geometries.set(char, geometry);
      }
      const box = geometry.boundingBox!;
      // Glossy coloured plastic: a clear coat over a slightly rough base.
      const material = new THREE.MeshPhysicalMaterial({
        color: this.tint,
        roughness: 0.42,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        specularIntensity: 0.6,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.letters.push({
        char,
        mesh,
        w: box.max.x - box.min.x,
        h: box.max.y - box.min.y,
        off: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rOff: new THREE.Vector3(),
        rVel: new THREE.Vector3(),
        delay: 0.2 + i * 0.075,
        spin: (random() < 0.5 ? -1 : 1) * (0.8 + random() * 0.9),
        phase: random() * Math.PI * 2,
      });
    });
    this.capH = Math.max(...this.letters.map((l) => l.h));

    // Intro: every letter starts above the viewport and drops in on its spring.
    if (!this.reduced) {
      this.letters.forEach((l, i) => {
        l.off.set(0, 14 + i * 0.8, 0);
        l.rOff.set(0, 0, (i % 2 ? 1 : -1) * 0.6);
      });
    }
  }

  private advance(indices: number[]) {
    // Width of a line of letters at scale 1, and each letter's centre x from the line's left edge.
    const centers: number[] = [];
    let x = 0;
    indices.forEach((index, k) => {
      if (index < 0) {
        x += WORD_GAP;
        return;
      }
      const l = this.letters[index];
      centers.push(x + l.w / 2);
      x += l.w;
      const next = indices[k + 1];
      if (next !== undefined && next >= 0) x += TRACK + (KERN[l.char + this.letters[next].char] ?? 0);
    });
    return { width: x, centers };
  }

  private placeLine(indices: number[], s: number, left: number, baseline: number, into: Pose[]) {
    const { centers } = this.advance(indices);
    let c = 0;
    for (const index of indices) {
      if (index < 0) continue;
      into[index] = { x: left + centers[c++] * s, y: baseline + (this.capH / 2) * s, z: 0, rx: 0, ry: 0, rz: 0, s };
    }
  }

  private buildFormations() {
    const { viewW: W, viewH: H, capH } = this;
    const portrait = W / H < 0.9;
    const random = seeded(31);

    // Hero: TAM over TRAN, as large as the viewport allows.
    const line1 = [0, 1, 2];
    const line2 = [3, 4, 5, 6];
    const lineGap = 0.14;
    const wide = this.advance(line2).width;
    const s = Math.min((W * (portrait ? 0.94 : 0.86)) / wide, (H * 0.6) / (2 * capH + lineGap));
    const blockH = (2 * capH + lineGap) * s;
    const centerY = portrait ? H * 0.1 : H * 0.07;
    const left = (-wide * s) / 2;
    const hero: Pose[] = [];
    this.placeLine(line1, s, left, centerY + blockH / 2 - capH * s, hero);
    this.placeLine(line2, s, left, centerY - blockH / 2, hero);

    // Work: a loose tumbling column at the right edge, clear of the project titles.
    const work: Pose[] = this.letters.map((_, i) => {
      const ws = portrait ? s * 0.5 : s * 0.4;
      return {
        x: W * (portrait ? 0.41 + random() * 0.05 : 0.31 + random() * 0.12),
        y: H * (0.27 - (i / 6) * 0.66) + (random() - 0.5) * H * 0.03,
        z: random() * 1.4,
        rx: (random() - 0.5) * 0.9,
        ry: (random() - 0.5) * 1.3,
        rz: (random() - 0.5) * 1.5,
        s: ws,
      };
    });

    // About: the letters have toppled into a heap in the lower right.
    const topple = [Math.PI / 2, 0.12, -Math.PI / 2, Math.PI * 0.94, 0.32, -0.22, Math.PI / 2 + 0.18];
    const as = portrait ? s * 0.6 : s * 0.42;
    const about: Pose[] = this.letters.map((l, i) => {
      const lying = Math.abs(Math.sin(topple[i])) > 0.5;
      const height = (lying ? l.w : l.h) * as;
      return {
        x: portrait ? W * (-0.36 + i * 0.12) : W * (0.06 + i * 0.062),
        y: -H / 2 + height / 2 + H * (portrait ? 0.05 : 0.06) + (i % 3 === 1 ? height * 0.55 : 0),
        z: (i % 3) * 0.7,
        rx: 0,
        ry: (random() - 0.5) * 0.5,
        rz: topple[i],
        s: as,
      };
    });

    // Contact: the name comes back on one line along the bottom, a signature for the page.
    const sign = [0, 1, 2, -1, 3, 4, 5, 6];
    const signWidth = this.advance(sign).width;
    const cs = Math.min((W * 0.92) / signWidth, (H * 0.2) / capH);
    const contact: Pose[] = [];
    this.placeLine(sign, cs, (-signWidth * cs) / 2, -H / 2 + H * (portrait ? 0.12 : 0.1), contact);

    this.formations = { hero, work, about, contact };
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.viewH = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.viewW = this.viewH * this.camera.aspect;

    const cam = this.key.shadow.camera;
    const reach = Math.max(this.viewW, this.viewH) * 0.75;
    cam.left = cam.bottom = -reach;
    cam.right = cam.top = reach;
    cam.updateProjectionMatrix();

    this.buildFormations();
    this.measure();
  }

  private measure() {
    this.tops = this.sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
  }

  private onPointer(e: PointerEvent) {
    this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.pointerActive = true;
  }

  private onPointerDown(e: PointerEvent) {
    if (this.reduced) return;
    this.onPointer(e);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster.intersectObjects(this.letters.map((l) => l.mesh), false)[0];
    const letter = this.letters.find((l) => l.mesh === hit?.object);
    if (!letter) return;
    letter.rVel.y += 15 * Math.sign(letter.spin);
    letter.vel.z += 9;
  }

  /** Which two formations the scroll position sits between, and how far through the change it is. */
  private segment() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    for (let k = 1; k < this.tops.length; k++) {
      const start = this.tops[k] - vh * 0.92;
      const end = this.tops[k] - vh * 0.12;
      if (y < start) return { from: k - 1, to: k - 1, t: 0 };
      if (y <= end) return { from: k - 1, to: k, t: (y - start) / (end - start) };
    }
    const last = this.tops.length - 1;
    return { from: last, to: last, t: 0 };
  }

  private tick(now: number) {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    this.elapsed += dt;

    if (this.pointerActive) {
      this.raycaster.setFromCamera(this.ndc, this.camera);
      this.raycaster.ray.intersectPlane(this.plane, this.pointerWorld);
      if (this.pointerPrev.x < 1e3) this.pointerVel.subVectors(this.pointerWorld, this.pointerPrev).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 40);
      this.pointerPrev.copy(this.pointerWorld);
    } else {
      this.pointerWorld.set(1e4, 1e4, 0);
      this.pointerPrev.set(1e4, 1e4, 0);
      this.pointerVel.set(0, 0, 0);
    }

    const { from, to, t } = this.segment();
    const A = this.formations[this.order[from]];
    const B = this.formations[this.order[to]];
    const span = 1 - STAGGER * (this.letters.length - 1);

    this.letters.forEach((l, i) => {
      const a = A[i];
      const b = B[i];
      const ti = from === to ? 0 : clamp01((t - i * STAGGER) / span);
      const e = this.reduced ? ti : easeInOut(ti);
      const arc = this.reduced ? 0 : Math.sin(Math.PI * e);
      const x = lerp(a.x, b.x, e);
      const y = lerp(a.y, b.y, e);
      const z = lerp(a.z, b.z, e) + arc * 2.6;
      const s = lerp(a.s, b.s, e);
      let rx = lerp(a.rx, b.rx, e) + arc * 0.35 * l.spin;
      let ry = lerp(a.ry, b.ry, e) + arc * l.spin;
      let rz = lerp(a.rz, b.rz, e);

      // Pointer push: letters lean and lift away from the cursor, then spring back.
      const size = l.h * s;
      const tx = new THREE.Vector3();
      const tr = new THREE.Vector3();
      if (!this.reduced) {
        const dx = x - this.pointerWorld.x;
        const dy = y - this.pointerWorld.y;
        const d = Math.hypot(dx, dy);
        const radius = size * 1.15;
        if (d < radius) {
          const f = (1 - d / radius) ** 2;
          const nx = d > 1e-4 ? dx / d : 0;
          const ny = d > 1e-4 ? dy / d : 1;
          tx.set(nx * f * 0.45 * size, ny * f * 0.45 * size, f * 0.9 * size);
          tr.set(-ny * f * 0.8, nx * f * 0.8, -nx * f * 0.25);
          l.vel.addScaledVector(this.pointerVel, f * 0.06);
          l.rVel.y += this.pointerVel.x * f * 0.04;
          l.rVel.x -= this.pointerVel.y * f * 0.04;
        }
      }

      if (this.elapsed > l.delay || this.reduced) {
        // Underdamped springs, so a push or the intro drop settles with a small bounce.
        const k = 80;
        const c = 11;
        l.vel.x += (k * (tx.x - l.off.x) - c * l.vel.x) * dt;
        l.vel.y += (k * (tx.y - l.off.y) - c * l.vel.y) * dt;
        l.vel.z += (k * (tx.z - l.off.z) - c * l.vel.z) * dt;
        l.off.addScaledVector(l.vel, dt);
        l.rVel.x += (k * (tr.x - l.rOff.x) - c * l.rVel.x) * dt;
        l.rVel.y += (k * 0.6 * (tr.y - l.rOff.y) - c * 0.55 * l.rVel.y) * dt;
        l.rVel.z += (k * (tr.z - l.rOff.z) - c * l.rVel.z) * dt;
        l.rOff.addScaledVector(l.rVel, dt);
      }

      const idle = this.reduced ? 0 : 1;
      const bob = Math.sin(this.elapsed * 0.9 + l.phase) * 0.012 * size * idle;
      rz += Math.sin(this.elapsed * 0.6 + l.phase) * 0.012 * idle;
      rx += l.rOff.x;
      ry += l.rOff.y;
      rz += l.rOff.z;

      l.mesh.position.set(x + l.off.x, y + l.off.y + bob, z + l.off.z);
      l.mesh.rotation.set(rx, ry, rz);
      l.mesh.scale.setScalar(s);

      // Colour changes travel along the word, one letter after another.
      const since = this.elapsed - this.tintChangedAt - i * 0.06;
      if (this.tintFrom[i] && since >= 0) {
        const k = this.reduced ? 1 : clamp01(since / 0.45);
        l.mesh.material.color.copy(this.tintFrom[i]).lerp(this.tint, easeInOut(k));
      }
    });

    this.renderer.render(this.scene, this.camera);
  }
}
