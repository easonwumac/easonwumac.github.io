import {root, t, lang, $, field, fmt, copyResult} from './common.js?v=2';

root.innerHTML = `<small>${t('在家中同一位置，先量背景，再量聲音出現時。每次 5 秒，按下才開麥克風，不儲存或上傳音訊。',
  'Stay in one spot at home. Sample the background, then the sound. Each sample lasts 5 seconds. The microphone starts only on request. No audio is saved or uploaded.')}</small>
  <div class="meter"><span></span></div>
  <div class="levels"><b>— dBFS</b><span></span></div>
  <small>${t('只比較同一裝置的麥克風訊號，不能當作環境分貝。',
    'Compare microphone levels on the same device only. This does not measure environmental sound pressure.')}</small>
  <div class="pair"><button class="primary" id="before">${t('量背景','Background')}</button>
    <button id="after">${t('量聲音','Sound')}</button></div>
  <button id="stop" hidden>${t('停止並捨棄本次讀值','Stop and discard sample')}</button>
  <div id="status" role="status"></div>
  <output></output>
  <small>${t('dBFS 越接近 0，訊號越強。自動增益會影響比較，不能用來判定是否超標。',
    'Closer to 0 dBFS means a stronger signal. Automatic gain may affect comparisons. Do not use this to check noise limits.')}</small>
  <label>${t('事件筆記（可不開麥克風）','Event notes (no microphone needed)')}<textarea id="note" rows="2" maxlength="600" placeholder="${t('例如，客廳窗邊，冷氣啟動時出現嗡嗡聲','Example — hum near the window when the AC starts')}"></textarea></label>`;
const startButtons = [field('before'),field('after')];
const status = field('status');
const stop = field('stop');
const results = [];
let current;
const canMeasure = !!(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));
const copy = copyResult(() => [new Date().toLocaleString(lang), $('output').innerText, field('note').value.trim()].filter(Boolean).join('\n'), t('複製紀錄與連結','Copy notes and link'),'sound-notes.txt');
root.insertAdjacentHTML('beforeend',`<small>${t('重整會清除讀值與筆記。','Readings and notes clear on reload.')}</small>`);
const reading = db => fmt(db,1) + ' dBFS';
const idle = t('麥克風已關閉。', 'Microphone off.');
function display() {
  const rows = startButtons.map((b,i) => {
    const s = results[i];
    return `<div class="readout"><span>${b.textContent}${s ? `<small>${s.time}</small>` : ''}</span><b>${s ? reading(s.db) : '—'}</b></div>`;
  });
  if (results[0] && results[1]) {
    const change = results[1].db - results[0].db;
    rows.push(`<strong>${t('相對背景 ', 'Change ')}${change > 0 ? '+' : ''}${fmt(change,1)} dB</strong>`);
  }
  $('output').innerHTML = rows.join('');
  copy.disabled = !results.some(Boolean) && !field('note').value.trim();
}
field('note').oninput = display;
function finish(session, message = idle) {
  if (current !== session) return;
  current = null;
  clearTimeout(session.timer);
  clearInterval(session.tick);
  session.stream?.getTracks().forEach(track => track.stop());
  session.context?.close().catch(() => {});
  startButtons.forEach(b => b.disabled = false);
  stop.hidden = true;
  status.textContent = message;
  $('.meter span').style.width = '0%';
  $('.levels b').textContent = '— dBFS';
  $('.levels span').textContent = '';
  display();
}
function cancel() {
  if (current) finish(current,t('已取消，本次讀值未保留。','Cancelled. Sample discarded.'));
}
stop.onclick = cancel;
window.addEventListener('pagehide',cancel);
document.addEventListener('visibilitychange',() => { if (document.hidden) cancel(); });
async function sample(i) {
  if (current) return;
  const session = current = {};
  startButtons.forEach(b => b.disabled = true);
  stop.hidden = false;
  status.textContent = t('請允許使用麥克風，或按停止取消。','Allow microphone access or press Stop to cancel.');
  session.timer = setTimeout(() => finish(session,t('等待逾時，請重新開始。','Timed out. Please try again.')),30000);
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    const context = session.context = new Audio();
    const ready = context.resume().catch(() => {});
    const stream = await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
    if (session !== current) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    session.stream = stream;
    stream.getAudioTracks()[0].onended = cancel;
    await ready;
    if (session !== current) return;
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    context.createMediaStreamSource(stream).connect(analyser);
    const values = new Float32Array(analyser.fftSize);
    let sum = 0, count = 0;
    const start = performance.now();
    status.textContent = startButtons[i].textContent + t('量測中，請保持手機位置。',' sample in progress. Keep your phone still.');
    session.tick = setInterval(() => {
      if (session !== current) return;
      analyser.getFloatTimeDomainData(values);
      let power = 0;
      for (const value of values) power += value*value;
      power /= values.length;
      sum += power;
      count++;
      const db = 10*Math.log10(power);
      const elapsed = performance.now()-start;
      $('.levels b').textContent = power ? reading(db) : '— dBFS';
      $('.levels span').textContent = Math.ceil(Math.max(0,5000-elapsed)/1000) + ' s';
      $('.meter span').style.width = Math.min(100,Math.max(0,(db+80)*1.25))+'%';
      if (elapsed >= 5000) {
        if (!(sum > 0) || count < 20) {
          finish(session,t('沒有足夠的輸入訊號，請確認麥克風後重試。','No usable signal. Check the microphone and try again.'));
          return;
        }
        results[i] = {db:10*Math.log10(sum/count),time:new Date().toLocaleTimeString(lang)};
        finish(session);
      }
    },100);
  } catch (err) {
    finish(session, err.name === 'NotAllowedError'
      ? t('未取得麥克風權限。可以改用下方筆記，或允許此網站使用麥克風後再試。','Access denied. Use notes below or allow microphone access for this site and retry.')
      : t('無法使用麥克風，請確認裝置或改用下方筆記。','Microphone unavailable. Check your device or use the notes below.'));
  }
}
startButtons.forEach((b,i) => {
  b.disabled = !canMeasure;
  b.onclick = () => sample(i);
});
status.textContent = canMeasure ? idle : t('這個瀏覽器無法使用麥克風，仍可手動記錄。','This browser cannot use the microphone. You can still take notes.');
display();
