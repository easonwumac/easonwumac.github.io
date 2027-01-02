import {root, t, $, field, num, number, select, valid, line, fmt, copyResult, rememberFields} from './common.js?v=2';

const tai = t('台', ' tai');
const points = n => fmt(n) + t('分', n === 1 ? ' point' : ' points');
const types = t(['放槍', '自摸'], ['Discard', 'Self-draw']);
const roles = t(['閒家胡、閒家放槍', '莊家胡牌', '莊家放槍'], ['Neither is dealer', 'Dealer wins', 'Dealer discards']);
const hand = t(['有吃碰或明槓', '門清'], ['Open hand', 'Concealed hand']);
const suits = t(['不加台', '混一色 +4', '清一色 +8', '字一色 +16'], ['No suit bonus', 'Half flush +4', 'Full flush +8', 'All honours +16']);
root.innerHTML = `<small>${t('先用範例試算，再換成這局的底、每台分數與台數。','Start with the example or enter your own base, points per tai and hand.')}</small>
  <div class="pair">${number('base', t('底', 'Base'), 100, 0, 100000)}
  ${number('rate', t('每台分數', 'Per tai'), 20, 1, 100000)}</div>
  <div class="pair">${select('win', t('胡牌方式', 'Win'), types, 1)}
  ${number('streak', t('連莊次數', 'Dealer repeats'), 2, 0, 100)}</div>
  ${select('role', t('莊家身分', 'Dealer'), roles, 2)}
  <input type="hidden" id="mode" value="manual">
  <div class="pair"><button id="manual" aria-pressed="true">${t('已知總台數', 'I know my tai')}</button>
  <button id="guided" aria-pressed="false">${t('依牌型加台', 'Add by pattern')}</button></div>
  <div id="total">${number('tai', t('胡牌台數（含自摸，不含莊家與連莊）', 'Hand tai including self-draw, before dealer bonus'), 3, 0, 1000)}</div>
  <div id="patterns" hidden><div class="pair">
    ${select('closed', t('門清', 'Hand'), hand, 1)}
    ${select('suit', t('花色', 'Suit'), suits)}
    ${select('sets', t('碰碰胡', 'All triplets'), t(['否', '是 +4'], ['No', 'Yes +4']))}
    ${number('extra', t('其他台數', 'Other tai'), 0, 0, 1000)}
  </div><small>${t('花牌、風牌與其他未列牌型填在「其他台數」。特殊牌型或不重複計台時，改用「已知總台數」。','Add flowers, winds and unlisted combinations under Other tai. Choose “I know my tai” for special hands or different house rules.')}</small></div>
  <output aria-live="polite"></output>`;
let guided = false;
const index = id => field(id).selectedIndex;
const copy = copyResult(() => `${field('role').value} · ${field('win').value}\n${summary}`);
let summary;

function calculate() {
  const self = index('win') === 1;
  const role = index('role');
  const involved = self || role !== 0;
  field('role')[0].hidden = self;
  field('role')[0].disabled = self;
  field('role')[2].textContent = self ? t('閒家自摸，莊家付分', 'Non-dealer wins') : roles[2];
  if (self && role === 0) field('role').selectedIndex = 2;
  field('streak').disabled = !involved;
  copy.disabled = true;
  if (!valid()) return;
  const closed = index('closed');
  const baseTai = self ? (closed ? 3 : 1) : closed;
  const handTai = guided ? baseTai + [0,4,8,16][index('suit')] + 4*index('sets') + num('extra') : num('tai');
  if (self && handTai === 0) {
    $('output').textContent = t('本表自摸至少 1 台，請把自摸算進去。', 'Include at least 1 tai for self-draw.');
    return;
  }
  const bonus = involved ? 1 + 2*num('streak') : 0;
  const pay = count => num('base') + num('rate')*count;
  const payments = self && role !== 1
    ? [[t('莊家', 'Dealer'), handTai + bonus, 1], [t('另兩家各付', 'Each of two others'), handTai, 2]]
    : [[self ? t('三家各付', 'Each of three') : role === 2 ? t('莊家放槍', 'Dealer pays') : t('閒家放槍', 'Non-dealer pays'), handTai + bonus, self ? 3 : 1]];
  const total = payments.reduce((sum,[,count,n]) => sum + n*pay(count),0);
  const title = t('合計收 ', 'Total received · ') + points(total);
  const equation = t('底 ', 'Base ') + fmt(num('base')) + t('，每台 ', ' + per tai ') + fmt(num('rate'));
  const detail = t('牌型 ', 'Hand ') + handTai + tai + (bonus ? t('，莊家另加 ', ' · dealer bonus +') + bonus + tai : '');
  const rows = payments.map(([name,count]) => [name + ' · ' + count + tai, points(pay(count))]);
  $('output').innerHTML = `<strong>${title}</strong><small>${detail}</small>${rows.map(r => line(...r)).join('')}`;
  summary = [equation, detail, ...rows.map(r => r.join('  ')), title].join('\n');
  copy.disabled = false;
}
function toggle(value) {
  guided = value;
  for (const [id, hide] of [['total', guided], ['patterns', !guided]]) {
    field(id).hidden = hide;
    for (const el of field(id).querySelectorAll('input,select')) el.disabled = hide;
  }
  field('manual').setAttribute('aria-pressed', !guided);
  field('guided').setAttribute('aria-pressed', guided);
  calculate();
}
for (const mode of ['manual','guided']) field(mode).onclick = () => {
  field('mode').value=mode;
  field('mode').dispatchEvent(new Event('input',{bubbles:true}));
};
rememberFields('mahjong-v1',['base','rate','win','streak','role','mode','tai','closed','suit','sets','extra'],
  () => toggle(field('mode').value==='guided'));
