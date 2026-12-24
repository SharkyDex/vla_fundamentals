const patches = [
  { name: 'top left', pixels: [0.05, 0.2, 0.3, 0.45], position: [0, 0] },
  { name: 'top right', pixels: [0.35, 0.7, 0.6, 0.85], position: [0.1, 0] },
  { name: 'bottom left', pixels: [0.75, 0.45, 0.85, 0.55], position: [0, 0.1] },
  { name: 'bottom right', pixels: [0.15, 0.3, 0.1, 0.2], position: [0.1, 0.1] }
];
const grid = document.getElementById('vit-patches');
const clsSwitch = document.getElementById('vit-cls');
const sequence = document.getElementById('vit-sequence');
const output = document.getElementById('vit-readout');
const vector = values => '[' + values.map(value => Number(value.toFixed(4))).join(', ') + ']';
let selected = 0;

const buttons = patches.map(({ name, pixels }, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'patch';
  button.setAttribute('aria-label', 'Patch P' + (index + 1) + ', ' + name);
  for (const value of pixels) {
    const pixel = document.createElement('span');
    const gray = Math.round(value * 255);
    pixel.className = 'pixel';
    pixel.style.setProperty('--pixel', 'rgb(' + gray + ' ' + gray + ' ' + gray + ')');
    button.append(pixel);
  }
  button.addEventListener('click', () => showPatch(index));
  return button;
});
grid.replaceChildren(...buttons);

function showSequence() {
  const labels = patches.map((_, index) => 'P' + (index + 1));
  if (clsSwitch.checked) labels.unshift('CLS');
  sequence.replaceChildren(...labels.map(label => {
    const chip = document.createElement('span');
    chip.className = 'values';
    if (label === 'P' + (selected + 1)) chip.classList.add('architecture-current-token');
    chip.textContent = label;
    return chip;
  }));
  document.getElementById('vit-diagram-cls').hidden = !clsSwitch.checked;
  document.getElementById('vit-diagram-count').textContent = labels.length + ' encoder tokens';
  document.getElementById('vit-diagram-readout').textContent = clsSwitch.checked ? 'CLS vector' : 'Pooled patches';
  document.getElementById('vit-diagram-output').textContent =
    clsSwitch.checked ? 'Read the final CLS vector' : 'Average the final patch vectors';
  output.textContent = clsSwitch.checked ?
    '5 encoder tokens. The final CLS vector feeds the classifier.' :
    '4 encoder tokens. The mean of the final patch vectors feeds the classifier.';
}

function showPatch(index) {
  selected = index;
  const { name, pixels, position } = patches[index];
  const topMean = (pixels[0] + pixels[1]) / 2;
  const bottomMean = (pixels[2] + pixels[3]) / 2;
  const encoding = [(topMean + bottomMean) / 2, bottomMean - topMean];

  for (const [buttonIndex, button] of buttons.entries()) {
    button.setAttribute('aria-pressed', String(buttonIndex === selected));
  }
  document.getElementById('vit-patch-label').textContent = 'P' + (index + 1) + ' · ' + name;
  document.getElementById('vit-pixels').textContent = vector(pixels);
  document.getElementById('vit-vector').textContent = vector(encoding);
  document.getElementById('vit-position').textContent = vector(position);
  document.getElementById('vit-input').textContent = vector(encoding.map((value, i) => value + position[i]));
  showSequence();
}

clsSwitch.addEventListener('change', showSequence);
showPatch(0);
