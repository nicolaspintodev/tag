const norm = (value) => String(value ?? '').trim().toLowerCase();

const digitsOnly = (value) => String(value ?? '').replace(/\D/g, '');

const valuesForOption = (option, fieldId) => {
  if (fieldId === 'cliente_id') {
    return [option?.cuit, option?.numero, option?.value, option?.id];
  }
  return [option?.numero, option?.value, option?.id];
};

const optionMatchesQuery = (option, query, fieldId) => {
  const q = norm(query);
  if (!q) return true;
  return valuesForOption(option, fieldId).some((value) => norm(value).includes(q));
};

const optionMatchesExact = (option, query, fieldId) => {
  const q = norm(query);
  if (!q) return false;
  const values = valuesForOption(option, fieldId).map(norm).filter(Boolean);
  if (values.includes(q)) return true;

  const qDigits = digitsOnly(q);
  if (!qDigits) return false;
  return values.some((value) => {
    const valueDigits = digitsOnly(value);
    return valueDigits !== '' && valueDigits === qDigits;
  });
};

export const QUICK_SEARCH_FIELDS = {
  chofer_id: { placeholder: 'Nº Chofer', ariaLabel: 'Búsqueda rápida por número de chofer' },
  tractora_id: { placeholder: 'Nº Tractora', ariaLabel: 'Búsqueda rápida por número de tractora' },
  acoplado_id: { placeholder: 'Nº Acoplado', ariaLabel: 'Búsqueda rápida por número de acoplado' },
  cliente_id: { placeholder: 'CUIT/ID Cliente', ariaLabel: 'Búsqueda rápida por CUIT o ID de cliente' },
};

export const isQuickSearchField = (fieldId) => Boolean(QUICK_SEARCH_FIELDS[fieldId]);

export const filterQuickSearchOptions = (options = [], query = '', fieldId) => {
  const q = String(query ?? '').trim();
  if (!q) return options;
  return options.filter((option) => (
    option?.value === '' || option?.value === null || option?.value === undefined
      ? true
      : optionMatchesQuery(option, q, fieldId)
  ));
};

export const findExactQuickSearchMatch = (options = [], query = '', fieldId) => {
  const q = String(query ?? '').trim();
  if (!q) return null;
  const matches = options.filter((option) => optionMatchesExact(option, q, fieldId));
  return matches.length === 1 ? matches[0] : null;
};
