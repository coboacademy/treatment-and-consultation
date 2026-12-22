import { Chip, Stack, Typography } from '@mui/material';
import { text } from '@/text';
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
  const t = text;
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        p: 2,
        bgcolor: '#f8fafc',
        borderRadius: 2,
      }}
    >
      <Chip
        size="small"
        color={STATUS_COLORS[status.status]}
        label={t(`patients.vaccination.status.${status.status}`)}
      />
      <Typography variant="body2" color="text.secondary">
        {'{{doses_completed}} of {{total_doses}} doses'
          .replace('{{doses_completed}}', String(status.doses_completed))
          .replace('{{total_doses}}', String(status.total_doses))}
      </Typography>
      {status.next_dose_number && (
        <Typography variant="body2" color="text.secondary">
          {'Dose {{next_dose_number}} \u2014 {{next_dose_due_date}}'
            .replace('{{next_dose_number}}', String(status.next_dose_number))
            .replace(
              '{{next_dose_due_date}}',
              String(status.next_dose_due_date ?? '—'),
            )}
        </Typography>
      )}
    </Stack>
  );
};
export default VaccineStatusCard;
