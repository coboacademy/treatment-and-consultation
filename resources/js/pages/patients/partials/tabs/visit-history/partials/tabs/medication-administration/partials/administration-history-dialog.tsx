import { Box, Button, DialogContent } from '@mui/material';

import DoseStatusBadge from '@/pages/patients/partials/tabs/visit-history/partials/dose-status-badge';
import { formatCreatedDateTime } from '@/utils/format';
import type { IMedicationOrder } from '@/interfaces';

type Props = {
  order: IMedicationOrder;
  onClose: () => void;
};

const AdministrationHistoryDialog = ({ order, onClose }: Props) => {
  const sortedAdmins = [...order.administrations].sort(
    (a, b) =>
      new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime(),
  );

  const givenCount = sortedAdmins.filter((a) => a.status === 'provided').length;
  const missedCount = sortedAdmins.filter((a) => a.status === 'missed').length;
  const refusedCount = sortedAdmins.filter(
    (a) => a.status === 'refused',
  ).length;

  return (
    <DialogContent dividers>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Box
            sx={{
              px: 2,
              py: 1,
              borderRadius: 1,
              bgcolor: (theme) => theme.alpha(theme.palette.success.main, 0.08),
              border: (theme) => `1px solid ${theme.palette.success.light}`,
              fontSize: 12,
              color: 'success.dark',
            }}
          >
            <strong>{givenCount}</strong> Given
          </Box>
          <Box
            sx={{
              px: 2,
              py: 1,
              borderRadius: 1,
              bgcolor: (theme) => theme.alpha(theme.palette.warning.main, 0.08),
              border: (theme) => `1px solid ${theme.palette.warning.light}`,
              fontSize: 12,
              color: 'warning.dark',
            }}
          >
            <strong>{missedCount}</strong> Missed
          </Box>
          <Box
            sx={{
              px: 2,
              py: 1,
              borderRadius: 1,
              bgcolor: (theme) => theme.alpha(theme.palette.info.main, 0.08),
              border: (theme) => `1px solid ${theme.palette.info.light}`,
              fontSize: 12,
              color: 'info.dark',
            }}
          >
            <strong>{refusedCount}</strong> Refused
          </Box>
        </Box>

        {sortedAdmins.length === 0 ? (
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
            {sortedAdmins.map((admin) => {
              return (
                <Box
                  key={admin.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    py: 1.5,
                    px: 1,
                    borderBottom: (theme) =>
                      `1px solid ${theme.palette.divider}`,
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
                      {admin.administration_no != null
                        ? `#${admin.administration_no}`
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
                        admin.administered_at ?? admin.scheduled_at,
                      )}
                    </Box>
                    <DoseStatusBadge administration={admin} />
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      flexShrink: 0,
                    }}
                  >
                    {admin.status === 'provided' && admin.administered_by && (
                      <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
                        by {admin.administered_by}
                        {admin.unit_price != null && (
                          <Box
                            component="span"
                            sx={{
                              display: 'inline-flex',
                              gap: 0.5,
                              color: 'text.secondary',
                            }}
                          >
                            <span>— $</span>
                            <span>{Number(admin.unit_price).toFixed(2)}</span>
                          </Box>
                        )}
                      </Box>
                    )}
                    {(admin.status === 'missed' ||
                      admin.status === 'refused' ||
                      admin.status === 'cancelled') &&
                      admin.reason && (
                      <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
                          &mdash; {admin.reason}
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 1 }}>
          <Button onClick={onClose} variant="outlined" color="secondary">
            Close
          </Button>
        </Box>
      </Box>
    </DialogContent>
  );
};

export default AdministrationHistoryDialog;
