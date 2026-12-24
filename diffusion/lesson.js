const get = id => document.getElementById(id);
const side = 9;
const retainedSignal = [1, 0.92, 0.76, 0.54, 0.32, 0.14, 0.04];
const shapes = [
  { name: 'ring', inside: (x, y) => Math.abs(Math.hypot(x, y) - 2.8) < 0.7 },
  { name: 'cross', inside: (x, y) => Math.abs(x) < 1 && Math.abs(y) < 4 || Math.abs(y) < 1 && Math.abs(x) < 4 },
  { name: 'diamond', inside: (x, y) => Math.abs(x) + Math.abs(y) < 4 }
];
const templates = shapes.map(({ inside }) => Array.from({ length: side ** 2 }, (_, index) => {
  const x = index % side - (side - 1) / 2;
  const y = Math.floor(index / side) - (side - 1) / 2;
  return inside(x, y) ? 0.8 : -0.8;
}));

const shapeControl = get('diffusion-shape');
const forward = get('diffusion-forward');
const reverse = get('diffusion-reverse');
const status = get('diffusion-status');
let state;
let level;

function imageGrid(id) {
  const grid = get(id);
  const pixels = Array.from({ length: side ** 2 }, () => document.createElement('span'));
  grid.replaceChildren(...pixels);
  return { grid, pixels };
}

const original = imageGrid('diffusion-original');
const current = imageGrid('diffusion-current');
const estimate = imageGrid('diffusion-estimate');
const levels = retainedSignal.map((_, index) => {
  const item = document.createElement('li');
  item.textContent = index;
  item.setAttribute('aria-label', 'Noise level ' + index);
  return item;
});
get('diffusion-levels').replaceChildren(...levels);

function paint({ pixels }, image) {
  for (const [index, pixel] of pixels.entries()) {
    const gray = Math.round(127.5 * (1 + Math.max(-1, Math.min(1, image[index]))));
    pixel.style.backgroundColor = 'rgb(' + gray + ' ' + gray + ' ' + gray + ')';
  }
}

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

function estimateClean(noisy, noiseLevel) {
  if (noiseLevel === 0) return noisy;
  const signal = Math.sqrt(retainedSignal[noiseLevel]);
  const noiseVariance = 1 - retainedSignal[noiseLevel];
  const logLikelihoods = templates.map(template => {
    const squaredError = template.reduce((sum, pixel, i) => sum + (noisy[i] - signal * pixel) ** 2, 0);
    return -squaredError / (2 * noiseVariance);
  });
  const largest = Math.max(...logLikelihoods);
  const weights = logLikelihoods.map(score => Math.exp(score - largest));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return noisy.map((_, i) => templates.reduce((sum, template, j) => sum + weights[j] * template[i], 0) / total);
}

function render(message) {
  paint(current, state);
  paint(estimate, estimateClean(state, level));
  current.grid.setAttribute('aria-label', 'Current image at noise level ' + level);
  for (const [i, tick] of levels.entries()) {
    tick.className = i <= level ? 'diffusion-level reached' : 'diffusion-level';
    if (i === level) tick.setAttribute('aria-current', 'step');
    else tick.removeAttribute('aria-current');
  }
  forward.disabled = level === retainedSignal.length - 1;
  reverse.disabled = level === 0;
  status.textContent = 'Noise level ' + level + ' of ' + (retainedSignal.length - 1) + '. ' + message;
}

forward.addEventListener('click', () => {
  const next = level + 1;
  const ratio = retainedSignal[next] / retainedSignal[level];
  state = state.map(pixel => Math.sqrt(ratio) * pixel + Math.sqrt(1 - ratio) * gaussian());
  level = next;
  render('Added fresh noise.');
});

reverse.addEventListener('click', () => {
  const clean = estimateClean(state, level);
  const previous = level - 1;
  const signal = Math.sqrt(retainedSignal[level]);
  const noise = Math.sqrt(1 - retainedSignal[level]);
  const priorSignal = Math.sqrt(retainedSignal[previous]);
  const priorNoise = Math.sqrt(1 - retainedSignal[previous]);
  state = state.map((pixel, i) => priorSignal * clean[i] + priorNoise * (pixel - signal * clean[i]) / noise);
  level = previous;
  render(level === 0 ? 'Reached the clean end of the schedule.' : 'Used the clean estimate to take a reverse step.');
});

function reset() {
  const index = Number(shapeControl.value);
  state = templates[index].slice();
  level = 0;
  paint(original, state);
  original.grid.setAttribute('aria-label', 'Starting image, ' + shapes[index].name);
  render('Start with a clean image.');
}

shapeControl.addEventListener('change', reset);
get('diffusion-reset').addEventListener('click', reset);
reset();
