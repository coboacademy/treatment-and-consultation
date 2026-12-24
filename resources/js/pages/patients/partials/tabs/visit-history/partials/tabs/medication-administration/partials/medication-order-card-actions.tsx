import { History, StopCircle, WarningAmber } from '@mui/icons-material';
import { Box, Button } from '@mui/material';

import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';

import { useMedicationOrderActions } from '../../../use-medication-order-actions';

type Props = {
  order: IMedicationOrder;
  visitId: number;
  nextDose: IMedicationAdministration | null;
  onAdminister: (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
  ) => void;
  onNotAdministered: (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
    variant: 'missed' | 'refused',
  ) => void;
  onViewHistory: (order: IMedicationOrder) => void;
};

const MedicationOrderCardActions = ({
  order,
  visitId,
  nextDose,
  onAdminister,
  onNotAdministered,
  onViewHistory,
}: Props) => {
  const { can } = usePermissions();
  const { openStopAlert, resumeOrder } = useMedicationOrderActions(
    order,
    visitId,
  );

  const canUpdateOrder = can('update_medication_order');
  const isActive = order.status === 'active';
  const isOnHold = order.status === 'on_hold';

  return (
    <Box
      sx={{
        px: 3,
        py: 1.5,
        borderTop: 1,
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        flexWrap: 'wrap',
      }}
    >
      {can('administer_medication') && isActive && nextDose && (
        <>
          <Button
            variant="contained"
            size="small"
            onClick={() => onAdminister(order, nextDose)}
          >
            Administer
          </Button>
          <Button
            variant="outlined"
            color="warning"
            size="small"
            onClick={() => onNotAdministered(order, nextDose, 'missed')}
            startIcon={<WarningAmber sx={{ fontSize: 16 }} />}
          >
            Missed
          </Button>
          <Button
            variant="outlined"
            color="error"
            size="small"
            onClick={() => onNotAdministered(order, nextDose, 'refused')}
          >
            Refused
          </Button>
        </>
      )}
      {isActive && !nextDose && (
        <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
          No pending doses
        </Box>
      )}
      {canUpdateOrder && isOnHold && (
        <Button
          variant="outlined"
          color="secondary"
          size="small"
          onClick={resumeOrder}
        >
          Resume
        </Button>
      )}
      {order.status === 'completed' && (
        <Box sx={{ fontSize: 12, color: 'primary.main' }}>
          Treatment completed
        </Box>
      )}
      <Box sx={{ flex: 1 }} />
      <Button
        variant="text"
        color="secondary"
        size="small"
        onClick={() => onViewHistory(order)}
        startIcon={<History sx={{ fontSize: 16 }} />}
      >
        History
      </Button>
      {canUpdateOrder && (isActive || isOnHold) && (
        <Button
          variant="text"
          color="error"
          size="small"
          onClick={openStopAlert}
          startIcon={<StopCircle sx={{ fontSize: 16 }} />}
        >
          Stop
        </Button>
      )}
    </Box>
  );
};

export default MedicationOrderCardActions;
