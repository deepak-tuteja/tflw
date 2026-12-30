// The API page's top: a real answer opened up. Every part is a card, and pressing one writes the
// check for it. *Break the shop* swaps in what the shop answered when its sum was wrong.
import { BufferGeometry, CubicBezierCurve3, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Vector3 } from 'three';
import { CHECKS } from './checks.mjs';
import { $, AMBER, beside, clamp, easeOut, follow, GOOD, INK, LINE, MONO, pointAt, sheet, stage, WRONG } from './kit.js';
import { html } from './highlight.mjs';
import run from './data/shop.json';

const [W, H] = [720, 128];
const [test] = run.tests;
const answer = test.steps[0].body;
const LIST = 4;
const TOTAL = 7;

/** Where each card stands: the status on the left, the answer's fields in a column, a line's beside it. */
const place = (i) => {
  if (i === 0) return new Vector3(-3.15, 0, 0);
  if (i <= TOTAL) return new Vector3(0.2, 3.3 - 1.1 * (i - 1), -Math.abs(3.3 - 1.1 * (i - 1)) * 0.16);
  return new Vector3(3.65, 1.65 - 1.1 * (i - TOTAL - 1), 0.9);
};
const cards = CHECKS(answer).map((check, i) => ({ ...check, wrong: run.wrong[`body.${check.name}`], from: i === 0 ? -1 : i <= TOTAL ? 0 : LIST, at: place(i), on: false, lift: 0 }));

let broken = false;
let sent = 0;
let touched = false;
/** From here on the reader is in charge, and what tflw says is read out to them. */
const touch = () => {
  touched = true;
  $('.says').setAttribute('aria-live', 'polite');
};
let over = -1;
const order = [];
const isWrong = (card) => broken && card.wrong !== undefined;

function paint(card, i) {
  const { ctx, texture } = card.sheet;
  const wrong = isWrong(card);
  const edge = card.on ? (wrong ? WRONG : GOOD) : '#55535e';
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath();
  ctx.roundRect(4, 4, W - 8, H - 8, 24);
  ctx.fillStyle = card.on ? (wrong ? '#2b1512' : '#13211a') : '#151518';
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = card.on ? 6 : 3;
  ctx.stroke();
  const name = card.name ? `${card.name}  ` : '';
  const value = wrong ? String(card.wrong.got) : card.value;
  let size = 43;
  do ctx.font = `600 ${--size}px ${MONO}`;
  while (ctx.measureText(name + value).width > W - (card.on ? 120 : 70));
  const base = H / 2 + size * 0.35;
  ctx.fillStyle = '#b5b1aa';
  ctx.fillText(name, 32, base);
  ctx.fillStyle = i === 0 ? GOOD : wrong ? '#ffb0a5' : INK;
  ctx.fillText(value, 32 + ctx.measureText(name).width, base);
  if (card.on) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 8;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(wrong ? `M${W - 72} 46l32 34M${W - 40} 46l-32 34` : `M${W - 80} 64l17 17 27-35`));
  }
  texture.needsUpdate = true;
}

const group = new Group();
cards.forEach((card, i) => {
  card.sheet = sheet(W, H);
  card.width = i === 0 ? 2.58 : 2.75;
  card.mesh = new Mesh(new PlaneGeometry(card.width, (card.width * H) / W), new MeshBasicMaterial({ map: card.sheet.texture, transparent: true, depthWrite: false }));
  card.mesh.renderOrder = 5;
  group.add(card.mesh);
  if (card.from < 0) return;
  const start = cards[card.from].at.clone();
  start.x += cards[card.from].width / 2;
  const end = card.at.clone();
  end.x -= card.width / 2;
  const middle = (start.x + end.x) / 2;
  card.path = new CubicBezierCurve3(start, new Vector3(middle, start.y, start.z), new Vector3(middle, end.y, end.z), end);
  card.line = new Line(new BufferGeometry().setFromPoints(card.path.getPoints(40)), new LineBasicMaterial({ color: LINE, transparent: true }));
  card.dot = new Mesh(new SphereGeometry(0.06, 12, 8), new MeshBasicMaterial({ color: AMBER }));
  group.add(card.line, card.dot);
});

const mark = (state) => (state === undefined ? '<u></u>' : `<u class="${state ? 'ok' : 'no'}">${state ? '✓' : '✗'}</u>`);
/** Writes the test beside the cards, and under it what tflw says about it. */
function write() {
  const judged = sent > 1.6;
  $('.code').innerHTML = [
    `${mark()}${html(test.source[0])}`,
    `${mark(sent > 0.7 ? true : undefined)}${html(test.source[1])}`,
    ...order.map((i) => `${mark(judged ? !isWrong(cards[i]) : undefined)}  ${html(cards[i].check)}`),
  ].join('\n');
  const failed = order.map((i) => cards[i]).find(isWrong);
  const says = $('.says');
  says.classList.toggle('no', Boolean(failed));
  says.textContent = failed
    ? `expected body.${failed.name} to equal ${failed.wrong.expected}, but got ${failed.wrong.got}`
    : ['Click a part of the answer', '1 check, passes'][order.length] ?? `${order.length} checks, all pass`;
  cards.forEach(paint);
}
function toggle(i, on = !cards[i].on) {
  cards[i].on = on;
  const at = order.indexOf(i);
  if (on && at < 0) order.push(i);
  if (!on && at >= 0) order.splice(at, 1);
  write();
}
const breaker = $('.do');
function breakShop(yes) {
  broken = yes;
  sent = 0;
  breaker.textContent = yes ? 'Fix the shop' : 'Break the shop';
  breaker.classList.toggle('on', yes);
  write();
}
breaker.addEventListener('click', () => {
  touch();
  if (!broken && !cards[TOTAL].on) toggle(TOTAL, true);
  breakShop(!broken);
});

/** What it does by itself until somebody touches it. */
const SHOW = [
  [2.4, () => toggle(0, true)],
  [3.6, () => toggle(TOTAL, true)],
  [4.8, () => toggle(8, true)],
  [9, () => breakShop(true)],
  [15, () => breakShop(false)],
  [
    20,
    () => {
      [...order].forEach((i) => toggle(i, false));
      clock = step = sent = 0;
    },
  ],
];
let clock = 0;
let step = 0;
let written = 0;

const view = stage({
  fov: 36,
  fit: beside({ fov: 36, phoneFov: 50, right: 0.185, down: 0.23 }),
  frame({ t, dt, camera, pointer }) {
    sent += dt;
    clock += dt;
    if (!touched && clock > SHOW[step]?.[0]) SHOW[step++][1]();
    const phase = (sent > 0.7) + (sent > 1.6);
    if (phase !== written) {
      written = phase;
      write();
    }
    cards.forEach((card, i) => {
      const delay = card.from < 0 ? 0.5 : card.from === 0 ? 0.9 : 1.35;
      const shown = easeOut((sent - delay) * 2.2);
      card.lift += ((i === over ? 0.55 : card.on ? 0.25 : 0) - card.lift) * follow(dt, 0.002);
      card.mesh.position.copy(card.at);
      card.mesh.position.z += card.lift;
      card.mesh.scale.setScalar((0.9 + 0.1 * shown) * (i === over ? 1.05 : 1));
      card.mesh.material.opacity = broken && !isWrong(card) && i ? shown * 0.75 : shown;
      if (!card.path) return;
      card.line.material.opacity = shown * 0.9;
      card.line.material.color.set(card.on ? (isWrong(card) ? WRONG : GOOD) : LINE);
      const along = (sent - delay + 0.25) * 1.7;
      card.dot.visible = along > 0 && along < 1;
      if (card.dot.visible) card.path.getPoint(clamp(along), card.dot.position);
    });
    group.rotation.set(0.04 + pointer.y * 0.12, -0.24 + pointer.x * 0.24 + Math.sin(t * 0.35) * 0.03, 0);
    camera.position.set(0, 0, 17);
    camera.lookAt(0, 0, 0);
  },
});
group.scale.setScalar(0.9);
view.scene.add(group);
pointAt(view, cards.map((c) => c.mesh), {
  over: (i) => (over = i),
  press(i) {
    touch();
    if (broken && !isWrong(cards[i]) && order.length === 0) breakShop(false);
    toggle(i);
  },
});
write();
