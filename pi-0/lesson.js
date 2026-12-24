const get = id => document.getElementById(id);
const task = get('pi-task');
const stepButton = get('pi-step');
const steps = 5;
const dt = 1 / steps;
const horizontal = [0.72, 0.58, 0.34, 0.14];
const forward = [0.22, 0.42, 0.46, 0.27];
const format = value => value.toFixed(2);
let noise;
let chunk;
let step;

function sampleGaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

function velocityForChunk(actions, time) {
  const direction = task.value === 'left' ? -1 : 1;
  return actions.map(([x, y], i) => [
    (direction * horizontal[i] - x) / (1 - time),
    (forward[i] - y) / (1 - time)
  ]);
}

function makeComponent(label) {
  const element = document.createElement('span');
  element.className = 'pi-component';
  const text = document.createElement('span');
  const track = document.createElement('span');
  track.className = 'pi-track';
  track.setAttribute('aria-hidden', 'true');
  const bar = document.createElement('span');
  track.append(bar);
  element.append(text, track);
  return { element, label, text, bar };
}

const cards = horizontal.map((_, i) => {
  const card = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = 'Action ' + (i + 1);
  const components = ['Δx', 'Δy'].map(makeComponent);
  card.append(title, ...components.map(component => component.element));
  return { card, components };
});
get('pi-actions').replaceChildren(...cards.map(({ card }) => card));

function render() {
  const time = step * dt;
  const ready = step === steps;
  const limit = Math.max(1, ...noise.flat().map(Math.abs));
  for (const [i, { components }] of cards.entries()) {
    for (const [axis, { label, text, bar }] of components.entries()) {
      const value = chunk[i][axis];
      const width = Math.min(50, Math.abs(value) / limit * 50);
      text.textContent = label + ' ' + format(value);
      bar.style.width = width + '%';
      bar.style.left = (value < 0 ? 50 - width : 50) + '%';
    }
  }
  stepButton.disabled = ready;
  get('pi-status').textContent = 'Flow step ' + step + ' of ' + steps + ' · τ = ' + format(time) + ' · ' +
    (ready ? 'Action chunk ready' : step === 0 ? 'Gaussian noise' : 'Refining all four actions');
  get('pi-equation').textContent = ready ?
    'Final chunk: four continuous (Δx, Δy) vectors, ready for the controller.' :
    'Next update · add 0.20 × predicted velocity to every action vector.';
}

function restart() {
  step = 0;
  chunk = noise.map(action => action.slice());
  render();
}

function newNoise() {
  noise = horizontal.map(() => [sampleGaussian(), sampleGaussian()]);
  restart();
}

stepButton.addEventListener('click', () => {
  if (step === steps) return;
  const velocities = velocityForChunk(chunk, step * dt);
  chunk = chunk.map((action, i) => action.map((value, axis) => value + dt * velocities[i][axis]));
  step++;
  render();
});
task.addEventListener('change', restart);
get('pi-restart').addEventListener('click', restart);
get('pi-noise').addEventListener('click', newNoise);
newNoise();
