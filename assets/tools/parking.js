import {root, t, $, field, copyResult} from './common.js';

const questions = t([
  ['小型車場考沒過，能接著考道路駕駛嗎？',['可以','不可以'],1,'路考有兩段。場考通過後，才能參加道路駕駛考驗。'],
  ['路考滿分 100 分。只看分數，最低幾分及格？',['60 分','70 分','85 分'],1,'70 分是路考的及格門檻。'],
  ['累計被扣 32 分，這次路考結果如何？',['不及格，終止考驗','可以靠下一項加分'],0,'扣分累計超過 30 分就不及格。'],
  ['沒犯其他錯，只因分數被扣到剩 70 分，低於門檻嗎？',['低於','剛好達標'],1,'70 分仍達到門檻。危險駕駛等終止條件另計。'],
  ['小型車場考及格、道路駕駛沒過，下次申請的場考免考期限是多久？',['1 年','3 個月','永久'],0,'依道路交通安全規則第 67 條，這項免考期限為 1 年。']
],[
  ['Can you take the on-road test after failing the off-road test?',['Yes','No'],1,'You must pass the off-road test first.'],
  ['Out of 100 points, what is the passing score for the driving test?',['60','70','85'],1,'The driving test threshold is 70.'],
  ['What happens if deductions reach 32 points?',['The test ends in a fail','You can earn points back'],0,'Losing more than 30 points ends the test.'],
  ['With no other issues, is a final score of 70 below the threshold?',['Below it','Exactly at it'],1,'70 meets the threshold. Dangerous driving may still end a test.'],
  ['If you pass the off-road test but fail on the road, how long is your off-road exemption valid on reapplication?',['1 year','3 months','Indefinitely'],0,'Article 67 of the Road Traffic Safety Regulations sets the exemption at one year.']
]);

root.innerHTML = `<small>${t('台灣考照規則練習，自編題目。','Original practice questions on Taiwan’s licensing rules.')}</small>
  <div id="count"></div><progress aria-label="${t('答題進度','Quiz progress')}" max="${questions.length}" value="0"></progress>
  <b id="question" tabindex="-1"></b><div id="answers"></div>
  <output hidden aria-live="polite"></output>
  <button id="retry" hidden>${t('重練錯題','Retry missed questions')}</button>
  <button class="primary" id="next" hidden></button>`;
const answer=$('output'), next=field('next');
let round, index, score, mistakes;
const copy=copyResult(()=>answer.innerText,t('複製成績與題目連結','Copy score and quiz link'));
function render() {
  const done=index===round.length;
  field('answers').replaceChildren();
  field('count').textContent=done ? t('已完成','Complete') : t(`第 ${index+1} 題，共 ${round.length} 題`,`Question ${index+1} of ${round.length}`);
  $('progress').max=round.length;
  $('progress').value=index;
  copy.hidden=!done;
  next.hidden=!done;
  field('retry').hidden=!done || !mistakes.length;
  answer.hidden=!done;
  if(done) {
    field('question').textContent=t('本次結果','Quiz result');
    next.textContent=t('重做全部 5 題','Try all 5 again');
    answer.replaceChildren();
    const points=document.createElement('strong');
    points.textContent=t(`答對 ${score} / ${index} 題`,`${score} of ${index} correct`);
    answer.append(points);
    for (const [,,,note] of mistakes) {
      const text=document.createElement('small');
      text.textContent=note;
      answer.append(text);
    }
    return;
  }
  const [q,choices,correct,note]=round[index];
  field('question').textContent=q;
  choices.forEach((text,i)=>{
    const b=document.createElement('button');
    b.textContent=text;
    b.onclick=()=>{
      if (!next.hidden) return;
      const right=i===correct;
      if(right) score++;
      else mistakes.push(round[index]);
      for (const [n,choice] of Array.from(field('answers').children).entries()) {
        choice.disabled=true;
        if(n===correct) choice.textContent='✓ '+choice.textContent;
        if(n===i && !right) choice.textContent='✗ '+choice.textContent;
      }
      $('progress').value=index+1;
      answer.textContent=(right ? t('答對了。','Correct. ') : t('再看一次。','Not quite. '))+note;
      answer.hidden=false;
      next.textContent=index===round.length-1 ? t('查看結果','See results') : t('下一題','Next question');
      next.hidden=false;
      next.focus({preventScroll:true});
    };
    field('answers').append(b);
  });
}
function reset(items=questions) {round=items;index=0;score=0;mistakes=[];render();}
field('retry').onclick=()=>{
  reset(mistakes);
  field('question').focus({preventScroll:true});
};
next.onclick=()=>{
  if(index===round.length) reset();
  else {index++;render();}
  field('question').focus({preventScroll:true});
};
reset();
