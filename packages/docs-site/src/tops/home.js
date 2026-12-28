// The home page's top: five windows, one for each kind of test and the report they all end up in.
// Each replays what tflw did in the run recorded in `data/shop.json`. A window or its name brings it
// to the front.
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { $, $$, AMBER, beside, easeOut, follow, GOOD, INK, MONO, MUTED, pointAt, SANS, sheet, stage, WRONG } from './kit.js';
import { parts } from './highlight.mjs';
import run from './data/shop.json';
import form from './data/form.json';

const [W, H] = [1500, 1020];
const EDGE = 5;
const [api, browser, load, crawl] = run.tests;
const { finding } = run;

const mono = (size, weight = '') => `${weight} ${size}px ${MONO}`;
const sans = (size, weight = '') => `${weight} ${size}px ${SANS}`;
/** Writes `text` and returns how wide it came out. */
function write(ctx, text, x, y, colour, font, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  return ctx.measureText(text).width;
}
function box(ctx, x, y, w, h, radius, colour) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = colour;
  ctx.fill();
}
/** Draws `draw` at `alpha`, or not at all while it is 0. */
function fade(ctx, alpha, draw) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  draw();
  ctx.globalAlpha = 1;
}
function within(ctx, x, y, w, h, radius, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  draw();
  ctx.restore();
}
function chrome(ctx, kind) {
  box(ctx, EDGE, EDGE, W - 10, H - 10, 38, '#151518');
  within(ctx, EDGE, EDGE, W - 10, H - 10, 38, () => {
    ctx.fillStyle = '#1d1d21';
    ctx.fillRect(0, 0, W, 86);
  });
  write(ctx, 'shop.tflw', 50, 56, MUTED, mono(30));
  write(ctx, kind, W - 50, 56, MUTED, mono(30), 'right');
}

const FIRST = 0.35; // when the first line runs
/** The test, a line every `per` seconds; a finished line trades its number for a tick or a cross. */
function source(ctx, test, t, per, size, lead = 1.6) {
  test.source.forEach((text, i) => {
    const starts = FIRST + i * per;
    const y = 150 + i * size * lead;
    const line = test.line + i;
    if (t > starts && t < starts + per) {
      ctx.fillStyle = 'rgba(242, 169, 59, 0.13)';
      ctx.fillRect(EDGE, y - size * 1.12, W - 10, size * 1.62);
    }
    let x = 96;
    for (const { text: word, kind } of parts(text)) x += write(ctx, word, x, y, { string: '#a9c7a0', keyword: AMBER, plain: INK }[kind], mono(size));
    if (t < starts + per * 0.8) return write(ctx, String(line), 68, y, '#6d6a64', mono(size * 0.72), 'right');
    const failed = test.steps.some((s) => s.line === line && !s.ok);
    ctx.strokeStyle = failed ? WRONG : GOOD;
    ctx.lineWidth = 6;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(failed ? `M40 ${y - 26}l22 22m0-22l-22 22` : `M36 ${y - 14}l11 11 21-25`));
  });
}
const pane = (ctx, y, h, colour = '#0e0e10') => box(ctx, 50, y, W - 100, h, 22, colour);

function drawApi(ctx, t) {
  chrome(ctx, 'API');
  source(ctx, api, t, 0.5, 34);
  const [{ status, ms, body }] = api.steps;
  const [line] = body.lines;
  const rows = [
    '{',
    `  "id": "${body.id}",`,
    `  "currency": "${body.currency}",`,
    `  "lines": [{ "name": "${line.name}", "unitPrice": ${line.unitPrice},`,
    `              "qty": ${line.qty}, "lineTotal": ${line.lineTotal} }],`,
    `  "subtotal": ${body.subtotal}, "discount": ${body.discount},`,
    `  "total": ${body.total}`,
    '}',
  ];
  fade(ctx, easeOut((t - 0.95) * 2), () => {
    pane(ctx, 430, 540);
    write(ctx, `${status} Created`, 96, 502, GOOD, sans(38, 600));
    write(ctx, `${Math.round(ms)} ms`, W - 96, 502, MUTED, mono(30), 'right');
    rows.forEach((row, i) => {
      const y = 560 + i * 52;
      const checked = row.includes('"total"') && t > FIRST + api.source.length * 0.5 - 0.1;
      if (checked) box(ctx, 80, y - 36, 420, 50, 10, 'rgba(116, 207, 139, 0.16)');
      write(ctx, row, 96, y, checked ? GOOD : '#cfcbc3', mono(31));
    });
  });
}

// Four pictures of the order form as the test goes through it, and the part each line uses.
const PER_STEP = 0.72;
const ZOOM = 2.4;
const [VIEW_TOP, VIEW_HEIGHT] = [534, 436];
const LEFT = (W - 290 * ZOOM) / 2;
const urls = JSON.parse($('canvas').dataset.pictures);
const pictures = ['empty', 'name', 'grind', 'saved'].map((name) => {
  const image = new Image();
  image.onload = () => windows[1].paint(99);
  image.src = urls[name];
  return image;
});
const used = [form.boxes.Name, form.boxes.Grind, form.boxes.save, form.boxes.toast];
const scrollTo = ([, y, , h]) => Math.max(0, Math.min(form.size.height - VIEW_HEIGHT / ZOOM, y + h / 2 - VIEW_HEIGHT / ZOOM / 2));

function drawBrowser(ctx, t) {
  chrome(ctx, 'Browser');
  source(ctx, browser, t, PER_STEP, 34, 1.55);
  const starts = (line) => FIRST + line * PER_STEP;
  fade(ctx, easeOut((t - starts(1)) * 2.4), () => {
    pane(ctx, 480, 490, '#17171b');
    box(ctx, 50, 480, W - 100, 54, [22, 22, 0, 0], '#24242a');
    ['#e8836b', AMBER, GOOD].forEach((colour, i) => box(ctx, 80 + i * 30, 499, 16, 16, 8, colour));
    write(ctx, '/order', 200, 517, MUTED, mono(26));
    const now = used.findLastIndex((_, i) => t >= starts(i + 2));
    const picture = pictures[now < 0 ? 0 : Math.min(3, t >= starts(now + 2) + FIRST ? now + 1 : now)];
    within(ctx, 50, VIEW_TOP, W - 100, VIEW_HEIGHT, [0, 0, 22, 22], () => {
      const from = scrollTo(used[Math.max(0, now - 1)]);
      const top = now < 0 ? from : from + (scrollTo(used[now]) - from) * easeOut((t - starts(now + 2)) / 0.3);
      if (picture.naturalWidth) ctx.drawImage(picture, LEFT, VIEW_TOP - top * ZOOM, form.size.width * ZOOM, form.size.height * ZOOM);
      if (now < 0) return;
      const [x, y, w, h] = used[now];
      const [left, up] = [LEFT + x * ZOOM, VIEW_TOP + (y - top) * ZOOM];
      ctx.strokeStyle = now === 3 ? '#2f9e4f' : AMBER;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(left - 8, up - 8, w * ZOOM + 16, h * ZOOM + 16, 10);
      ctx.stroke();
      if (now === 3) return;
      const away = 1 - easeOut((t - starts(now + 2)) / 0.32);
      ctx.save();
      ctx.translate(left + w * ZOOM * 0.6 + away * 150, up + h * ZOOM * 0.6 + away * 70);
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = '#111';
      ctx.lineWidth = 4;
      const arrow = new Path2D('M0 0v46l12-11 9 20 9-5-9-19 15-1z');
      ctx.stroke(arrow);
      ctx.fill(arrow);
      ctx.restore();
    });
  });
}

const BARS = 50;
function drawLoad(ctx, t) {
  chrome(ctx, 'Load');
  source(ctx, load, t, 0.34, 32, 1.5);
  const { requests, failed, p50, p95, limit, users, histogram } = load.load;
  const arrived = easeOut((t - 0.9) / 2.2);
  const [left, right, base, tallest] = [96, W - 96, 895, 190];
  pane(ctx, 500, 470);
  const figures = [
    [96, Math.round(requests * arrived), 'requests'],
    [330, failed, 'failed'],
    [500, `${p50} ms`, 'half were faster'],
    [800, `${p95} ms`, `p95, limit ${limit} ms`],
    [1170, users, 'users at the end'],
  ];
  for (const [x, value, says] of figures) {
    write(ctx, String(value), x, 572, INK, sans(40, 600));
    write(ctx, says, x, 608, MUTED, sans(26));
  }
  const bars = Array(BARS).fill(0);
  for (const [ms, count] of histogram) bars[Math.min(BARS - 1, Math.floor((ms / limit) * BARS))] += count;
  const room = right - left - 40;
  const at = (ms) => left + (room * ms) / limit;
  // Square roots, or the few slow requests would be too low to see beside the many fast ones.
  const most = Math.sqrt(Math.max(...bars));
  bars.forEach((count, i) => {
    if (!count) return;
    const height = Math.max(4, (Math.sqrt(count) / most) * tallest) * easeOut(arrived * 2.2 - i / BARS);
    const from = (i * limit) / BARS;
    box(ctx, at(from) + 1, base - height, room / BARS - 3, height, [4, 4, 0, 0], from <= p95 ? '#7fb2e5' : '#4e7296');
  });
  ctx.fillStyle = '#34333b';
  ctx.fillRect(left, base, right - left, 2);
  for (const [ms, colour] of [[p95, INK], [limit, WRONG]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.stroke(new Path2D(`M${at(ms)} ${base}V665`));
    ctx.setLineDash([]);
    write(ctx, `${ms} ms`, at(ms), base + 40, colour, mono(26), 'center');
  }
  write(ctx, '0', left, base + 40, MUTED, mono(26));
}

const visits = crawl.steps.flatMap((step, i) => (step.kind === 'api' ? [{ ...step, ok: crawl.steps[i + 1].ok }] : []));
function drawSecurity(ctx, t) {
  chrome(ctx, 'Security');
  source(ctx, crawl, t, 0.45, 36);
  pane(ctx, 410, 560);
  let y = 478;
  visits.forEach(({ method, path, status, ok }, i) => {
    const row = y;
    y += ok ? 68 : 130;
    fade(ctx, easeOut((t - 0.9 - i * 0.26) * 3), () => {
      if (!ok) box(ctx, 66, row - 48, W - 132, 116, 14, '#46201a');
      write(ctx, `${method} ${path}`, 96, row, INK, mono(33));
      write(ctx, ok ? `${status}  ok` : finding.severity, W - 96, row, ok ? GOOD : '#ffa094', mono(33), 'right');
      if (!ok) write(ctx, finding.says, 96, row + 46, '#ffc3ba', sans(30));
    });
  });
  const { discovered, sent, withheld } = crawl.surface;
  fade(ctx, easeOut((t - 2.4) * 2), () => write(ctx, `${discovered} found, ${sent} sent, ${withheld} held back: it would have changed data`, 96, 922, MUTED, sans(28)));
}

/** The HTML report in its own dark theme and its own words. */
const REPORT = { ink: '#e6e8ec', grey: '#9aa3b2', card: '#171a21', line: '#262b36', good: '#3fb950', bad: '#f85149' };
function drawReport(ctx, t) {
  const { ink, grey, card, line, good, bad } = REPORT;
  box(ctx, EDGE, EDGE, W - 10, H - 10, 38, '#0f1115');
  write(ctx, 'testFlow report', 56, 88, ink, mono(36, 700));
  box(ctx, 56, 118, 120, 52, 26, bad);
  write(ctx, 'FAIL', 80, 154, '#fff', mono(29, 700));
  write(ctx, `${run.passed}/${run.total} passed · ${run.failed} failed   env ${run.env}   ${run.ms} ms`, 200, 154, grey, mono(29));
  ctx.fillStyle = line;
  ctx.fillRect(EDGE, 206, W - 10, 2);
  ctx.fillRect(560, 206, 2, H - 211);
  box(ctx, 55, 255, 18, 18, 9, bad);
  write(ctx, 'shop.tflw', 86, 274, ink, mono(29));
  run.tests.forEach(({ name, ok }, i) => {
    const y = 344 + i * 66;
    fade(ctx, easeOut((t - 0.2 - i * 0.16) * 3), () => {
      if (!ok) box(ctx, 44, y - 42, 500, 60, 10, card);
      write(ctx, ok ? '✓' : '✗', 62, y, ok ? good : bad, mono(27));
      write(ctx, name, 98, y, ok ? grey : ink, mono(23.5, ok ? '' : 700));
    });
  });
  fade(ctx, easeOut((t - 1) * 2), () => {
    const left = 640;
    box(ctx, 592, 244, W - 640, 560, 14, card);
    within(ctx, 592, 244, W - 640, 560, 14, () => {
      ctx.fillStyle = bad;
      ctx.fillRect(592, 244, 7, 560);
    });
    write(ctx, crawl.name, left, 306, ink, mono(30, 700));
    const { discovered, sent, withheld } = crawl.surface;
    write(ctx, `${discovered} discovered · ${withheld} withheld · ${sent} sent`, left, 354, grey, mono(25));
    ctx.fillStyle = line;
    ctx.fillRect(left, 384, W - 740, 2);
    write(ctx, '✗', left, 440, bad, mono(27));
    let y = 440;
    const wrap = (text, colour, font) => {
      let row = '';
      ctx.font = font;
      for (const word of text.split(' ')) {
        if (ctx.measureText(row + word).width > 740) {
          write(ctx, row, left + 38, y, colour, font);
          y += 40;
          row = '';
        }
        row += `${word} `;
      }
      write(ctx, row, left + 38, y, colour, font);
      y += 46;
    };
    wrap(crawl.source.at(-1).trim(), ink, mono(26));
    wrap(`[${finding.severity}] ${finding.rule}: ${finding.says}`, bad, mono(26));
    wrap(`${finding.endpoint} · ${finding.detail.replaceAll('`', '')}`, grey, mono(25));
    write(ctx, `at shop.tflw:${finding.line}`, left + 38, y + 6, ink, mono(25));
  });
}

const group = new Group();
const windows = [drawApi, drawBrowser, drawLoad, drawSecurity, drawReport].map((draw) => {
  const { ctx, texture } = sheet(W, H);
  const mesh = new Mesh(new PlaneGeometry(6.6, 4.488), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  group.add(mesh);
  return {
    mesh,
    light: 0,
    paint(t) {
      ctx.clearRect(0, 0, W, H);
      draw(ctx, t);
      ctx.beginPath();
      ctx.roundRect(EDGE, EDGE, W - 10, H - 10, 38);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 3;
      ctx.stroke();
      texture.needsUpdate = true;
    },
  };
});
const count = windows.length;
windows.forEach((w) => w.paint(99));

const HOLD = 6.6; // seconds a window stays in front
const LIGHT = [1, 0.42, 0.24, 0.13, 0.06]; // how bright each place in the row is
const rows = $$('.kinds a');
const CHOSEN = 20; // seconds a window the reader picked stays in front
let front = 0;
let clock = 0;
let chosen = false;
let over = -1;
function show(i, byReader = false) {
  if (i !== front) windows[front].paint(99);
  front = i;
  clock = 0;
  chosen = byReader;
  rows.forEach((row, j) => {
    row.setAttribute('aria-current', String(j === i));
    row.classList.toggle('chosen', byReader && j === i);
    row.style.setProperty('--p', byReader ? 1 : 0);
  });
}
/** The first press brings a window to the front; a press on the one the reader picked opens its page. */
const opens = (i) => chosen && i === front;
rows.forEach((row, i) =>
  row.addEventListener('click', (e) => {
    const newTab = e.metaKey || e.ctrlKey || e.shiftKey;
    if (newTab || opens(i) || row.closest('[data-still]')) return;
    e.preventDefault();
    show(i, true);
  }),
);

const view = stage({
  fov: 32,
  fit: beside({ fov: 32, phoneFov: 50, right: 0.185, down: 0.19 }),
  frame({ t, dt, camera, pointer }) {
    if (over !== front || clock < HOLD - 0.3) clock += dt;
    if (clock > HOLD && !chosen) show((front + 1) % count);
    if (chosen && clock > CHOSEN) show((front + 1) % count);
    windows[front].paint(clock);
    rows[front].style.setProperty('--p', chosen ? 1 : Math.min(1, clock / HOLD));
    windows.forEach((w, i) => {
      const place = (i - front + count) % count;
      const lifted = i === over && place > 0;
      const near = follow(dt, 0.0025);
      const { position } = w.mesh;
      position.x += (place * 0.54 - 0.95 - position.x) * near;
      position.y += (place * 0.66 - 0.95 + (lifted ? 0.2 : 0) - position.y) * near;
      position.z += ((place ? -place * 1.55 - 0.2 : 1.2) - position.z) * near;
      w.light += (Math.min(place ? 0.85 : 1, LIGHT[place] + (lifted ? 0.38 : 0)) - w.light) * near;
      w.mesh.material.color.setScalar(w.light);
      w.mesh.renderOrder = 16 + Math.round(position.z * 2);
    });
    group.rotation.set(0.1 + pointer.y * 0.14, -0.3 + pointer.x * 0.22 + Math.sin(t * 0.4) * 0.012, 0);
    group.position.y = Math.sin(t * 0.55) * 0.05;
    camera.position.set(0, 0.25, 16);
    camera.lookAt(0, 0.25, 0);
  },
});
view.scene.add(group);
pointAt(view, windows.map((w) => w.mesh), { over: (i) => (over = i), press: (i) => (opens(i) ? rows[i].click() : show(i, true)) });
show(0);
