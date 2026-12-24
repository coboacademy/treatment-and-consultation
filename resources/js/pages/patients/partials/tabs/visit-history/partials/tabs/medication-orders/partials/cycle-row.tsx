import { ExpandMore } from '@mui/icons-material';
import { Box } from '@mui/material';
import { useState } from 'react';

import type { IMedicationAdministration, IMedicationOrder } from '@/interfaces';

import { getEffectiveStatus } from '../../../dose-status-badge';
import DoseRow from './dose-row';
import { isHandledDose } from './is-handled-dose';

type Props = {
  cycleNo: number;
  administrations: IMedicationAdministration[];
  totalDoses: number;
  visitId: number;
  orderStatus: IMedicationOrder['status'];
};

const DOSE_INDICATORS: Record<
  string,
  { symbol: string; label: string; color: string }
> = {
  pending: { symbol: 'P', label: 'Pending', color: 'primary.dark' },
  overdue: { symbol: 'P', label: 'Overdue', color: 'error.dark' },
  provided: { symbol: '✓', label: 'Provided', color: 'success.dark' },
  missed: { symbol: 'M', label: 'Missed', color: 'warning.dark' },
  refused: { symbol: 'R', label: 'Refused', color: 'info.dark' },
  cancelled: { symbol: 'X', label: 'Cancelled', color: 'text.secondary' },
};

const CycleRow = ({
  cycleNo,
  administrations,
  totalDoses,
  visitId,
  orderStatus,
}: Props) => {
  const hasPending = administrations.some(({ status }) => status === 'pending');
  const [isExpanded, setIsExpanded] = useState(hasPending);
  const handledCount = administrations.filter(isHandledDose).length;
  const cycleTotal = totalDoses > 0 ? totalDoses : administrations.length;
  const progressPercent =
    cycleTotal > 0
      ? Math.min(100, Math.round((handledCount / cycleTotal) * 100))
      : 0;

  return (
    <Box>
      <Box
        onClick={() => setIsExpanded((current) => !current)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          py: 2,
          px: 2,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            minWidth: 120,
          }}
        >
          <Box sx={{ fontSize: 13, fontWeight: 600, color: 'text.primary' }}>
            {`Cycle ${cycleNo}`}
          </Box>
          {hasPending && (
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                animation: 'pulse 2s infinite',
                '@keyframes pulse': {
                  '0%, 100%': { opacity: 1 },
                  '50%': { opacity: 0.4 },
                },
              }}
            />
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flex: 1 }}>
          {administrations.map((administration) => {
            const { symbol, label, color } =
              DOSE_INDICATORS[getEffectiveStatus(administration)];

            return (
              <Box
                key={administration.id}
                title={`Dose ${administration.administration_no ?? '?'} — ${label}`}
                sx={{
                  width: 24,
                  height: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'common.white',
                  bgcolor: color,
                }}
              >
                {symbol}
              </Box>
            );
          })}
        </Box>

        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 'auto' }}
        >
          <Box
            sx={{
              width: 80,
              height: 6,
              borderRadius: 10,
              bgcolor: 'divider',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                width: `${progressPercent}%`,
                height: '100%',
                borderRadius: 10,
                bgcolor:
                  progressPercent === 100 ? 'success.main' : 'primary.main',
                transition: 'width 0.3s ease',
              }}
            />
          </Box>
          <Box sx={{ fontSize: 12, color: 'text.secondary', minWidth: 36 }}>
            {handledCount}/{cycleTotal}
          </Box>
          <ExpandMore
            sx={{
              fontSize: 16,
              color: 'text.secondary',
              transition: 'transform 0.2s ease',
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </Box>
      </Box>

      {isExpanded && (
        <Box sx={{ bgcolor: 'action.hover' }}>
          {administrations.map((administration) => (
            <DoseRow
              key={administration.id}
              administration={administration}
              visitId={visitId}
              orderStatus={orderStatus}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

export default CycleRow;
