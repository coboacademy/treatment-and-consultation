import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Add, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  FormHelperText,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useToast } from '@/components/ui/toast';
import type {
  IPurchaseFormData,
  IPurchaseLineFormData,
  IPurchaseMedicine,
  ISupplier,
} from '@/interfaces';
import { formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';
import { getPurchaseTotal } from './partials/line-amounts';
import PurchaseLine from './partials/purchase-line';

type Props = {
  suppliers: Pick<ISupplier, 'id' | 'name'>[];
  medicines: IPurchaseMedicine[];
  today: string;
};

const DEFAULT_LINE: IPurchaseLineFormData = {
  medicine_id: null,
  packs: null,
  units_per_pack: null,
  cost_per_pack: null,
  expiry_date: null,
  batch_number: '',
};

const getDefaultPurchaseValues = (today: string): IPurchaseFormData => ({
  supplier_id: null,
  received_date: today,
  invoice_number: '',
  notes: '',
  lines: [DEFAULT_LINE],
});

const PurchaseCreate = ({ suppliers, medicines, today }: Props) => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IPurchaseFormData>({
    defaultValues: getDefaultPurchaseValues(today),
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
    keyName: 'fieldId',
  });
  const lines = useWatch({ control, name: 'lines' });
  const linesErrorMessage = errors.lines?.root?.message ?? errors.lines?.message;

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('purchases.store'),
      { ...data, lines: data.lines.map((line) => ({ ...line })) },
      {
        preserveScroll: true,
        onStart: () => setIsProcessing(true),
        onError: (serverErrors) => {
          setServerErrors(serverErrors, data, setError);
          toast('Unable to save purchase', {
            variant: 'error',
            description: Object.values(serverErrors)[0],
          });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <>
      <Head title="Receive Purchase" />
      <Box component="form" onSubmit={onSubmit} noValidate sx={{ p: 3 }}>
        <Typography variant="h5" component="h1" sx={{ mb: 3 }}>
          Receive Purchase
        </Typography>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Autocomplete
              control={control}
              name="supplier_id"
              label="Supplier"
              options={suppliers.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              rules={{ required: 'Please select supplier' }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <DateInput
              control={control}
              name="received_date"
              label="Received Date"
              valueFormat="YYYY-MM-DD"
              maxDate={dayjs(today)}
              rules={{
                required: 'This field is required',
                validate: (value) =>
                  String(value) <= today ||
                  'The received date cannot be in the future',
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Input
              control={control}
              name="invoice_number"
              label="Supplier Invoice Number"
              placeholder="Enter invoice number"
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="notes"
              label="Notes"
              minRows={1}
              placeholder="Enter notes"
            />
          </Grid>
        </Grid>

        <Typography variant="h6" component="h2" sx={{ my: 3 }}>
          Medicines
        </Typography>
        <Stack spacing={2}>
          {fields.map((field, lineIndex) => (
            <PurchaseLine
              key={field.fieldId}
              control={control}
              lineIndex={lineIndex}
              medicines={medicines}
              onRemove={
                fields.length > 1 ? () => remove(lineIndex) : undefined
              }
            />
          ))}
          {linesErrorMessage && (
            <FormHelperText error>{linesErrorMessage}</FormHelperText>
          )}
          <Button
            type="button"
            variant="outlined"
            startIcon={<Add sx={{ fontSize: 16 }} />}
            onClick={() => append(DEFAULT_LINE)}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add Medicine
          </Button>
        </Stack>

        <Stack
          direction="row"
          sx={{
            mt: 3,
            pt: 2,
            borderTop: 1,
            borderColor: 'divider',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Typography variant="h6" component="p">
            {`Total: ${formatPrice(getPurchaseTotal(lines))}`}
          </Typography>
          <Stack direction="row" sx={{ gap: 1 }}>
            <Button
              component={Link as React.ElementType}
              href={route('purchases.index')}
              variant="outlined"
              color="secondary"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isProcessing}
              variant="contained"
              startIcon={<Save sx={{ fontSize: 16 }} />}
            >
              Save
            </Button>
          </Stack>
        </Stack>
      </Box>
    </>
  );
};

export default PurchaseCreate;
