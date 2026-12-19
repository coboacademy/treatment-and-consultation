import { Chip, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { IVaccinationStatus } from '@/interfaces/IVaccination';

type Props = {
  status: IVaccinationStatus;
};

const STATUS_COLORS: Record<
  IVaccinationStatus['status'],
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  no_history: 'info',
  due: 'warning',
  too_early: 'default',
  complete: 'success',
  not_eligible: 'error',
  interrupted: 'error',
  invalid: 'error',
};

const VaccineStatusCard = ({ status }: Props) => {
  const { t } = useTranslation();

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: 'center', flexWrap: 'wrap', p: 2, bgcolor: '#f8fafc', borderRadius: 2 }}
    >
      <Chip
        size="small"
        color={STATUS_COLORS[status.status]}
        label={t(`patients.vaccination.status.${status.status}`)}
      />
      <Typography variant="body2" color="text.secondary">
        {t('patients.vaccination.doseProgress', {
          doses_completed: status.doses_completed,
          total_doses: status.total_doses,
        })}
      </Typography>
      {status.next_dose_number && (
        <Typography variant="body2" color="text.secondary">
          {t('patients.vaccination.nextDose', {
            next_dose_number: status.next_dose_number,
            next_dose_due_date: status.next_dose_due_date ?? '—',
          })}
        </Typography>
      )}
    </Stack>
  );
};

export default VaccineStatusCard;
