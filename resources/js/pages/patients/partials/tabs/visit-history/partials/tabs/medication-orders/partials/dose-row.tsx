import { Box, IconButton } from '@mui/material';
import { router } from '@inertiajs/react';
import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import {
  Check,
  Close as X,
  WarningAmber as AlertTriangle,
} from '@mui/icons-material';
import type { IMedicationAdministration } from '@/interfaces';
import DoseStatusBadge, { getEffectiveStatus } from '@/pages/patients/partials/tabs/visit-history/partials/dose-status-badge';
import { formatCreatedDateTime } from '@/utils/format';
interface DoseRowProps {
  administration: IMedicationAdministration;
  visitId: number;
  orderStatus: string;
}
const DoseRow = ({ administration, visitId, orderStatus }: DoseRowProps) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const effective = getEffectiveStatus(administration);
  const actionEnabled =
    can('administer_medication') &&
    orderStatus === 'active' &&
    (effective === 'pending' || effective === 'overdue');
  const handleProvide = () => {
    router.post(`/visits/${visitId}/doses/${administration.id}/administer`, {});
  };
  const handleMissed = () => {
    openAlert({
      message: 'Record Missed Dose',
      description: 'Mark this scheduled dose as missed?',
      variant: 'warning',
      confirmLabel: 'Patient absent',
      onConfirm: () =>
        router.post(`/visits/${visitId}/doses/${administration.id}/missed`, {
          reason: 'Patient absent',
        }),
    });
  };
  const handleRefused = () => {
    openAlert({
      message: 'Record Refused Dose',
      description: 'Mark this scheduled dose as refused by the patient?',
      variant: 'warning',
      confirmLabel: 'Patient declined',
      onConfirm: () =>
        router.post(`/visits/${visitId}/doses/${administration.id}/refused`, {
          reason: 'Patient declined',
        }),
    });
  };
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        py: 1.5,
        px: 2,
        borderBottom: '1px solid #f1f5f9',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ fontSize: 13, color: '#475569', minWidth: 36 }}>
          {administration.administration_no != null
            ? `#${administration.administration_no}`
            : ''}
        </Box>
        <Box sx={{ fontSize: 13, color: '#64748b', minWidth: 140 }}>
          {formatCreatedDateTime(
            administration.administered_at ?? administration.scheduled_at,
          )}
        </Box>
        <DoseStatusBadge administration={administration} />
        {administration.status === 'provided' &&
          administration.administered_by && (
          <Box sx={{ fontSize: 13, color: '#64748b' }}>
            {`by ${administration.administered_by}`}
            {administration.unit_price != null && (
              <Box component="span" sx={{ color: '#94a3b8' }}>
                <Box component="span" sx={{ mx: 0.5 }}>
                    — $
                </Box>
                {Number(administration.unit_price).toFixed(2)}
              </Box>
            )}
          </Box>
        )}
        {(administration.status === 'missed' ||
          administration.status === 'refused' ||
          administration.status === 'cancelled') &&
          administration.reason && (
          <Box sx={{ fontSize: 13, color: '#94a3b8' }}>
              &mdash; {administration.reason}
          </Box>
        )}
        {administration.note && (
          <Box sx={{ fontSize: 13, color: '#94a3b8' }}>
            {administration.note}
          </Box>
        )}
      </Box>
      {actionEnabled && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <IconButton
            onClick={handleProvide}
            aria-label="Provide dose"
            title="Provide"
          >
            <Check sx={{ fontSize: 16, color: '#15803d' }} />
          </IconButton>
          <IconButton
            onClick={handleMissed}
            aria-label="Record missed dose"
            title="Missed"
          >
            <AlertTriangle sx={{ fontSize: 16, color: '#c2410c' }} />
          </IconButton>
          <IconButton
            color="error"
            onClick={handleRefused}
            aria-label="Record refused dose"
            title="Refused"
          >
            <X sx={{ fontSize: 16, color: '#7e22ce' }} />
          </IconButton>
        </Box>
      )}
    </Box>
  );
};
export default DoseRow;
