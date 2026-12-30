// The Report page's top: one light for every step of the run in `data/shop.json`. The one that failed
// is red, and the button flies to it. A load test's requests are in order of speed, because that is
// all its results keep; the page says so.
import { AmbientLight, BoxGeometry, Color, DirectionalLight, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, RingGeometry, Vector3 } from 'three';
import { $, $$, beside, clamp, follow, isPhone, pointAt, root, stage } from './kit.js';
import run from './data/shop.json';

const COLUMNS = 26;
const GAP = 0.31;
const SIZE = 0.22;
const RUN = 3.2; // seconds the whole wall takes to light up

const lights = run.tests.flatMap((test) =>
  test.load
    ? test.load.histogram.flatMap(([ms, count]) => Array.from({ length: count }, () => ({ test, ms, ok: true, says: 'GET /items' })))
    : test.steps.map(({ ms, ok, kind, method, path, line }) => ({ test, ms, ok, says: kind === 'api' ? `${method} ${path}` : test.source[line - test.line].trim() })),
);
const count = lights.length;
const rows = Math.ceil(count / COLUMNS);
const red = lights.findIndex((l) => !l.ok);
lights.forEach((light, i) => {
  const x = ((i % COLUMNS) - (COLUMNS - 1) / 2) * GAP;
  light.at = new Vector3(x, (Math.floor(i / COLUMNS) - (rows - 1) / 2) * GAP, -x * x * 0.035);
  light.depth = 0.1 + Math.log10(1 + light.ms) * 0.42;
  light.lift = 0;
});
const names = $$('.tests li');
const ends = run.tests.map((t) => lights.findLastIndex((l) => l.test === t) + 1);

const group = new Group();
const wall = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), count);
wall.frustumCulled = false;
const failed = new Mesh(new BoxGeometry(SIZE + 0.015, SIZE + 0.015, 1), new MeshBasicMaterial({ color: '#ff4a36' }));
const rings = [0, 0.5].map(() => {
  const ring = new Mesh(new RingGeometry(0.24, 0.265, 48), new MeshBasicMaterial({ color: '#ff5a47', transparent: true, depthTest: false }));
  ring.renderOrder = 9;
  return ring;
});
group.add(wall, failed, ...rings);
const sun = new DirectionalLight('#fff', 2.6);
sun.position.set(3, 5, 9);

const [dark, passed, wrong, fresh] = ['#1c1c20', '#3f9a5c', '#ff4a36', '#d9ffe4'].map((c) => new Color(c));
const colour = new Color();
const mold = new Object3D();
const point = new Vector3();
const aim = new Vector3();

let clock = 0;
let close = 0; // 0: the whole wall, 1: beside the red light
let wanted = 0;
let touched = false;
let over = -1;
const button = $('.do');
function go(there) {
  wanted = there;
  button.textContent = there ? 'Show the whole run' : 'Go to the failure';
  root.classList.toggle('focus', there === 1);
}
function visit() {
  touched = true;
  clock = Math.max(clock, RUN + 1);
  go(wanted ? 0 : 1);
}
button.addEventListener('click', visit);

const label = $('.call');
const view = stage({
  fov: 36,
  fit: beside({ fov: 36, phoneFov: 44, right: 0.2, down: 0.24 }),
  frame({ t, dt, camera, pointer, canvas }) {
    clock += dt;
    if (!touched) {
      if (clock > RUN + 2 && clock < RUN + 10 && !wanted) go(1);
      if (clock > RUN + 10 && wanted) go(0);
      if (clock > RUN + 13) clock = 0;
    }
    close += (wanted - close) * follow(dt, 0.11);
    const near = clamp(close) ** 2 * (3 - 2 * clamp(close));
    const done = clamp(clock / RUN) * count;
    const broke = done > red;
    $('.passed').textContent = Math.max(0, Math.floor(done) - (broke ? 1 : 0));
    $('.failed').textContent = broke ? 1 : 0;
    names.forEach((name, i) => (name.className = done >= ends[i] ? (run.tests[i].ok ? 'ok' : 'no') : ''));

    lights.forEach((light, i) => {
      const age = ((done - i) / count) * RUN;
      const on = clamp(age * 4);
      light.lift += ((i === over ? 0.35 : 0) - light.lift) * follow(dt, 0.001);
      const depth = light.depth * (0.25 + 0.75 * on);
      mold.position.copy(light.at);
      mold.position.z += depth / 2 + light.lift;
      mold.scale.set(SIZE, SIZE, depth);
      mold.updateMatrix();
      wall.setMatrixAt(i, mold.matrix);
      colour.copy(dark).lerp(light.ok ? passed : wrong, on * (light.ok ? 0.72 + 0.28 * Math.sin(t * 1.1 + light.at.x * 0.8 + light.at.y * 1.3) : 1));
      if (light.ok) {
        colour.lerp(fresh, on * Math.max(0, 1 - age * 1.6) * 0.8).multiplyScalar(1 - near * 0.62);
        if (i === over) colour.lerp(fresh, 0.6);
      }
      wall.setColorAt(i, colour);
    });
    wall.instanceMatrix.needsUpdate = wall.instanceColor.needsUpdate = true;

    const { at, depth, lift } = lights[red];
    const tall = depth * 1.6;
    failed.visible = broke;
    failed.scale.z = tall;
    failed.position.set(at.x, at.y, at.z + tall / 2 + lift + near * 0.5);
    rings.forEach((ring, i) => {
      const grown = (t * 0.6 + i * 0.5) % 1;
      ring.visible = broke;
      ring.position.set(at.x, at.y, at.z + tall + 0.05 + near * 0.5);
      ring.scale.setScalar(1 + grown * 2);
      ring.material.opacity = (1 - grown) * 0.9;
    });

    group.rotation.set(-0.12 + pointer.y * 0.16, (-0.42 + pointer.x * 0.3) * (1 - near * 0.35) + Math.sin(t * 0.3) * 0.03, 0);
    group.updateMatrixWorld();
    point.copy(at).setZ(at.z + 0.6).applyMatrix4(group.matrixWorld);
    camera.position.set(point.x * near, point.y * near, 17 - near * (isPhone(canvas.clientWidth) ? 7 : 9.6));
    camera.lookAt(aim.set(point.x * near, point.y * near, 0));
    camera.updateMatrixWorld();
    label.style.opacity = over >= 0 ? 1 : 0;
    if (over >= 0) {
      const light = lights[over];
      const [x, y] = view.onPage(point.copy(light.at).setZ(light.at.z + light.depth).applyMatrix4(group.matrixWorld));
      label.textContent = `${light.says}  ${light.ms < 1 ? 'under 1 ms' : `${Math.round(light.ms)} ms`}`;
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
    }
    // The boxes move, and three keeps the bounds it worked out for the first hit test.
    wall.boundingSphere = null;
  },
});
view.scene.add(group, sun, new AmbientLight('#fff', 1.1));
pointAt(view, [wall], { over: (i) => (over = i), press: (i) => i === red && visit() });
go(0);
