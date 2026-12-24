import { router } from '@inertiajs/react';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import type { IMedicineDispensingFormData, IMedicineOption } from '@/interfaces';
import { getStockLabel } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

import DispensingCartTable, { type CartItem } from './dispensing-cart-table';

type Props = {
  patientId: number;
  visitId: number;
  medicines: IMedicineOption[];
};

type DispensingItemFormData = {
  medicine_id: number | null;
  unit_name: string;
  quantity: number | null;
};

const EMPTY_ITEM: DispensingItemFormData = {
  medicine_id: null,
  unit_name: '',
  quantity: null,
};

const MedicineDispensingForm = ({ patientId, visitId, medicines }: Props) => {
  const { closeModal } = useModal();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Pick<IMedicineDispensingFormData, 'notes'>>({
    defaultValues: { notes: '' },
  });
  const {
    control: itemControl,
    handleSubmit: handleItemSubmit,
    reset: resetItemForm,
    setError: setItemError,
    setValue: setItemValue,
  } = useForm<DispensingItemFormData>({ defaultValues: EMPTY_ITEM });

  const findMedicine = (medicineId?: number | null) =>
    medicines.find(({ id }) => id === medicineId);

  const handleAdd = handleItemSubmit(({ medicine_id, quantity }) => {
    const medicine = findMedicine(medicine_id);

    if (!medicine || !quantity) {
      return;
    }

    const quantityInCart =
      cart.find((item) => item.medicine_id === medicine.id)?.quantity ?? 0;
    const totalQuantity = Number(
      (quantityInCart + Number(quantity)).toFixed(6),
    );

    if (totalQuantity > (medicine.stock_quantity ?? 0)) {
      setItemError('quantity', {
        message: `Only ${getStockLabel(medicine)} in stock`,
      });

      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.medicine_id === medicine.id);

      if (existing) {
        return current.map((item) =>
          item.medicine_id === medicine.id
            ? { ...item, quantity: totalQuantity }
            : item,
        );
      }

      return [
        ...current,
        {
          medicine_id: medicine.id,
          name: medicine.name,
          unit_id: medicine.unit_id ?? null,
          unit_name: medicine.unit?.name ?? null,
          quantity: totalQuantity,
        },
      ];
    });
    toast(`${medicine.name} added to cart.`, { variant: 'success' });
    resetItemForm(EMPTY_ITEM);
  });

  const handleRemove = (medicineId: number) => {
    setCart((current) =>
      current.filter((item) => item.medicine_id !== medicineId),
    );
  };

  const onSubmit = handleSubmit((data) => {
    if (cart.length === 0) {
      toast('Add at least one medicine before dispensing.', {
        variant: 'error',
      });

      return;
    }

    router.post(
      route('patients.dispensings.store', patientId),
      {
        visit_id: visitId,
        notes: data.notes,
        items: cart.map(({ medicine_id, unit_id, quantity }) => ({
          medicine_id,
          unit_id,
          quantity,
        })),
      },
      {
        onStart: () => setIsProcessing(true),
        onSuccess: () => closeModal(),
        onError: (errors: Record<string, string>) =>
          setServerErrors(errors, data, setError),
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={{ md: 4 }}>
            <Autocomplete
              control={itemControl}
              name="medicine_id"
              label="Medicine"
              placeholder="Search medicine"
              options={medicines.map((medicine) => ({
                label: `${medicine.name}: ${getStockLabel(medicine)} in stock`,
                value: medicine.id,
              }))}
              onChange={(option) =>
                setItemValue(
                  'unit_name',
                  findMedicine(option?.value)?.unit?.name ?? '',
                )
              }
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 2 }}>
            <Input
              control={itemControl}
              name="unit_name"
              label="Unit"
              slotProps={{ htmlInput: { readOnly: true } }}
            />
          </Grid>
          <Grid size={{ md: 2 }}>
            <NumberInput
              control={itemControl}
              name="quantity"
              label="Quantity"
              placeholder="e.g. 10"
              slotProps={{ htmlInput: { min: 0.01, step: '0.01' } }}
              rules={{
                required: 'This field is required',
                min: {
                  value: 0.01,
                  message: 'Min 0.01',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
            <Button
              type="button"
              variant="outlined"
              onClick={handleAdd}
              fullWidth
              sx={{ mt: { md: 2 } }}
            >
              Add to Cart
            </Button>
          </Grid>
        </Grid>

        <DispensingCartTable items={cart} onRemove={handleRemove} />

        <Box sx={{ mt: 2 }}>
          <Textarea
            control={control}
            name="notes"
            label="Note"
            placeholder="Enter any additional notes"
            rules={{
              maxLength: {
                value: 1000,
                message: 'Note must not exceed 1000 characters',
              },
            }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          onClick={() => closeModal()}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isProcessing || cart.length === 0}
        >
          {`Dispense (${cart.length})`}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MedicineDispensingForm;
