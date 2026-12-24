const stages = [...document.querySelectorAll('.architecture-stage')];
for (const stage of stages) {
  stage.addEventListener('click', () => {
    for (const candidate of stages) {
      const selected = candidate === stage;
      candidate.setAttribute('aria-pressed', String(selected));
      document.getElementById(candidate.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}
