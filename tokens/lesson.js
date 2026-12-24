const sequence = document.getElementById('sequence');
const count = document.getElementById('token-count');
const role = document.getElementById('token-role');
const origin = document.getElementById('token-origin');
const use = document.getElementById('token-use');
const includeCLS = document.getElementById('include-cls');
const includeRegisters = document.getElementById('include-registers');
const patchButtons = [...document.querySelectorAll('[data-patch]')];

const patches = ['1', '2', '3', '4'].map(number => ({ id: 'P' + number, kind: 'patch', number }));
const regions = { 1: 'top-left', 2: 'top-right', 3: 'bottom-left', 4: 'bottom-right' };
let selected = 'P1';

function getTokens() {
  const tokens = [];
  if (includeCLS.checked) tokens.push({ id: 'CLS', kind: 'cls' });
  if (includeRegisters.checked) {
    tokens.push({ id: 'R1', kind: 'register' }, { id: 'R2', kind: 'register' });
  }
  return tokens.concat(patches);
}

function showToken(token) {
  selected = token.id;
  for (const button of sequence.children) {
    button.setAttribute('aria-pressed', String(button.textContent === selected));
  }
  for (const button of patchButtons) {
    button.setAttribute('aria-pressed', String(token.number === button.dataset.patch));
  }

  if (token.kind === 'cls') {
    role.textContent = 'CLS token';
    origin.textContent = 'Starts as a learned vector shared across images. It has no patch of its own.';
    use.textContent = 'Attention updates it using information from the image. Its final vector can summarize the whole image for a classification head.';
  } else if (token.kind === 'register') {
    role.textContent = 'Register token ' + token.id;
    origin.textContent = 'Starts as an extra learned vector. It has no patch of its own.';
    use.textContent = 'It gives the transformer an extra slot for internal computation. In the original register design, these slots are discarded after the transformer.';
  } else {
    role.textContent = 'Patch token ' + token.id;
    origin.textContent = 'Starts by projecting the pixels in the ' + regions[token.number] + ' region into a vector.';
    use.textContent = 'It still corresponds to that region after attention, but its updated vector can also carry information from elsewhere in the image.';
  }
}

function renderSequence() {
  const tokens = getTokens();
  const buttons = tokens.map(token => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'token-chip token-' + token.kind;
    button.textContent = token.id;
    button.setAttribute('aria-label', token.kind === 'patch' ? 'Patch ' + token.id :
      token.kind === 'register' ? 'Register ' + token.id : 'CLS token');
    button.addEventListener('click', () => showToken(token));
    return button;
  });
  sequence.replaceChildren(...buttons);
  count.textContent = tokens.length + ' tokens';
  showToken(tokens.find(token => token.id === selected) || patches[0]);
}

includeCLS.addEventListener('change', renderSequence);
includeRegisters.addEventListener('change', renderSequence);
for (const button of patchButtons) {
  button.addEventListener('click', () => showToken(patches.find(token => token.number === button.dataset.patch)));
}
renderSequence();
