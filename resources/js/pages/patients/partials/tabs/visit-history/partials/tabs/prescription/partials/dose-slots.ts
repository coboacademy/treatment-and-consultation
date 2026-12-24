export const DOSE_SLOTS = [
  { name: 'morning', label: 'Morning' },
  { name: 'afternoon', label: 'Afternoon' },
  { name: 'evening', label: 'Evening' },
  { name: 'night', label: 'Night' },
] as const;

export type DoseSlots = Record<
  (typeof DOSE_SLOTS)[number]['name'],
  number | null
>;
