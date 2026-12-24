import type {
  IMedicineOption,
  IOption,
  IPrescription,
  IPrescriptionItemFormData,
} from '@/interfaces';

export const getDefaultPrescriptionItems = (
  prescription: IPrescription | null,
  medicines: IMedicineOption[],
  instructionOptions: IOption<number>[],
): IPrescriptionItemFormData[] =>
  prescription?.items.map((item) => {
    const medicine = medicines.find(({ id }) => id === item.medicine?.id);

    return {
      medicine: medicine ?? item.medicine ?? { id: 0, name: '' },
      quantity: item.quantity ?? 0,
      unit: item.unit ?? { id: 0, name: medicine?.unit?.name ?? '' },
      route_id: item.route?.id ?? null,
      morning: item.morning ?? null,
      afternoon: item.afternoon ?? null,
      evening: item.evening ?? null,
      night: item.night ?? null,
      numberOfDay: item.number_of_day ?? null,
      notes: item.notes,
      instruction:
        instructionOptions.find(
          (option) => option.value === item.medicine_instruction_id,
        ) ?? null,
    };
  }) ?? [];

export const toPrescriptionItemPayload = (item: IPrescriptionItemFormData) => ({
  medicine_id: item.medicine.id,
  route_id: item.route_id,
  unit_id: item.unit?.id ?? null,
  morning: item.morning ?? null,
  afternoon: item.afternoon ?? null,
  evening: item.evening ?? null,
  night: item.night ?? null,
  number_of_day:
    item.numberOfDay && item.numberOfDay > 0 ? item.numberOfDay : null,
  quantity: item.quantity ?? null,
  notes: item.notes ?? null,
  medicine_instruction_id: item.instruction?.value ?? null,
});
