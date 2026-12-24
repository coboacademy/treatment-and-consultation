import { Chip, CircularProgress, Menu, MenuItem, Tooltip } from '@mui/material';
import { useState } from 'react';

import type { IParaClinicRequest } from '@/interfaces';

import { getStatusColor, getStatusLabel, getStatusTransitions } from './status';

type Props = {
  request: IParaClinicRequest;
  isUpdating: boolean;
  canUpdate: boolean;
  onChange: (request: IParaClinicRequest, status: string) => void;
};

const StatusCell = ({ request, isUpdating, canUpdate, onChange }: Props) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const transitions = canUpdate ? getStatusTransitions(request.status) : [];
  const canChange = transitions.length > 0;

  const handleSelect = (status: string) => {
    setAnchorEl(null);
    onChange(request, status);
  };

  return (
    <>
      <Tooltip title={canChange ? 'Change status' : ''}>
        <span>
          <Chip
            size="small"
            label={getStatusLabel(request.status)}
            color={getStatusColor(request.status)}
            onClick={
              canChange
                ? (event) => setAnchorEl(event.currentTarget)
                : undefined
            }
            disabled={isUpdating}
            sx={{ cursor: canChange ? 'pointer' : 'default' }}
          />
        </span>
      </Tooltip>
      {isUpdating && <CircularProgress size={14} sx={{ ml: 1 }} />}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        {transitions.map((status) => (
          <MenuItem
            key={status}
            onClick={() => handleSelect(status)}
            sx={{
              color: status === 'cancelled' ? 'error.main' : 'text.primary',
            }}
          >
            {getStatusLabel(status)}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default StatusCell;
