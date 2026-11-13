import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import Input from '@/components/form/input';
import Textarea from '@/components/form/textarea';
import Autocomplete from '@/components/form/autocomplete';
import { useToast } from '@/components/toast';
import { IMedicineDispensingItem } from '@/interfaces/IMedicineDispensing';

type Medicine = {
  id: number;
  name: string;
  unit_id?: number | null;
  unit?: { id: number; name: string } | null;
};

type FormData = {
  visit_id: number | null;
  notes: string;
};

type ItemFormData = {
  medicine_id: number | null;
  quantity: number | null;
};

type CartItem = IMedicineDispensingItem & {
  name: string;
  unit_name: string | null;
};

type Props = {
  patientId: number;
  defaultVisitId?: number | null;
  medicines: Medicine[];
  onClose: () => void;
};

const MedicineDispensingForm = ({
  patientId,
  defaultVisitId,
  medicines,
  onClose,
}: Props) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const { toast } = useToast();
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm<FormData>({
    defaultValues: {
      visit_id: defaultVisitId ?? null,
      notes: '',
    },
  });
  const {
    control: itemControl,
    handleSubmit: handleAddItem,
    reset: resetItemForm,
    watch: watchItem,
  } = useForm<ItemFormData>({
    defaultValues: {
      medicine_id: null,
      quantity: null,
    },
  });

  const selectedMedicineId = watchItem('medicine_id');
  const selectedMedicine = medicines.find(
    (medicine) => medicine.id === selectedMedicineId,
  );

  const handleAdd = handleAddItem((data) => {
    const medicine = medicines.find((item) => item.id === data.medicine_id);

    if (!medicine || !data.quantity) {
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.medicine_id === medicine.id);

      if (existing) {
        return current.map((item) =>
          item.medicine_id === medicine.id
            ? { ...item, quantity: item.quantity + data.quantity! }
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
          quantity: data.quantity!,
        },
      ];
    });

    toast(t('patients.dispensing.addedToCart', { name: medicine.name }), {
      variant: 'success',
    });
    resetItemForm({ medicine_id: null, quantity: null });
  });

  const handleRemove = (medicineId: number) => {
    setCart((current) =>
      current.filter((item) => item.medicine_id !== medicineId),
    );
  };

  const onSubmit = handleSubmit((data) => {
    if (cart.length === 0) {
      toast(t('patients.dispensing.cartEmptyError'), { variant: 'error' });
      return;
    }

    setIsProcessing(true);

    router.post(
      `/patients/${patientId}/dispensings`,
      {
        visit_id: data.visit_id,
        notes: data.notes,
        items: cart.map(({ medicine_id, unit_id, quantity }) => ({
          medicine_id,
          unit_id,
          quantity,
        })),
      },
      {
        onSuccess: () => onClose(),
        onError: (errors: Record<string, string>) => {
          const message =
            Object.values(errors).join(', ') ||
            t('patients.dispensing.saveError');
          toast(message, { variant: 'error' });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Grid container spacing={2}>
          <Grid size={{ md: 4 }}>
            <Autocomplete
              control={itemControl}
              name="medicine_id"
              label={t('patients.dispensing.medicineLabel')}
              placeholder={t('patients.dispensing.medicinePlaceholder')}
              options={medicines.map((medicine) => ({
                label: medicine.name,
                value: medicine.id,
              }))}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 2 }}>
            <TextField
              fullWidth
              size="small"
              variant="standard"
              label={t('patients.dispensing.unitLabel')}
              value={selectedMedicine?.unit?.name ?? ''}
              slotProps={{ htmlInput: { readOnly: true } }}
            />
          </Grid>
          <Grid size={{ md: 2 }}>
            <Input
              control={itemControl}
              name="quantity"
              label={t('patients.dispensing.quantityLabel')}
              type="number"
              placeholder={t('patients.dispensing.quantityPlaceholder')}
              slotProps={{ htmlInput: { min: 0.01, step: '0.01' } }}
              rules={{
                required: t('common.required'),
                min: {
                  value: 0.01,
                  message: t('patients.shared.form.min', { min: 0.01 }),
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
              {t('patients.dispensing.addToCart')}
            </Button>
          </Grid>
        </Grid>

        <TableContainer component={Paper} variant="outlined" sx={{ mt: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('patients.dispensing.colMedicine')}</TableCell>
                <TableCell>{t('patients.dispensing.quantityLabel')}</TableCell>
                <TableCell>{t('patients.dispensing.unitLabel')}</TableCell>
                <TableCell align="right">
                  {t('patients.dispensing.colActions')}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cart.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Typography
                      variant="body2"
                      sx={{ color: 'text.secondary', py: 1 }}
                    >
                      {t('patients.dispensing.cartEmpty')}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                cart.map((item) => (
                  <TableRow key={item.medicine_id}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.unit_name ?? '—'}</TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={t('patients.dispensing.removeFromCart')}
                        onClick={() => handleRemove(item.medicine_id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 2 }}>
          <Textarea
            control={control}
            name="notes"
            label={t('common.note')}
            placeholder={t('patients.dispensing.notesPlaceholder')}
            rules={{
              maxLength: {
                value: 1000,
                message: t('patients.dispensing.notesMaxLength'),
              },
            }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isProcessing || cart.length === 0}
        >
          {t('patients.dispensing.dispenseButton', { count: cart.length })}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default MedicineDispensingForm;
