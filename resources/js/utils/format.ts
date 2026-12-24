import dayjs from 'dayjs';

import type { IDecision } from '@/interfaces';

export const formatDob = (date: string | Date) => {
  return dayjs(date).format('DD/MM/YYYY');
};

export const formatDate = (date: string | Date) => {
  return dayjs(date).format('DD/MM/YYYY');
};

export const formatVaccinationDate = (date: string | Date) => {
  return dayjs(date).format('DD-MM-YYYY');
};

export const formatCreatedDateTime = (date: string | Date) => {
  return dayjs(date).format('DD/MM/YYYY HH:mm');
};

export const getVoidText = ({ by, at, reason }: IDecision) =>
  `Voided by ${by} on ${formatCreatedDateTime(at)}. Reason: ${reason}`;

export const formatPrice = (price: number | string) =>
  `$${Number(price).toFixed(2)}`;

export const formatUnitCost = (cost: number) =>
  `$${cost.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
    useGrouping: false,
  })}`;

export const formatPhoneNumber = (phoneNumber?: string | null): string => {
  const value = phoneNumber?.trim() ?? '';
  const compact = value.replace(/[\s().-]/g, '');
  const match = compact.match(/^(0|\+855)([1-9]\d)(\d{3})(\d{3,4})$/);

  if (!match) return value;

  const [, prefix, areaCode, middle, end] = match;
  const displayPrefix = prefix === '0' ? '0' : '+855 ';

  return `${displayPrefix}${areaCode} ${middle} ${end}`;
};

export const getStockLabel = ({
  stock_quantity,
  unit,
}: {
  stock_quantity?: number;
  unit?: { name: string } | null;
}) => `${stock_quantity ?? 0} ${unit?.name ?? ''}`.trim();

export const getExpiryText = ({
  expiry_date,
  is_expired,
}: {
  expiry_date: string | null;
  is_expired: boolean;
}) => {
  if (!expiry_date) {
    return 'Unknown';
  }

  const date = formatDate(expiry_date);

  return is_expired ? `${date} (Expired)` : date;
};
