import {root,t,field,$,copyResult} from './common.js';

const items = t([
  '啟用時不需前任機主帳號','型號與容量符合約定','外觀、按鍵及充電孔','零件與維修紀錄','電池健康度與充電','螢幕顯色、邊角觸控','前後鏡頭、對焦與錄影','麥克風錄音和喇叭播放','Wi-Fi、藍牙與行動網路','Face ID 或 Touch ID'
], [
  'Activation without the previous owner','Model and storage as agreed','Body, buttons and charging port','Parts and service history','Battery health and charging','Screen colours and touch at edges','Front and rear cameras, focus and video','Microphone recording and playback','Wi-Fi, Bluetooth and cellular','Face ID or Touch ID'
]);
const methods = t([
  '由賣家移除帳號並清除手機。連網開始設定，確認不再要求前任機主的 Apple 帳號。',
  '打開「設定」→「一般」→「關於本機」，核對機型名稱和容量。',
  '檢查機身邊角和接孔，逐一試音量鍵、側邊按鈕及靜音功能。',
  '到「設定」→「一般」→「關於本機」。若有「零件與維修紀錄」，點開看更換項目。沒有顯示不代表一定沒修過。',
  '到「設定」→「電池」查看電池健康度，再接充電線確認出現充電提示。',
  '打開純色圖片檢查亮暗點，再用備忘錄的畫筆沿四邊畫線，看筆跡有沒有中斷。',
  '前後鏡頭各拍一張，點遠近景物測對焦，再錄一小段影片檢查畫面。',
  '用「語音備忘錄」錄一句話，播放時確認聲音清楚，試著調整音量。',
  '連上可用的 Wi-Fi 和藍牙配件。若有可用門號，再關閉 Wi-Fi 試行動數據。',
  '確認手機已交由你設定，再加入自己的臉部或指紋試解鎖。還不能測就選「待確認」。'
], [
  'Ask the seller to remove the device and erase it. Start setup online and check it no longer asks for the previous owner’s Apple Account.',
  'Open Settings → General → About and compare Model Name and Capacity with the listing.',
  'Look at the edges and port. Try the volume and side buttons and the mute control.',
  'Open Settings → General → About. If Parts and Service History appears, open it. A missing section does not rule out repairs.',
  'Check battery health under Settings → Battery. Connect a charger and look for the charging indicator.',
  'Look for stuck pixels on a solid colour. Draw along each edge in Notes and look for gaps.',
  'Test front and rear cameras. Tap near and distant objects to focus and check a short video.',
  'Record a sentence in Voice Memos. Play it back, listen for clarity and change the volume.',
  'Connect to Wi-Fi and pair a Bluetooth accessory. If a line is active, turn off Wi-Fi and test cellular data.',
  'Once you have the phone to set up, enrol your own face or fingerprint and try unlocking it. Otherwise mark Review.'
]);
const states = t(['未檢查','通過','待確認'],['Unchecked','Pass','Review']);
const key = 'inside-check-v1';
let marks = items.map(() => 0), undo;
try {
  const saved = JSON.parse(sessionStorage.getItem(key));
  if (Array.isArray(saved) && saved.length === marks.length && saved.every(n => [0,1,2].includes(n))) marks = saved;
} catch {}
root.innerHTML = `<output aria-live="polite"></output><small id="help"></small>
  <div id="checklist">${items.map((title,i)=>`<div role="group" aria-label="${title}"><button class="how" aria-expanded="false" aria-controls="method-${i}">${title}</button>
    <button data-i="${i}" data-mark="1">${states[1]}</button><button data-i="${i}" data-mark="2">${states[2]}</button><small id="method-${i}" hidden>${methods[i]}</small></div>`).join('')}</div>
  <div class="row"><button id="reset">${t('重設清單','Reset checklist')}</button></div>`;
const copy = copyResult(()=>[t('二手 iPhone 驗機紀錄（自行檢查）','Used iPhone check (self-reported)'),...items.map((name,i)=>states[marks[i]]+' · '+name)].join('\n'),t('複製清單與連結','Copy checklist and link'),'iphone-checklist.txt');
$('.row').prepend(copy);
function draw() {
  const n = marks.filter(Boolean).length;
  const flagged = marks.filter(x=>x===2).length;
  const status = t(`已檢查 ${n}/${items.length} 項，${flagged} 項待確認`,`${n}/${items.length} checked · ${flagged} to review`);
  const warning = marks[0] !== 1 ? t('先確認啟用鎖定已解除，再決定是否接手。','Check that Activation Lock is off before accepting the phone.') : '';
  $('output').innerHTML = `<strong>${status}</strong><progress value="${n}" max="${items.length}" aria-label="${status}"></progress><small>${warning}</small>`;
  for (const b of root.querySelectorAll('[data-mark]')) b.setAttribute('aria-pressed', marks[+b.dataset.i] === +b.dataset.mark);
  field('reset').textContent = undo ? t('復原重設','Undo reset') : t('重設清單','Reset checklist');
  field('reset').disabled = !n && !undo;
  try {
    if (n) sessionStorage.setItem(key,JSON.stringify(marks));
    else sessionStorage.removeItem(key);
    field('help').textContent = t('點項目看做法，再點一次可取消。進度暫存於本分頁。','Tap a check for instructions. Tap a choice again to clear it. Progress stays in this tab.');
  } catch { field('help').textContent = t('離開前請複製清單。再點一次可取消。','Copy before leaving. Tap again to clear a choice.'); }
}
field('checklist').onclick = e => {
  const how = e.target.closest('.how');
  if (how) {
    const note = field(how.getAttribute('aria-controls'));
    note.hidden = !note.hidden;
    how.setAttribute('aria-expanded',!note.hidden);
    return;
  }
  const {i,mark} = e.target.dataset;
  if (!mark) return;
  undo = null;
  marks[i] = marks[i] === +mark ? 0 : +mark;
  const howButton = e.target.parentElement.querySelector('.how');
  if (marks[i] === 2 && howButton.getAttribute('aria-expanded') === 'false') howButton.click();
  draw();
};
field('reset').onclick = () => {
  for (const b of root.querySelectorAll('.how[aria-expanded=true]')) b.click();
  if (undo) { marks = undo; undo = null; }
  else { undo = marks; marks = items.map(()=>0); }
  draw();
};
draw();
