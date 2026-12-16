import { useState } from 'react';
import Input from './Input';
import { formatCurrency } from '../../lib/currency';

const toEditable = (value) => {
  if (value === '' || value === null || value === undefined) return '';
  const num = Number(String(value).replace(',', '.'));
  if (Number.isNaN(num)) return String(value);
  // keep up to 2 decimals, use comma for AR editing
  const fixed = Math.round(num * 100) / 100;
  const parts = String(fixed).split('.');
  const intPart = parts[0] ?? '0';
  const decPart = parts[1];
  return decPart !== undefined ? `${intPart},${decPart.slice(0, 2)}` : intPart;
};

const normalize = (raw) => {
  const cleaned = String(raw ?? '').replace(/[^\d,.-]/g, '');
  // allow only one decimal separator
  let sepSeen = false;
  let signSeen = false;
  let out = '';
  for (const ch of cleaned) {
    if (ch === '-' && !signSeen && out.length === 0) {
      signSeen = true;
      out += ch;
      continue;
    }
    if ((ch === ',' || ch === '.') && !sepSeen) {
      sepSeen = true;
      out += ',';
      continue;
    }
    if (/\d/.test(ch)) out += ch;
  }
  return out;
};

const toNumberString = (display) => {
  const s = String(display ?? '').trim();
  if (!s || s === '-' || s === ',') return '';
  // limit to 2 decimals
  const [intPart, decPart = ''] = s.replace('.', ',').split(',');
  const normalizedInt = intPart === '' || intPart === '-' ? `${intPart}0` : intPart;
  const trimmedDec = decPart.slice(0, 2);
  return trimmedDec.length > 0 ? `${normalizedInt}.${trimmedDec}` : normalizedInt;
};

export default function CurrencyInput({
  value,
  onValueChange,
  className = '',
  placeholder = '0,00',
  disabled = false,
  showSymbol = true,
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const displayValue = focused
    ? draft
    : (value !== '' && value !== null && value !== undefined
      ? formatCurrency(Number(String(value).replace(',', '.')), { showSymbol })
      : '');

  return (
    <Input
      type="text"
      inputMode="decimal"
      value={displayValue}
      disabled={disabled}
      placeholder={placeholder}
      className={className}
      onFocus={() => {
        setDraft(toEditable(value));
        setFocused(true);
      }}
      onChange={(event) => {
        const next = normalize(event.target.value);
        setDraft(next);
        onValueChange(toNumberString(next));
      }}
      onBlur={() => {
        const normalized = toNumberString(draft);
        onValueChange(normalized);
        setFocused(false);
      }}
    />
  );
}
