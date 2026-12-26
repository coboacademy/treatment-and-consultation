import { Chip, Stack, Typography } from '@mui/material';

import { VISIT_STATUS } from '@/config/status-badges';
import type { IVisitWithMetaData } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';

import VisitTypeChip from './visit-type-chip';

type Props = {
  visit: IVisitWithMetaData;
};

const VisitSummary = ({ visit }: Props) => {
  const isActive = visit.status === 'active';
  const statusBadge = isActive ? VISIT_STATUS.active : VISIT_STATUS.closed;

  return (
    <Stack
      direction="row"
      sx={{ minWidth: 0, alignItems: 'center', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5 }}
    >
      <Stack direction="row" sx={{ minWidth: 0, alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
        <Typography variant="h6" component="h2" sx={{ mr: 0.5 }}>
          {`Visit #${visit.id}`}
        </Typography>
        <VisitTypeChip type={visit.type} />
        <Chip label={statusBadge.label} size="small" sx={statusBadge.sx} />
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {`Started ${formatCreatedDateTime(visit.created_at)}`}
      </Typography>
      {!isActive && (
        <Typography variant="body2" color="text.secondary">
          {`Ended ${formatCreatedDateTime(visit.closed_at ?? visit.updated_at)}`}
        </Typography>
      )}
    </Stack>
  );
};

export default VisitSummary;
