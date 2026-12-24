import { useState } from 'react';
import { router } from '@inertiajs/react';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  Grid,
} from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';

import NumberInput from '@/components/forms/number';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import type {
  IPatientVaccinePackageFormData,
  IVaccinePackage,
} from '@/interfaces';
import { formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

type Props = {
  patientId: number;
  visitId: number | null;
  packages: IVaccinePackage[];
};

const getDefaultPackagePurchaseValues = (
  packages: IVaccinePackage[],
): IPatientVaccinePackageFormData => ({
  vaccine_package_id: packages[0]?.id ?? null,
  amount_paid: packages[0]?.price ?? 0,
});

const PackagePurchaseForm = ({ patientId, visitId, packages }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<IPatientVaccinePackageFormData>({
    defaultValues: getDefaultPackagePurchaseValues(packages),
  });
  const selectedPackageId = useWatch({ control, name: 'vaccine_package_id' });
  const hasSelectedPackage = packages.some(
    (item) => item.id === selectedPackageId,
  );

  const onSubmit = handleSubmit((data) => {
    router.post(
      route('vaccination.packages.store', patientId),
      { ...data, purchase_visit_id: visitId },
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
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="vaccine_package_id"
              label="Package"
              options={packages.map((item) => ({
                value: item.id,
                label: `${item.name} — ${formatPrice(item.price)}`,
              }))}
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <NumberInput
              control={control}
              name="amount_paid"
              label="Amount paid"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing || !hasSelectedPackage}
          variant="contained"
        >
          Purchase package
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PackagePurchaseForm;
