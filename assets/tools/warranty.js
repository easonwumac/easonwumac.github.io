import {root,t,$,field,number,num,line,valid,localDay,copyResult,download,rememberFields} from './common.js';

let today = localDay();
root.innerHTML = `<label>${t('商品名稱（選填）','Item name (optional)')}<input type="text" id="product" autocomplete="off" maxlength="60" placeholder="${t('例如，客廳冷氣','e.g. Living room AC')}"></label>
  <label>${t('保固起始日','Coverage starts')}<input type="date" id="start" value="${today}" min="1900-01-01" max="2099-12-31" required></label>
  <div class="pair">${number('months',t('保固月數','Months covered'),12,1,600)}
  ${number('advance',t('提前幾天檢查','Days in advance'),14,0,365)}</div>
  <output aria-live="polite"></output>
  <small>${t('起始日加上保固月數，沒有同一天就取月底。期限以保固書為準。下載後請匯入行事曆，確認檢查日與當天上午 9 點的通知。','Adds calendar months, using the last day if needed. Check the warranty for the exact date. Import the file and confirm the check date and 9 AM alert in your calendar.')}</small>
  <div class="row"><button class="primary" id="calendar">${t('下載檢查日 .ics','Download check date (.ics)')}</button></div>`;

const day = 86400000;
const iso = date => date.toISOString().slice(0,10);
const stamp = date => iso(date).replaceAll('-','');
const title = () => [field('product').value.trim(), t('核對保固與收據','Review warranty and receipt')].filter(Boolean).join(' · ');
function calendarText(value) {
  return value.replace(/([\\;,])/g, '\\$1').replace(/[\u0000-\u001f\u007f]/g,' ');
}
function fold(value) {
  let line='', bytes=0;
  const encoder = new TextEncoder();
  for (const ch of value) {
    const length=encoder.encode(ch).length;
    if (bytes+length>75) {line+='\r\n ';bytes=1;}
    line+=ch;
    bytes+=length;
  }
  return line;
}
const cal = field('calendar');
let end, check;
const copy = copyResult(() => `${title()}\n${field('start').value} + ${num('months')} ${t('個月',num('months') === 1 ? 'month' : 'months')}\n${$('output').innerText}`);
$('.row').append(copy);
function calculate() {
  today = localDay();
  cal.disabled = copy.disabled = true;
  if (!valid()) return;
  const start = field('start').valueAsDate;
  const month = start.getUTCMonth()+num('months');
  const year = start.getUTCFullYear();
  const last = new Date(Date.UTC(year,month+1,0)).getUTCDate();
  end = new Date(Date.UTC(year,month,Math.min(last,start.getUTCDate())));
  check = new Date(end.getTime()-num('advance')*day);
  const remaining = Math.round((end-new Date(today))/day);
  const days = Math.abs(remaining) === 1 ? 'day' : 'days';
  const countdown = remaining < 0 ? t(`已過 ${-remaining} 天`,`${-remaining} ${days} past`)
    : remaining === 0 ? t('今天','Today') : t(`還有 ${remaining} 天`,`${remaining} ${days} left`);
  const error = check < start ? t('提前天數超過保固期間，請調小天數。','Reduce the lead time to fit within the warranty.')
    : iso(check)<today ? t('檢查日已過。','The check date has passed.') : '';
  $('output').innerHTML = `<strong>${t('預估到期 ','Estimated end · ')}${iso(end)}</strong><small>${countdown}</small>
    ${line(t('檢查日','Check date'),iso(check))}<small class="warning">${error}</small>`;
  cal.disabled = !!error;
  copy.disabled = check < start;
}
cal.onclick = () => {
  calculate();
  if (cal.disabled) return;
  const created = new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AgentMesh//Warranty//EN','BEGIN:VEVENT',
    'UID:'+crypto.randomUUID()+'@agentmesh.uk','DTSTAMP:'+created,
    'DTSTART;VALUE=DATE:'+stamp(check),'DTEND;VALUE=DATE:'+stamp(new Date(check.getTime()+day)),
    'SUMMARY:'+calendarText(title()),'DESCRIPTION:'+t('預估到期日 ','Estimated end date ')+iso(end),
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT9H','DESCRIPTION:'+calendarText(title()),'END:VALARM',
    'END:VEVENT','END:VCALENDAR',''];
  download(lines.map(fold).join('\r\n'),'text/calendar;charset=utf-8','warranty-'+iso(check)+'.ics');
};
rememberFields('warranty-v1', ['start','months','advance','product'], calculate);
document.addEventListener('visibilitychange', () => { if (!document.hidden) calculate(); });
