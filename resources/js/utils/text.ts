import english from '@/utils/english.json';

type Values = Record<string, unknown>;

const flatten = (
  value: Record<string, unknown>,
  prefix = '',
): Record<string, string> => {
  const result: Record<string, string> = {};
  Object.entries(value).forEach(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === 'string') result[path] = child;
    else if (child && typeof child === 'object')
      Object.assign(result, flatten(child as Record<string, unknown>, path));
  });
  return result;
};

const strings = flatten(english as Record<string, unknown>);

export const text = (key: string, values?: Values): string => {
  let result = strings[key] ?? key;
  Object.entries(values ?? {}).forEach(([name, value]) => {
    result = result.split(`{{${name}}}`).join(String(value));
  });
  return result;
};
