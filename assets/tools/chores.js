import {root, t, field, $, number, valid, copyResult, fmt} from './common.js?v=2';

const jobs = t(['洗碗','倒垃圾','洗衣晾衣','吸地','清浴室','採買和列清單'],['Dishes','Trash','Laundry','Vacuuming','Bathroom','Groceries']);
root.innerHTML = `<label>${t('成員暱稱，以逗號分開（1 至 8 人）','Names, separated by commas (1–8 people)')}
  <input id="people" maxlength="180" value="${t('小安、小雨','Alex, Sam')}" autocomplete="off"></label>
  <small>${t('每列是一週的總分鐘數，記得把採買、安排等隱形家事算進去。','Enter total minutes per week, including planning and errands.')}</small>
  <small id="draft-status"></small><div id="jobs"></div><button id="add">${t('＋ 增加家事','+ Add a chore')}</button>
  <label>${t('全員分擔一項家事','Share one chore across the group')}<select id="shared-job"><option>${t('每項由一人負責','One person per chore')}</option></select></label>
  <small id="split" hidden></small>
  <div class="weeks"><button id="previous">${t('上一週','Previous week')}</button><select id="week" aria-label="${t('週次','Week number')}"></select>
    <button id="next">${t('下一週','Next week')}</button></div>
  <output aria-live="polite"></output>
  <small id="rotation">${t('共同家事按分鐘均分。其餘先排最耗時的，交給目前總分鐘最少的人。每週輪換整組分工。','Shared minutes are split as evenly as possible. Other chores go longest first to whoever has the fewest minutes. Assignments rotate weekly.')}</small><button id="reset">${t("還原範例","Restore example")}</button>`;
let week=1,id=0,report;
const copy=copyResult(()=>report, t('複製分工表與連結','Copy schedule and link'),'chore-schedule.txt');
const rows = field('jobs');
const shared = field('shared-job');
const weeks = field('week');
const minutes = t(' 分鐘',' min');
const hint = document.createElement('small');
hint.id='job-error';
hint.className='warning';
function add(name='',mins=15) {
  const box = document.createElement('div');
  const index = ++id;
  box.innerHTML = `<label>${t('家事','Chore')}<input type="text" maxlength="50" required autocomplete="off"></label>
    ${number('minutes'+index,t('分鐘','Minutes'),mins,1,10080)}<button aria-label="${t('移除這列','Remove chore')}">×</button>`;
  const input = box.querySelector('input');
  input.value = name;
  box.querySelector('button').onclick = () => {
    const i = [...rows.children].indexOf(box)+1;
    if (shared.selectedIndex === i) shared.selectedIndex=0;
    shared.options[i]?.remove();
    box.remove();
    draw();
  };
  rows.append(box);

}
const storageKey='household-plan-v1-'+document.documentElement.lang;
let previous;
function snapshot() {
  return {names:field('people').value,week,shared:shared.selectedIndex,tasks:[...rows.children].map(row=>[...row.querySelectorAll('input')].map(el=>el.value))};
}
function load(draft) {
  rows.replaceChildren();
  field('people').value=draft.names;
  week=draft.week;
  draft.tasks.forEach(([name,mins])=>{
    add(name,15);
    rows.lastElementChild.querySelector('[type=number]').value=mins;
  });
  shared.length = draft.tasks.length+1;
  shared.selectedIndex = Number.isInteger(draft.shared) && draft.shared>0 && draft.shared<=draft.tasks.length ? draft.shared : 0;
}
function save() {
  try {
    sessionStorage.setItem(storageKey,JSON.stringify(snapshot()));
    field('draft-status').textContent=t('姓名與分工只在裝置上處理，暫存在這個分頁。','Names and tasks are processed on your device and saved in this tab.');
  } catch {
    field('draft-status').textContent=t('無法暫存，離開前請複製分工表。','Saving unavailable. Copy the chart before leaving.');
  }
}
function draw() {
  field('reset').textContent=previous?t('復原分工表','Undo reset'):t('還原範例','Restore example');
  shared.length = rows.childElementCount+1;
  const tasks = [...rows.children].map((row,i)=>{
    const [name,time]=row.querySelectorAll('input');
    name.labels[0].firstChild.textContent=(i+1)+'. '+t('家事','Chore');
    time.labels[0].firstChild.textContent=(i+1)+'. '+t('分鐘','Minutes');
    row.querySelector('button').setAttribute('aria-label',t('移除這列','Remove chore')+' '+(i+1));
    name.setCustomValidity(name.value.trim() ? '' : t('請填家事','Enter a chore'));
    shared.options[i+1].textContent = (i+1)+'. '+name.value.trim()+' · '+time.value+minutes;
    return {name:name.value.trim(),mins:time.valueAsNumber};
  });
  save();
  const names=field('people').value.split(/[,、，\n]/).map(x=>x.trim()).filter(Boolean);
  const output=$('output');
  rows.querySelector('[aria-describedby="job-error"]')?.removeAttribute('aria-describedby');
  hint.remove();
  const split=field('split');
  split.hidden=true;
  const first = week - (week-1)%52;
  if (weeks.options[0]?.value!==String(first)) {
    weeks.replaceChildren(...Array.from({length:52},(_,i)=>new Option(t('第 {0} 週','Week {0}',first+i),first+i)));
  }
  weeks.value=week;
  weeks.disabled=true;
  field('previous').disabled=week===1;
  field('add').disabled=rows.childElementCount>=30;
  copy.disabled=true;
  const solo=names.length===1;
  shared.parentElement.hidden=weeks.parentElement.hidden=field('rotation').hidden=solo;
  if(!names.length || names.length>8 || new Set(names).size!==names.length) {
    output.textContent=t('請輸入 1 至 8 個不同的暱稱。','Enter 1–8 distinct names.');
    return;
  }
  if(!tasks.length) {
    output.textContent=t('請至少新增一項家事。','Add at least one chore.');
    return;
  }
  if(!valid()) {
    const invalid = rows.querySelector('input:invalid');
    hint.textContent=output.textContent;
    invalid.setAttribute('aria-describedby',hint.id);
    invalid.closest('#jobs > div').append(hint);
    return;
  }
  const people=names.map(()=>({total:0,jobs:[]}));
  if (!solo && shared.selectedIndex>0) {
    const [job]=tasks.splice(shared.selectedIndex-1,1);
    const per = Math.floor(job.mins/people.length);
    const remainder = job.mins%people.length;
    const shares = remainder ? per+'–'+(per+1) : per;
    split.textContent = t('{0} 分鐘 ÷ {1} 人，每人 {2} 分鐘', '{0} min ÷ {1} people · {2} min each', job.mins, people.length, shares);
    split.hidden=false;
    people.forEach((p,i)=>{
      p.total=per+(i<remainder?1:0);
      if (p.total) p.jobs.push(job.name+' ('+p.total+'/'+job.mins+minutes+')');
    });
  }
  for(const task of tasks.sort((a,b)=>b.mins-a.mins)) {
    const p=people.reduce((best,x)=>x.total<best.total ? x : best);
    p.total+=task.mins;
    p.jobs.push(task.name+' ('+task.mins+minutes+')');
  }
  const totals=people.map(p=>p.total);
  const diff=Math.max(...totals)-Math.min(...totals);
  const daily=Math.round(totals[0]*10/7)/10;
  const summary=solo ? t('每週 {0} 分鐘 · 平均每天約 {1} 分鐘', '{0} min/week · ~{1} min/day', fmt(totals[0]), fmt(daily,1))
                     : t('相差 {0} 分鐘', 'Workload gap · {0} min', diff);
  const header=document.createElement('strong');
  header.textContent=summary;
  output.replaceChildren(header);
  const lines=[solo ? summary : weeks.selectedOptions[0].textContent+' · '+summary];
  names.forEach((name,i)=>{
    const p=people[(i+week-1)%names.length];
    const heading=document.createElement('b');
    heading.textContent=solo ? name : name+' · '+p.total+minutes;
    const list=document.createElement('small');
    list.textContent=p.jobs.join(t('、',', '))||t('本週輪休','Off this week');
    output.append(heading,list);
    lines.push(heading.textContent+' — '+list.textContent);
  });
  report=lines.join('\n');
  copy.disabled=false;
  weeks.disabled=false;
}
const example = {names:field('people').value,week:1,tasks:jobs.map((name,i)=>[name,String([60,15,35,25,40,45][i])])};
let saved;
try {
  const draft=JSON.parse(sessionStorage.getItem(storageKey));
  if (draft && typeof draft.names==='string' && draft.names.length<=180 && Number.isSafeInteger(draft.week) && draft.week>=1 &&
      Array.isArray(draft.tasks) && draft.tasks.length<=30 && draft.tasks.every(pair=>Array.isArray(pair) && pair.length===2 &&
      pair.every(v=>typeof v==='string' && v.length<=50))) saved=draft;
} catch {}
load(saved || example);
field('reset').onclick=()=>{
  if(previous) {load(previous);previous=null;}
  else {previous=snapshot();load(example);}
  draw();
};
root.addEventListener('click',e=>{if(e.target.matches('button:not(#reset)') && previous) {
  previous=null;
  field('reset').textContent=t('還原範例','Restore example');
}});
field('add').onclick=()=>{
  const invalid=rows.querySelector('input:invalid');
  if (invalid) return invalid.focus();
  add();
  rows.lastElementChild.querySelector('input').focus();
  draw();
};
function shiftWeek(delta) {
  const invalid = rows.querySelector('input:invalid');
  if (invalid || copy.disabled) {
    (invalid || field(rows.childElementCount ? 'people' : 'add')).focus();
    return;
  }
  week+=delta;
  draw();
}
field('next').onclick=()=>shiftWeek(1);
field('previous').onclick=()=>shiftWeek(-1);
root.oninput=e=>{
  previous=null;
  if(e.target===weeks) week=Number(weeks.value);
  draw();
};
draw();
