const vocabulary = {
  cat: { id: 4, vector: [0.6, -0.1, 0.3] },
  dog: { id: 7, vector: [0.5, 0.2, 0.4] },
  walk: { id: 12, vector: [-0.2, 0.7, 0.1] },
  '##ing': { id: 19, vector: [0.1, 0.2, -0.5] }
};
const words = { cat: ['cat'], dog: ['dog'], walking: ['walk', '##ing'] };
const patches = [
  { name: 'Top-left patch', values: [0, 1, 0, 1] },
  { name: 'Top-right patch', values: [1, 0, 1, 0] },
  { name: 'Bottom-left patch', values: [0, 0, 1, 1] },
  { name: 'Bottom-right patch', values: [0, 0, 0, 0] }
];

const vectorText = vector => '[' + vector.join(', ').replaceAll('-', '−') + ']';
const wordButtons = [...document.querySelectorAll('[data-word]')];
const wordOutput = document.getElementById('word-output');

function selectWord(word) {
  for (const button of wordButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.word === word));
  }
  const rows = words[word].map(token => {
    const row = document.createElement('div');
    row.className = 'vector';
    const name = document.createElement('span');
    name.className = 'token';
    name.textContent = token;
    const id = document.createElement('span');
    id.textContent = '→ ID ' + vocabulary[token].id + ' →';
    const vector = document.createElement('span');
    vector.className = 'values';
    vector.textContent = vectorText(vocabulary[token].vector);
    row.append(name, id, vector);
    return row;
  });
  wordOutput.replaceChildren(...rows);
}

const grid = document.getElementById('image-grid');
const patchTitle = document.getElementById('patch-title');
const pixelValues = document.getElementById('pixel-values');
const patchVector = document.getElementById('patch-vector');
const patchMath = document.getElementById('patch-math');

function selectPatch(index) {
  const { name, values } = patches[index];
  const [a, b, c, d] = values;
  const brightness = (a + b + c + d) / 4;
  const rowDifference = (c + d - a - b) / 2;
  patchTitle.textContent = name;
  pixelValues.textContent = vectorText(values);
  patchVector.textContent = vectorText([brightness, rowDifference]);
  patchMath.textContent = 'Average: ' + (a + b + c + d) + ' ÷ 4 = ' + brightness +
    '. Bottom average − top average: ' + displayDifference(c, d, a, b, rowDifference) + '.';
  for (const [i, button] of patchButtons.entries()) {
    button.setAttribute('aria-pressed', String(i === index));
  }
}

function displayDifference(c, d, a, b, difference) {
  return '(' + (c + d) + ' ÷ 2) − (' + (a + b) + ' ÷ 2) = ' + difference;
}

const patchButtons = patches.map(({ name, values }, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'patch';
  button.setAttribute('aria-label', name);
  for (const value of values) {
    const pixel = document.createElement('span');
    pixel.className = 'pixel';
    pixel.setAttribute('aria-hidden', 'true');
    pixel.style.setProperty('--pixel', value ? '#ffffff' : '#172638');
    button.append(pixel);
  }
  button.addEventListener('click', () => selectPatch(index));
  grid.append(button);
  return button;
});

for (const button of wordButtons) {
  button.addEventListener('click', () => selectWord(button.dataset.word));
}
selectWord('cat');
selectPatch(0);
