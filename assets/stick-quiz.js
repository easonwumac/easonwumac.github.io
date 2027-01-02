const quiz = document.querySelector('.stick-quiz');
const labels = quiz.dataset;
const promptLine = quiz.querySelector('p');
const choices = quiz.querySelector('div');
const result = quiz.querySelector('output');
const next = quiz.querySelector('button');
const chart = document.querySelector('.compare');
const game = document.querySelector('.game-peek');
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
const retryLabel = document.createElement('small');
retryLabel.hidden = true;
retryLabel.className = 'practice';
retryLabel.textContent = review?.dataset.practice || retry?.textContent || '';
promptLine.before(retryLabel);
const record = quiz.querySelector('[data-best]');
const diagram = quiz.querySelector('details');
const directions = diagram?.querySelector('summary');
const vertical = directions?.textContent;
const [boom,stick] = Array.from(diagram.querySelectorAll('svg text'), t => t.textContent);
const hands = document.createElement('small');
hands.className = 'hands';
diagram.append(hands);
const play = game?.querySelector('p a:not(.btn)');
const mode = document.createElement('select');
mode.id = 'stick-mode';
const sets = {'': all, ISO: all.filter(q => q.mode === 'ISO'), SAE: all.filter(q => q.mode === 'SAE')};
if (rows.length === 8) sets.side = rows.slice(4).map(row => ({
  mode: both, action: row.cells[1].textContent, answer: row.cells[0].textContent
}));
const [beginner, example, completed, corrections, swap] = ({
  'zh-Hant':['入門','示範','本局完成','查看錯題','左右手互換'],
  'zh-Hans':['入门','示范','本局完成','查看错题','左右手互换'],
  en:['Start here','Example','Round complete','Review missed moves','Swap hands'],
  ja:['入門','操作例','終了','間違えた問題を見る','左右を入替'],
  ko:['입문','예시','완료','틀린 문제 보기','양손 전환'],
  es:['Inicio','Ejemplo','Ronda completada','Revisar errores','Cambio de mano'],
  de:['Einstieg','Beispiel','Runde beendet','Fehler ansehen','Handwechsel'],
  fr:['Début','Exemple','Manche terminée','Revoir les erreurs','Mains inversées']
})[document.documentElement.lang];
for (const key of ['ISO','SAE','side','']) {
  const questions = sets[key];
  if (!questions) continue;
  const text = key === 'side' ? both + ' ' + diagram.dataset.side : (key || both) + ' ↕';
  const hint = key === 'ISO' ? beginner+' · ' : key === 'SAE' ? swap+' · ' : '';
  mode.add(new Option(hint + text + ' · ' + questions.length, key));
}
const sample = document.createElement('small');
sample.className = 'example';
diagram.append(sample);
const details = document.createElement('details');
const errorsTitle = document.createElement('summary');
if (review) {
  const list = review.querySelector('ul');
  list.replaceWith(details);
  details.append(errorsTitle,list);
}
quiz.querySelector('label').after(mode);
const [invite, copyLink, hint, rival, me, tie, won, lost] = ({
  'zh-Hant': ['邀朋友挑戰', '複製挑戰連結', '只比這一局。連結只含本局分數和題序，不含答案。', '朋友', '本局', '平手', '你贏了', '朋友勝出'],
  'zh-Hans': ['邀朋友挑战', '复制挑战链接', '只比这一局。链接只含本局分数和题序，不含答案。', '朋友', '本局', '平局', '你赢了', '朋友胜出'],
  en: ['Challenge a friend', 'Copy challenge link', 'Compare this round only. The link keeps this score and question order, without answers.', 'Friend', 'You', 'Tie', 'You win', 'Friend wins'],
  ja: ['友達に挑戦', '挑戦リンクをコピー', '今回の得点で勝負。リンクにはこの回の得点と出題順だけが残ります。', '友達', '今回', '引き分け', 'あなたの勝ち', '友達の勝ち'],
  ko: ['친구에게 도전하기', '도전 링크 복사', '이번 판으로 겨뤄요. 링크에는 이번 점수와 문제 순서만 저장돼요.', '친구', '내 점수', '무승부', '내가 이겼어요', '친구가 이겼어요'],
  es: ['Retar a un amigo', 'Copiar enlace del reto', 'Compara solo esta ronda. El enlace guarda esta puntuación y el orden, sin respuestas.', 'Tu amigo', 'Tú', 'Empate', 'Ganaste', 'Ganó tu amigo'],
  de: ['Duell starten', 'Duell-Link kopieren', 'Nur diese Runde zählt. Der Link enthält nur diesen Punktestand und die Fragenfolge.', 'Gegenüber', 'Du', 'Unentschieden', 'Du gewinnst', 'Dein Gegenüber gewinnt'],
  fr: ['Défier un ami', 'Copier le lien du défi', 'Comparez cette manche. Le lien garde uniquement ce score et l’ordre des questions.', 'Votre ami', 'Vous', 'Égalité', 'Vous gagnez', 'Votre ami gagne']
})[document.documentElement.lang] || [];
const [copyRound, sameRound, saeHint] = ({
  'zh-Hant': ['複製同題邀請連結', '與朋友同一組題目', '前後換手，左右跟 ISO 一樣。'],
  'zh-Hans': ['复制同题邀请链接', '和朋友做同一组题', '前后换手，左右和 ISO 一样。'],
  en: ['Copy link to play the same round', 'Same round as your friend', 'Swap hands for push and pull. Sideways moves stay the same as ISO.'],
  ja: ['同じ問題の招待リンクをコピー', '友達と同じ問題', '前後操作は左右の手を入れ替えます。左右操作は ISO と同じです。'],
  ko: ['같은 문제 초대 링크 복사', '친구와 같은 문제', '앞뒤 조작만 손을 바꿔요. 좌우 조작은 ISO와 같아요.'],
  es: ['Copiar enlace a esta ronda', 'Misma ronda que tu amigo', 'Cambia de mano para empujar y tirar. Los movimientos laterales son iguales que en ISO.'],
  de: ['Link zur Runde kopieren', 'Dieselbe Runde wie dein Gegenüber', 'Beim Drücken und Ziehen die Hand wechseln. Seitlich bleibt es wie bei ISO.'],
  fr: ['Copier le lien de cette manche', 'Même manche que votre ami', 'Inversez les mains pour pousser et tirer. Les mouvements latéraux restent ceux du mode ISO.']
})[document.documentElement.lang];
const opening = document.createElement('fieldset');
opening.className = 'result-actions start-round';
opening.hidden = true;
const setLabel = document.createElement('legend');
opening.append(setLabel);
quiz.append(opening);
const switched = document.createElement('small');
switched.className = 'invite-note';
switched.setAttribute('role','status');
switched.hidden = true;
switched.textContent = ({
  'zh-Hant':'原邀請仍是上一種模式。想玩這組題目，請再複製一次邀請。',
  'zh-Hans':'原邀请仍是之前的模式。想玩这组题，请重新复制邀请。',
  en:'The old link keeps the previous mode. Copy a new invite for this round.',
  ja:'前のリンクは元のモードのままです。今回は新しい招待リンクをコピーしてください。',
  ko:'기존 링크는 이전 모드로 열려요. 이번 문제의 초대 링크를 다시 복사하세요.',
  de:'Der alte Link bleibt im vorherigen Modus. Kopiere für diese Runde einen neuen Link.',
  fr:'Le premier lien garde le mode précédent. Copiez un nouveau lien pour cette manche.',
  es:'El enlace anterior conserva el otro modo. Copia una nueva invitación para esta ronda.'
})[document.documentElement.lang];
mode.after(switched);
const opponent = document.createElement('small');
opponent.className = 'opponent';
opponent.hidden = true;
mode.after(opponent);
const comparison = document.createElement('b');
comparison.className = 'comparison';
comparison.setAttribute('role', 'status');
result.after(comparison);
const progress = new Map();
const targets = {'':'#stick-quiz-mixed', ISO:'#stick-quiz-iso', SAE:'#stick-quiz-sae', side:'#stick-quiz-side'};
let round, report, invitation, challenge;
function roundLink() {
  return document.querySelector('link[rel=canonical]').href + targets[mode.value];
}
function orderCode() {
  return round.questions.map(q => sets[mode.value].indexOf(q)).join('');
}
function showRecord(attempt) {
  if (!record) return;
  const total = sets[mode.value].length;
  const key = 'joystick-best-' + (mode.value || 'all');
  try {
    const previous = sessionStorage.getItem(key);
    const best = Math.max(previous === null ? -1 : Number(previous),attempt ?? -1);
    if (attempt !== undefined) sessionStorage.setItem(key,String(best));
    record.hidden = !Number.isInteger(best) || best < 0 || best > total;
    record.textContent = (mode.value === 'side' ? '↔' : mode.value || both)+' · '+record.dataset.best+' · '+best+' / '+total;
  } catch {record.hidden=true;}
}
if (review) {
  import('./tools/copy.js?v=2').then(({resultActions,copyButton}) => {
    copyButton(opening, () => {
      round.invited = true;
      switched.hidden = true;
      return roundLink() + '-play-' + orderCode();
    }, copyRound, review.dataset.copied, quiz).className = 'copy-round';
    challenge = resultActions(review, () => {
      round.invited = true;
      return invitation;
    }, copyLink, review.dataset.copied, quiz, {kind:'challenge', send:invite, hint});
    challenge.hidden = !!round?.practice;
    const reportHint = ({
      'zh-Hant':'傳送完整成績單，含錯題和正解。', 'zh-Hans':'发送完整成绩单，含错题和正确答案。',
      en:'Send the full scorecard with corrections for missed questions.',
      ja:'成績と間違えた問題の正解をまとめて送ります。', ko:'점수와 틀린 문제의 정답을 함께 보냅니다.',
      es:'Envía la puntuación y las correcciones de las preguntas falladas.',
      de:'Ergebnis mit den Lösungen zu deinen Fehlern senden.',
      fr:'Envoyez votre score et les réponses aux questions manquées.'
    })[document.documentElement.lang];
    resultActions(review, () => report, review.dataset.share, review.dataset.copied, quiz, {hint:reportHint});
  }).catch(() => {});
}

function finish() {
  progress.delete(mode.value);
  if (!review) return;
  const {questions,missed,score} = round;
  const full = sets[mode.value];
  if (!round.practice) showRecord(score);
  const list = review.querySelector('ul');
  list.replaceChildren();
  for (const q of missed) {
    const li = document.createElement('li');
    li.textContent = q.mode + ' · ' + q.action + ' → ' + q.answer;
    list.append(li);
  }
  details.hidden = retry.hidden = !missed.length;
  details.open = round.practice && missed.length <= 2;
  errorsTitle.textContent = corrections+' · '+missed.length;
  const heading = quiz.querySelector('strong').textContent + ' · ' + (mode.value === 'side' ? both + ' ↔' : mode.value || both)
      + (round.practice ? ' · ' + retryLabel.textContent : '') + ' · ' + score + ' / ' + questions.length;
  const link = roundLink();
  report = [heading, ...Array.from(list.children, li => li.textContent), link].join('\n');
  if (challenge) challenge.hidden = round.practice;
  invitation = round.practice ? '' : heading + '\n' + link + '-vs-' + orderCode() + '-' + score;
  if (round.duel?.score !== undefined) {
    const other = Number(round.duel.score);
    const outcome = score === other ? tie : score > other ? won : lost;
    comparison.textContent = `${outcome} · ${me} ${score}/${full.length} · ${rival} ${other}/${full.length}`;
    opponent.hidden = true;
  } else comparison.textContent = (round.practice ? retryLabel.textContent : completed) + ' · ' + score + '/' + questions.length;
  review.hidden = false;
  if (play) next.after(play);
  if (game) quiz.after(game);
}

function feedback() {
  switched.hidden = true;
  opening.hidden = true;
  const {index,questions,score,pick} = round;
  const q = questions[index];
  const right = pick === q.answer;
  const move = rows.findIndex(row => row.cells[1].textContent === q.action);
  diagram.dataset.move = ['extend','retract','lower','raise','left','right','curl','dump'][move];
  sample.hidden = right;
  if (!right) sample.textContent = q.mode + ' · ' + q.action + ' → ' + q.answer;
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
  next.hidden = false;
  if (last) {
    choices.hidden = true;
    finish();
    if (!round.practice) challenge?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
}

function ask() {
  switched.hidden = true;
  choices.hidden = false;
  delete diagram.dataset.move;
  if (review) review.hidden = true;
  if (play && play.parentElement === quiz) game.querySelector('p').prepend(play);
  if (game && quiz.nextElementSibling === game) chart.after(game);
  retryLabel.hidden = !round.practice;
  comparison.textContent = '';
  opponent.hidden = !round.duel;
  if (round.duel) opponent.textContent = round.duel.score === undefined ? sameRound : rival + ' · ' + round.duel.score + ' / ' + round.questions.length;
  for (const link of document.querySelectorAll('a[hreflang]')) {
    if (link.pathname.includes('/excavator-controls-iso-sae/')) link.hash = round.duel?.hash || (location.hash.startsWith('#stick-quiz') ? targets[mode.value] : '');
  }
  const {questions,index} = round;
  opening.hidden = index !== 0 || round.practice || !!round.duel || !!round.pick;
  setLabel.textContent = mode.selectedOptions[0].textContent;
  if (jump) jump.querySelector('a').hash = round.duel?.hash || targets[mode.value];
  const q = questions[index];
  hands.hidden = mode.value === 'side' || mode.value === '';
  sample.hidden = index !== 0 || mode.value !== 'ISO' || round.practice || !!round.duel;
  if (!sample.hidden) {
    const demo = sets.ISO.find(item => item !== q);
    sample.textContent = example + ' · ' + demo.action + ' → ' + demo.answer;
  }
  const left = moves[0].cells[0].textContent.replace('↑','↕');
  const right = moves[2].cells[0].textContent.replace('↑','↕');
  hands.textContent = mode.value === 'SAE' ? `${left} ${boom}　·　${right} ${stick}` : `${left} ${stick}　·　${right} ${boom}`;
  if (mode.value === 'SAE' && !index && !round.practice) hands.append(document.createElement('br'), saeHint);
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
function start(items = sets[mode.value], duel) {
  const questions = duel ? Array.from(duel.order, index => items[index]) : items.slice();
  for (let i = questions.length - 1; !duel && i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  round = {questions, duel, index:0, missed:[], score:0, pick:null, practice: items !== sets[mode.value]};
  progress.set(mode.value, round);
  ask();
}
function changeMode(duel) {
  if (directions) directions.textContent = mode.value === 'side' ? '← ' + diagram.dataset.side + ' →' : vertical;
  showRecord();
  round = progress.get(mode.value);
  if (duel) start(sets[mode.value], duel);
  else if (round) ask();
  else start();
}
function updateLink() {
  const target = round.duel?.hash || targets[mode.value];
  if (location.hash !== target) history.replaceState(history.state, '', target);
}
mode.onchange = () => {
  const hadLink = round.duel || round.invited;
  changeMode();
  updateLink();
  switched.hidden = !hadLink || opening.hidden;
};
next.onclick = () => {
  if (++round.index === round.questions.length) {
    start();
    updateLink();
    quiz.scrollIntoView({block:'start',behavior:'instant'});
  }
  else { round.pick = null; ask(); }
  choices.firstChild.focus({preventScroll: true});
};
if (retry) retry.onclick = () => {
  start(round.missed);
  updateLink();
  quiz.scrollIntoView({block:'start',behavior:'instant'});
  choices.firstChild.focus({preventScroll: true});
};
function followChallenge() {
  const hash = location.hash === '#stick-quiz' ? targets.ISO : location.hash.replace(/^#stick-quiz-vs-/, targets['']+'-vs-');
  const key = Object.keys(sets).find(name => targets[name] === hash || hash.startsWith(targets[name] + '-vs-') || hash.startsWith(targets[name] + '-play-'));
  if (key === undefined) return false;
  mode.value = key;
  const suffix = hash.slice(targets[key].length);
  const [,order,score] = /^-vs-(\d{4}|\d{8})-(\d)$/.exec(suffix) || /^-play-(\d{4}|\d{8})$/.exec(suffix) || [];
  const full = sets[key];
  const valid = order && [...order].sort().join('') === full.map((_,i) => i).join('') && (score === undefined || Number(score) <= full.length);
  if (!valid && progress.get(key)?.duel) progress.delete(key);
  changeMode(valid ? {order,score,hash} : null);
  quiz.scrollIntoView({block:'start', behavior:'instant'});
  return true;
}
quiz.hidden = false;
const jump = document.querySelector('.byline .jump');
if (jump) {
  jump.hidden = false;
  jump.querySelector('a').onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    quiz.scrollIntoView({block:'start',behavior:'instant'});
    mode.focus({preventScroll:true});
  };
}
mode.value = 'ISO';
if (!followChallenge()) changeMode();
window.addEventListener('hashchange', followChallenge);
