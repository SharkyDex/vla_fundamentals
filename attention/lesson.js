const tokens = [
  { text: 'The', query: [1.5, 0], key: [0.2, 0.1], value: [1, 0] },
  { text: 'cat', query: [0, 2], key: [2, 0.25], value: [0, 2] },
  { text: 'slept', query: [2, 0], key: [0.1, 2], value: [2, 1] }
];

const queryButtons = [...document.querySelectorAll('[data-query]')];
const rowList = document.getElementById('attention-rows');
const rowTemplate = document.getElementById('attention-row');
const formatVector = vector => '[' + vector.join(', ') + ']';
const formatPercent = weight => (100 * weight).toFixed(1) + '%';

function calculateAttention(query, sequence) {
  const scores = sequence.map(({ key }) =>
    query.reduce((sum, component, i) => sum + component * key[i], 0) / Math.sqrt(key.length)
  );
  const maximum = Math.max(...scores);
  const exponentials = scores.map(score => Math.exp(score - maximum));
  const total = exponentials.reduce((sum, exp) => sum + exp, 0);
  const weights = exponentials.map(exp => exp / total);
  const mixed = sequence[0].value.map((_, dimension) =>
    sequence.reduce((sum, token, i) => sum + weights[i] * token.value[dimension], 0)
  );
  return { scores, weights, mixed };
}

const tokenNames = tokens.map(token => token.text);
const componentNames = ['1', '2'];
const attentionByQuery = tokens.map(({ query }) => calculateAttention(query, tokens));

function fillMatrix(id, columns, values, { pickQuery = false, trackQuery = false, colorWeights = pickQuery, columnKind = 'Component', format = String } = {}) {
  const table = document.getElementById(id);
  const heading = table.createTHead().insertRow();
  const corner = document.createElement('td');
  corner.textContent = columnKind === 'Key' ? 'Query / key' : 'Token';
  heading.append(corner);
  for (const column of columns) {
    const header = document.createElement('th');
    header.scope = 'col';
    header.textContent = column;
    header.setAttribute('aria-label', columnKind + ' ' + column);
    heading.append(header);
  }

  const body = table.createTBody();
  for (const [index, entries] of values.entries()) {
    const row = body.insertRow();
    if (trackQuery) row.dataset.matrixRow = index;
    const label = document.createElement('th');
    label.scope = 'row';
    row.append(label);
    if (pickQuery) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';
      button.textContent = tokenNames[index];
      button.setAttribute('aria-label', 'Use ' + tokenNames[index] + ' as the query');
      button.dataset.query = index;
      label.append(button);
      queryButtons.push(button);
    } else {
      label.textContent = tokenNames[index];
    }
    for (const value of entries) {
      const cell = row.insertCell();
      cell.textContent = format(value);
      if (colorWeights) cell.style.setProperty('--attention-intensity', (0.55 * value).toString());
    }
  }
}

fillMatrix('attention-map', tokenNames, attentionByQuery.map(result => result.weights), {
  pickQuery: true, trackQuery: true, columnKind: 'Key', format: formatPercent
});
fillMatrix('query-matrix', componentNames, tokens.map(token => token.query), { trackQuery: true });
fillMatrix('key-matrix', componentNames, tokens.map(token => token.key));
fillMatrix('value-matrix', componentNames, tokens.map(token => token.value));
fillMatrix('score-matrix', tokenNames, attentionByQuery.map(result => result.scores), {
  trackQuery: true, columnKind: 'Key', format: score => score.toFixed(2)
});
fillMatrix('output-matrix', componentNames, attentionByQuery.map(result => result.mixed), {
  trackQuery: true, format: component => component.toFixed(2)
});
const secondHeadVectors = [
  { query: [0, 2], key: [2, 0.25], value: [1, 1] },
  { query: [2, 0], key: [0.2, 0.4], value: [2, 0] },
  { query: [1.6, 0], key: [0.25, 2], value: [0, 2] }
];
const headResults = [
  attentionByQuery,
  secondHeadVectors.map(({ query }) => calculateAttention(query, secondHeadVectors))
];
const headButtons = [...document.querySelectorAll('[data-head]')];
const headTables = headResults.map((results, i) => {
  const id = 'multihead-matrix-' + i;
  fillMatrix(id, tokenNames, results.map(result => result.weights), {
    trackQuery: true, colorWeights: true, columnKind: 'Key', format: formatPercent
  });
  return document.getElementById(id);
});
let selectedHead = 0;
let multiheadQuery = 0;

function showMultihead(queryIndex) {
  multiheadQuery = queryIndex;
  for (const [index, button] of headButtons.entries()) {
    const active = selectedHead === index;
    button.setAttribute('aria-pressed', String(active));
    headTables[index].hidden = !active;
  }

  const selected = headResults[selectedHead][queryIndex];
  const weights = selected.weights.map((weight, index) =>
    tokens[index].text + ' ' + formatPercent(weight)
  );
  document.getElementById('multihead-summary').textContent =
    'Head ' + (selectedHead + 1) + ' · ' + tokens[queryIndex].text + ' query → ' + weights.join(', ');

  const vectors = headResults.map(results => results[queryIndex].mixed.map(component => component.toFixed(2)));
  for (const [index, vector] of vectors.entries()) {
    document.getElementById('multihead-output-' + index).textContent = formatVector(vector);
  }
  document.getElementById('multihead-output-joined').textContent = formatVector(vectors.flat());
}

for (const [index, button] of headButtons.entries()) {
  button.addEventListener('click', () => {
    selectedHead = index;
    showMultihead(multiheadQuery);
  });
}

const matrixRows = [...document.querySelectorAll('[data-matrix-row]')];

const flowList = document.getElementById('qkv-branches');
const flowTemplate = document.getElementById('qkv-branch');
const flowBranches = tokens.map(token => {
  const branch = flowTemplate.content.firstElementChild.cloneNode(true);
  for (const word of branch.querySelectorAll('[data-flow-word]')) word.textContent = token.text;
  branch.querySelector('.qkv-key .values').textContent = formatVector(token.key);
  branch.querySelector('.qkv-value .values').textContent = formatVector(token.value);
  return branch;
});
flowList.replaceChildren(...flowBranches);

const sketchColors = ['#a03869', '#166450', '#28579e'];
const sketchCanvas = document.getElementById('qkv-sketch-wires');
const sketchContext = sketchCanvas.getContext('2d');
const sketchWordTemplate = document.getElementById('qkv-sketch-word');
const sketchRowTemplate = document.getElementById('qkv-sketch-row');
const sketchMatchTemplate = document.getElementById('qkv-sketch-match');
const sketchVector = vector => formatVector(vector.map(component => component.toFixed(2)));

const sketchWords = tokens.map((token, index) => {
  const word = sketchWordTemplate.content.firstElementChild.cloneNode(true);
  word.style.setProperty('--word-color', sketchColors[index]);
  word.querySelector('.qkv-sketch-word').textContent = token.text;
  const query = word.querySelector('button');
  query.dataset.query = index;
  query.setAttribute('aria-label', 'Trace the query from ' + token.text);
  queryButtons.push(query);
  const key = word.querySelector('.qkv-sketch-key');
  key.setAttribute('aria-label', 'Key from ' + token.text);
  return { word, query, key };
});
document.getElementById('qkv-sketch-words').replaceChildren(...sketchWords.map(({ word }) => word));

let sketchKey = 0;

const sketchRows = tokens.map((queryToken, queryIndex) => {
  const row = sketchRowTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector('.qkv-sketch-row-title').textContent = 'Q from ' + queryToken.text;
  const { scores, weights, mixed } = attentionByQuery[queryIndex];
  const matches = tokens.map((source, index) => {
    const match = sketchMatchTemplate.content.firstElementChild.cloneNode(true);
    match.style.setProperty('--word-color', sketchColors[index]);
    const score = match.querySelector('.qkv-sketch-qk');
    const value = match.querySelector('.qkv-sketch-value');
    const contribution = match.querySelector('.qkv-sketch-contribution');
    score.setAttribute('aria-label', 'Query from ' + queryToken.text + ' meets key from ' + source.text);
    score.addEventListener('click', () => {
      sketchKey = index;
      showAttention(queryIndex);
    });
    match.querySelector('.qkv-sketch-score').textContent = 'Score ' + scores[index].toFixed(2);
    match.querySelector('.qkv-sketch-weight').textContent = 'Weight ' + formatPercent(weights[index]);
    value.querySelector('sub').textContent = source.text;
    contribution.textContent = sketchVector(source.value.map(component => weights[index] * component));
    contribution.setAttribute('aria-label', 'Weighted value ' + contribution.textContent);
    return { match, score, value, contribution };
  });
  row.querySelector('.qkv-sketch-matches').replaceChildren(...matches.map(({ match }) => match));
  const output = row.querySelector('.qkv-sketch-output');
  output.querySelector('strong').textContent = 'Sum → output for ' + queryToken.text;
  output.querySelector('.values').textContent = sketchVector(mixed);
  return { row, matches, output };
});
document.getElementById('qkv-sketch-rows').replaceChildren(...sketchRows.map(({ row }) => row));

let sketchQuery = 0;

function drawSketch() {
  const bounds = sketchCanvas.getBoundingClientRect();
  if (!sketchContext || !bounds.width || !bounds.height) return;
  const scale = window.devicePixelRatio || 1;
  sketchCanvas.width = Math.round(bounds.width * scale);
  sketchCanvas.height = Math.round(bounds.height * scale);
  sketchContext.setTransform(scale, 0, 0, scale, 0, 0);
  sketchContext.lineJoin = 'round';
  sketchContext.lineCap = 'round';

  function point(node) {
    const box = node.getBoundingClientRect();
    return { x: box.left + box.width / 2 - bounds.left, top: box.top - bounds.top, bottom: box.bottom - bounds.top };
  }

  function wire(color, width, points, arrow = false) {
    sketchContext.strokeStyle = color;
    sketchContext.lineWidth = width;
    sketchContext.beginPath();
    for (const [index, [x, y]] of points.entries()) {
      if (index === 0) sketchContext.moveTo(x, y);
      else sketchContext.lineTo(x, y);
    }
    if (arrow) {
      const [x, y] = points[points.length - 1];
      sketchContext.moveTo(x - 3, y - 5);
      sketchContext.lineTo(x, y);
      sketchContext.lineTo(x + 3, y - 5);
    }
    sketchContext.stroke();
  }

  const keyTracks = sketchWords.map(({ key }) => point(key).x + 13);
  for (const [index, { word, query, key }] of sketchWords.entries()) {
    const label = point(word.querySelector('.qkv-sketch-word'));
    const q = point(query);
    const k = point(key);
    const splitY = (label.bottom + q.top) / 2;
    wire('#78958b', 1.4, [[label.x, label.bottom + 2], [label.x, splitY]]);
    wire('#78958b', 1.4, [[q.x, q.top], [q.x, splitY], [k.x, splitY], [k.x, k.top]]);
    const track = keyTracks[index];
    const lastScore = point(sketchRows.at(-1).matches[index].score);
    wire(sketchColors[index], 1.3, [[k.x, k.bottom], [k.x, k.bottom + 7], [track, k.bottom + 15], [track, lastScore.top - 5]]);
  }

  for (const [queryIndex, { matches, output }] of sketchRows.entries()) {
    const q = point(sketchWords[queryIndex].query);
    const scores = matches.map(({ score }) => point(score));
    const first = scores[0];
    const last = scores.at(-1);
    const inbound = first.top - 10;
    const split = q.bottom + 17 + queryIndex * 9;
    const track = 7 + queryIndex * 7;
    const outputPoint = point(output);
    const sumY = outputPoint.top - 7;
    const active = queryIndex === sketchQuery;
    const queryColor = active ? '#253d55' : '#9aa5b3';
    const width = active ? 2.35 : 1.15;
    wire(queryColor, width, [[q.x, q.bottom], [q.x, split], [track, split], [track, inbound], [last.x - 8, inbound]]);
    wire(queryColor, width, [[first.x, sumY], [last.x, sumY]]);
    wire(queryColor, width, [[outputPoint.x, sumY], [outputPoint.x, outputPoint.top]], true);

    for (const [index, { value, contribution }] of matches.entries()) {
      const score = scores[index];
      const v = point(value);
      const weighted = point(contribution);
      const keyX = keyTracks[index];
      const color = sketchColors[index];
      wire(queryColor, width, [[score.x - 8, inbound], [score.x - 8, score.top + 2]], true);
      wire(color, 1.6, [[keyX, score.top - 5], [score.x + 8, score.top - 5], [score.x + 8, score.top + 2]], true);
      wire(color, 1.6, [[score.x, score.bottom], [score.x, v.top]], true);
      wire(color, 1.6, [[score.x, weighted.bottom], [score.x, sumY]]);
    }
  }
}

const sketchResize = new ResizeObserver(drawSketch);
sketchResize.observe(sketchCanvas);

function selectSketchQuery(index) {
  sketchQuery = index;
  for (const [rowIndex, { row, matches }] of sketchRows.entries()) {
    const active = index === rowIndex;
    row.classList.toggle('is-sketch-query', active);
    for (const [keyIndex, { score }] of matches.entries()) {
      score.setAttribute('aria-pressed', String(active && sketchKey === keyIndex));
    }
  }

  const query = tokens[index];
  const source = tokens[sketchKey];
  const { scores, weights } = attentionByQuery[index];
  const score = scores[sketchKey];
  const weight = weights[sketchKey];
  const products = query.query.map((component, i) => component + ' × ' + source.key[i]).join(' + ');
  const denominator = scores.reduce((sum, entry) => sum + Math.exp(entry), 0);
  const contribution = source.value.map(component => weight * component);

  document.getElementById('qkv-sketch-entry').textContent =
    query.text + ' → ' + source.text + ' · row ' + (index + 1) + ', column ' + (sketchKey + 1);
  document.getElementById('qkv-sketch-entry-score').textContent =
    '(' + products + ') / √2 ≈ ' + score.toFixed(2);
  document.getElementById('qkv-sketch-entry-weight').textContent =
    'exp(' + score.toFixed(2) + ') / ' + denominator.toFixed(2) + ' ≈ ' + formatPercent(weight);
  document.getElementById('qkv-sketch-entry-value').textContent =
    formatPercent(weight) + ' × ' + formatVector(source.value) + ' ≈ ' + sketchVector(contribution);
  drawSketch();
}

function showFlow(selected, scores, weights) {
  const word = '“' + selected.text + '”';
  document.getElementById('flow-query-word').textContent = word;
  document.getElementById('flow-output-word').textContent = word;
  document.getElementById('flow-query-vector').textContent = formatVector(selected.query);

  for (const [index, branch] of flowBranches.entries()) {
    const weight = weights[index];
    branch.querySelector('.qkv-score').textContent = scores[index].toFixed(2);
    branch.querySelector('.qkv-weight').textContent = formatPercent(weight);
    branch.querySelector('.qkv-contribution .values').textContent =
      formatVector(tokens[index].value.map(component => (weight * component).toFixed(2)));
  }
}

function showAttention(selectedIndex) {
  const selected = tokens[selectedIndex];
  const { scores, weights, mixed } = attentionByQuery[selectedIndex];
  const formattedMix = formatVector(mixed.map(component => component.toFixed(2)));

  for (const button of queryButtons) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.query) === selectedIndex));
  }
  for (const row of matrixRows) {
    row.classList.toggle('is-query', Number(row.dataset.matrixRow) === selectedIndex);
  }
  document.getElementById('query-token').textContent = 'from “' + selected.text + '”';
  document.getElementById('query-vector').textContent = formatVector(selected.query);
  document.getElementById('mixed-value').textContent = formattedMix;
  showFlow(selected, scores, weights);
  selectSketchQuery(selectedIndex);
  showMultihead(selectedIndex);
  document.getElementById('score-example').textContent =
    'Against “The”: (' + selected.query[0] + ' × ' + tokens[0].key[0] + ' + ' +
    selected.query[1] + ' × ' + tokens[0].key[1] + ') / √2 ≈ ' + scores[0].toFixed(2);
  document.getElementById('mix-example').textContent = '≈ ' + tokens.map((token, i) =>
    weights[i].toFixed(3) + ' × ' + formatVector(token.value)
  ).join(' + ') + ' → ' + formattedMix;

  const rows = tokens.map((token, i) => {
    const row = rowTemplate.content.firstElementChild.cloneNode(true);
    const percentage = formatPercent(weights[i]);
    row.querySelector('.attention-token').textContent = token.text;
    row.querySelector('.attention-percent').textContent = percentage;
    row.querySelector('.attention-fill').style.width = (100 * weights[i]) + '%';
    row.querySelector('.attention-key').textContent = formatVector(token.key);
    row.querySelector('.attention-value').textContent = formatVector(token.value);
    return row;
  });
  rowList.replaceChildren(...rows);

  const weightSummary = tokens.map((token, i) => token.text + ' ' + formatPercent(weights[i])).join(', ');
  document.getElementById('attention-announcement').textContent =
    'Query from ' + selected.text + '. Attention weights: ' + weightSummary + '. Mixed value ' + formattedMix + '.';
}

for (const button of queryButtons) {
  button.addEventListener('click', () => showAttention(Number(button.dataset.query)));
}
showAttention(0);
