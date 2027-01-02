import {decimal} from './tools/decimal.js';

const tool = document.querySelector('.area-tool');
const [first, second] = tool.querySelectorAll('input, select');
const result = tool.querySelector('output');
const format = new Intl.NumberFormat(document.documentElement.lang, { maximumSignificantDigits: 7 });
const units = [tool.dataset.ping, 'm²', 'ft²'];
const perMeter = [0.3025, 1, 1 / (0.3048 ** 2)];

function calculateArea() {
  const index = second.selectedIndex;
  const area = index === undefined
    ? decimal(first) * decimal(second)
    : decimal(first) / perMeter[index];
  const values = perMeter.map(factor => area * factor);
  result.value = values.every(Number.isFinite)
    ? values.map((value, i) => i === index ? '' : format.format(value) + ' ' + units[i]).filter(Boolean).join(' ≈ ')
    : '—';
}

tool.addEventListener('input', calculateArea);
calculateArea();
tool.hidden = false;
