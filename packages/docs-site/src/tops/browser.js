// The Browser page's top: the example shop's order form. Every part the test names floats off the
// page, is found by the words on it, and can be moved anywhere without the test noticing.
import { BufferGeometry, Group, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Texture, Vector3 } from 'three';
import { $, $$, AMBER, beside, follow, LINE, noise, pointAt, sheet, stage } from './kit.js';
import form from './data/form.json';

const UNIT = 68; // pixels of the form to one unit of the scene
const WIDTH = 290; // the part of the picture's width the form fills
const PAD = 5;
const { width: PICTURE, height: HEIGHT } = form.size;
const x3 = (x) => (x - WIDTH / 2) / UNIT;
const y3 = (y) => (HEIGHT / 2 - y) / UNIT;

const pictures = JSON.parse($('canvas').dataset.pictures);
function picture(url, ready) {
  const texture = new Texture();
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  const image = new Image();
  image.onload = () => {
    texture.image = image;
    texture.needsUpdate = true;
    ready?.(image);
  };
  image.src = url;
  return texture;
}

const ground = sheet(WIDTH * 2, HEIGHT * 2);
/** The page under the parts: its heading, and an empty form. */
function drawGround(image) {
  const { ctx } = ground;
  ctx.beginPath();
  ctx.roundRect(2, 2, WIDTH * 2 - 4, HEIGHT * 2 - 4, 25);
  ctx.fillStyle = '#17171b';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.drawImage(image, 0, 0, PICTURE * 2, 100, 0, 0, PICTURE * 2, 100);
  ctx.restore();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 4;
  ctx.stroke();
  ground.texture.needsUpdate = true;
}
const empty = picture(pictures.empty, drawGround);
const filled = picture(pictures.saved);

const group = new Group();
group.add(new Mesh(new PlaneGeometry(WIDTH / UNIT, HEIGHT / UNIT), new MeshBasicMaterial({ map: ground.texture, transparent: true })));

// The test's own lines are in the page. A line that uses a part of the form names it in quotes.
const lines = $$('.code div');
const STEPS = 2; // the lines before the first one that uses a part: `test` and `open`
const words = { save: 'Save for later', toast: 'Your order is saved', to: 'Delivering to Bristol', 'grind-note': 'Ground for Espresso' };
const kind = { save: 'button', toast: 'text', to: 'text', 'grind-note': 'text' };
const parts = Object.entries(form.boxes).map(([key, [x, y, w, h]]) => {
  const name = `${kind[key] ?? 'field'} "${words[key] ?? key}"`;
  const [width, height] = [w + PAD * 2, h + PAD * 2];
  const shape = new PlaneGeometry(width / UNIT, height / UNIT);
  const [left, right] = [(x - PAD) / PICTURE, (x - PAD + width) / PICTURE];
  const [top, bottom] = [1 - (y - PAD) / HEIGHT, 1 - (y - PAD + height) / HEIGHT];
  shape.attributes.uv.array.set([left, top, right, top, left, bottom, right, bottom]);
  const mesh = new Mesh(shape, new MeshBasicMaterial({ map: empty, transparent: true }));
  const shadow = new Mesh(shape, new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false }));
  const [a, b] = [width / UNIT / 2, height / UNIT / 2];
  const corners = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => new Vector3(u, v, 0.01));
  const edge = new LineLoop(new BufferGeometry().setFromPoints(corners), new LineBasicMaterial({ transparent: true }));
  mesh.add(edge);
  group.add(mesh, shadow);
  const home = [x3(x + w / 2), y3(y + h / 2)];
  return { key, name, width, height, mesh, shadow, edge, home, away: null, x: home[0], y: home[1], z: 0.25, line: lines.findIndex((l) => l.textContent.includes(name)) };
});

const START = 1;
const STEP = 0.95;
const DONE = 0.62; // how far into its step a line gets its tick
const doneAt = (line) => (line === 0 ? 0 : line === 1 ? START - 0.4 : START + (line - STEPS + DONE) * STEP);
const END = START + (lines.length - STEPS) * STEP;
const TOAST = parts.find((p) => p.key === 'toast');

let over = -1;
let clock = 0;
let moved = false;
let alone = true;
const mover = $('.do');
function move(yes) {
  moved = yes;
  mover.textContent = yes ? 'Put it back' : 'Move everything around';
  mover.classList.toggle('on', yes);
  let y = 66;
  const shuffled = parts.map((part, i) => [noise(i + 4), part]).sort((a, b) => a[0] - b[0]);
  shuffled.forEach(([, part], i) => {
    const x = 12 + noise(i + 57) * (WIDTH - 24 - part.width);
    part.away = yes ? [x3(x + part.width / 2), y3(y + part.height / 2)] : null;
    y += (HEIGHT - 78) / parts.length;
  });
}
mover.addEventListener('click', () => {
  alone = false;
  move(!moved);
  clock = -0.9;
});

const label = $('.call');
const cursor = $('.cursor');
const hand = { x: null, y: null };
const point = new Vector3();

const view = stage({
  fov: 33,
  fit: beside({ fov: 33, phoneFov: 44, right: 0.2, down: 0.22 }),
  frame({ t, dt, camera, pointer, canvas }) {
    clock += dt;
    if (clock > END + 4) {
      if (alone) move(!moved);
      clock = -0.9;
    }
    const now = Math.floor((clock - START) / STEP) + STEPS;
    const using = clock >= START ? parts.findIndex((p) => p.line === now) : -1;
    const hot = over >= 0 ? over : using;
    lines.forEach((line, i) => {
      line.classList.toggle('ok', clock > doneAt(i));
      line.classList.toggle('now', i === now && clock >= START);
    });

    const near = follow(dt, 0.0015);
    parts.forEach((part, i) => {
      const [x, y] = part.away ?? part.home;
      const on = i === hot;
      part.x += (x - part.x) * near * 0.6;
      part.y += (y - part.y) * near * 0.6;
      const far = Math.min(0.9, Math.hypot(x - part.x, y - part.y) * 0.5);
      part.z += ((on ? 1.05 : 0.26 + far * (i % 2 ? 1 : 0.5)) - part.z) * near;
      const done = clock > doneAt(part.line);
      const { mesh, shadow, edge } = part;
      // The sentence about the saved order is not on the page until the order is saved.
      mesh.material.map = done || part === TOAST ? filled : empty;
      mesh.position.set(part.x, part.y, part.z);
      mesh.scale.setScalar(on ? 1.14 : 1);
      mesh.renderOrder = on ? 6 : 3;
      const there = part !== TOAST || clock > doneAt(TOAST.line - 1) || on ? 1 : 0;
      mesh.material.opacity += (there - mesh.material.opacity) * near;
      shadow.position.set(part.x + part.z * 0.09, part.y - part.z * 0.12, 0.02);
      shadow.material.opacity = 0.45 * mesh.material.opacity;
      edge.material.opacity = mesh.material.opacity * (on ? 1 : done ? 0.8 : 0.55);
      edge.material.color.set(on ? AMBER : done ? '#4fa568' : LINE);
    });

    group.rotation.set(-0.12 + pointer.y * 0.16, -0.38 + pointer.x * 0.3 + Math.sin(t * 0.35) * 0.03, 0.03);
    group.updateMatrixWorld();
    camera.position.set(0, 0, 17);
    camera.lookAt(0, 0, 0);
    const onPage = (part, right) => view.onPage(point.set(part.x + right, part.y, part.z).applyMatrix4(group.matrixWorld));
    label.style.opacity = hot >= 0 ? 1 : 0;
    if (hot >= 0) {
      const part = parts[hot];
      const [x, y] = onPage(part, part.width / UNIT / 2 + 0.12);
      label.textContent = part.name;
      const edge = canvas.clientWidth - label.offsetWidth - 8;
      label.style.left = `${Math.min(x, edge)}px`;
      label.style.top = `${y - (x > edge ? 34 : 0)}px`;
    }
    cursor.style.opacity = using >= 0 ? 1 : 0;
    if (using >= 0) {
      const [x, y] = onPage(parts[using], (parts[using].width / UNIT) * 0.22);
      const quick = follow(dt, 0.0004);
      hand.x = hand.x === null ? x : hand.x + (x - hand.x) * quick;
      hand.y = hand.y === null ? y : hand.y + (y - hand.y) * quick;
      cursor.style.transform = `translate(${hand.x}px, ${hand.y}px)`;
    }
  },
});
group.scale.setScalar(1.06);
view.scene.add(group);
pointAt(view, parts.map((p) => p.mesh), { over: (i) => (over = i), press: (i) => (over = i) });
