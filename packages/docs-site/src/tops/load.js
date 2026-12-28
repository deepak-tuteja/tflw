// The Load page's top. The slider is how many people use the shop; the landscape's height is how long
// the shop took to answer that many, against the test's limit. The number is from real runs
// (`crowd.mjs`). The hills themselves are a drawing: noise, scaled so its 95th percentile is that number.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Fog, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { $, AMBER, follow, isPhone, noise, stage } from './kit.js';
import { LIMIT, p95 } from './crowd.mjs';
import { show, slider } from './slider.js';

const POINTS = 190;
const RIDGES = 70;
const WIDTH = 38;
const GAP = 0.56;
const LIMIT_AT = 2.3; // the height of the limit

const amber = new Color(AMBER);
const low = new Color('#6b5023');
const over = new Color('#ff6250');
const peak = new Color('#ffd6a0');
const colour = new Color();

const smooth = (a) => a * a * (3 - 2 * a);
/** Smooth noise over a plane. */
function hills(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [f, g] = [smooth(x - i), smooth(z - j)];
  const at = (a, b) => noise(a + b * 57.3);
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}
const across = (i) => (i / (POINTS - 1) - 0.5) * WIDTH;

/** A ridge's shape: `calm` is what a quiet shop looks like and `wild` is what a crowd adds. */
function shape(ridge, moment) {
  for (let i = 0; i < POINTS; i++) {
    const x = across(i);
    const middle = Math.exp(-(x * x) / 120);
    ridge.calm[i] = (0.1 + 0.55 * hills(x * 0.55, moment * 0.16) + 0.28 * hills(x * 1.9 + 9, moment * 0.4) + 0.1 * noise(i * 3.1 + moment * 7.7)) * middle;
    const swell = Math.max(0, hills(x * 0.34 + 40, moment * 0.1) - 0.42) * 1.72;
    ridge.wild[i] = (swell * swell * 6.6 + 0.35 * hills(x * 1.3 + 80, moment * 0.3)) * (middle * 0.75 + 0.25 * middle * middle);
  }
}
const land = new Group();
const ridges = Array.from({ length: RIDGES }, (_, k) => {
  const line = new BufferAttribute(new Float32Array(POINTS * 3), 3);
  const colours = new BufferAttribute(new Float32Array(POINTS * 3), 3);
  const wall = new BufferAttribute(new Float32Array(POINTS * 6), 3);
  const top = new BufferGeometry().setAttribute('position', line).setAttribute('color', colours);
  const front = new BufferGeometry().setAttribute('position', wall);
  front.setIndex(Array.from({ length: POINTS - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map((c) => i * 2 + c)).flat());
  // The wall is the page's own colour: it hides the ridges behind this one.
  const hide = new Mesh(front, new MeshBasicMaterial({ color: '#0a0a0b', side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const draw = new Line(top, new LineBasicMaterial({ vertexColors: true }));
  hide.frustumCulled = draw.frustumCulled = false;
  const at = new Group().add(hide, draw);
  land.add(at);
  const ridge = { at, line, colours, wall, calm: new Float32Array(POINTS), wild: new Float32Array(POINTS) };
  shape(ridge, k);
  return ridge;
});

const heightOf = (ridge, i, crowd) => ridge.calm[i] * (0.62 + crowd * 0.8) + ridge.wild[i] * crowd ** 1.8 * 1.5;
/** What the drawing has to be multiplied by for its 95th percentile to stand at the measured time. */
function scaleFor(crowd, users) {
  const heights = ridges.flatMap((r, k) => (k % 3 ? [] : Array.from({ length: 30 }, (_, n) => heightOf(r, 50 + n * 3, crowd)))).sort((a, b) => a - b);
  return ((p95(users) / LIMIT) * LIMIT_AT) / heights[Math.floor(heights.length * 0.95)];
}
function paint(ridge, k, crowd, scale) {
  const near = Math.min(1, 0.12 + Math.max(0, k - 3) / 15);
  for (let i = 0; i < POINTS; i++) {
    const height = heightOf(ridge, i, crowd) * scale;
    const tooSlow = height > LIMIT_AT;
    // Past the limit the peaks are pressed together, or a crowd of 100 would leave the page.
    const y = (tooSlow ? LIMIT_AT + 1.75 * (1 - Math.exp((LIMIT_AT - height) / 2.4)) : height) * near;
    ridge.line.setXYZ(i, across(i), y, 0);
    ridge.wall.setXYZ(i * 2, across(i), y, 0);
    ridge.wall.setXYZ(i * 2 + 1, across(i), -4, 0);
    if (tooSlow) colour.copy(over).lerp(peak, Math.min(0.5, (y - LIMIT_AT) * 0.3));
    else colour.copy(low).lerp(amber, Math.min(1, y / 1.7));
    ridge.colours.setXYZ(i, colour.r, colour.g, colour.b);
  }
  ridge.line.needsUpdate = ridge.wall.needsUpdate = ridge.colours.needsUpdate = true;
}

let users = 6;
let wanted = users;
let touched = false;
let clock = 0;
let travelled = 0;
let moment = RIDGES;
let scale = 0;
slider.addEventListener('input', () => {
  touched = true;
  wanted = Number(slider.value);
});

const mark = $('.limit');
const panel = $('.panel');
const point = new Vector3();
const view = stage({
  fov: 42,
  fit: (camera, w) => (camera.fov = isPhone(w) ? 70 : 42),
  frame({ dt, camera, pointer, canvas }) {
    travelled += dt * 1.5;
    while (travelled > GAP) {
      travelled -= GAP;
      const first = ridges.shift();
      shape(first, moment++);
      ridges.push(first);
    }
    if (!touched) {
      clock += dt;
      wanted = 50 - 44 * Math.cos(clock * 0.33);
    }
    users += (wanted - users) * follow(dt, 0.08);
    if (!touched) show(Math.round(users));
    const crowd = users / 100;
    const target = scaleFor(crowd, users);
    scale = scale === 0 ? target : scale + (target - scale) * follow(dt, 0.05);
    ridges.forEach((ridge, k) => {
      ridge.at.position.z = 7 - k * GAP + travelled;
      paint(ridge, k, crowd, scale);
    });
    camera.position.set(pointer.x * 2.2, 5.6 - pointer.y * 1.1, 14.5);
    camera.lookAt(0, 4.4, -8);
    const [, y] = view.onPage(point.set(WIDTH * 0.31, LIMIT_AT, -1));
    mark.style.left = `${canvas.clientWidth - 20}px`;
    // The panel covers the hills on a low screen; the label stays above it.
    mark.style.top = `${Math.min(y, panel.offsetTop - mark.offsetHeight / 2 - 6)}px`;
  },
});
view.scene.fog = new Fog('#0a0a0b', 17, 44);
view.scene.add(land);
