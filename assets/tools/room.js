import {root,t,$,field,num,number,select,valid,fmt,copyResult,download} from './common.js';

const sets = [
  [[t('沙發','Sofa'),210,95,70,0], [t('茶几','Table'),110,60,120,140]],
  [[t('床','Bed'),152,190,0,0], [t('衣櫃','Wardrobe'),60,180,290,20]],
  [[t('書桌','Desk'),120,60,100,0], [t('椅子','Chair'),50,50,135,90]],
];
const size = (id,label,value) => number(id,label,value,1,2000,'any');
root.innerHTML = `<div class="row">${select('style', t('配置','Layout'), sets.map(pair => pair.map(x=>x[0]).join(' + ')))}
  ${select('unit',t('單位','Unit'),['cm','in'])}</div>
  <div class="pair">${size('width',t('房間寬','Room width'),350)}${size('depth',t('房間深','Room depth'),300)}</div>
  <div class="plan"><div id="floor"><button id="a"></button><button id="b"></button></div></div>
  <output aria-live="polite"></output>
  <button id="separate" class="primary" hidden></button>
  <details id="delivery"><summary>${t('搬得進去嗎？量門寬和樓梯轉角','Will it fit through doors and stairs?')}</summary>
    <small>${t('上圖只檢查平面位置。先量含包裝的長、寬、高，再量門框、電梯和扶手間最窄處。轉角還要量平台長寬與上方淨高。','The plan only checks floor space. Measure the packed length, width and height, then the narrowest gap at doors, lifts and handrails. Check landing length, width and headroom at each turn.')}</small></details>
  <small>${t('拖曳家具來移動。點一下選取，再按「旋轉 90°」。鍵盤可用方向鍵微調。','Drag to move. Tap a piece, then choose Turn 90°. Use arrow keys for fine adjustments.')}</small>
  <div class="row"><button id="chooseA"></button><button id="chooseB"></button><button id="turn">${t('旋轉 90°','Turn 90°')}</button></div>
  <div class="pair">${size('w', t('家具寬','Piece width'),210)}${size('h',t('家具深','Piece depth'),95)}</div>
  <details><summary>${t('調整離牆距離','Set wall offsets')}</summary><div class="pair">
    ${number('x',t('距左牆','From left'),70,0,2000,'any')}${number('y',t('距上牆','From top'),0,0,2000,'any')}</div></details>
  <div class="row" id="plan-actions"><button id="reset">${t('還原範例','Reset example')}</button>
    <button class="primary" id="export">${t('下載配置圖 PNG','Save plan (PNG)')}</button></div>
  <small id="save-status">${t('本分頁只暫存有效配置，關閉前可下載。','Valid layouts stay in this tab. Download your plan before closing it.')}</small>`;

let pieces, active, unit = 1, width, depth, summary;
const coords = ['w','h','x','y'];
const board = field('floor');
const blocks = [field('a'),field('b')];
const choices = [field('chooseA'),field('chooseB')];
const copy = copyResult(() => summary);
field('plan-actions').append(copy);
const exportPlan = field('export');
const display = cm => +(cm/unit).toFixed(3);
const length = cm => fmt(display(cm), 2) + '\u00a0' + field('unit').value;
function fill() {
  const p = pieces[active];
  for (const k of coords) field(k).value = display(p[k]);
  choices.forEach((b,i) => b.setAttribute('aria-pressed', i === active));
  blocks.forEach((b,i) => b.setAttribute('aria-pressed', i === active));
}
function bounds() {
  return [Math.max(width,...pieces.map(p => p.x+p.w)), Math.max(depth,...pieces.map(p => p.y+p.h))];
}
const separate = field('separate');
function suggestMove() {
  if (pieces.some(p => p.w > width || p.h > depth)) return;
  const inside = pieces.map(p => ({...p,x:Math.min(p.x,width-p.w),y:Math.min(p.y,depth-p.h)}));
  const distance = (p,i) => Math.abs(p.x-pieces[i].x) + Math.abs(p.y-pieces[i].y);
  let best, cost = Infinity;
  for (const [k,s,limit] of [['x','w',width],['y','h',depth]]) {
    if (inside[0][s]+inside[1][s] > limit) continue;
    for (const first of [active,1-active]) {
      const plan = inside.map(p => ({...p}));
      const a = plan[first], b = plan[1-first];
      if (first === active) {
        b[k] = Math.max(b[k],a[s]);
        a[k] = Math.min(a[k],b[k]-a[s]);
      } else {
        a[k] = Math.min(a[k],limit-a[s]-b[s]);
        b[k] = Math.max(b[k],a[k]+a[s]);
      }
      const movement = distance(plan[0],0)+distance(plan[1],1);
      if (movement < cost) { best=plan; cost=movement; }
    }
  }
  if (!best) return;
  const moved = best.map(distance);
  const i = moved[0] && moved[1] ? active : moved[0] ? 0 : 1;
  const p = best[i], dx = p.x-pieces[i].x, dy = p.y-pieces[i].y;
  const steps = [dx && (dx>0?'→ ':'← ')+length(Math.abs(dx)), dy && (dy>0?'↓ ':'↑ ')+length(Math.abs(dy))];
  const action = blocks[i].classList.contains('outside') ? t('移回室內','Move inside') : t('移開','Move apart');
  separate.textContent = moved[0] && moved[1] ? t('把兩件家具排回室內','Fit both pieces inside')
    : action + ' · ' + p.name + ' ' + steps.filter(Boolean).join(' · ');
  separate.onclick = () => {
    pieces = best;
    selectPiece(i);
    choices[i].focus({preventScroll:true});
  };
  separate.hidden = false;
}
function draw() {
  copy.disabled = exportPlan.disabled = true;
  separate.hidden = true;
  board.inert = !valid();
  if (board.inert) {
    $('output').textContent += t('。圖中保留上次有效配置。', '. Showing the last valid layout.');
    return;
  }
  const [extentX,extentY] = bounds();
  const scale = Math.min(1/extentX, 0.78/extentY);
  board.style.width = 100*width*scale + '%';
  board.style.aspectRatio = width + ' / ' + depth;
  board.parentElement.style.aspectRatio = 1 / (extentY*scale);
  const warnings = [];
  for (const [i,p] of pieces.entries()) {
    const b = blocks[i];
    b.style.width = 100*p.w/width + '%';
    b.style.height = 100*p.h/depth + '%';
    b.style.left = 100*p.x/width + '%';
    b.style.top = 100*p.y/depth + '%';
    b.setAttribute('aria-label', p.name + ', ' + length(p.w) + ' × ' + length(p.h));
    b.textContent = p.name;
    const overflow = p.x+p.w > width+1e-6 || p.y+p.h > depth+1e-6;
    b.classList.toggle('outside',overflow);
    if (overflow) warnings.push(p.name + t('超出房間',' extends outside'));
  }
  const [a,b] = pieces;
  const dx = Math.max(a.x-b.x-b.w,b.x-a.x-a.w);
  const dy = Math.max(a.y-b.y-b.h,b.y-a.y-a.h);
  const gap = Math.hypot(Math.max(0,dx),Math.max(0,dy));
  const overlap = dx < -1e-6 && dy < -1e-6;
  if (overlap) warnings.push(t('兩件家具重疊','The pieces overlap'));
  if (warnings.length) suggestMove();
  const p = pieces[active];
  const status = warnings.length ? warnings.join(' · ') : t('家具間最短距離 ', 'Closest gap · ') + length(gap);
  const space = n => n < -1e-6 ? t('超出 ', 'over by ') + length(-n) : t('剩 ', '') + length(Math.max(n,0));
  const walls = t('右側', 'Right ') + space(width-p.x-p.w) + t('，下方', ' · bottom ') + space(depth-p.y-p.h);
  $('output').innerHTML = `<strong class="${warnings.length ? 'warning' : ''}">${status}</strong><small>${p.name} · ${walls}</small>`;
  if (warnings.length && separate.hidden) {
    const hint = document.createElement('small');
    const horizontal = length(a.w+b.w)+' × '+length(Math.max(a.h,b.h));
    const vertical = length(Math.max(a.w,b.w))+' × '+length(a.h+b.h);
    hint.textContent = t(`目前方向放不下。並排至少需 ${horizontal}，前後排需 ${vertical}。可試轉向。`,
      `Try rotating a piece. At this angle you need ${horizontal} side by side or ${vertical} front to back.`);
    $('output').append(hint);
  }
  summary = [t('房間 ', 'Room ') + length(width) + ' × ' + length(depth),
    ...pieces.map(p => p.name+' '+length(p.w)+' × '+length(p.h)+t('，距左、上牆 ', ' · left/top ')+length(p.x)+' / '+length(p.y)),status].join('\n');
  copy.disabled = exportPlan.disabled = false;
}
exportPlan.onclick = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');
  const [extentX,extentY] = bounds();
  const scale = Math.min(864/extentX,548/extentY);
  const left = (960-extentX*scale)/2, top = 116+(548-extentY*scale)/2;
  const [title,...details] = summary.split('\n');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,960,1040);
  ctx.fillStyle = '#142d4b';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(title,48,68,864);
  ctx.strokeStyle = '#425975';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#f4f7fa';
  ctx.fillRect(left,top,width*scale,depth*scale);
  ctx.strokeRect(left,top,width*scale,depth*scale);
  for (const [i,p] of pieces.entries()) {
    const x=left+p.x*scale, y=top+p.y*scale, w=p.w*scale, h=p.h*scale;
    const color = i ? '#87430c' : '#185394';
    ctx.strokeStyle = blocks[i].classList.contains('outside') ? '#a42d19' : color;
    ctx.fillStyle = i ? '#f9ddbdd9' : '#cee3ffd9';
    ctx.fillRect(x,y,w,h);
    ctx.strokeRect(x,y,w,h);
    ctx.fillStyle = color;
    ctx.font = 'bold 28px sans-serif';
    if (Math.min(w,h)>38) ctx.fillText(String(i+1),x+w/2-8,y+h/2+10);
    ctx.fillText((i+1)+'   '+details[i],48,748+64*i,864);
  }
  ctx.fillStyle = $('output .warning') ? '#a42d19' : '#142d4b';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(details[2],48,916,864);
  ctx.fillStyle = '#425975';
  ctx.font = '24px sans-serif';
  ctx.fillText(document.querySelector('link[rel=canonical]').href+'#tool',48,992,864);
  canvas.toBlob(blob => {
    if (blob) download(blob,'image/png','room-plan.png');
    else field('save-status').textContent=t('無法匯出圖片，請複製配置。','Could not export the image. Copy the measurements instead.');
  });
};
function reset() {
  active = 0;
  pieces = sets[field('style').selectedIndex].map(([name,w,h,x,y],i) => {
    choices[i].textContent = name;
    return {name,w,h,x,y};
  });
  fill();
  draw();
}
function roomSize() {
  for (const id of ['width','depth',...coords]) {
    const el = field(id);
    el.min = (['x','y'].includes(id) ? 0 : display(1));
    el.max = display(2000);
    el.dataset.unit = field('unit').value;
    const label = el.labels[0];
    let hint = label.querySelector('small');
    if (!hint) label.insertBefore(hint = document.createElement('small'), el);
    hint.textContent = `${el.min}–${el.max} ${el.dataset.unit}`;
  }
  field('width').value = display(width);
  field('depth').value = display(depth);
}
function selectPiece(i) {
  active = i;
  fill();
  draw();
}
function move(i,x,y) {
  const p = pieces[i];
  p.x = Math.max(0,Math.min(width-p.w, Math.round(x/unit)*unit));
  p.y = Math.max(0,Math.min(depth-p.h, Math.round(y/unit)*unit));
  selectPiece(i);
}
blocks.forEach((b,i) => {
  let drag;
  choices[i].onclick = () => selectPiece(i);
  b.onclick = () => selectPiece(i);
  b.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    selectPiece(i);
    b.setPointerCapture(event.pointerId);
    const rect = board.getBoundingClientRect();
    drag = {id:event.pointerId, x:event.clientX,y:event.clientY, left:pieces[i].x, top:pieces[i].y,
      sx:width/rect.width, sy:depth/rect.height};
  };
  b.onpointermove = event => {
    if (event.pointerId !== drag?.id) return;
    move(i,drag.left+(event.clientX-drag.x)*drag.sx,drag.top+(event.clientY-drag.y)*drag.sy);
  };
  b.onlostpointercapture = () => drag = null;
  b.onkeydown = event => {
    const vector = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!vector) return;
    event.preventDefault();
    const step = unit*(event.shiftKey ? 10 : 1);
    move(i,pieces[i].x+vector[0]*step,pieces[i].y+vector[1]*step);
  };
});
field('turn').onclick = () => {
  const p = pieces[active];
  [p.w,p.h] = [p.h,p.w];
  p.x = Math.max(0,Math.min(width-p.w,p.x));
  p.y = Math.max(0,Math.min(depth-p.h,p.y));
  fill();
  draw();
};
root.oninput = ({target:el}) => {
  if (el.id === 'style') return reset();
  if (el.id === 'unit') {
    unit = el.selectedIndex ? 2.54 : 1;
    roomSize();
    fill();
  } else if (el.validity.valid) {
    const cm = Math.min(2000,num(el.id)*unit);
    if (el.id === 'width') width = cm;
    if (el.id === 'depth') depth = cm;
    if (coords.includes(el.id)) pieces[active][el.id] = cm;
  }
  draw();
};
field('reset').onclick = () => {
  width = 350;
  depth = 300;
  roomSize();
  reset();
};
const draft = 'room-plan-v1';
function save() {
  if (copy.disabled) return;
  try {
    sessionStorage.setItem(draft, JSON.stringify({width,depth,style:field('style').selectedIndex,unit,active,
      items:pieces.map(p => coords.map(k => p[k]))}));
  } catch { field('save-status').textContent=t('無法暫存，請在離開前下載配置圖。','Saving unavailable. Download your plan before leaving.'); }
}
function restore() {
  try {
    const v=JSON.parse(sessionStorage.getItem(draft));
    if (!v || ![1,2.54].includes(v.unit) || ![0,1].includes(v.active) || ![0,1,2].includes(v.style) ||
        ![v.width,v.depth].every(n=>Number.isFinite(n) && n>=1 && n<=2000) ||
        v.items.length!==2 || !v.items.every(row=>row.length===4 && row.every((n,i)=>Number.isFinite(n) && n>=(i<2?1:0) && n<=2000))) return false;
    width=v.width;
    depth=v.depth;
    unit=v.unit;
    field('unit').selectedIndex=unit===1?0:1;
    field('style').selectedIndex=v.style;
    roomSize();
    reset();
    pieces.forEach((p,i)=>coords.forEach((k,j)=>p[k]=v.items[i][j]));
    selectPiece(v.active);
    return true;
  } catch {return false;}
}
if(!restore()) field('reset').click();
save();
window.addEventListener('pagehide',save);
root.addEventListener('change',save);
root.addEventListener('click',save);
root.addEventListener('pointerup',save);
root.addEventListener('keyup',save);
