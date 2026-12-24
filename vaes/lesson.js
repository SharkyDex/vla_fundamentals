const get = id => document.getElementById(id);
const slider = get('vae-brightness');
const canvas = get('vae-plot');
const context = canvas.getContext('2d');
const pattern = [-0.12, -0.12, 0.03, 0.03, -0.12, 0.18, 0.18, 0.03,
  -0.18, 0.18, 0.18, -0.04, -0.18, -0.18, -0.04, -0.04];
const clampUnit = value => Math.min(1, Math.max(0, value));
const fixed = value => value.toFixed(2);
const asPercent = value => Math.round(100 * value) + '%';
let epsilon = 0.75;

function makeImage(id) {
  const image = get(id);
  const pixels = pattern.map(() => document.createElement('span'));
  image.replaceChildren(...pixels);
  return { image, pixels };
}

const input = makeImage('vae-input');
const reconstruction = makeImage('vae-output');

function showImage(target, brightness, label) {
  for (const [index, pixel] of target.pixels.entries()) {
    const gray = Math.round(255 * clampUnit(brightness + pattern[index]));
    pixel.style.backgroundColor = 'rgb(' + gray + ' ' + gray + ' ' + gray + ')';
  }
  target.image.setAttribute('aria-label', label + ', brightness ' + asPercent(brightness));
}

function latentState() {
  const brightness = Number(slider.value) / 100;
  const mean = 2 * brightness - 1;
  const deviation = 0.18 + 0.24 * (1 - brightness);
  const sample = mean + deviation * epsilon;
  return { brightness, mean, deviation, sample, decoded: clampUnit((sample + 1) / 2) };
}

function drawDensity({ mean, deviation, sample }) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!context || !width || !height) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const limit = Math.max(2.5, Math.ceil(Math.abs(sample) + 0.3));
  const margin = 14;
  const yBase = height - 22;
  const xAt = z => margin + (z + limit) * (width - 2 * margin) / (2 * limit);
  const yAt = z => yBase - 0.18 / deviation * (yBase - 12) *
    Math.exp(-0.5 * ((z - mean) / deviation) ** 2);

  context.beginPath();
  context.moveTo(xAt(-limit), yBase);
  for (let i = 0; i <= 160; i++) {
    const z = -limit + 2 * limit * i / 160;
    context.lineTo(xAt(z), yAt(z));
  }
  context.lineTo(xAt(limit), yBase);
  context.closePath();
  context.fillStyle = '#dceee5';
  context.fill();
  context.strokeStyle = '#26745e';
  context.stroke();

  context.beginPath();
  context.moveTo(xAt(-limit), yBase);
  context.lineTo(xAt(limit), yBase);
  context.strokeStyle = '#81988d';
  context.stroke();
  context.fillStyle = '#435a51';
  context.font = '11px system-ui';
  context.textAlign = 'center';
  for (const tick of [-limit, 0, limit]) context.fillText(tick, xAt(tick), yBase + 14);

  context.beginPath();
  context.setLineDash([3, 3]);
  context.moveTo(xAt(mean), yBase);
  context.lineTo(xAt(mean), yAt(mean));
  context.strokeStyle = '#435a51';
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.arc(xAt(sample), yAt(sample), 4.5, 0, 2 * Math.PI);
  context.fillStyle = '#9b5026';
  context.fill();
}

function update() {
  const state = latentState();
  const { brightness, mean, deviation, sample, decoded } = state;
  showImage(input, brightness, 'Input image');
  showImage(reconstruction, decoded, 'Reconstructed image');
  get('vae-brightness-value').textContent = asPercent(brightness);
  get('vae-output-brightness').textContent = 'Brightness ' + asPercent(decoded);
  get('vae-distribution').textContent = 'Gaussian · μ = ' + fixed(mean) + ' · σ = ' + fixed(deviation);
  get('vae-equation').textContent =
    'z = ' + fixed(mean) + ' + ' + fixed(deviation) + ' × (' + fixed(epsilon) + ') ≈ ' + fixed(sample);
  get('vae-status').textContent = 'Mean ' + fixed(mean) + ', standard deviation ' + fixed(deviation) +
    ', sample ' + fixed(sample) + ', reconstructed brightness ' + asPercent(decoded) + '.';
  drawDensity(state);
}

get('vae-sample').addEventListener('click', () => {
  const radius = Math.sqrt(-2 * Math.log(1 - Math.random()));
  epsilon = radius * Math.cos(2 * Math.PI * Math.random());
  update();
});
get('vae-mean').addEventListener('click', () => {
  epsilon = 0;
  update();
});
slider.addEventListener('input', update);
const plotResize = new ResizeObserver(() => drawDensity(latentState()));
plotResize.observe(canvas);
update();
