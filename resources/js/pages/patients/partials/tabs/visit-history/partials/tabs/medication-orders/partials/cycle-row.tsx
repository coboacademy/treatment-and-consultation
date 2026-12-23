import { Box } from '@mui/material';
import { useState } from 'react';
import { ExpandMore } from '@mui/icons-material';

import type { IMedicationAdministration } from '@/interfaces';

import DoseRow from './dose-row';

type Props = {
  cycleNo: number;
  administrations: IMedicationAdministration[];
  totalDoses: number;
  visitId: number;
  orderStatus: string;
};
const DOSE_INDICATOR_COLORS: Record<string, string> = {
  pending: 'primary.dark',
  overdue: 'error.dark',
  provided: 'success.dark',
  missed: 'warning.dark',
  refused: 'info.dark',
  cancelled: 'text.secondary',
};
const DOSE_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  provided: 'Provided',
  missed: 'Missed',
  refused: 'Refused',
  cancelled: 'Cancelled',
};
const CycleRow = ({
  cycleNo,
  administrations,
  totalDoses,
  visitId,
  orderStatus,
}: Props) => {
  const [expanded, setExpanded] = useState(() => {
    return administrations.some((d) => d.status === 'pending');
  });
  const actioned = administrations.filter(
    (d) =>
      d.status === 'provided' ||
      d.status === 'missed' ||
      d.status === 'refused',
  ).length;
  const cycleTotal = totalDoses > 0 ? totalDoses : administrations.length;
  const progressPercent =
    cycleTotal > 0
      ? Math.min(100, Math.round((actioned / cycleTotal) * 100))
      : 0;
  const hasPending = administrations.some((d) => d.status === 'pending');

  return (
    <Box>
      <Box
        onClick={() => setExpanded(!expanded)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          py: 2,
          px: 2,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' },
          borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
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
          {administrations.map((admin) => {
            const labels: Record<string, string> = {
              pending: 'P',
              provided: '✓',
              missed: 'M',
              refused: 'R',
              cancelled: 'X',
            };
            const l = labels[admin.status] ?? '?';
            const isOverdue =
              admin.status === 'pending' &&
              new Date(admin.scheduled_at) < new Date();
            const color = isOverdue
              ? DOSE_INDICATOR_COLORS.overdue
              : (DOSE_INDICATOR_COLORS[admin.status] ?? 'divider');
            const statusLabel =
              DOSE_STATUS_LABELS[admin.status] ?? admin.status;

            return (
              <Box
                key={admin.id}
                title={
                  isOverdue
                    ? `Dose ${admin.administration_no ?? '?'} — Overdue`
                    : `Dose ${admin.administration_no ?? '?'} — ${statusLabel}`
                }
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
                {l}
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
            {actioned}/{cycleTotal}
          </Box>
          <ExpandMore
            sx={{
              fontSize: 16,
              color: 'text.secondary',
              transition: 'transform 0.2s ease',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </Box>
      </Box>

      {expanded && (
        <Box sx={{ bgcolor: 'action.hover' }}>
          <Box>
            {administrations.map((admin) => (
              <DoseRow
                key={admin.id}
                administration={admin}
                visitId={visitId}
                orderStatus={orderStatus}
              />
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default CycleRow;
