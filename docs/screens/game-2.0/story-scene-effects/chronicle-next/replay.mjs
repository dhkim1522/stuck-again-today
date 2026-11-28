import { composeChronicle } from './compose.mjs';
import { arrivals, art, clips, fallbacks, fixtures } from './content.mjs';

const root = document.querySelector('#life-chronicle');
const controls = Object.fromEntries(['route', 'size', 'reduced', 'play', 'pause', 'prev', 'next', 'count']
  .map(key => [key, root.querySelector(`[data-${key}]`)]));
const original = root.querySelector('[data-original]');
const chronicle = root.querySelector('[data-chronicle]');
const media = matchMedia('(prefers-reduced-motion: reduce)');
const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'UTC' });
const duration = 6000;
const lastFrame = 2;
let videos;
let frame = 0;
let playing = false;
let paused = false;
let remaining = duration;
let startedAt = 0;
let timer;

function draw(film, content, transition) {
  const previous = transition && !controls.reduced.checked ? film.lastElementChild : null;
  if (previous) {
    previous.setAttribute('aria-hidden', 'true');
    previous.classList.remove('enter');
    previous.querySelector('.caption')?.remove();
  }

  const shot = document.createElement('div');
  shot.className = previous ? 'shot enter' : 'shot';
  const source = art[content.asset];
  const motion = film === chronicle && playing && !paused && !controls.reduced.checked && source.motion;
  const picture = document.createElement('img');
  picture.alt = source.alt;
  picture.src = motion || source.still;
  picture.draggable = false;
  if (motion) picture.addEventListener('error', () => { picture.src = source.still; }, { once: true });
  if (film === original || !source.motion) picture.classList.add('drift');

  const caption = document.createElement('p');
  caption.className = 'caption';
  caption.textContent = content.text;
  shot.append(picture, caption);
  if (content.arrival) {
    const arrival = document.createElement('span');
    arrival.className = 'arrival';
    const clock = document.createElement('strong');
    clock.textContent = '07:00 · 집';
    arrival.append(clock);
    if (content.date) {
      const date = document.createElement('time');
      date.dateTime = content.date;
      date.textContent = dateFormat.format(new Date(content.date));
      const details = document.createElement('span');
      details.className = 'arrival-details';
      details.append(date);
      if (content.age != null) details.append(`· ${content.age}세`);
      arrival.append(details);
    }
    shot.append(arrival);
  }

  if (previous) {
    film.replaceChildren(previous, shot);
    shot.addEventListener('animationend', event => {
      if (event.target === shot) previous.remove();
    });
  } else {
    film.replaceChildren(shot);
  }
}

function drawFrame(transition = false) {
  root.dataset.reduced = controls.reduced.checked;
  root.dataset.moving = playing && !paused;
  controls.pause.disabled = !playing;
  controls.pause.textContent = paused ? '계속 재생' : '일시정지';
  controls.prev.disabled = frame === 0;
  controls.next.disabled = frame === lastFrame;
  const count = `${frame + 1} / ${lastFrame + 1}컷`;
  if (controls.count.value !== count) controls.count.value = count;
  draw(original, videos.original[frame], transition);
  draw(chronicle, videos.chronicle[frame], transition);
}

function stopTimer() {
  clearTimeout(timer);
  timer = undefined;
}

function schedule() {
  if (!playing || paused) return;
  startedAt = performance.now();
  timer = setTimeout(() => {
    if (frame < lastFrame) {
      move(frame + 1);
    } else {
      stopTimer();
      playing = false;
      drawFrame();
    }
  }, remaining);
}

function move(target, transition = true) {
  stopTimer();
  const changed = frame !== target;
  frame = target;
  remaining = duration;
  drawFrame(transition && changed);
  schedule();
}

function chooseRoute() {
  const fixture = fixtures[Number(controls.route.value)];
  videos = { original: fixture.original, chronicle: composeChronicle(fixture, clips, fallbacks, arrivals) };
  playing = false;
  paused = false;
  move(0, false);
}

fixtures.forEach((fixture, index) => controls.route.add(new Option(fixture.label, index)));
controls.reduced.checked = media.matches;
root.dataset.size = controls.size.value;
media.addEventListener('change', event => {
  controls.reduced.checked = event.matches;
  drawFrame();
});
controls.reduced.addEventListener('change', () => drawFrame());
controls.size.addEventListener('change', () => { root.dataset.size = controls.size.value; });
controls.route.addEventListener('change', chooseRoute);
controls.play.addEventListener('click', () => {
  playing = true;
  paused = false;
  move(0, false);
});
controls.pause.addEventListener('click', () => {
  if (timer !== undefined) remaining = Math.max(0, remaining - (performance.now() - startedAt));
  stopTimer();
  paused = !paused;
  drawFrame();
  schedule();
});
controls.prev.addEventListener('click', () => move(Math.max(0, frame - 1)));
controls.next.addEventListener('click', () => move(Math.min(lastFrame, frame + 1)));
chooseRoute();
