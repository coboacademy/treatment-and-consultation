import { Box, Button, DialogActions, DialogContent } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import type { IMedicationOrder } from '@/interfaces';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';

import DoseStatusBadge from '../../../dose-status-badge';

type Props = {
  order: IMedicationOrder;
};

const SUMMARY_ITEMS = [
  { status: 'provided', label: 'Given', tone: 'success' },
  { status: 'missed', label: 'Missed', tone: 'warning' },
  { status: 'refused', label: 'Refused', tone: 'info' },
] as const;

const NOT_GIVEN_STATUSES = ['missed', 'refused', 'cancelled'];

const AdministrationHistoryDialog = ({ order }: Props) => {
  const { closeModal } = useModal();
  const administrations = [...order.administrations].sort(
    (first, second) =>
      new Date(second.scheduled_at).getTime() -
      new Date(first.scheduled_at).getTime(),
  );

  return (
    <>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {SUMMARY_ITEMS.map(({ status, label, tone }) => (
              <Box
                key={status}
                sx={{
                  px: 2,
                  py: 1,
                  borderRadius: 1,
                  bgcolor: (theme) =>
                    theme.alpha(theme.palette[tone].main, 0.08),
                  border: 1,
                  borderColor: `${tone}.light`,
                  fontSize: 12,
                  color: `${tone}.dark`,
                }}
              >
                <strong>
                  {
                    administrations.filter((dose) => dose.status === status)
                      .length
                  }
                </strong>{' '}
                {label}
              </Box>
            ))}
          </Box>

          {administrations.length === 0 ? (
            <Box
              sx={{
                textAlign: 'center',
                py: 4,
                color: 'text.secondary',
                fontSize: 13,
              }}
            >
              No administration records yet.
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {administrations.map((administration) => (
                <Box
                  key={administration.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    py: 1.5,
                    px: 1,
                    borderBottom: 1,
                    borderColor: 'divider',
                    gap: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <Box
                      sx={{
                        fontSize: 12,
                        color: 'text.secondary',
                        minWidth: 28,
                      }}
                    >
                      {administration.administration_no != null
                        ? `#${administration.administration_no}`
                        : ''}
                    </Box>
                    <Box
                      sx={{
                        fontSize: 13,
                        color: 'text.secondary',
                        minWidth: 130,
                      }}
                    >
                      {formatCreatedDateTime(
                        administration.administered_at ??
                          administration.scheduled_at,
                      )}
                    </Box>
                    <DoseStatusBadge administration={administration} />
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      flexShrink: 0,
                    }}
                  >
                    {administration.status === 'provided' &&
                      administration.administered_by && (
                      <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
                        by {administration.administered_by}
                        {administration.unit_price !== null &&
                          ` — ${formatPrice(administration.unit_price)}`}
                      </Box>
                    )}
                    {NOT_GIVEN_STATUSES.includes(administration.status) &&
                      administration.reason && (
                      <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
                          &mdash; {administration.reason}
                      </Box>
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => closeModal()}
          variant="outlined"
          color="secondary"
        >
          Close
        </Button>
      </DialogActions>
    </>
  );
};

export default AdministrationHistoryDialog;
