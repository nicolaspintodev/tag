export const formatCurrency = (value, options = {}) => {
  const { showSymbol = true } = options;
  if (!value && value !== 0) return showSymbol ? '$ 0,00' : '0,00';
  
  const formatted = new Intl.NumberFormat('es-AR', { 
    style: 'currency', 
    currency: 'ARS', 
    minimumFractionDigits: 2,
    maximumFractionDigits: 2 
  }).format(value);
  
  return showSymbol ? formatted : formatted.replace('$ ', '');
};

export const formatNumber = (value, decimals = 2) => {
  if (!value && value !== 0) return '0,00';
  return new Intl.NumberFormat('es-AR', { 
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals 
  }).format(value);
};

export const formatCurrencyCompact = (value) => {
  if (!value && value !== 0) return '$ 0,00';
  return new Intl.NumberFormat('es-AR', { 
    style: 'currency', 
    currency: 'ARS', 
    notation: 'compact',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1 
  }).format(value);
};

export const parseCurrency = (str) => {
  return parseFloat(String(str).replace(/[^\d,-]/g, '').replace(',', '.')) || 0;
};