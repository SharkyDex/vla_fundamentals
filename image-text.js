const useSigmoid = document.body.dataset.imageTextModel === 'siglip';
const images = [
  { label: 'Cat picture', vector: [1, 0.2] },
  { label: 'Dog picture', vector: [0.2, 1] }
];
const captions = [
  { label: 'A photo of a cat', vector: [1, 0.05] },
  { label: 'A photo of a dog', vector: [0.05, 1] },
  { label: 'A photo of a pet', vector: [0.75, 0.75] }
];
const scale = 4;
const bias = useSigmoid ? -2.5 : 0;
const imageButtons = [...document.querySelectorAll('[data-image]')];
const extra = document.getElementById('match-extra');
const axis = document.getElementById('match-flow-axis');
const scores = document.getElementById('match-scores');
const template = document.getElementById('match-row');
const percent = score => (100 * score).toFixed(1) + '%';
const vectorText = vector => '[' + vector.map(value => value.toFixed(3)).join(', ') + ']';
let pickedImage = 0;
let pickedCaption = 0;

function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map(component => component / length);
}

const rows = captions.map((caption, index) => {
  const row = template.content.firstElementChild.cloneNode(true);
  const button = row.querySelector('button');
  row.querySelector('.match-caption-label').textContent = caption.label;
  button.addEventListener('click', () => {
    pickedCaption = index;
    updateMatch();
  });
  return row;
});
scores.replaceChildren(...rows);

function scorePair(logit, denominator) {
  return useSigmoid ? 1 / (1 + Math.exp(-logit)) : Math.exp(logit) / denominator;
}

function renderFlowTable(name, matrix, columnCount, format) {
  const heading = document.getElementById('match-flow-' + name + '-head');
  const body = document.getElementById('match-flow-' + name + '-body');
  const corner = document.createElement('td');
  corner.textContent = 'Image';
  heading.replaceChildren(corner);
  for (const label of ['Cat', 'Dog', 'Pet'].slice(0, columnCount)) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    heading.append(th);
  }

  const rows = matrix.map((pairs, imageIndex) => {
    const row = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = images[imageIndex].label.split(' ')[0];
    row.append(th);
    for (const [captionIndex, pair] of pairs.entries()) {
      const cell = document.createElement('td');
      cell.textContent = format(pair, imageIndex, captionIndex);
      if (imageIndex === pickedImage && captionIndex === pickedCaption) cell.className = 'is-match-pair';
      row.append(cell);
    }
    return row;
  });
  body.replaceChildren(...rows);
}

function updateFlow(matrix, count, imageVector, pair) {
  document.getElementById('match-flow-image').textContent = images[pickedImage].label;
  document.getElementById('match-flow-caption').textContent = captions[pickedCaption].label;
  document.getElementById('match-flow-image-vector').textContent = vectorText(imageVector);
  document.getElementById('match-flow-text-vector').textContent = vectorText(pair.textVector);
  renderFlowTable('sim', matrix, count, entry => entry.similarity.toFixed(3));

  const byColumn = axis?.value === 'column';
  if (axis) {
    document.getElementById('match-flow-score-caption').textContent =
      byColumn ? 'Text-to-image scores' : 'Image-to-text scores';
  }
  const rowDenominators = matrix.map(row => row.reduce((sum, entry) => sum + Math.exp(entry.logit), 0));
  const columnDenominators = matrix[0].map((_, i) =>
    matrix.reduce((sum, row) => sum + Math.exp(row[i].logit), 0)
  );
  renderFlowTable('score', matrix, count, (entry, row, column) =>
    percent(scorePair(entry.logit, byColumn ? columnDenominators[column] : rowDenominators[row]))
  );
}

function updateMatch() {
  const count = extra.checked ? captions.length : captions.length - 1;
  if (pickedCaption >= count) pickedCaption = 0;
  for (const [index, button] of imageButtons.entries()) {
    button.setAttribute('aria-pressed', String(index === pickedImage));
  }

  const image = images[pickedImage];
  const imageVector = unit(image.vector);
  const matrix = images.map(({ vector }) => {
    const normalized = unit(vector);
    return captions.slice(0, count).map(caption => {
      const textVector = unit(caption.vector);
      const similarity = normalized.reduce((sum, value, i) => sum + value * textVector[i], 0);
      return { textVector, similarity, logit: scale * similarity + bias };
    });
  });
  const pairs = matrix[pickedImage];
  const denominator = useSigmoid ? 0 : pairs.reduce((sum, pair) => sum + Math.exp(pair.logit), 0);
  for (const [index, row] of rows.entries()) {
    row.hidden = index >= count;
    if (row.hidden) continue;
    const pair = pairs[index];
    pair.score = scorePair(pair.logit, denominator);
    row.querySelector('button').setAttribute('aria-pressed', String(index === pickedCaption));
    row.querySelector('.match-percent').textContent = percent(pair.score);
    row.querySelector('.match-track span').style.width = (100 * pair.score) + '%';
  }

  const pair = pairs[pickedCaption];
  updateFlow(matrix, count, imageVector, pair);
  document.getElementById('match-image-label').textContent = image.label;
  document.getElementById('match-image-vector').textContent = vectorText(imageVector);
  document.getElementById('match-text-label').textContent = captions[pickedCaption].label;
  document.getElementById('match-text-vector').textContent = vectorText(pair.textVector);
  document.getElementById('match-dot').textContent =
    imageVector.map((value, i) => value.toFixed(3) + ' × ' + pair.textVector[i].toFixed(3)).join(' + ') +
    ' ≈ ' + pair.similarity.toFixed(3);
  document.getElementById('match-logit').textContent =
    scale + ' × ' + pair.similarity.toFixed(3) + (useSigmoid ? ' − 2.5' : '') + ' ≈ ' + pair.logit.toFixed(3);
  const scoreEquation = useSigmoid ?
    '1 / (1 + exp(−(' + pair.logit.toFixed(3) + ')))' :
    'exp(' + pair.logit.toFixed(3) + ') / ' + denominator.toFixed(3);
  document.getElementById('match-score').textContent = scoreEquation + ' ≈ ' + percent(pair.score);
  document.getElementById('match-summary').textContent =
    image.label + ' · ' + pairs.map((entry, index) => captions[index].label + ' ' + percent(entry.score)).join(' · ');
}

for (const [index, button] of imageButtons.entries()) {
  button.addEventListener('click', () => {
    pickedImage = index;
    updateMatch();
  });
}
extra.addEventListener('change', updateMatch);
axis?.addEventListener('change', updateMatch);
updateMatch();
