import { Close, Print } from '@mui/icons-material';
import { Button } from '@mui/material';

import NoPrint from '@/components/common/no-print';

type Props = {
  onClose: () => void;
};

const PrintToolbar = ({ onClose }: Props) => {
  return (
    <NoPrint
      sx={{
        display: 'flex',
        gap: 1,
        pb: 1,
        mb: 1,
        borderBottom: 1,
        justifyContent: 'space-between',
      }}
    >
      <Button
        variant="contained"
        startIcon={<Print sx={{ fontSize: 16 }} />}
        onClick={() => window.print()}
      >
        Print Again
      </Button>
      <Button
        onClick={onClose}
        startIcon={<Close sx={{ fontSize: 16 }} />}
        variant="outlined"
        color="secondary"
      >
        Close
      </Button>
    </NoPrint>
  );
};

export default PrintToolbar;
