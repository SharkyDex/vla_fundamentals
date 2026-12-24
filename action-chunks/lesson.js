const predictionHorizon = 4;
const executionHorizon = 2;
const byId = id => document.getElementById(id);
const advance = byId('chunk-advance');
const status = byId('chunk-status');
const actions = byId('chunk-actions');
const previous = byId('chunk-previous');
const actionName = delta => delta > 0 ? 'Right' : delta < 0 ? 'Left' : 'Hold';
const actionSymbol = delta => delta > 0 ? '→' : delta < 0 ? '←' : '•';

let position;
let target;
let time;
let plan;

function predict() {
  let nextPosition = position;
  const steps = Array.from({ length: predictionHorizon }, () => {
    const delta = Math.sign(target - nextPosition);
    nextPosition += delta;
    return { delta, position: nextPosition };
  });
  plan = { position, target, time, steps, used: 0 };
}

function renderPlan() {
  const readyToReplan = plan.used === executionHorizon;
  byId('chunk-mover').style.setProperty('--track-position', position * 10 + '%');
  byId('chunk-goal').style.setProperty('--track-position', target * 10 + '%');
  byId('chunk-position').textContent = 'Time ' + time + ' · Mover at ' + position + ' · Target at ' + target;
  byId('chunk-observation').textContent =
    'Observed at time ' + plan.time + ' · Mover at ' + plan.position + ' · Target at ' + plan.target;
  advance.textContent = readyToReplan ? 'Replan from current positions' : 'Execute next action';

  const cards = plan.steps.map((step, index) => {
    const card = document.createElement('li');
    const executed = index < plan.used;
    const withinHorizon = index < executionHorizon;
    const state = executed ? 'Executed' : withinHorizon ? 'To execute' : readyToReplan ? 'Will be discarded' : 'Preview only';
    card.className = executed ? 'chunk-action executed' : withinHorizon ? 'chunk-action scheduled' : 'chunk-action preview';
    const label = document.createElement('span');
    label.textContent = 'Action ' + (index + 1);
    const command = document.createElement('strong');
    command.textContent = actionSymbol(step.delta) + ' ' + actionName(step.delta);
    const destination = document.createElement('span');
    destination.textContent = 'Position ' + step.position;
    const badge = document.createElement('span');
    badge.className = 'chunk-badge';
    badge.textContent = state;
    card.append(label, command, destination, badge);
    return card;
  });
  actions.replaceChildren(...cards);
}

function reset() {
  position = 2;
  target = 8;
  time = 0;
  predict();
  previous.hidden = true;
  status.textContent = 'The policy has predicted four actions. The first two are ready to execute.';
  renderPlan();
}

advance.addEventListener('click', () => {
  if (plan.used === executionHorizon) {
    const skipped = plan.steps.slice(executionHorizon).map(step => actionName(step.delta).toLowerCase());
    previous.textContent = 'Previous chunk · Discarded actions 3 and 4 (' + skipped.join(', ') + ').';
    previous.hidden = false;
    predict();
    status.textContent = 'New observation at time ' + time + '. The new chunk starts with ' +
      actionName(plan.steps[0].delta).toLowerCase() + '.';
  } else {
    const step = plan.steps[plan.used];
    position += step.delta;
    plan.used++;
    time++;
    status.textContent = 'Executed action ' + plan.used + ' of ' + executionHorizon +
      '. Mover at ' + position + '.' +
      (plan.used === executionHorizon ? ' Ready to replan.' : '');
  }
  renderPlan();
});

byId('chunk-move').addEventListener('click', () => {
  target = target === 8 ? 1 : 8;
  status.textContent = 'Target moved to ' + target + '. The current chunk still uses the observation from time ' + plan.time + '.';
  renderPlan();
});
byId('chunk-reset').addEventListener('click', reset);

for (let index = 0; index <= 10; index++) {
  const tick = document.createElement('span');
  tick.textContent = index;
  byId('chunk-axis').append(tick);
}
reset();
