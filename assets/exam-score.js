const scoreBox = document.querySelector('#exam-score');
const correct = scoreBox.querySelector('input');
function showScore() {
  const score = correct.valueAsNumber * 1.25;
  const labels = scoreBox.dataset;
  scoreBox.querySelector('output').value = correct.validity.valid
    ? score + ' / 100 · ' + (score >= 60 ? labels.pass : labels.below)
    : labels.invalid;
}
correct.addEventListener('input', showScore);
showScore();
scoreBox.hidden = false;
