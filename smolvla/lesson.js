const get = id => document.getElementById(id);
const task = get('smol-task');
const advance = get('smol-step');
const cross = get('smol-cross');
const self = get('smol-self');
const steps = 5;
const initial = [[0.89, -0.84], [-0.95, 0.19], [0.41, 0.93], [-0.48, -0.65]];
const horizontal = [0.72, 0.58, 0.34, 0.14];
const forward = [0.22, 0.42, 0.46, 0.27];
let step = 0;
let selected = 2;
let attentionMode = 'cross';

const actions = initial.map((_, i) => {
  const row = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'smol-action';
  const title = document.createElement('strong');
  title.textContent = 'Action ' + (i + 1);
  const values = document.createElement('span');
  values.className = 'smol-values';
  button.append(title, values);
  button.addEventListener('click', () => {
    selected = i;
    render();
  });
  row.append(button);
  return { row, button, values };
});
get('smol-actions').replaceChildren(...actions.map(({ row }) => row));

function renderContext() {
  const isCross = attentionMode === 'cross';
  cross.setAttribute('aria-pressed', String(isCross));
  self.setAttribute('aria-pressed', String(!isCross));
  const labels = isCross ? ['Camera features', 'Instruction features', 'Robot state features'] :
    initial.map((_, i) => 'Action ' + (i + 1));
  const items = labels.map((label, i) => {
    const item = document.createElement('li');
    const blocked = !isCross && i > selected;
    item.className = blocked ? 'smol-context-blocked' : 'smol-context-visible';
    item.textContent = label + (blocked ? ' · masked' : '');
    return item;
  });
  get('smol-attention').replaceChildren(...items);
  get('smol-context-note').textContent = isCross ?
    'Action ' + (selected + 1) + ' supplies the query. Observation features supply the keys and values.' :
    'Action ' + (selected + 1) + ' supplies the query. Its own position and earlier actions supply the keys and values.';
}

function render() {
  const fraction = step / steps;
  const direction = task.value === 'left' ? -1 : 1;
  for (const [i, { button, values }] of actions.entries()) {
    const target = [direction * horizontal[i], forward[i]];
    const vector = initial[i].map((value, axis) => value + fraction * (target[axis] - value));
    button.setAttribute('aria-pressed', String(i === selected));
    values.textContent = 'Δx ' + vector[0].toFixed(2) + ' · Δy ' + vector[1].toFixed(2);
  }
  advance.disabled = step === steps;
  get('smol-status').textContent = 'Flow step ' + step + ' of ' + steps + ' · ' +
    (step === steps ? 'Continuous action chunk ready' : step === 0 ? 'Starting noise' : 'Refining all four vectors');
  renderContext();
}

function restart() {
  step = 0;
  render();
}

advance.addEventListener('click', () => {
  if (step >= steps) return;
  step++;
  render();
});
cross.addEventListener('click', () => {
  attentionMode = 'cross';
  renderContext();
});
self.addEventListener('click', () => {
  attentionMode = 'self';
  renderContext();
});
get('smol-restart').addEventListener('click', restart);
task.addEventListener('change', restart);
render();
