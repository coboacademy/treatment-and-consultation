import { Add, Close, Edit, Print, Save } from '@mui/icons-material';
import { Button } from '@mui/material';

import NoPrint from '@/components/common/no-print';

type Props = {
  isEditing: boolean;
  isProcessing: boolean;
  canEdit: boolean;
  canCancel: boolean;
  onPrint: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onAddMedicine: () => void;
};

const PrescriptionToolbar = ({
  isEditing,
  isProcessing,
  canEdit,
  canCancel,
  onPrint,
  onEdit,
  onCancel,
  onSave,
  onAddMedicine,
}: Props) => {
  if (!isEditing) {
    return (
      <NoPrint sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant="outlined"
          startIcon={<Print sx={{ fontSize: 16 }} />}
          onClick={onPrint}
        >
          Print
        </Button>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<Edit sx={{ fontSize: 16 }} />}
            onClick={onEdit}
          >
            Edit
          </Button>
        )}
      </NoPrint>
    );
  }

  return (
    <NoPrint sx={{ display: 'flex', gap: 1 }}>
      {canCancel && (
        <Button
          variant="outlined"
          color="secondary"
          startIcon={<Close sx={{ fontSize: 16 }} />}
          onClick={onCancel}
          disabled={isProcessing}
        >
          Cancel
        </Button>
      )}
      <Button
        variant="contained"
        startIcon={<Save sx={{ fontSize: 16 }} />}
        onClick={onSave}
        disabled={isProcessing}
      >
        Save
      </Button>
      <Button
        variant="contained"
        color="info"
        startIcon={<Add sx={{ fontSize: 16 }} />}
        onClick={onAddMedicine}
        disabled={isProcessing}
      >
        Add Medicine
      </Button>
    </NoPrint>
  );
};

export default PrescriptionToolbar;
