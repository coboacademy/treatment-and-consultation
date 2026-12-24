import { Delete } from '@mui/icons-material';
import {
  Alert,
  Box,
  Card,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  Typography,
} from '@mui/material';
import { useWatch, type Control } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import NumberInput from '@/components/forms/number';
import type { IPurchaseFormData, IPurchaseMedicine } from '@/interfaces';
import { formatPrice, formatUnitCost, getStockLabel } from '@/utils/format';
import { getLineTotal, getQuantity, getUnitCost } from './line-amounts';

type Props = {
  control: Control<IPurchaseFormData>;
  lineIndex: number;
  medicines: IPurchaseMedicine[];
  onRemove?: () => void;
};

const EMPTY_VALUE = '—';

const hasTwoDecimalsAtMost = (value: unknown) =>
  value === null ||
  /^\d+(\.\d{1,2})?$/.test(String(value)) ||
  'Use at most 2 decimal places';

const PurchaseLine = ({ control, lineIndex, medicines, onRemove }: Props) => {
  const fieldPath = `lines.${lineIndex}` as const;
  const label = `Medicine ${lineIndex + 1}`;
  const line = useWatch({ control, name: fieldPath });
  const medicine = medicines.find(({ id }) => id === line.medicine_id);
  const quantity = getQuantity(line);
  const unitCost = getUnitCost(line);
  const lineTotal = getLineTotal(line);
  const price = medicine?.unit_price ?? null;
  const isCostAbovePrice =
    unitCost !== null && price !== null && unitCost > price;

  const amounts = [
    {
      label: 'Quantity',
      value:
        quantity === null
          ? EMPTY_VALUE
          : getStockLabel({ stock_quantity: quantity, unit: medicine?.unit }),
    },
    {
      label: 'Cost per unit',
      value: unitCost === null ? EMPTY_VALUE : formatUnitCost(unitCost),
    },
    {
      label: 'Selling price',
      value: price === null ? EMPTY_VALUE : formatPrice(price),
    },
    {
      label: 'Line total',
      value: lineTotal === null ? EMPTY_VALUE : formatPrice(lineTotal),
    },
  ];

  return (
    <Card component="section" aria-label={label} sx={{ p: 2, flexShrink: 0 }}>
      <Stack
        direction="row"
        sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="subtitle1" component="h3">
          {label}
        </Typography>
        {onRemove && (
          <IconButton
            size="small"
            color="error"
            aria-label={`Remove ${label}`}
            onClick={onRemove}
          >
            <Delete fontSize="small" />
          </IconButton>
        )}
      </Stack>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Autocomplete
            control={control}
            name={`${fieldPath}.medicine_id`}
            label="Medicine"
            options={medicines.map(({ id, label }) => ({ value: id, label }))}
            getOptionKey={({ value }) => value}
            rules={{ required: 'Please select medicine' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DateInput
            control={control}
            name={`${fieldPath}.expiry_date`}
            label="Expiry Date"
            valueFormat="YYYY-MM-DD"
            rules={{ required: 'This field is required' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Input
            control={control}
            name={`${fieldPath}.batch_number`}
            label="Batch Number"
            placeholder="Enter batch number"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <NumberInput
            control={control}
            name={`${fieldPath}.packs`}
            label="Packs"
            placeholder="e.g. 5"
            rules={{
              required: 'This field is required',
              min: { value: 1, message: 'Enter 1 or more' },
              validate: (value) =>
                Number.isInteger(value) || 'Enter a whole number',
            }}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <NumberInput
            control={control}
            name={`${fieldPath}.units_per_pack`}
            label="Units per Pack"
            placeholder="e.g. 100"
            rules={{
              required: 'This field is required',
              min: { value: 0.01, message: 'Enter more than 0' },
              validate: hasTwoDecimalsAtMost,
            }}
            slotProps={{
              htmlInput: { min: 0.01, step: '0.01' },
              input: {
                endAdornment: medicine?.unit && (
                  <InputAdornment position="end">
                    {medicine.unit.name}
                  </InputAdornment>
                ),
              },
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <NumberInput
            control={control}
            name={`${fieldPath}.cost_per_pack`}
            label="Cost per Pack"
            helperText="Enter 0 for free goods"
            rules={{
              required: 'This field is required',
              min: { value: 0, message: 'Enter 0 or more' },
              validate: hasTwoDecimalsAtMost,
            }}
            slotProps={{
              htmlInput: { min: 0, step: '0.01' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">$</InputAdornment>
                ),
              },
            }}
          />
        </Grid>
      </Grid>
      <Box
        component="dl"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: 4,
          rowGap: 1,
          mt: 2,
          mb: 0,
          typography: 'body2',
          '& dt': { color: 'text.secondary' },
          '& dd': { m: 0, fontWeight: 500 },
        }}
      >
        {amounts.map(({ label, value }) => (
          <Box key={label} sx={{ display: 'flex', gap: 1 }}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Box>
        ))}
      </Box>
      {isCostAbovePrice && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          The cost per unit is higher than the selling price. The selling price
          will not change.
        </Alert>
      )}
    </Card>
  );
};

export default PurchaseLine;
