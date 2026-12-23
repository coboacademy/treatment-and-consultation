import { VISIT_STATUS } from '@/config/status-badges';
import type { IVisitWithMetaData } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import { Chip, Stack, Typography } from '@mui/material';
type Props = {
  visit: IVisitWithMetaData;
};
const VisitSummary = ({ visit }: Props) => {
  const isActive = visit.status === 'active';
  const statusBadge = isActive ? VISIT_STATUS.active : VISIT_STATUS.closed;
  const startedAt = formatCreatedDateTime(visit.created_at);
  const endedAt = formatCreatedDateTime(visit.closed_at ?? visit.updated_at);

  return (
    <Stack sx={{ minWidth: 0, gap: 0.25 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
      >
        <Typography variant="h5" component="h2">
          {`Visit #${visit.id}`}
        </Typography>
        <Chip
          label={visit.type}
          size="small"
          color={visit.type === 'IPD' ? 'warning' : 'info'}
        />
        <Chip label={statusBadge.label} size="small" sx={statusBadge.sx} />
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {isActive ? `Started ${startedAt}` : `${startedAt} – ${endedAt}`}
      </Typography>
    </Stack>
  );
};
export default VisitSummary;
