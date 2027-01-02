import {root,t,$,field,num,number,select,line,fmt,copyResult,rememberFields} from './common.js';

root.innerHTML = `<small>${t('適用每列、每行片數相同的長方形拼圖。數最上排和最左排，角片兩邊都要算。','For a rectangular grid with the same number of pieces in every row. Count the top row and the left column, including the corners in each count.')}</small>
  <div class="pair">${number('cols',t('橫向片數','Pieces across'),40,2,1000)}
  ${number('rows',t('直向片數','Pieces down'),25,2,1000)}</div>
  <details id="by-count"><summary>${t('只知道總片數？查看可能的排列','Only know the total? Find possible grids')}</summary>
   ${number('pieces',t('實際總片數','Actual piece count'),1000,4,1000000)}
   <div id="options" class="row"></div><small>${t('盒面片數可能是約數。點選排列試算，仍要核對實際行列。','Box counts may be rounded. Pick a grid to try it, then verify the rows and columns.')}</small>
  </details>
  <div class="jigsaw" aria-hidden="true"><div></div></div>
  <output aria-live="polite"></output>
  <details id="dims"><summary>${t('用完成尺寸估算每片大小','Estimate piece size from finished dimensions')}</summary>
    ${select('unit',t('單位','Units'),['cm','in'])}
    <div class="pair">${number('wide',t('完成寬度','Full width'),70,0.01,10000,'any')}
    ${number('high',t('完成高度','Full height'),50,0.01,10000,'any')}</div>
    <small id="size"></small>
  </details>`;
const copy = copyResult(() => `${num('cols')} × ${num('rows')}\n${$('output').innerText}${field('dims').open ? '\n'+field('size').textContent : ''}`);
function grids() {
  const options = field('options');
  options.replaceChildren();
  if (!field('pieces').validity.valid) {
    options.textContent = t('請填 4 到 1,000,000 的整數。','Enter a whole number from 4 to 1,000,000.');
    return;
  }
  const n = num('pieces');
  for (let r=Math.floor(Math.sqrt(n));r>=2;r--) {
    if (n%r || n/r>1000) continue;
    const button = document.createElement('button');
    button.textContent = n/r+' × '+r;
    button.onclick = () => {
      field('cols').value=n/r;
      field('rows').value=r;
      field('by-count').open=false;
      field('by-count').querySelector('summary').focus({preventScroll:true});
      field('cols').dispatchEvent(new Event('input',{bubbles:true}));
    };
    options.append(button);
  }
  if (!options.children.length) options.textContent = t('找不到每邊 2 到 1,000 片的整數排列。','No matching grid with 2–1,000 pieces on each side.');
}
function draw() {
  const c=num('cols'), r=num('rows');
  const board=$('.jigsaw');
  const ok = field('cols').validity.valid && field('rows').validity.valid;
  const match = ok && field('pieces').validity.valid && num('pieces')===r*c;
  const dims = field('wide').validity.valid && field('high').validity.valid;
  copy.disabled = !match || (field('dims').open && !dims);
  board.hidden = !match;
  field('size').textContent = '';
  if (!ok) {
    $('output').textContent = t('兩邊都請填 2 到 1,000 的整數。','Enter whole numbers from 2 to 1,000.');
    return;
  }
  if (!match) {
    const n = field('pieces').validity.valid ? fmt(num('pieces')) : '';
    $('output').textContent = !n ? t('請檢查總片數。','Check the total piece count.')
      : field('options').children.length
        ? t(`請先選擇 ${n} 片的排列，再計算邊框。`, `Choose a grid for ${n} pieces to calculate the border.`)
        : t(`${n} 片無符合的排列，請直接數橫向和直向片數。`, `No grid for ${n} pieces. Count the pieces across and down instead.`);
    return;
  }
  const inside = (c-2)*(r-2);
  const edges = c*r-inside;
  $('output').innerHTML = `<strong>${t(`邊框共 ${fmt(edges)} 片`,`${fmt(edges)} border pieces`)}</strong>
    <small>${t(`含 4 角，另有 ${fmt(edges-4)} 片直邊`,`4 corners and ${fmt(edges-4)} other edges`)}</small>
    ${line(t('內部','Interior'),fmt(inside))}${line(t('全部','Total'),fmt(r*c))}`;
  board.style.setProperty('--c',c);
  board.style.setProperty('--r',r);
  board.style.width = Math.min(100,55*c/r)+'%';
  board.classList.toggle('dense',Math.max(c,r)>65);
  field('size').textContent = dims
    ? t('平均每格約 ','Average cell ≈ ')+fmt(num('wide')/c)+' × '+fmt(num('high')/r)+' '+field('unit').value+
      t('，不含凸耳。',' excluding tabs.')
    : t('請輸入有效的完成尺寸。','Enter valid dimensions.');
}
let lastUnit;
root.addEventListener('input', ({target}) => {
  if ((target.id==='cols' || target.id==='rows') && field('cols').validity.valid && field('rows').validity.valid) {
    field('pieces').value=num('cols')*num('rows');
  }
  if (target.id==='unit' && lastUnit!==target.selectedIndex) {
    lastUnit=target.selectedIndex;
    for (const k of ['wide','high']) {
      if (Number.isFinite(num(k))) field(k).value = +(num(k)*(lastUnit?1/2.54:2.54)).toFixed(6);
    }
  }
});
rememberFields('puzzle-v1',['cols','rows','pieces','wide','high','unit'],()=>{grids(); draw();});
lastUnit=field('unit').selectedIndex;
field('by-count').open = num('pieces') !== num('cols')*num('rows');
field('dims').ontoggle=draw;
