import {root, t, field, $, download} from './common.js?v=3';

const zh = ['收好','暫留','可刪除','未分類'];
const en = ['Keep','Decide later','Discard','Unsorted'];
const labels = t(zh,en).slice(0,3);
const lists = [zh, en, ...JSON.parse(root.parentElement.dataset.decisions || '[]')];
root.innerHTML = `<small>${t('選最多 50 張截圖，逐張分類後下載清單。只在這個分頁預覽，不上傳、不改動相簿，也不會刪除原圖。','Choose up to 50 screenshots, sort them and save the list. Previews stay in this tab. Nothing is uploaded, edited or deleted from your library.')}</small>
  <small id="lifetime">${t('重整或關閉分頁會清除分類。對照表會包含你的截圖，分享前請先確認內容。','Reloading or closing clears the list. The thumbnail sheet contains your images. Review it before sharing.')}</small>
  <details id="restore"><summary>${t('接續上次下載的清單','Resume from a saved list')}</summary>
    <label>${t('選擇文字清單和同一批原圖。依檔名配對，請確認縮圖。','Choose the saved text list and the original images. Matches use filenames. Check the thumbnails.')}<input id="list" type="file" accept=".txt,text/plain"></label>
    <button id="forget" hidden>${t('不用這份清單','Remove list')}</button>
  </details>
  <label class="pick">${t('選擇截圖','Choose screenshots')}<input id="files" type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" multiple></label>
  <div id="status" role="status"></div>
  <div id="review" hidden>
    <div id="stage"><img id="preview" alt="${t('目前截圖','Current screenshot')}"><span hidden>${t('無法預覽，請暫留此檔或改用 PNG、JPEG。','Preview unavailable. Set it aside or use PNG or JPEG.')}</span></div>
    <div id="filename"></div>
    <div class="row">${labels.map((label,i)=>`<button data-group="${i}">${label}</button>`).join('')}</div>
  </div>
  <output hidden></output>
  <div class="row" hidden id="actions">
    <small role="status" aria-atomic="true"><strong id="list-name" hidden>screenshots.txt · </strong>${t('清單只保存檔名和分類，接續時請重選原圖。','The list saves filenames and decisions. Select the original images again to resume.')}</small>
    <button id="undo">${t('上一步','Undo')}</button>
    <button id="save" class="primary">${t('下載清單','Save list')}</button>
    <button id="sheet" hidden>${t('下載含縮圖的對照表（PNG）','Save thumbnail sheet (PNG)')}</button>
    <button id="clear">${t('清除本頁資料','Clear session')}</button>
  </div>
  <div id="confirm" hidden>
    <b>${t('清除選取的截圖和分類紀錄？','Clear selected screenshots and decisions?')}</b>
    <small>${t('只移除本頁資料，不會刪除原圖。','This clears this tab only. Your originals are untouched.')}</small>
    <div class="row"><button id="cancel">${t('取消','Cancel')}</button><button id="erase">${t('確定清除','Clear now')}</button></div>
  </div>
  <details id="review-list" hidden><summary>${t('核對縮圖與修改分類','Review thumbnails and edit decisions')}</summary><div id="thumbs"></div></details>`;

const input = field('files');
const img = field('preview');
const status = field('status');
let files = [], done = [], thumbs = [], url;
let resume = [];
const listInput = field('list');
const filename = f => f.name.replace(/[\r\n]/g,' ');
const restoreTitle = $('#restore summary');
const defaultTitle = restoreTitle.textContent;
listInput.onchange = () => {
  field('forget').hidden = !listInput.files.length;
  restoreTitle.textContent = listInput.files.length ? t('已選清單，請選取原圖','List selected. Choose the original images.') : defaultTitle;
  status.textContent = '';
  if (listInput.files.length && files.length && !done.length) useImages(files);
};
field('forget').onclick = () => { listInput.value = ''; listInput.onchange(); };
async function readDecisions(list, picked) {
  if (list.size > 65536) return;
  const entries = (await list.text()).replace(/\r?\n$/,'').split(/\r?\n/);
  const byName = new Map(picked.map(f=>[filename(f),f]));
  if (entries.length !== picked.length || byName.size !== picked.length) return;
  const ordered = [], decisions = [];
  for (const [i,line] of entries.entries()) {
    const match = /^(\d+)\. \[([^\]]+)\] (.+)$/.exec(line);
    if (!match || +match[1] !== i+1 || !byName.has(match[3])) return;
    const group = Math.max(...lists.map(list => list.indexOf(match[2])));
    if (group < 0 || (group < 3 && decisions.length !== i)) return;
    if (group < 3) decisions.push(group);
    ordered.push(byName.get(match[3]));
    byName.delete(match[3]);
  }
  return {ordered, decisions};
}
function thumbnail(ok) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 216;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#edf2f8';
  ctx.fillRect(0,0,160,216);
  if (ok) {
    const scale = Math.min(160/img.naturalWidth,216/img.naturalHeight);
    const w = img.naturalWidth*scale, h = img.naturalHeight*scale;
    ctx.drawImage(img,(160-w)/2,(216-h)/2,w,h);
  } else {
    ctx.font = '24px sans-serif';
    ctx.fillStyle = '#425171';
    ctx.fillText('—',68,112);
  }
  return canvas;
}
function totals() {
  field('list-name').hidden = true;
  $('output').textContent = labels.map((label,i)=>label+' '+done.filter(x=>x===i).length).join(' · ');
}
function review() {
  field('thumbs').replaceChildren();
  field('review-list').open = done.includes(1);
  const pendingFirst = [...files.keys()].sort((a,b) => Number(done[b] === 1) - Number(done[a] === 1));
  for (const i of pendingFirst) {
    const f = files[i];
    const label = document.createElement('label');
    const select = document.createElement('select');
    for (const text of labels) select.add(new Option(text));
    select.selectedIndex = done[i];
    select.onchange = () => { done[i] = select.selectedIndex; totals(); };
    label.append(thumbs[i], `${i+1}. ${f.name}`, select);
    field('thumbs').append(label);
  }
}
field('sheet').onclick = () => {
  const canvas = document.createElement('canvas');
  const cols = Math.min(4, files.length);
  canvas.width = 184*cols;
  canvas.height = 280*Math.ceil(files.length/cols);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for (const [i,f] of files.entries()) {
    const x = 12+(i%cols)*184, y = 12+Math.floor(i/cols)*280;
    ctx.drawImage(thumbs[i],x,y);
    ctx.fillStyle = done[i]===2 ? '#a42d19' : '#0b3461';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${i+1}. ${labels[done[i]]}`,x,y+237,160);
    ctx.font = '14px sans-serif';
    ctx.fillText(f.name,x,y+257,160);
  }
  canvas.toBlob(blob => {
    if (blob) download(blob,'image/png','screenshots.png');
    else status.textContent=t('無法產生縮圖，請下載文字清單。','Could not create the sheet. Save the text list instead.');
  });
};
function release() {
  if (url) URL.revokeObjectURL(url);
  url = null;
  img.removeAttribute('src');
}
function draw() {
  field('confirm').hidden = true;
  release();
  const n = done.length;
  const f = files[n];
  $('.pick').hidden = files.length > 0;
  field('restore').hidden = !!n || !!resume.length;
  field('review').hidden = !f;
  field('actions').hidden = !files.length;
  field('sheet').hidden = field('review-list').hidden = !n || !!f;
  if (!n || f) {
    field('review-list').open = false;
    field('thumbs').replaceChildren();
  } else review();
  field('undo').disabled = field('save').disabled = !n || !!resume.length;
  $('output').hidden = !files.length;
  status.textContent = !files.length ? '' : f ? (n+1)+' / '+files.length : t('已完成 {0} 張',n === 1 ? 'Sorted 1 screenshot' : 'Sorted all {0} screenshots',n);
  field('filename').textContent = f ? f.name : '';
  if (f) {
    img.hidden = true;
    $('#stage span').hidden = true;
    for (const b of root.querySelectorAll('[data-group]')) b.disabled = true;
    const next = url = URL.createObjectURL(f);
    const ready = ok => {
      if (url !== next) return;
      thumbs[n] = thumbnail(ok);
      if (resume.length) {
        done.push(resume.shift());
        draw();
        return;
      }
      img.hidden = !ok;
      $('#stage span').hidden = ok;
      for (const b of root.querySelectorAll('[data-group]')) b.disabled = false;
    };
    img.onload = () => ready(true);
    img.onerror = () => ready(false);
    img.src = next;
  }
  totals();
}
input.onchange = () => {
  const picked = [...input.files];
  input.value = '';
  if (!picked.length) return;
  if (picked.length > 50 || picked.some(f=>!/^image\/(png|jpeg|webp|heic|heif)$/i.test(f.type))) {
    status.textContent = t('請選 1 至 50 張 PNG、JPEG、WebP 或 HEIC／HEIF 圖片。','Select 1–50 PNG, JPEG, WebP or HEIC/HEIF images.');
    return;
  }
  useImages(picked);
};
async function useImages(picked) {
  const list = listInput.files[0];
  if (list) {
    const current = files;
    input.disabled = true;
    status.textContent = t('核對清單中…','Checking the list…');
    const saved = await readDecisions(list,picked).catch(()=>null);
    input.disabled = false;
    if (listInput.files[0] !== list || files !== current || done.length) return;
    if (!saved) {
      field('restore').open = true;
      status.textContent = t('清單或原圖不符。請用下載的文字檔，確認張數和檔名一致、檔名不重複。',
        'List mismatch. Use the saved text file with the same image count and unique, matching filenames.');
      return;
    }
    files = saved.ordered;
    resume = saved.decisions;
  } else files = picked;
  field('forget').click();
  field('restore').open = false;
  done = [];
  draw();
}
for (const b of root.querySelectorAll('[data-group]')) b.onclick = () => {
  if (done.length >= files.length) return;
  done.push(+b.dataset.group);
  draw();
};
field('undo').onclick = () => { done.pop(); draw(); };
field('clear').onclick = () => {
  field('actions').hidden = true;
  field('confirm').hidden = false;
  field('cancel').focus();
};
field('cancel').onclick = () => {
  field('confirm').hidden = true;
  field('actions').hidden = false;
  field('clear').focus();
};
field('erase').onclick = () => {
  field('confirm').hidden = true;
  field('forget').click();
  files = []; done = []; thumbs = []; resume = []; draw();
  input.focus();
};
field('save').onclick = () => {
  const list = files.map((f,i) => `${i+1}. [${labels[done[i]] ?? t('未分類','Unsorted')}] ${filename(f)}`);
  download(list.join('\n'),'text/plain;charset=utf-8','screenshots.txt');
  field('list-name').hidden = false;
};
window.addEventListener('pagehide',release);
window.addEventListener('pageshow',e => { if (e.persisted) draw(); });
draw();
