import {
  Edit,
  Pause,
  PlayArrow,
  RestartAlt,
  StopCircle,
} from '@mui/icons-material';
import { Box, Button, IconButton } from '@mui/material';

import { usePermissions } from '@/hooks/use-permissions';
import type { IMedicationOrder } from '@/interfaces';

import { useMedicationOrderActions } from '../../../use-medication-order-actions';
import { isHandledDose } from './is-handled-dose';

type Props = {
  order: IMedicationOrder;
  visitId: number;
  onEdit: (order: IMedicationOrder) => void;
};

const MedicationOrderActions = ({ order, visitId, onEdit }: Props) => {
  const { can } = usePermissions();
  const { openStopAlert, openHoldAlert, openContinueAlert, resumeOrder } =
    useMedicationOrderActions(order, visitId);

  const canUpdateOrder = can('update_medication_order');
  const isActive = order.status === 'active';
  const isOnHold = order.status === 'on_hold';
  const isCompleted = order.status === 'completed';
  const isEditable =
    !order.administrations.some(isHandledDose) && (isActive || isOnHold);

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
      {canUpdateOrder && isEditable && (
        <IconButton
          onClick={() => onEdit(order)}
          aria-label="Edit order"
          title="Edit"
        >
          <Edit sx={{ fontSize: 14 }} />
        </IconButton>
      )}
      {canUpdateOrder && isActive && (
        <Button
          variant="outlined"
          color="secondary"
          size="small"
          onClick={openHoldAlert}
          startIcon={<Pause sx={{ fontSize: 16 }} />}
        >
          Hold
        </Button>
      )}
      {canUpdateOrder && isOnHold && (
        <Button
          variant="outlined"
          color="secondary"
          size="small"
          onClick={resumeOrder}
          startIcon={<PlayArrow sx={{ fontSize: 16 }} />}
        >
          Resume
        </Button>
      )}
      {canUpdateOrder && isCompleted && (
        <Button
          variant="outlined"
          color="secondary"
          size="small"
          onClick={openContinueAlert}
          startIcon={<RestartAlt sx={{ fontSize: 16 }} />}
        >
          Continue
        </Button>
      )}
      {canUpdateOrder && (isActive || isOnHold || isCompleted) && (
        <Button
          variant="outlined"
          color="error"
          size="small"
          onClick={openStopAlert}
          startIcon={<StopCircle sx={{ fontSize: 16 }} />}
        >
          Stop
        </Button>
      )}
      {order.status === 'stopped' && (
        <Box sx={{ fontSize: 12, color: 'text.secondary' }}>Stopped</Box>
      )}
    </Box>
  );
};

export default MedicationOrderActions;
