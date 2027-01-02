import {decimal} from './decimal.js';
import {copyButton, resultActions} from './copy.js';
export const root = document.querySelector('#tool .controls');
export const lang = document.documentElement.lang;
const messages = JSON.parse(root.parentElement.dataset.messages || '{}');
const translate = value => Array.isArray(value) ? value.map(translate) : typeof value === 'string' ? messages[value] ?? value : value;
export function t(zh, en, ...values) {
  const text = lang === 'zh-Hant' ? zh : lang === 'en' ? en : translate(en);
  return values.length ? text.replace(/\{(\d+)\}/g, (_, i) => values[i]) : text;
}
export const fmt = (n, digits = 2) => n.toLocaleString(lang, {maximumFractionDigits: digits});
export const $ = selector => root.querySelector(selector);
export const field = id => $('#' + id);
export function num(id) {
  const input = field(id);
  return input.inputMode === 'decimal' ? decimal(input) : input.valueAsNumber;
}
export const line = (title, value) => `<div class="readout"><span>${title}</span><b>${value}</b></div>`;
export const number = (id, title, value, min, max, step = 1) =>
  `<label>${title}<input type="${step === 1 ? 'number' : 'text'}" id="${id}" inputmode="${step === 1 ? 'numeric' : 'decimal'}" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`;
export const select = (id, title, options, index = 0) =>
  `<label>${title}<select id="${id}">${options.map((x,i) => `<option${i === index ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;

export function valid() {
  for (const input of root.querySelectorAll('input[inputmode="decimal"]')) {
    input.setCustomValidity(input.disabled || Number.isFinite(decimal(input)) ? '' : t('請檢查輸入值', 'Check the value'));
  }
  const invalid = [...root.querySelectorAll(':invalid')];
  for (const el of root.querySelectorAll('input, textarea')) el.setAttribute('aria-invalid', !el.validity.valid);
  if (invalid.length) {
    const el = invalid[0];
    const label = el.labels?.[0]?.firstChild?.textContent.trim();
    const range = el.min && el.max ? ` (${el.min}–${el.max}${el.dataset.unit ? ' ' + el.dataset.unit : ''})` : '';
    const error = el.validity.customError ? el.validationMessage :
      el.step === '1' ? t('請輸入範圍內的整數', 'Enter a whole number in range') : t('請檢查輸入值', 'Check the value');
    $('output').textContent = (label ? label + ' · ' : '') + error + range;
  }
  return !invalid.length;
}

const toolURL = document.querySelector('link[rel="canonical"]').href + '#tool';
const copied = t('已複製','Copied');
const heading = document.getElementById('tool-title');
const share = document.createElement('div');
share.className = 'tool-head';
heading.replaceWith(share);
share.append(heading);
copyButton(share, () => toolURL, t('只複製工具網址','Copy link only'), copied, root.parentElement,
  t('連結只會開啟工具，不含你的資料。','The link opens the tool without your data.'));

export function copyResult(getText, label = t('複製結果與連結','Copy result and link'), filename) {
  const report = () => getText() + '\n' + toolURL;
  const group = resultActions(root, report, label, copied, root.parentElement);
  if (filename) {
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'save-text';
    save.textContent = t('下載文字檔','Save as text');
    save.onclick = () => download(report(), 'text/plain;charset=utf-8', filename);
    group.querySelector('legend').after(save);
  }
  return group;
}

export function rememberFields(key, ids, update) {
  const fields = ids.map(field);
  const note = document.createElement('small');
  note.textContent = t('輸入只在裝置上處理，暫存在這個分頁。','Inputs are processed on your device and saved in this tab.');
  root.append(note);
  const unavailable = () => note.textContent = t('無法暫存，離開前請複製結果。','Saving unavailable. Copy your result before leaving.');
  try {
    const v = JSON.parse(sessionStorage.getItem(key));
    for (const el of fields) {
      const value = v?.[el.id];
      if (el.tagName === 'SELECT') {
        if (Number.isInteger(value) && el[value]) el.selectedIndex = value;
      } else if (typeof value === 'string' && value.length <= (el.maxLength > 0 ? el.maxLength : 60)) el.value = value;
    }
  } catch { unavailable(); }
  root.addEventListener('input', () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(fields.map(el => [el.id, el.selectedIndex ?? el.value]))));
    } catch { unavailable(); }
    update();
  });
  update();
}

export function download(content, type, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], {type}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
