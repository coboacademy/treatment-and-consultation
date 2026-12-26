import { router } from '@inertiajs/react';
import { AddShoppingCart, PlaylistAdd } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useId, useState } from 'react';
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
  quantity: 1,
};

const MedicineDispensingForm = ({
  patientId,
  visitId,
  medicines,
  prescription,
}: Props) => {
  const { closeModal } = useModal();
  const { toast } = useToast();
  const dispensingFormId = useId();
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

  const hasPrescription = Boolean(prescription?.items.length);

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

  const handleQuantityChange = (medicineId: number, quantity: number) => {
    const medicine = findMedicine(medicineId);

    if (
      !medicine ||
      quantity <= 0 ||
      quantity > (medicine.stock_quantity ?? 0)
    ) {
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.medicine_id === medicineId ? { ...item, quantity } : item,
      ),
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
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Stack spacing={3}>
          <Stack component="section" spacing={1.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box>
                <Typography
                  variant="h6"
                  component="h3"
                  sx={{ fontWeight: 600 }}
                >
                  Add medicines
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.5, color: 'text.secondary' }}
                >
                  {hasPrescription
                    ? 'Search for a medicine or load the current prescription.'
                    : 'Search for a medicine to add to the dispensing list.'}
                </Typography>
              </Box>
              {prescription && (
                <Button
                  type="button"
                  variant="outlined"
                  startIcon={<PlaylistAdd fontSize="small" />}
                  onClick={handleAddPrescription}
                  disabled={isProcessing || !hasPrescription}
                >
                  Load prescription
                </Button>
              )}
            </Stack>
            <Paper
              component="form"
              onSubmit={handleAdd}
              noValidate
              variant="outlined"
              sx={{ p: 2, bgcolor: 'action.hover' }}
            >
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, md: 6 }} sx={{ position: 'relative' }}>
                  <Autocomplete
                    control={itemControl}
                    name="medicine_id"
                    label="Medicine"
                    placeholder="Search medicine"
                    disabled={isProcessing}
                    options={medicines.map((medicine) => ({
                      label: medicine.name,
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
                    slotProps={{
                      input: {
                        readOnly: true,
                        sx: { bgcolor: 'action.selected' },
                      },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <NumberInput
                    control={itemControl}
                    name="quantity"
                    label="Quantity"
                    disabled={isProcessing}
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
                <Grid size={{ xs: 12, md: 2 }} sx={{ mt: { md: 3.125 } }}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<AddShoppingCart fontSize="small" />}
                    disabled={isProcessing}
                    fullWidth
                  >
                    Add
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          </Stack>

          <Stack component="section" spacing={1.5}>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
              }}
            >
              <Box>
                <Typography
                  id={`${dispensingFormId}-list`}
                  variant="h6"
                  component="h3"
                  sx={{ fontWeight: 600 }}
                >
                  Dispensing list
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.5, color: 'text.secondary' }}
                >
                  Review quantities before confirming.
                </Typography>
              </Box>
              <Box
                component="span"
                aria-live="polite"
                sx={{
                  bgcolor: 'secondary.main',
                  color: 'secondary.contrastText',
                  borderRadius: 4,
                  px: 1.25,
                  py: 0.375,
                  typography: 'caption',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                {`${cart.length} ${cart.length === 1 ? 'item' : 'items'}`}
              </Box>
            </Stack>
            <DispensingCartTable
              labelledBy={`${dispensingFormId}-list`}
              items={cart}
              isProcessing={isProcessing}
              getStockQuantity={(medicineId) =>
                findMedicine(medicineId)?.stock_quantity ?? 0
              }
              onQuantityChange={handleQuantityChange}
              onRemove={handleRemove}
            />
          </Stack>

          <Box
            component="form"
            id={dispensingFormId}
            onSubmit={onSubmit}
            noValidate
          >
            <Textarea
              control={control}
              name="notes"
              label="Note"
              placeholder="Enter any additional notes"
              disabled={isProcessing}
              rules={{
                maxLength: {
                  value: 1000,
                  message: 'Note must not exceed 1000 characters',
                },
              }}
            />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{ bgcolor: 'action.hover', px: { xs: 2, sm: 3 }, py: 2 }}
      >
        <Button
          type="button"
          variant="contained"
          color="secondary"
          onClick={() => closeModal()}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form={dispensingFormId}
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
