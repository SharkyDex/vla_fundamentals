const get = id => document.getElementById(id);
const instruction = get('ov-instruction');
const next = get('ov-next');
const all = get('ov-all');
const fields = ['Δx', 'Δy', 'Δz', 'Δroll', 'Δpitch', 'Δyaw', 'Gripper'];
const left = [24, 32];
const right = [76, 38];
let swapped = false;
let revealed = 0;
let selected = -1;

function readAction() {
  const red = swapped ? right : left;
  const blue = swapped ? left : right;
  for (const [color, position] of [['red', red], ['blue', blue]]) {
    const marker = get('ov-' + color);
    marker.style.left = position[0] + '%';
    marker.style.top = position[1] + '%';
  }
  get('ov-scene').setAttribute('aria-label', 'Red block on the ' + (swapped ? 'right' : 'left') +
    ', blue block on the ' + (swapped ? 'left' : 'right') + ', gripper below them.');
  const [x, y] = instruction.value === 'red' ? red : blue;
  return [(x - 50) / 52, (75 - y) / 80, 0, 0, 0, 0, 0.5];
}

function toBin(value) {
  return Math.min(255, Math.max(0, Math.floor((value + 1) * 128)));
}

function showDetail(bins) {
  const readout = get('ov-readout');
  if (selected < 0) {
    readout.textContent = 'Ready to predict an action toward the ' + instruction.value + ' block.';
    return;
  }
  const bin = bins[selected];
  const center = -1 + (bin + 0.5) / 128;
  readout.textContent = 'Field ' + (selected + 1) + ' of 7 · ' + fields[selected] +
    ' · A' + bin + ' → bin ' + bin + ' → normalized value ' + center.toFixed(3) + '.';
}

const tokenButtons = fields.map((field, index) => {
  const card = document.createElement('li');
  const button = document.createElement('button');
  button.className = 'ov-token';
  button.type = 'button';
  const label = document.createElement('span');
  label.textContent = field;
  const value = document.createElement('strong');
  button.append(label, value);
  button.addEventListener('click', () => {
    selected = index;
    render();
  });
  card.append(button);
  return { card, button, value };
});
get('ov-tokens').replaceChildren(...tokenButtons.map(entry => entry.card));

function render() {
  const bins = readAction().map(toBin);
  for (const [index, { card, button, value }] of tokenButtons.entries()) {
    const visible = index < revealed;
    card.className = visible ? 'is-revealed' : '';
    button.disabled = !visible;
    button.setAttribute('aria-pressed', String(index === selected));
    value.textContent = visible ? 'A' + bins[index] : '…';
  }
  next.disabled = revealed === fields.length;
  all.disabled = next.disabled;
  showDetail(bins);
}

function restart() {
  revealed = 0;
  selected = -1;
  render();
}

instruction.addEventListener('change', restart);
get('ov-swap').addEventListener('click', () => {
  swapped = !swapped;
  restart();
});
next.addEventListener('click', () => {
  if (revealed === fields.length) return;
  selected = revealed++;
  render();
});
all.addEventListener('click', () => {
  revealed = fields.length;
  selected = 0;
  render();
});
render();
