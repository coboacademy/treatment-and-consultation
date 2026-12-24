import { router } from '@inertiajs/react';
import { Check, Close, WarningAmber } from '@mui/icons-material';
import { Box, IconButton } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';

import DoseStatusBadge, {
  getEffectiveStatus,
} from '../../../dose-status-badge';

type Props = {
  administration: IMedicationAdministration;
  visitId: number;
  orderStatus: IMedicationOrder['status'];
};

const DoseRow = ({ administration, visitId, orderStatus }: Props) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();

  const { status, administered_by, unit_price, reason, note } = administration;
  const effectiveStatus = getEffectiveStatus(administration);
  const canRecordDose =
    can('administer_medication') &&
    orderStatus === 'active' &&
    (effectiveStatus === 'pending' || effectiveStatus === 'overdue');
  const isNotGiven =
    status === 'missed' || status === 'refused' || status === 'cancelled';
  const routeParams = [visitId, administration.id];

  const handleProvide = () => {
    router.post(route('visits.doses.administer', routeParams), {});
  };

  const handleMissed = () => {
    openAlert({
      message: 'Record this dose as missed?',
      description: 'The reason will be saved as "Patient absent".',
      variant: 'warning',
      confirmLabel: 'Record missed dose',
      onConfirm: () =>
        router.post(route('visits.doses.missed', routeParams), {
          reason: 'Patient absent',
        }),
    });
  };

  const handleRefused = () => {
    openAlert({
      message: 'Record this dose as refused?',
      description: 'The reason will be saved as "Patient declined".',
      variant: 'warning',
      confirmLabel: 'Record refused dose',
      onConfirm: () =>
        router.post(route('visits.doses.refused', routeParams), {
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
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ fontSize: 13, color: 'text.secondary', minWidth: 36 }}>
          {administration.administration_no != null
            ? `#${administration.administration_no}`
            : ''}
        </Box>
        <Box sx={{ fontSize: 13, color: 'text.secondary', minWidth: 140 }}>
          {formatCreatedDateTime(
            administration.administered_at ?? administration.scheduled_at,
          )}
        </Box>
        <DoseStatusBadge administration={administration} />
        {status === 'provided' && administered_by && (
          <Box sx={{ fontSize: 13, color: 'text.secondary' }}>
            {`by ${administered_by}`}
            {unit_price !== null && ` — ${formatPrice(unit_price)}`}
          </Box>
        )}
        {isNotGiven && reason && (
          <Box sx={{ fontSize: 13, color: 'text.secondary' }}>
            &mdash; {reason}
          </Box>
        )}
        {note && (
          <Box sx={{ fontSize: 13, color: 'text.secondary' }}>{note}</Box>
        )}
      </Box>
      {canRecordDose && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <IconButton
            onClick={handleProvide}
            aria-label="Provide dose"
            title="Provide"
          >
            <Check sx={{ fontSize: 16, color: 'success.dark' }} />
          </IconButton>
          <IconButton
            onClick={handleMissed}
            aria-label="Record missed dose"
            title="Missed"
          >
            <WarningAmber sx={{ fontSize: 16, color: 'warning.dark' }} />
          </IconButton>
          <IconButton
            color="error"
            onClick={handleRefused}
            aria-label="Record refused dose"
            title="Refused"
          >
            <Close sx={{ fontSize: 16, color: 'info.dark' }} />
          </IconButton>
        </Box>
      )}
    </Box>
  );
};

export default DoseRow;
