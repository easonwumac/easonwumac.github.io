import {root,t,$,field,num,number,select,valid,line,copyResult,lang,rememberFields} from './common.js?v=3';

const bases=t(['銷售額','全部小費','刷卡小費','酒水銷售額'],['Sales','All tips','Card tips','Drink sales']);
const money=(id,label,amount)=>number(id,label,amount,0,1000000,0.01);
root.innerHTML=`<div class="pair">${money('card',t('刷卡小費','Card tips'),87.5)}
  ${money('cash',t('現金小費','Cash tips'),35)}</div>
  ${select('basis',t('分出小費的計算基準','Tip-out based on'),bases)}
  <div class="pair">${money('sales',bases[0],750)}${money('drinks',bases[3],250)}
    ${number('rate',t('分出比例 (%)','Tip-out (%)'),3,0,100,0.01)}</div>
  <div class="pair">${number('hours',t('工作時數','Hours worked'),5,0,24)}
    ${number('minutes',t('另加分鐘','Extra minutes'),0,0,59)}</div>
  <small>${t('先扣除休息時間。金額用同一幣別，分出額四捨五入到小數第二位。','Exclude breaks and use one currency. The tip-out is rounded to two decimal places.')}</small>
  <output aria-live="polite"></output>`;
const cents=id=>Math.round(num(id)*100);
const locale=lang==='es'?'es-MX':lang;
const amount=n=>(n/100).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
let report;
const copy=copyResult(()=>report);
function draw() {
  const basis=field('basis').selectedIndex;
  for (const [id,idx] of [['sales',0],['drinks',3]]) {
    field(id).disabled=basis!==idx;
    field(id).parentElement.hidden=basis!==idx;
  }
  copy.disabled=true;
  if(!valid()) return;
  const mins=60*num('hours')+num('minutes');
  if(!(mins>0 && mins<=1440)) {
    $('output').textContent=t('工作時間需介於 1 分鐘和 24 小時。','Enter a shift between 1 minute and 24 hours.');
    return;
  }
  const total=cents('cash')+cents('card');
  const base=[cents('sales'),total,cents('card'),cents('drinks')][basis];
  const share=Math.round(base*cents('rate')/10000);
  const net=total-share;
  const rate=num('rate').toLocaleString(locale)+'%';
  const title=t('實拿小費 ','Tips kept · ')+amount(net);
  const rows=[[t('小費合計','Total tips'),amount(total)],
    [t('分出','Tip-out')+' ('+rate+')',amount(share)],
    [t('每小時小費','Tips per hour'),amount(Math.sign(net)*Math.round(Math.abs(net)*60/mins))]];
  const note=net<0?t('分出額超過小費，請核對計算基準和比例。','Tip-out exceeds tips. Check the basis and rate.'):'';
  $('output').innerHTML=`<strong>${title}</strong>${rows.map(r=>line(...r)).join('')}<small class="warning">${note}</small>`;
  report=[bases[basis]+' '+amount(base)+' × '+rate,mins+t(' 分鐘',' min'),...rows.map(row=>row.join(' · ')),title,note].join('\n').trim();
  copy.disabled=false;
}
rememberFields('tip-out-v1', ['card','cash','basis','sales','drinks','rate','hours','minutes'], draw);
