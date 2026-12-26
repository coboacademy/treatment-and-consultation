import { router } from '@inertiajs/react';
import { PlaylistAdd } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import type {
  IMedicineDispensingFormData,
  IMedicineOption,
  IPrescription,
} from '@/interfaces';
import { getStockLabel } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

import DispensingCartTable, { type CartItem } from './dispensing-cart-table';

type Props = {
  patientId: number;
  visitId: number;
  medicines: IMedicineOption[];
  prescription: IPrescription | null;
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

const MedicineDispensingForm = ({
  patientId,
  visitId,
  medicines,
  prescription,
}: Props) => {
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

  const handleAddPrescription = () => {
    if (!prescription || prescription.items.length === 0) {
      return;
    }

    let added = 0;
    let skipped = 0;

    const nextCart = cart.map((item) => ({ ...item }));

    prescription.items.forEach((prescriptionItem) => {
      const medicine = findMedicine(prescriptionItem.medicine?.id);
      const quantity = prescriptionItem.quantity;

      if (!medicine || !quantity || quantity <= 0) {
        skipped += 1;

        return;
      }

      const existing = nextCart.find(
        (item) => item.medicine_id === medicine.id,
      );
      if (quantity > (medicine.stock_quantity ?? 0)) {
        skipped += 1;

        return;
      }

      added += 1;

      if (existing) {
        existing.quantity = quantity;
        existing.unit_id =
          prescriptionItem.unit?.id ?? medicine.unit_id ?? null;
        existing.unit_name =
          prescriptionItem.unit?.name ?? medicine.unit?.name ?? null;

        return;
      }

      nextCart.push({
        medicine_id: medicine.id,
        name: medicine.name,
        unit_id: prescriptionItem.unit?.id ?? medicine.unit_id ?? null,
        unit_name: prescriptionItem.unit?.name ?? medicine.unit?.name ?? null,
        quantity,
      });
    });
    setCart(nextCart);

    if (added > 0 && skipped === 0) {
      toast('Prescription items added to cart.', { variant: 'success' });

      return;
    }

    if (added > 0) {
      toast(
        `${added} prescription item${added === 1 ? '' : 's'} added; ${skipped} skipped because stock is unavailable or quantity is missing.`,
        { variant: 'warning' },
      );

      return;
    }

    toast('No prescription items could be added. Check stock and quantities.', {
      variant: 'warning',
    });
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
        <Stack spacing={2.5}>
          <Box
            sx={{
              display: 'flex',
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h6">Add medicines</Typography>
              <Typography variant="body2" color="text.secondary">
                Search for a medicine or load the current prescription.
              </Typography>
            </Box>
            {prescription && (
              <Button
                type="button"
                variant="outlined"
                startIcon={<PlaylistAdd />}
                onClick={handleAddPrescription}
                disabled={prescription.items.length === 0}
              >
                Load prescription
              </Button>
            )}
          </Box>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, md: 6 }}>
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
              <Grid size={{ xs: 6, md: 2 }}>
                <Input
                  control={itemControl}
                  name="unit_name"
                  label="Unit"
                  slotProps={{ htmlInput: { readOnly: true } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 2 }}>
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
              <Grid size={{ xs: 12, md: 2 }}>
                <Button
                  type="button"
                  variant="contained"
                  onClick={handleAdd}
                  fullWidth
                >
                  Add medicine
                </Button>
              </Grid>
            </Grid>
          </Paper>

          <Divider />

          <Box>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 1.5,
              }}
            >
              <Box>
                <Typography variant="h6">Dispensing list</Typography>
                <Typography variant="body2" color="text.secondary">
                  Review quantities before confirming.
                </Typography>
              </Box>
              <Chip
                label={`${cart.length} ${cart.length === 1 ? 'item' : 'items'}`}
                size="small"
                color={cart.length > 0 ? 'primary' : 'default'}
                variant="outlined"
              />
            </Stack>
            <DispensingCartTable items={cart} onRemove={handleRemove} />
          </Box>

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
        </Stack>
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
