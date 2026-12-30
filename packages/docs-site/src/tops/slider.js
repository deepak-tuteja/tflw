// The Load page's panel: the slider's number, how long that many people wait, and whether it is
// within the limit. It works with or without the scene behind it (`load.js`).
import { LIMIT, p95 } from './crowd.mjs';

const root = document.querySelector('.top');
const $ = (selector) => root.querySelector(selector);
export const slider = $('input');

export function show(count) {
  const time = p95(count);
  slider.value = count;
  slider.style.setProperty('--v', `${count}%`);
  $('.users').textContent = $('.people').textContent = count;
  $('.time').textContent = time;
  root.classList.toggle('over', time >= LIMIT);
  $('.verdict').textContent = time >= LIMIT ? `Too slow: over the ${LIMIT} ms limit` : `Within the ${LIMIT} ms limit`;
}
slider.addEventListener('input', () => show(Number(slider.value)));
show(Number(slider.value));
