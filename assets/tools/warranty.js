import {root,t,$,field,number,num,line,valid,localDay,copyResult,download,rememberFields} from './common.js?v=2';

let today = localDay();
root.innerHTML = `<label>${t('商品名稱（選填）','Item name (optional)')}<input type="text" id="product" autocomplete="off" maxlength="60" placeholder="${t('例如，客廳冷氣','e.g. Living room AC')}"></label>
  <label>${t('保固起始日','Coverage starts')}<input type="date" id="start" value="${today}" min="1900-01-01" max="2099-12-31" required></label>
  <div class="pair">${number('months',t('保固月數','Months covered'),12,1,600)}
  ${number('advance',t('提前幾天檢查','Days in advance'),14,0,365)}</div>
  <output aria-live="polite"></output>
  <small>${t('起始日加上保固月數，沒有同一天就取月底。期限以保固書為準。下載後請匯入行事曆，確認檢查日與當天上午 9 點的通知。','Adds calendar months, using the last day if needed. Check the warranty for the exact date. Import the file and confirm the check date and 9 AM alert in your calendar.')}</small>
  <div class="row"><button class="primary" id="calendar">${t('下載檢查日 .ics','Download check date (.ics)')}</button></div>
  <details id="import-date"><summary>${t('下載後，如何加入行事曆？','How do I add the file to my calendar?')}</summary>
    <small>${t('iPhone 上打開「檔案」→「下載項目」，長按 .ics，選「分享」→「郵件」。','On iPhone, open Files → Downloads. Touch and hold the .ics file, then choose Share → Mail.')}</small>
    <small>${t('寄給自己，再從收到的郵件打開附件匯入。檔案含填入的商品名稱。','Email it to yourself and open the attachment in Mail to import it. The file includes the item name you entered.')}</small>
    <small>${t('在 Mac 上，把檔案拖進「行事曆」，選擇要加入的行事曆。','On Mac, drag the file into Calendar and choose a calendar.')}</small>
    <small>${t('在行事曆打開檢查日，確認行程和上午 9 點的提醒。如果沒有匯入，可改在當天上午 9 點手動新增行程和提醒。','Open the check date in Calendar and verify the event and its 9 AM alert. If import fails, add an event and alert for 9 AM on that date.')}</small>
  </details>`;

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
  const days = t('天', Math.abs(remaining) === 1 ? 'day' : 'days');
  const countdown = remaining < 0 ? t('已過 {0} 天', '{0} {1} past', -remaining, days)
    : remaining === 0 ? t('今天','Today') : t('還有 {0} 天', '{0} {1} left', remaining, days);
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
  field('import-date').open = true;
};
rememberFields('warranty-v1', ['start','months','advance','product'], calculate);
document.addEventListener('visibilitychange', () => { if (!document.hidden) calculate(); });
