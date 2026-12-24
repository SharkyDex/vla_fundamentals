const get = id => document.getElementById(id);
const control = get('rt-instruction');
const next = get('rt-next');
const all = get('rt-all');
const fields = ['Terminate', 'Δx', 'Δy', 'Δz', 'Δroll', 'Δpitch', 'Δyaw', 'Gripper'];
const left = [24, 32];
const right = [76, 38];
const gripper = [50, 75];
let swapped = false;
let revealed = 0;

function setPosition(id, position) {
  const node = get(id);
  node.style.left = position[0] + '%';
  node.style.top = position[1] + '%';
}

function toBin(value) {
  return Math.max(0, Math.min(255, Math.round(128 + 128 * value)));
}

function render() {
  const red = swapped ? right : left;
  const blue = swapped ? left : right;
  const target = control.value === 'red' ? red : blue;
  setPosition('rt-red', red);
  setPosition('rt-blue', blue);
  setPosition('rt-gripper', gripper);
  get('rt-scene').setAttribute('aria-label', 'Top-down camera view, red block on the ' +
    (swapped ? 'right' : 'left') + ', blue block on the ' + (swapped ? 'left' : 'right') + ', gripper below them.');

  const limit = value => Math.max(-0.65, Math.min(0.65, value));
  const dx = limit((target[0] - gripper[0]) / 52);
  const dy = limit((gripper[1] - target[1]) / 80);
  const tokens = [0, toBin(dx), toBin(dy), 128, 128, 128, 128, 128];
  const cards = fields.map((field, index) => {
    const card = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = field;
    const value = document.createElement('strong');
    value.textContent = index < revealed ? tokens[index] : '…';
    if (index < revealed) card.className = 'is-revealed';
    card.append(name, value);
    return card;
  });
  get('rt-tokens').replaceChildren(...cards);
  const complete = revealed === fields.length;
  next.disabled = complete;
  all.disabled = complete;
  const decoded = bin => ((bin - 128) / 128).toFixed(2);
  get('rt-status').textContent = complete ?
    'Decoded toy action · move ' + (dx < 0 ? 'left' : 'right') +
      ' and forward. Normalized Δx = ' + decoded(tokens[1]) + ', Δy = ' + decoded(tokens[2]) + '.' :
    revealed > 0 ? 'Token ' + revealed + ' of 8 · ' + fields[revealed - 1] + ' → ' + tokens[revealed - 1] :
      'Ready to predict one action for the ' + control.value + ' block.';
}

function restart() {
  revealed = 0;
  render();
}

control.addEventListener('change', restart);
get('rt-swap').addEventListener('click', () => {
  swapped = !swapped;
  restart();
});
next.addEventListener('click', () => {
  revealed = Math.min(fields.length, revealed + 1);
  render();
});
all.addEventListener('click', () => {
  revealed = fields.length;
  render();
});
render();
