import {root,t,$,field,select,valid,localDay,copyResult,rememberFields} from './common.js?v=2';

const phases=t(['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'],['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']);
const showers=JSON.parse(root.parentElement.dataset.showers);
const local=t('裝置時區','Device time');
const taipei=t('台灣時間','Taiwan time');
const hours=[21,0,3,5,18];
root.innerHTML=`<label>${t('觀察日期','Viewing date')}<input id="day" type="date" value="${localDay()}" min="2000-01-01" max="2099-12-31" required></label>
  <div class="pair">${select('hour',t('時間','Time'),hours.map(h=>String(h).padStart(2,'0')+':00'))}
  ${select('zone',t('時區','Time zone'),[local,taipei])}</div>
  <div id="night"><svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true"><circle r="47" cx="50" cy="50" fill="#37445c"/>
  <path fill="#fff1cf"></path></svg><output aria-live="polite"></output></div>
  <div class="row"><button id="prev">${t('前一天','Day before')}</button><button id="today">${t('今晚','Tonight')}</button><button id="next">${t('後一天','Next day')}</button></div>
  <small>${t('亮面比例為估算。示意圖固定右盈左虧，實際角度與升落時間依地點而異。','Estimated illumination. The diagram shows waxing on the right and waning on the left. Orientation and rise times vary by location.')}</small>
  <small id="year-note" hidden>${t('流星雨日期目前只列 2027 年，其他年份仍可查月相。','Meteor dates are available for 2027 only. Moon phases still work for other years.')}</small>
  <b>${t('2027 台灣流星雨極大日','2027 meteor peaks in Taiwan')}</b>
  <div id="showers">${showers.map(([date,name],i)=>`<button data-i="${i}">2027/${date.replace('-','/')} · ${name}</button>`).join('')}</div>
  <small>${t('點日期可看台灣當天凌晨 3 點的月光。極大日不等於最佳觀察時刻，仍要看輻射點高度與天氣。','Choose a peak for moonlight at 03:00 in Taiwan (year/month/day). The best viewing time depends on the radiant and weather, and may differ from the peak.')}</small>`;

// Low-order solar and lunar longitudes, degrees from J2000. Phase uses elongation, not an average-length lunar month.
function elongation(time) {
  const d=time/86400000-10957.5;
  const sin=x=>Math.sin(x*Math.PI/180);
  const sun=357.5291+0.98560028*d;
  const moon=134.9634+13.06499295*d;
  const D=297.8502+12.19074912*d;
  const F=93.2721+13.22935024*d;
  const angle=D+6.289*sin(moon)+1.274*sin(2*D-moon)+0.658*sin(2*D)+0.214*sin(2*moon)
    -2.102*sin(sun)-0.114*sin(2*F)+0.059*sin(2*D-2*moon)+0.057*sin(2*D-sun-moon)
    +0.053*sin(2*D+moon)+0.046*sin(2*D-sun)+0.041*sin(sun-moon)-0.035*sin(D)
    -0.031*sin(sun+moon)-0.020*sin(2*sun);
  return (angle%360+360)%360;
}
const day=field('day'),zone=field('zone'),hour=field('hour');
let summary;
const copy=copyResult(()=>summary);
function draw() {
  const ok=valid();
  copy.disabled=!ok;
  $('svg').style.display=ok?'':'none';
  field('prev').disabled=!ok || day.value===day.min;
  field('next').disabled=!ok || day.value===day.max;
  const taiwan=zone.selectedIndex===1;
  field('showers').hidden = ok && day.value.slice(0,4)!=='2027';
  field('year-note').hidden = !field('showers').hidden;
  field('showers').nextElementSibling.hidden=field('showers').hidden;
  field('showers').previousElementSibling.hidden=field('showers').hidden;
  const chosen=showers.findIndex(([date])=>'2027-'+date===day.value);
  for (const b of root.querySelectorAll('[data-i]')) b.setAttribute('aria-pressed',taiwan && chosen===+b.dataset.i);
  if(!ok) return;
  const time=Date.parse(day.value+'T'+hour.value+':00'+(taiwan?'+08:00':''));
  const angle=elongation(time),cos=Math.cos(angle*Math.PI/180);
  const phase=Math.floor((angle+7)/90);
  const name=phases[(2*phase+(angle-phase*90>7?1:0))%8];
  const light=Math.round(50*(1-cos));
  const sweep=angle<180?1:0;
  $('path').setAttribute('d',`M50 3 A47 47 0 0 ${sweep} 50 97 A${Math.abs(cos)*47} 47 0 0 ${cos>=0?1-sweep:sweep} 50 3Z`);
  const desc=t('亮面約 {0}%', '{0}% illuminated', light);
  const event=taiwan && chosen>=0 ? showers[chosen][1]+t('流星雨','') : '';
  const tip=taiwan && chosen===0?t('台灣可看凌晨至天亮前。','In Taiwan, look after midnight and before dawn.'):'';
  $('output').innerHTML=`<strong>${name}</strong><span>${desc}</span><div>${event}</div>${tip}`;
  const zoneName=taiwan ? 'Asia/Taipei' : Intl.DateTimeFormat().resolvedOptions().timeZone;
  summary=`${day.value} ${hour.value} (${zoneName})\n${name} · ${desc}`+(event?'\n'+event+' '+tip:'');
}
const changed=()=>day.dispatchEvent(new Event('input',{bubbles:true}));
for (const b of root.querySelectorAll('[data-i]')) b.onclick=()=>{
  day.value='2027-'+showers[+b.dataset.i][0];
  zone.selectedIndex=1;
  hour.selectedIndex=2;
  changed();
  const night = field('night');
  if (night.getBoundingClientRect().top < 64) night.scrollIntoView({block:'start',behavior:'instant'});
};
field('prev').onclick=()=>{day.stepDown();changed();};
field('next').onclick=()=>{day.stepUp();changed();};
field('today').onclick=()=>{day.value=localDay();zone.selectedIndex=0;hour.selectedIndex=0;changed();};
rememberFields('sky-v1',['day','hour','zone'],draw);
