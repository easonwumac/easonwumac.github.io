const quiz = document.querySelector('.stick-quiz');
const labels = quiz.dataset;
const promptLine = quiz.querySelector('p');
const choices = quiz.querySelector('div');
const result = quiz.querySelector('output');
const next = quiz.querySelector('button');
const chart = document.querySelector('.compare');
const rows = Array.from(chart.tBodies[0].rows);
const moves = rows.slice(0,4);
const both = 'ISO + SAE';
const all = moves.flatMap(row => [1, 2].map(mode => ({
  mode: chart.tHead.rows[0].cells[mode].textContent,
  action: row.cells[mode].textContent,
  answer: row.cells[0].textContent
})));
const review = quiz.querySelector('aside');
const retry = review?.querySelector('button');
const record = quiz.querySelector('[data-best]');
const diagram = quiz.querySelector('details');
const directions = diagram?.querySelector('summary');
const vertical = directions?.textContent;
const mode = document.createElement('select');
mode.setAttribute('aria-label', 'ISO / SAE');
const sets = {'': all, ISO: all.filter(q => q.mode === 'ISO'), SAE: all.filter(q => q.mode === 'SAE')};
if (rows.length === 8) sets.side = rows.slice(4).map(row => ({
  mode: both, action: row.cells[1].textContent, answer: row.cells[0].textContent
}));
for (const [key, questions] of Object.entries(sets)) {
  const text = key === 'side' ? both + ' ' + diagram.dataset.side : (key || both) + ' ' + (diagram?.dataset.axis || '↕');
  mode.add(new Option(text + ' · ' + questions.length, key));
}
quiz.querySelector('strong').after(mode);
const progress = new Map();
let round, report;
function showRecord(attempt) {
  if (!record) return;
  const total = sets[mode.value].length;
  const key = 'joystick-best-' + (mode.value || 'all');
  try {
    const previous = sessionStorage.getItem(key);
    const best = Math.max(previous === null ? -1 : Number(previous),attempt ?? -1);
    if (attempt !== undefined) sessionStorage.setItem(key,String(best));
    record.hidden = !Number.isInteger(best) || best < 0 || best > total;
    record.textContent = record.dataset.best+' · '+best+' / '+total;
  } catch {record.hidden=true;}
}
if (review) {
  import('./tools/copy.js').then(({resultActions}) => {
    resultActions(review, () => report, review.dataset.share, review.dataset.copied, quiz);
  }).catch(() => {});
}

function finish() {
  progress.delete(mode.value);
  if (!review) return;
  const {questions,missed,score} = round;
  if (questions.length === sets[mode.value].length) showRecord(score);
  const list = review.querySelector('ul');
  list.replaceChildren();
  for (const q of missed) {
    const li = document.createElement('li');
    li.textContent = q.mode + ' · ' + q.action + ' → ' + q.answer;
    list.append(li);
  }
  list.hidden = retry.hidden = !missed.length;
  report = [quiz.querySelector('strong').textContent + ' · ' + (mode.value === 'side' ? both + ' ↔' : mode.value || both) + ' · ' + score + ' / ' + questions.length,
    ...Array.from(list.children, li => li.textContent),
    document.querySelector('link[rel=canonical]').href + '#stick-quiz'].join('\n');
  review.hidden = false;
}

function feedback() {
  const {index,questions,score,pick} = round;
  const q = questions[index];
  const right = pick === q.answer;
  for (const item of choices.children) {
    item.disabled = true;
    if (item.textContent === q.answer) {
      item.className = 'right';
      item.textContent = '✓ ' + item.textContent;
    } else if (item.textContent === pick) {
      item.className = 'miss';
      item.textContent = '✗ ' + item.textContent;
    }
  }
  result.classList.toggle('incorrect', !right);
  result.value = (right ? '✓ '+labels.yes+' · ' : '✗ '+labels.answer+' ') + q.answer + ' · ' + score + ' / ' + (index + 1);
  const last = index + 1 === questions.length;
  next.textContent = last ? labels.again : labels.next;
  if (last) finish();
  next.hidden = false;
}

function ask() {
  if (review) review.hidden = true;
  const {questions,index} = round;
  const q = questions[index];
  promptLine.textContent = (index + 1) + ' / ' + questions.length + ' · ' + q.mode + ' · ' + q.action;
  result.value = '';
  next.hidden = true;
  choices.replaceChildren();
  const options = mode.value === 'side' ? rows.slice(4) : moves;
  for (const i of [0,2,1,3]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = options[i].cells[0].textContent;
    button.onclick = () => {
      round.pick = button.textContent;
      if (round.pick === q.answer) round.score++;
      else round.missed.push(q);
      feedback();
      next.focus({preventScroll: true});
    };
    choices.append(button);
  }
  if (round.pick) feedback();
}
function start(items = sets[mode.value]) {
  const questions = items.slice();
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  round = {questions, index:0, missed:[], score:0, pick:null};
  progress.set(mode.value, round);
  ask();
}
mode.onchange = () => {
  if (directions) directions.textContent = mode.value === 'side' ? '← ' + diagram.dataset.side + ' →' : vertical;
  showRecord();
  round = progress.get(mode.value);
  if (round) ask();
  else start();
};
next.onclick = () => {
  if (++round.index === round.questions.length) start();
  else { round.pick = null; ask(); }
  choices.firstChild.focus({preventScroll: true});
};
if (retry) retry.onclick = () => {
  start(round.missed);
  choices.firstChild.focus({preventScroll: true});
};
mode.onchange();
quiz.hidden = false;
