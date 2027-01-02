const quiz = document.querySelector('.stick-quiz');
const labels = quiz.dataset;
const promptLine = quiz.querySelector('p');
const choices = quiz.querySelector('div');
const result = quiz.querySelector('output');
const next = quiz.querySelector('button');
const chart = document.querySelector('.compare');
const moves = Array.from(chart.tBodies[0].rows).slice(0, 4);
const questions = moves.flatMap(row => [1, 2].map(mode => ({
  mode: chart.tHead.rows[0].cells[mode].textContent,
  action: row.cells[mode].textContent,
  answer: row.cells[0].textContent
})));
let index = 0;
let score = 0;

function ask() {
  if (index === 0) {
    score = 0;
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
  }
  const q = questions[index];
  promptLine.textContent = (index + 1) + ' / ' + questions.length + ' · ' + q.mode + ' · ' + q.action;
  result.value = '';
  next.hidden = true;
  choices.replaceChildren();
  for (const row of moves) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = row.cells[0].textContent;
    button.onclick = () => {
      const right = button.textContent === q.answer;
      if (right) score++;
      for (const item of choices.children) {
        item.disabled = true;
        if (item.textContent === q.answer) item.className = 'right';
      }
      result.value = (right ? labels.yes : labels.answer) + ' · ' + q.answer + ' · ' + score + ' / ' + (index + 1);
      index = (index + 1) % questions.length;
      next.textContent = index ? labels.next : labels.again;
      next.hidden = false;
      next.focus({preventScroll: true});
    };
    choices.append(button);
  }
}
next.onclick = () => {
  ask();
  choices.firstChild.focus({preventScroll: true});
};
ask();
quiz.hidden = false;
