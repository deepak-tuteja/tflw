// What the six animated tops share. Each top is a module `Hero.astro` loads after the page's text,
// and everything one draws is decoration beside that text: the words, the code and the buttons are
// in the page already, and stay when none of this runs.
import { CanvasTexture, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, Vector2, WebGLRenderer } from 'three';

export const root = document.querySelector('.top');
export const $ = (selector) => root.querySelector(selector);
export const $$ = (selector) => [...root.querySelectorAll(selector)];

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
export const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const INK = '#f2f0ec';
export const MUTED = '#a9a59d';
export const AMBER = '#f2a93b';
export const GOOD = '#74cf8b';
export const WRONG = '#ff7565';
export const LINE = '#4a4852';

export const clamp = (v) => Math.max(0, Math.min(1, v));
export const easeOut = (v) => 1 - (1 - clamp(v)) ** 3;
/** How far to move towards a target in `dt` seconds, when `left` of the way remains after one. */
export const follow = (dt, left) => 1 - left ** dt;
/** Repeatable noise in 0…1: the same number always gives the same answer. */
export const noise = (n) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1);

/** Text that lives in the scene: a canvas, its context and the texture made of it. */
export function sheet(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return { ctx: canvas.getContext('2d'), texture };
}

export const isPhone = (width) => width < 900;

/**
 * The canvas, its camera and its clock. `frame` is called with `t` (seconds so far), `dt` (since the
 * last one) and the pointer (-0.5…0.5 across the top); `fit` when the size changes.
 *
 * It draws only while the top is on screen and the tab is in front. Where drawing is slow it draws
 * fewer pixels, and where that is still too slow it stops and leaves the still picture.
 */
export function stage({ fov, frame, fit }) {
  const canvas = $('canvas');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 120);
  const pointer = { x: 0, y: 0 };
  let ratio = Math.min(devicePixelRatio, 2);
  let last = 0;
  let t = 0;
  let playing = false;
  let slow = 0;

  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fit(camera, w, h);
    camera.updateProjectionMatrix();
  };
  const tick = (now) => {
    if (!playing) return;
    const took = now - last;
    last = now;
    const dt = Math.min(0.05, took / 1000);
    t += dt;
    frame({ t, dt, camera, pointer, canvas });
    renderer.render(scene, camera);
    root.dataset.live = '';
    slow = took > 60 ? slow + 1 : 0;
    if (slow > 20 && ratio > 0.7) {
      ratio = ratio > 1 ? 1 : 0.7;
      slow = 0;
      size();
    } else if (slow > 60 && took > 200) {
      playing = false;
      root.dispatchEvent(new Event('still'));
      return;
    }
    requestAnimationFrame(tick);
  };
  let visible = true;
  let paused = false;
  const play = () => {
    const should = visible && !paused && !document.hidden && !('still' in root.dataset);
    if (should && !playing) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
    playing = should;
  };
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = e.clientY / innerHeight - 0.5;
  });
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', play);
  const pause = $('.pause');
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play' : 'Pause';
    play();
  });
  // The scene's own module still has things to add, so the first frame waits for it to finish.
  queueMicrotask(() => {
    size();
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      play();
    }).observe(root);
  });

  const caster = new Raycaster();
  const at = new Vector2();
  /** What the pointer is on, among `objects`: three's own first hit, or undefined. */
  const hit = (event, objects) => {
    const box = canvas.getBoundingClientRect();
    at.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    caster.setFromCamera(at, camera);
    return caster.intersectObjects(objects, false)[0];
  };
  /** Where a point of the scene is on the page, in pixels from the top's corner. */
  const onPage = (point) => {
    point.project(camera);
    return [(point.x * 0.5 + 0.5) * canvas.clientWidth, (-point.y * 0.5 + 0.5) * canvas.clientHeight];
  };
  return { scene, camera, canvas, hit, onPage };
}

/** Points the camera so the scene stands beside the text, or under it on a phone. */
export const beside = ({ fov, phoneFov, right, down }) => (camera, w, h) => {
  const phone = isPhone(w);
  camera.fov = phone ? Math.min(82, phoneFov * Math.max(1, (h / w) * 0.64)) : fov;
  camera.setViewOffset(w, h, phone ? 0 : -w * right, phone ? -h * down : 0, w, h);
};

/** Calls `over(index)` as a mouse moves across `objects` (-1: none) and `press(index)` on a click. */
export function pointAt({ canvas, hit }, objects, { over, press }) {
  const indexOf = (event) => {
    const found = hit(event, objects);
    return found ? (found.instanceId ?? objects.indexOf(found.object)) : -1;
  };
  canvas.addEventListener('pointermove', (e) => {
    const i = e.pointerType === 'mouse' ? indexOf(e) : -1;
    canvas.style.cursor = i < 0 ? '' : 'pointer';
    over(i);
  });
  canvas.addEventListener('pointerleave', () => over(-1));
  canvas.addEventListener('click', (e) => {
    const i = indexOf(e);
    if (i >= 0) press(i);
  });
}
