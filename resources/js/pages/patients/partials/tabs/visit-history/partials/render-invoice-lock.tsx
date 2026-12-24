import { Lock } from '@mui/icons-material';
import { GridActionsCellItem } from '@mui/x-data-grid';

export const renderInvoiceLock = (
  message: string,
  onShow: (message: string) => void,
) => (
  <GridActionsCellItem
    key="invoice-lock"
    icon={<Lock sx={{ color: 'text.secondary' }} />}
    label={message}
    title={message}
    onClick={() => onShow(message)}
    showInMenu={false}
  />
);
