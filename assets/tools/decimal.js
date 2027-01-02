// Some number inputs silently discard a decimal comma. Read the typed string instead.
export function decimal(input) {
  const raw = input.value.normalize('NFKC').trim().replace(',', '.');
  const n = Number(raw);
  if (!/^(?:\d+|\d*\.\d+)$/.test(raw) || !Number.isFinite(n)) return NaN;
  if (input.step === '0.01' && /\.\d{3}/.test(raw)) return NaN;
  if (n < Number(input.min) || (input.max && n > Number(input.max))) return NaN;
  return n;
}
