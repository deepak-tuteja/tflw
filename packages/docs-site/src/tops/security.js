// The Security page's top: the crawl of the shop's members' area, page by page, from the home page
// outwards. The map is the links tflw followed and the red pages are what it found
// (`data/crawl.json`). Where a page stands in the picture means nothing.
import { BufferAttribute, BufferGeometry, Color, Fog, Group, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Object3D, RingGeometry, SphereGeometry, Vector3 } from 'three';
import { $, $$, AMBER, beside, clamp, easeOut, follow, stage } from './kit.js';
import crawl from './data/crawl.json';

const BEND = 10; // pieces in one curved link
const buttons = $$('.find button');

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jitter = () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.3);

/** The pages, each placed further out than the page that links to it and shown after it. */
const pages = [];
crawl.pages.forEach(([path, from], i) => {
  if (from < 0) return pages.push({ path, from, depth: 0, at: new Vector3(), time: 0.2 });
  const parent = pages[from];
  const siblings = crawl.pages.filter((p) => p[1] === from);
  const place = siblings.findIndex((p) => p[0] === path);
  const way =
    parent.depth === 0
      ? new Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * (place + 0.5)) / siblings.length), place * 2.4)
      : parent.at.clone().normalize().add(jitter()).normalize();
  const reach = [2.5, 1.7, 1.2, 0.9][parent.depth] * (0.8 + random() * 0.4);
  pages.push({ path, from, depth: parent.depth + 1, at: parent.at.clone().addScaledVector(way, reach), time: parent.time + 0.5 + random() * 1.2, i });
});

// The findings come one after another, slowly enough to read each.
const found = buttons.map((b) => pages.findIndex((p) => p.path === b.dataset.path));
found.forEach((page, i) => (pages[page].time = Math.max(pages[pages[page].from].time + 0.5, i ? pages[found[i - 1]].time + 1.5 : 1.9)));
const END = Math.max(...pages.map((p) => p.time)) + 7;

for (const page of pages) {
  if (page.from < 0) continue;
  const start = pages[page.from].at;
  const middle = start.clone().add(page.at).multiplyScalar(0.5);
  middle.addScaledVector(middle.clone().normalize(), 0.22);
  page.path3 = Array.from({ length: BEND + 1 }, (_, s) => {
    const u = s / BEND;
    return start.clone().multiplyScalar((1 - u) ** 2).addScaledVector(middle, 2 * u * (1 - u)).addScaledVector(page.at, u * u);
  });
}
/** Every page on the way from the home page to page `i`. */
const wayTo = (i) => (i < 0 ? [] : [i, ...wayTo(pages[i].from)]);
const ways = found.map((i) => new Set(wayTo(i)));
/** How to turn the map so a found page faces the reader. */
const turns = found.map((i) => [-Math.atan2(pages[i].at.x, pages[i].at.z), Math.atan2(pages[i].at.y, Math.hypot(pages[i].at.x, pages[i].at.z))]);

const group = new Group();
const dots = new InstancedMesh(new SphereGeometry(1, 20, 14), new MeshBasicMaterial(), pages.length);
const glows = new InstancedMesh(new SphereGeometry(1, 16, 10), new MeshBasicMaterial({ transparent: true, opacity: 0.13, depthWrite: false }), pages.length);
const points = new BufferAttribute(new Float32Array(pages.length * BEND * 6), 3);
const colours = new BufferAttribute(new Float32Array(pages.length * BEND * 6), 3);
const links = new LineSegments(new BufferGeometry().setAttribute('position', points).setAttribute('color', colours), new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }));
for (const mesh of [dots, glows, links]) {
  mesh.frustumCulled = false;
  group.add(mesh);
}
const rings = found.map(() => {
  const ring = new Mesh(new RingGeometry(0.3, 0.335, 48), new MeshBasicMaterial({ color: '#ff5a47', transparent: true, depthTest: false }));
  ring.renderOrder = 9;
  return ring;
});

const [fresh, plain, onWay, open, link] = ['#fff', '#5fae78', AMBER, '#ff5a47', '#3d3b38'].map((c) => new Color(c));
const colour = new Color();
const here = new Vector3();
const mold = new Object3D();
const label = $('.call');
let clock = 0;
let chosen = -1;
let turnY = 0;
let turnX = 0.08;

function put(mesh, i, size) {
  mold.scale.setScalar(size);
  mold.updateMatrix();
  mesh.setMatrixAt(i, mold.matrix);
  mesh.setColorAt(i, colour);
}

const view = stage({
  fov: 36,
  fit: beside({ fov: 36, phoneFov: 46, right: 0.21, down: 0.27 }),
  frame({ t, dt, camera, pointer }) {
    clock += dt;
    if (clock > END && chosen < 0) clock = 0;
    const now = Math.min(clock, END);
    const reported = found.map((i) => now > pages[i].time + 0.35);
    const lately = now - pages[found.at(-1)].time < 4 ? reported.lastIndexOf(true) : -1;
    const shown = chosen >= 0 ? chosen : lately;
    buttons.forEach((b, i) => {
      b.parentNode.classList.toggle('in', reported[i]);
      b.setAttribute('aria-pressed', String(i === shown));
    });
    const way = shown >= 0 ? ways[shown] : null;

    let visited = 0;
    pages.forEach((page, i) => {
      const age = now - page.time;
      const arrived = clamp(age * 2.2);
      const along = easeOut(age * 2.2) * BEND;
      if (arrived > 0) visited++;
      const isOpen = found.includes(i);
      const isOnWay = way?.has(i);
      const bend = page.path3;
      const step = Math.min(BEND - 1, Math.floor(along));
      if (bend) here.copy(bend[step]).lerp(bend[step + 1], along - step);
      else here.copy(page.at);
      mold.position.copy(here);
      const size = arrived ? [0.28, 0.15, 0.11, 0.085][page.depth] * (isOpen ? 1.8 : isOnWay ? 1.35 : 1) : 0;
      colour.copy(isOpen ? open : page.depth === 0 || isOnWay ? onWay : plain).lerp(fresh, Math.max(0, 1 - age * 1.2));
      if (way && !isOnWay && !isOpen) colour.multiplyScalar(0.45);
      put(dots, i, size);
      put(glows, i, size * (isOpen || page.depth === 0 ? 2.1 + 0.25 * Math.sin(t * 3) : isOnWay ? 1.9 : 0));

      colour.copy(isOnWay ? (i === found[shown] ? open : onWay) : link);
      if (way && !isOnWay) colour.multiplyScalar(0.6);
      if (arrived) colour.lerp(fresh, Math.max(0, 0.8 - age * 1.1));
      for (let s = 0; s < BEND; s++) {
        const at = (i * BEND + s) * 2;
        const a = bend ? bend[Math.min(s, step)] : page.at;
        const b = !bend ? page.at : s + 1 <= along ? bend[s + 1] : s < along ? here : a;
        points.setXYZ(at, a.x, a.y, a.z);
        points.setXYZ(at + 1, b.x, b.y, b.z);
        colours.setXYZ(at, colour.r, colour.g, colour.b);
        colours.setXYZ(at + 1, colour.r, colour.g, colour.b);
      }
    });
    for (const changed of [dots.instanceMatrix, dots.instanceColor, glows.instanceMatrix, glows.instanceColor, points, colours]) changed.needsUpdate = true;

    const [wantY, wantX] = shown >= 0 ? [turns[shown][0] * 0.8, turns[shown][1] * 0.5] : [0.3 * Math.sin(t * 0.2), 0.08];
    turnY += (wantY - turnY) * follow(dt, 0.18);
    turnX += (wantX - turnX) * follow(dt, 0.18);
    group.rotation.set(turnX + pointer.y * 0.25, turnY + pointer.x * 0.4, 0);
    group.updateMatrixWorld();
    camera.position.set(0, 0, 17);
    camera.lookAt(0, 0, 0);
    rings.forEach((ring, i) => {
      const grown = (t * 0.7 + i * 0.33) % 1;
      ring.visible = reported[i];
      ring.position.copy(pages[found[i]].at).applyMatrix4(group.matrixWorld);
      ring.scale.setScalar(1 + grown * 1.1);
      ring.material.opacity = (1 - grown) * (i === shown ? 1 : 0.45);
      ring.lookAt(camera.position);
    });
    label.style.opacity = shown >= 0 ? 1 : 0;
    if (shown >= 0) {
      const [x, y] = view.onPage(here.copy(pages[found[shown]].at).applyMatrix4(group.matrixWorld));
      label.textContent = buttons[shown].dataset.path;
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
    }
    $('.visited').textContent = visited;
    $('.pages').textContent = visited === 1 ? 'page' : 'pages';
  },
});
view.scene.fog = new Fog('#0a0a0b', 13, 25);
group.scale.setScalar(0.92);
group.position.y = -0.35;
view.scene.add(group, ...rings);
buttons.forEach((b, i) =>
  b.addEventListener('click', () => {
    chosen = chosen === i ? -1 : i;
    if (chosen >= 0) clock = Math.max(clock, END - 1);
  }),
);
