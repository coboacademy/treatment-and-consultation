import { DOSE_STATUS } from '@/config/statusBadges';
import { Box } from '@mui/material';
import type { IMedicationAdministration } from '@/interfaces/IMedicationAdministration';
function getEffectiveStatus(administration: IMedicationAdministration): string {
  if (
    administration.status === 'pending' &&
    new Date(administration.scheduled_at) < new Date()
  ) {
    return 'overdue';
  }
  return administration.status;
}
interface DoseStatusBadgeProps {
  administration: IMedicationAdministration;
}
const DoseStatusBadge = ({ administration }: DoseStatusBadgeProps) => {
  const effective = getEffectiveStatus(administration);
  const badge = DOSE_STATUS[effective];
  return (
    <Box
      sx={{
        ...badge.sx,
        display: 'inline-block',
        px: 1.5,
        py: 0.25,
        borderRadius: 10,
        fontSize: 11,
        fontWeight: 500,
        whiteSpace: 'nowrap',
      }}
    >
      {badge.label}
    </Box>
  );
};
export { DOSE_STATUS, getEffectiveStatus };
export default DoseStatusBadge;
