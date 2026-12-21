/** Format Cambodian phone numbers for display, preserving unfamiliar formats. */
export const formatPhoneNumber = (phoneNumber?: string | null): string => {
  const value = phoneNumber?.trim() ?? '';
  const compact = value.replace(/[\s().-]/g, '');
  const match = compact.match(/^(0|\+855)([1-9]\d)(\d{3})(\d{3,4})$/);

  if (!match) return value;

  const [, prefix, areaCode, middle, end] = match;
  const displayPrefix = prefix === '0' ? '0' : '+855 ';

  return `${displayPrefix}${areaCode} ${middle} ${end}`;
};
