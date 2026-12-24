import type { IPurchaseLineFormData } from '@/interfaces';

const round = (value: number, decimals: number) =>
  Number(value.toFixed(decimals));

export const getQuantity = ({
  packs,
  units_per_pack,
}: IPurchaseLineFormData) =>
  packs === null || units_per_pack === null
    ? null
    : round(packs * units_per_pack, 2);

export const getUnitCost = ({
  cost_per_pack,
  units_per_pack,
}: IPurchaseLineFormData) =>
  cost_per_pack === null || !units_per_pack
    ? null
    : round(cost_per_pack / units_per_pack, 4);

export const getLineTotal = ({ packs, cost_per_pack }: IPurchaseLineFormData) =>
  packs === null || cost_per_pack === null
    ? null
    : round(packs * cost_per_pack, 2);

export const getPurchaseTotal = (lines: IPurchaseLineFormData[]) =>
  round(
    lines.reduce((total, line) => total + (getLineTotal(line) ?? 0), 0),
    2,
  );
