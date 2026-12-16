import { useEffect, useRef } from 'react';
import Input from './Input';

export default function QuickNumberSearchInput({
  id,
  ariaControls,
  ariaLabel,
  placeholder,
  value = '',
  disabled = false,
  onChange,
  onCommit,
}) {
  const timerRef = useRef(null);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const flush = (nextValue) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onChange(nextValue);
  };

  const handleChange = (event) => {
    const nextValue = event.target.value;
    valueRef.current = nextValue;
    onChange(nextValue);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onChange(valueRef.current);
    }, 200);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      const current = valueRef.current ?? '';
      flush(current);
      onCommit(current);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      valueRef.current = '';
      onChange('');
    }
  };

  const handleBlur = () => {
    const current = valueRef.current ?? '';
    if (String(current).trim() === '') return;
    flush(current);
    onCommit(current);
  };

  return (
    <Input
      id={id}
      type="text"
      inputMode="numeric"
      className="quick-search-input"
      placeholder={placeholder}
      aria-label={ariaLabel}
      aria-controls={ariaControls}
      value={value}
      disabled={disabled}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    />
  );
}
