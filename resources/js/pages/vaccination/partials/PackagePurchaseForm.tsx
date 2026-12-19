import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import { IVaccinePackage } from '@/interfaces/IVaccination';

type Props = {
  patientId: number;
  visitId: number | null;
  packages: IVaccinePackage[];
  onClose: () => void;
};

type PackagePurchaseFormValues = {
  vaccine_package_id: number | null;
  amount_paid: number | null;
};

const PackagePurchaseForm = ({ patientId, visitId, packages, onClose }: Props) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, watch } = useForm<PackagePurchaseFormValues>({
    defaultValues: {
      vaccine_package_id: packages[0]?.id ?? null,
      amount_paid: packages[0]?.price ?? 0,
    },
  });

  const selectedPackage = packages.find((item) => item.id === watch('vaccine_package_id'));

  const onSubmit = handleSubmit((data) => {
    setIsProcessing(true);
    router.post(
      `/vaccination/patients/${patientId}/packages`,
      {
        vaccine_package_id: data.vaccine_package_id,
        purchase_visit_id: visitId,
        amount_paid: data.amount_paid,
      },
      {
        onSuccess: () => onClose(),
        onError: (errors) => {
          toast(t('patients.vaccination.saveError'), {
            variant: 'error',
            description: Object.values(errors)[0] as string,
          });
        },
        onFinish: () => setIsProcessing(false),
      },
    );
  });

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ md: 12 }}>
            <Select
              control={control}
              name="vaccine_package_id"
              label={t('patients.vaccination.package')}
              options={packages.map((item) => ({
                value: item.id,
                label: `${item.name} — $${Number(item.price).toFixed(2)}`,
              }))}
              rules={{ required: t('common.required') }}
            />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input
              control={control}
              name="amount_paid"
              label={t('patients.vaccination.amountPaid')}
              type="number"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" variant="contained" disabled={isProcessing || !selectedPackage}>
          {t('patients.vaccination.purchasePackage')}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PackagePurchaseForm;
