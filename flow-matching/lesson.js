const get = id => document.getElementById(id);
const plot = get('flow-plot');
const pen = plot.getContext('2d');
const back = get('flow-back');
const next = get('flow-next');
const showArrows = get('flow-arrows');
const steps = 8;
const dt = 1 / steps;
const center = [3.25, 0.25];
const spread = [0.48, 1.13];
const green = '#196f57';
const orange = '#a34d22';
let history;
let step;

function randomPoint() {
  const radius = Math.sqrt(-2 * Math.log(1 - Math.random()));
  const angle = 2 * Math.PI * Math.random();
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

// At time t the interpolation is x(t) = t * center + (1 - t + t * spread) * x(0).
// Invert it to express the straight-path velocity using only the current x and t.
function velocity(point, t) {
  return point.map((value, axis) => {
    const initial = (value - t * center[axis]) / (1 - t + t * spread[axis]);
    return center[axis] + (spread[axis] - 1) * initial;
  });
}

function integrate(point, t) {
  return velocity(point, t).map((speed, axis) => point[axis] + dt * speed);
}

function draw() {
  const { width, height } = plot.getBoundingClientRect();
  if (!pen || !width || !height) return;
  const scale = window.devicePixelRatio || 1;
  plot.width = Math.round(width * scale);
  plot.height = Math.round(height * scale);
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  const edge = 12;
  const xx = value => edge + (value + 3.8) * (width - 2 * edge) / 10.2;
  const yy = value => height - edge - (value + 4.15) * (height - 2 * edge) / 8.3;

  pen.strokeStyle = '#e0ebe4';
  for (let x = -3; x <= 6; x++) {
    pen.beginPath();
    pen.moveTo(xx(x), edge);
    pen.lineTo(xx(x), height - edge);
    pen.stroke();
  }
  for (let y = -4; y <= 4; y++) {
    pen.beginPath();
    pen.moveTo(edge, yy(y));
    pen.lineTo(width - edge, yy(y));
    pen.stroke();
  }

  pen.beginPath();
  pen.setLineDash([5, 4]);
  pen.strokeStyle = '#506b61';
  pen.ellipse(xx(center[0]), yy(center[1]), xx(2 * spread[0]) - xx(0), yy(0) - yy(2 * spread[1]), 0, 0, Math.PI * 2);
  pen.stroke();
  pen.setLineDash([]);

  const points = history[step];
  if (showArrows.checked && step < steps) {
    for (const [index, point] of points.entries()) {
      if (index % 3 !== 0) continue;
      const finish = integrate(point, step * dt);
      const x = xx(finish[0]);
      const y = yy(finish[1]);
      const startX = xx(point[0]);
      const startY = yy(point[1]);
      const angle = Math.atan2(y - startY, x - startX);
      pen.strokeStyle = index === 0 ? orange : '#649284';
      pen.beginPath();
      pen.moveTo(startX, startY);
      pen.lineTo(x, y);
      for (const offset of [-0.55, 0.55]) {
        pen.moveTo(x, y);
        pen.lineTo(x - 5 * Math.cos(angle + offset), y - 5 * Math.sin(angle + offset));
      }
      pen.stroke();
    }
  }

  pen.beginPath();
  pen.strokeStyle = orange;
  pen.setLineDash([2, 3]);
  for (let i = 0; i <= step; i++) {
    const point = history[i][0];
    if (i === 0) pen.moveTo(xx(point[0]), yy(point[1]));
    else pen.lineTo(xx(point[0]), yy(point[1]));
  }
  pen.stroke();
  pen.setLineDash([]);

  for (const [index, point] of points.entries()) {
    pen.beginPath();
    pen.fillStyle = index === 0 ? orange : green;
    pen.arc(xx(point[0]), yy(point[1]), index === 0 ? 5 : 2.9, 0, 2 * Math.PI);
    pen.fill();
  }
}

function render() {
  const t = step * dt;
  const point = history[step][0];
  const position = '(' + point.map(value => value.toFixed(2)).join(', ') + ')';
  back.disabled = step === 0;
  next.disabled = step === steps;
  const phase = step === 0 ? 'Gaussian noise' : step === steps ? 'Target distribution' : 'Moving toward the target';
  get('flow-status').textContent = 'Step ' + step + ' of ' + steps + ' · t = ' + t.toFixed(3) + ' · ' + phase +
    ' · Tracked point ' + position;
  get('flow-step-math').textContent = step === steps ? 'End of the integration at t = 1.' :
    'Next position = current position + 0.125 × velocity';
  draw();
}

function reset() {
  history = [Array.from({ length: 48 }, randomPoint)];
  step = 0;
  render();
}

next.addEventListener('click', () => {
  if (step >= steps) return;
  if (!history[step + 1]) history.push(history[step].map(point => integrate(point, step * dt)));
  step++;
  render();
});
back.addEventListener('click', () => {
  if (step === 0) return;
  step--;
  render();
});
get('flow-reset').addEventListener('click', reset);
showArrows.addEventListener('change', draw);
const resizePlot = new ResizeObserver(draw);
resizePlot.observe(plot);
reset();
